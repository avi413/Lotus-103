
/* =====================================================================
   SITE + BUILDING  (ground-floor plan "Block A & B / C", first-floor plan Block A & B)
   Same coordinates as the flat. Ground level y = GY = −3.2, floor-to-floor 3.2 m.
   The A|B party wall (x = 6.97) is the building's mirror axis.
   ===================================================================== */
const GY = -3.2, FL = 3.2, AX = 13.94;              // mirror: x' = AX − x
const mx = x => AX - x;
const solids0 = [], caps0 = [];
const solid0 = (x0, z0, x1, z1) => solids0.push([Math.min(x0, x1), z0, Math.max(x0, x1), z1]);
const cap0 = (x0, z0, x1, z1) => caps0.push([Math.min(x0, x1), z0, Math.max(x0, x1), z1]);
const site = new THREE.Group(); scene.add(site);
const city = new THREE.Group(); scene.add(city);

/* ---------- extra textures ---------- */
function texPavers(o) {
  const s = 512, c = mkC(s), g = c.getContext('2d'), R = mulberry32(o.seed || 41);
  g.fillStyle = o.joint; g.fillRect(0, 0, s, s);
  const W = s / o.nx, Hh = s / o.ny;
  for (let j = 0; j < o.ny; j++) for (let i = 0; i < o.nx; i++) {
    const off = o.bond && j % 2 ? W / 2 : 0, v = (R() - 0.5) * (o.vary || 18), [r, gg, b] = o.base;
    g.fillStyle = `rgb(${r + v | 0},${gg + v | 0},${b + v | 0})`;
    for (const dx of [0, -s]) g.fillRect(i * W + off + dx + 1.5, j * Hh + 1.5, W - 3, Hh - 3);
  }
  clouds(g, s, R, '0,0,0', 20, 0.02, 0.06, 30, 90);
  const t = toTex(c); t.repeat.set(1 / o.tile, 1 / o.tile); return t;
}
function texFacadeUnits() {
  const s = 512, R = mulberry32(77), lit = [];
  const draw = (mode) => {
    const c = mkC(s), g = c.getContext('2d');
    const gl = s - Math.round(2.55 / 3.2 * s);
    g.fillStyle = mode === 'r' ? '#e6e6e6' : mode === 'e' ? '#000' : '#eeece7'; g.fillRect(0, 0, s, s);
    const panes = [[34, 250], [262, 478]];
    panes.forEach(([a, b], k) => {
      if (mode === 'm') {
        const gr = g.createLinearGradient(0, gl, 0, s); gr.addColorStop(0, '#5d6c78'); gr.addColorStop(0.45, '#33404a'); gr.addColorStop(1, '#232a30');
        g.fillStyle = gr; g.fillRect(a, gl, b - a, s - gl);
        if (R() < 0.6) { g.fillStyle = 'rgba(215,210,200,0.35)'; g.fillRect(k ? b - 60 : a, gl + 6, 60, s - gl - 6); }
      } else if (mode === 'r') { g.fillStyle = '#141414'; g.fillRect(a, gl, b - a, s - gl); }
      else { const on = R() < 0.45; lit.push(on); if (on) { g.fillStyle = R() < 0.5 ? '#ffd9a6' : '#fff0d8'; g.fillRect(a + 4, gl + 4, b - a - 8, s - gl - 8); } }
    });
    if (mode === 'm') {
      g.fillStyle = '#1d1e20';
      for (const [a, b] of panes) { g.fillRect(a - 4, gl - 4, b - a + 8, 6); g.fillRect(a - 4, gl - 4, 6, s - gl + 4); g.fillRect(b - 2, gl - 4, 6, s - gl + 4); }
      g.fillRect(0, s - 4, s, 4);
    }
    return toTex(c, mode === 'm', true);
  };
  return { map: draw('m'), rough: draw('r'), emis: draw('e') };
}
const TF = texFacadeUnits();
const TX = {
  paverGray: texPavers({ base: [176, 168, 156], joint: '#7d766c', nx: 8, ny: 16, bond: true, tile: 1.6, seed: 3 }),
  paverBeige: texPavers({ base: [214, 196, 172], joint: '#a8957c', nx: 4, ny: 6, bond: true, tile: 2.4, seed: 5 }),
  travertine: texPavers({ base: [222, 210, 188], joint: '#bfae92', nx: 4, ny: 2, bond: true, tile: 2.4, vary: 14, seed: 7 }),
  poolTile: texPavers({ base: [120, 196, 214], joint: '#e8f2f4', nx: 32, ny: 32, tile: 0.8, vary: 22, seed: 9 }),
  lobbyG: texPavers({ base: [206, 203, 197], joint: '#9b9892', nx: 2, ny: 2, tile: 2.4, vary: 8, seed: 11 }),
  rubber: texNoise(60)
};
TX.rubber.repeat.set(0.5, 0.5);
const N = {
  paverGray: S({ map: TX.paverGray, roughness: 0.85, bumpMap: TX.paverGray, bumpScale: 0.6 }, { out: true }),
  paverBeige: S({ map: TX.paverBeige, roughness: 0.75 }, { out: true }),
  travertine: S({ map: TX.travertine, roughness: 0.7 }, { out: true }),
  poolTile: P({ map: TX.poolTile, roughness: 0.25, clearcoat: 0.5, side: THREE.BackSide }, { out: true }),
  water: P({ color: 0x3fa6c4, roughness: 0.04, transparent: true, opacity: 0.72, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }, { out: true }),
  rubber: S({ color: 0x5d8a5a, roughness: 1, bumpMap: TX.rubber, bumpScale: 2 }, { out: true }),
  gravel: S({ color: 0xc7c0b2, roughness: 1, bumpMap: TX.rubber, bumpScale: 4 }, { out: true }),
  lawn: S({ color: 0x6f9152, roughness: 1, bumpMap: TX.rubber, bumpScale: 3 }, { out: true }),
  curb: S({ color: 0xc9c6bf, roughness: 0.9 }, { out: true }),
  paint: S({ color: 0xf2f2f0, roughness: 0.7 }, { room: 'pilotis' }),
  paintBlue: S({ color: 0x2c6db3, roughness: 0.7 }, { room: 'pilotis' }),
  soffit: S({ color: 0xebe9e4, roughness: 0.9 }, { room: 'pilotis' }),
  column: S({ color: 0xe2dfd9, roughness: 0.85 }, { room: 'pilotis' }),
  core: S({ color: 0xefede8, roughness: 0.9 }, { room: 'pilotis' }),
  stoneG: P({ map: TX.lobbyG, roughness: 0.22, clearcoat: 0.5 }, { room: 'ground' }),
  wallG: S({ color: 0xefede9, roughness: 0.9 }, { room: 'ground' }),
  woodG: S({ map: T.woodDark, roughness: 0.48 }, { room: 'ground' }),
  steelG: S({ color: 0xcfd2d5, metalness: 0.55, roughness: 0.32 }, { room: 'ground' }),
  facade: S({ map: TF.map, roughnessMap: TF.rough, roughness: 1, metalness: 0.05, emissive: 0xffffff, emissiveMap: TF.emis, emissiveIntensity: 0 }, { out: true }),
  white: S({ color: 0xf1efea, roughness: 0.88 }, { out: true }),
  slabEdge: S({ color: 0xf6f5f2, roughness: 0.8 }, { out: true }),
  dark: S({ color: 0x1f2022, metalness: 0.5, roughness: 0.45 }, { out: true }),
  woodOut: S({ map: T.deck, roughness: 0.7 }, { out: true }),
  fabricOut: S({ color: 0xece6da, roughness: 1 }, { out: true }),
  umbrella: S({ color: 0xf3efe6, roughness: 1, side: THREE.DoubleSide }, { out: true }),
  red: S({ color: 0xc8453a, roughness: 0.6 }, { out: true }), yellow: S({ color: 0xe8b93a, roughness: 0.6 }, { out: true }), blue: S({ color: 0x3a77c8, roughness: 0.6 }, { out: true }),
  tire: S({ color: 0x151515, roughness: 0.9 }, { out: true }),
  carGlass: P({ color: 0x0d1114, roughness: 0.05, metalness: 0.3, clearcoat: 1 }, { out: true }),
  lampHead: B({ color: 0xfff0d6 }, { out: true, city: true }),
  pole: S({ color: 0x3a3c3f, metalness: 0.6, roughness: 0.4 }, { out: true, city: true }),
  roadLine: S({ color: 0xeeeeea, roughness: 0.8 }, { out: true, city: true }),
  leafVoid: S({ color: 0x4e7540, roughness: 0.85, vertexColors: true }, { out: true }),
  palmLeaf: S({ color: 0x5a7d3a, roughness: 0.7, side: THREE.DoubleSide }, { out: true }),
  palmTrunk: S({ color: 0x8a7558, roughness: 1, bumpMap: TX.rubber, bumpScale: 3 }, { out: true })
};
const carPaints = [0xf2f2f0, 0x1b1c1e, 0x8a9096, 0x24344f, 0x6e1d1f, 0xbfc3c6, 0x3b3f44].map(c => P({ color: c, metalness: 0.5, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }, { out: true }));
const fenceBarsMat = S({ color: 0x202224, metalness: 0.5, roughness: 0.5 }, { out: true });

/* ---------- foliage geometry (shared) ---------- */
const leafGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.13 * Math.sin(x * 5 + 1) * Math.cos(y * 4.4) * Math.sin(z * 5.5 + 2) + 0.07 * Math.sin(x * 13 + y * 11) * Math.cos(z * 12 - y * 7) + 0.04 * Math.sin(x * 29 + z * 23);
    const d = 1 + n; p.setXYZ(i, x * d, y * d * 0.9, z * d);
    const sh = 0.55 + 0.45 * (y * 0.5 + 0.5) + n * 1.2; c.push(sh, sh, sh);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
})();
const leafNoise = texNoise(160, 128); leafNoise.repeat.set(6, 6);
const leafInst = S({ color: 0xffffff, roughness: 0.85, vertexColors: true, bumpMap: leafNoise, bumpScale: 4 }, { out: true, city: true });
M.leafOut.vertexColors = true; M.leafOut.bumpMap = leafNoise; M.leafOut.bumpScale = 4; M.leafOut.color.set(0x4a6e3a);
N.leafVoid.bumpMap = leafNoise; N.leafVoid.bumpScale = 4;

/* ---------- helpers ---------- */
function gbox(x0, z0, x1, z1, h, mat, o = {}) {        // ground-floor solid box
  const y0 = o.y0 ?? GY, m = box(x0, y0, z0, x1, y0 + h, z1, mat, { tile: o.tile, parent: o.parent, cast: o.cast });
  if (o.solid !== false) solid0(x0, z0, x1, z1); if (o.cap) cap0(x0, z0, x1, z1); return m;
}
function gfloor(x0, z0, x1, z1, mat, tile, dy = 0, parent = site) { const m = floor(x0, z0, x1, z1, mat, tile, GY + dy); if (parent) parent.add(m); return m; }
function flatShape(outer, holes = []) {
  const sh = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(sh, 24); g.rotateX(-Math.PI / 2); return g;
}
const arc = (cx, cz, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/* =====================================================================
   SITE GEOMETRY — measured from the architect's PDF set (Lotus Residences A, B + C, sheets A-00…A-07, 1:100),
   aligned to the flat model through the structural columns (error ≲ 0.3 m).
   ===================================================================== */
const PN = -4.35, PE = 44.95, PS = 46.3, PW = -20.64, PIX = 0.8, PSZ = 20.8;   // north / east / south / west fence lines, L-step
const PLOT = [[PW, PN], ...arc(PE - 9.3, PN + 9.3, 9.3, -Math.PI / 2, 0, 18), ...arc(PE - 9.7, PS - 9.7, 9.7, 0, Math.PI / 2, 18), [PIX, PS], [PIX, PSZ], [PW, PSZ]];
const POOL = [34.63, 9.98, 39.64, 26.47];                                         // 5.05 × 16.50
const BY = -6.2, RAMP = [26.3, 9.72, 30.2, 31.0], RAMP_IN = 29.3;                // ramp 3.90 wide, NE vehicle gate → Block C basement
const rampY = z => GY + (BY - GY) * Math.min(1, Math.max(0, (z - RAMP[1]) / (RAMP[3] - RAMP[1])));
const GATE_PED = [5.28, 6.72];

N.micro = S({ color: 0xd3cfc8, roughness: 0.88, bumpMap: TX.rubber, bumpScale: 0.4 }, { out: true });       // micro-cement (slab edges, fence walls)
N.soffit2 = S({ color: 0xd9d6d0, roughness: 0.9 }, { out: true });
N.portal = S({ color: 0x2a2c2f, metalness: 0.35, roughness: 0.45 }, { out: true });
N.railCap = S({ color: 0x2b2c2e, metalness: 0.5, roughness: 0.4 }, { out: true });
N.sideWalk = S({ map: texPavers({ base: [198, 196, 190], joint: '#a9a6a0', nx: 4, ny: 4, tile: 3.2, vary: 10, seed: 23 }), roughness: 0.8 }, { out: true });

/* ---------- ground surfaces ---------- */
{
  const g = new THREE.Mesh(flatShape(PLOT, [rect(...POOL), rect(RAMP[0], RAMP[1], RAMP[2], RAMP_IN)]), N.paverGray); g.position.y = GY; g.receiveShadow = true; site.add(g);
  // pedestrian paving (pink on the plan)
  gfloor(GATE_PED[0], PN, GATE_PED[1], 5.04, N.paverBeige, 2.4, 0.012);           // street gate → lobbies
  gfloor(-0.1, 5.04, 13.66, 6.73, N.paverBeige, 2.4, 0.012);                       // band lobby A ↔ lobby B
  gfloor(-0.1, 6.73, 1.52, 8.27, N.paverBeige, 2.4, 0.012); gfloor(12.23, 6.73, 14.05, 8.27, N.paverBeige, 2.4, 0.012);
  gfloor(PW, 7.74, -3.0, 8.46, N.paverBeige, 2.4, 0.012); gfloor(-7.09, 6.79, -3.0, 7.74, N.paverBeige, 2.4, 0.012);    // west entrance
  gfloor(16.85, 7.95, 32.2, 9.72, N.paverBeige, 2.4, 0.012); gfloor(30.9, 7.33, 32.2, 7.95, N.paverBeige, 2.4, 0.012);    // lobby B → pool
  gfloor(21.43, 31.39, PE, 32.86, N.paverBeige, 2.4, 0.012);                       // Block C → east gate
  // pool deck, planting, pool
  gfloor(31.35, 6.2, 42.7, POOL[1], N.travertine, 2.4, 0.014); gfloor(31.35, POOL[3], 42.7, 30.9, N.travertine, 2.4, 0.014);
  gfloor(31.35, POOL[1], POOL[0], POOL[3], N.travertine, 2.4, 0.014); gfloor(POOL[2], POOL[1], 42.7, POOL[3], N.travertine, 2.4, 0.014);
  gfloor(30.55, 9.9, 31.35, 31.39, N.lawn, 3, 0.03); box(30.45, GY, 9.9, 30.55, GY + 0.12, 31.39, N.curb, { parent: site, cast: false });
  gfloor(30.55, 30.9, 34.6, 31.39, N.lawn, 3, 0.03); gfloor(36.7, 30.9, 42.7, 31.39, N.lawn, 3, 0.03); gfloor(34.6, 30.9, 36.7, 31.39, N.travertine, 2.4, 0.014);
  box(POOL[0], GY - 1.4, POOL[1], POOL[2], GY + 0.001, POOL[3], N.poolTile, { tile: 0.8, cast: false, parent: site });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(POOL[2] - POOL[0], POOL[3] - POOL[1]).rotateX(-Math.PI / 2), N.water);
  w.position.set((POOL[0] + POOL[2]) / 2, GY - 0.12, (POOL[1] + POOL[3]) / 2); site.add(w);
  for (const [a, b, c, d] of [[POOL[0] - 0.3, POOL[1] - 0.3, POOL[2] + 0.3, POOL[1]], [POOL[0] - 0.3, POOL[3], POOL[2] + 0.3, POOL[3] + 0.3], [POOL[0] - 0.3, POOL[1], POOL[0], POOL[3]], [POOL[2], POOL[1], POOL[2] + 0.3, POOL[3]]]) box(a, GY, b, c, GY + 0.04, d, N.curb, { parent: site, cast: false });
  for (const dz of [0, 0.55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 8, 24, Math.PI), M.chrome); r.position.set(POOL[0] + 0.05, GY + 0.35, 10.6 + dz); r.rotation.y = Math.PI / 2; site.add(r); }
  solid0(POOL[0], POOL[1], POOL[2], POOL[3]);
  // perimeter green: band along the rounded NE corner, the east fence and the rounded SE corner; lawn of the outdoor area
  const rim = (cx, cz, r0, r1, a0, a1) => { const m = new THREE.Mesh(flatShape([...arc(cx, cz, r1, a0, a1, 18), ...arc(cx, cz, r0, a1, a0, 18)]), N.lawn); m.position.y = GY + 0.025; site.add(m); };
  rim(PE - 9.3, PN + 9.3, 7.2, 9.3, -Math.PI / 2, 0); rim(PE - 9.7, PS - 9.7, 7.6, 9.7, 0, Math.PI / 2);
  gfloor(42.7, PN + 9.3, PE, PS - 9.7, N.lawn, 3, 0.025);
  gfloor(31.0, -1.0, PE - 9.3, 0.3, N.lawn, 3, 0.025);
  gfloor(36.6, 32.86, PE - 2.1, PS - 1.6, N.lawn, 3, 0.022);
  gfloor(31.4, 33.0, 34.4, 38.8, N.gravel, 3, 0.02); box(31.9, GY, 34.0, 33.9, GY + 0.08, 37.8, N.dark, { parent: site, cast: false });   // basement ventilation grille
  gfloor(PW, PN, PW + 1.0, PSZ, N.lawn, 3, 0.02); gfloor(PIX, PSZ, PIX + 1.0, PS, N.lawn, 3, 0.02);
}

/* ---------- boundary: micro-cement wall as in the renders, gates, entrance canopy, mailboxes ---------- */
function wallSeg(x0, z0, x1, z1, h = 1.25) {
  const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.05) return;
  const m = new THREE.Mesh(boxUV(len, h, 0.22, 2), N.micro); m.position.set((x0 + x1) / 2, GY + h / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = m.receiveShadow = true; site.add(m);
  const k = Math.ceil(len / 0.4); for (let i = 0; i < k; i++) { const a = i / k, b = (i + 1) / k; const xa = x0 + (x1 - x0) * a, za = z0 + (z1 - z0) * a, xb = x0 + (x1 - x0) * b, zb = z0 + (z1 - z0) * b; solid0(Math.min(xa, xb) - 0.12, Math.min(za, zb) - 0.12, Math.max(xa, xb) + 0.12, Math.max(za, zb) + 0.12); }
}
function fenceLine(pts, gaps = []) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], horiz = Math.abs(z1 - z0) < 0.01, vert = Math.abs(x1 - x0) < 0.01;
    let segs = [[x0, z0, x1, z1]];
    if (horiz || vert) for (const [ga, gb] of gaps) {
      const nx = []; for (const [a0, b0, a1, b1] of segs) {
        const lo = horiz ? Math.min(a0, a1) : Math.min(b0, b1), hi = horiz ? Math.max(a0, a1) : Math.max(b0, b1);
        if (ga >= hi || gb <= lo) { nx.push([a0, b0, a1, b1]); continue; }
        if (horiz) { if (ga > lo) nx.push([lo, b0, ga, b0]); if (gb < hi) nx.push([gb, b0, hi, b0]); } else { if (ga > lo) nx.push([a0, lo, a0, ga]); if (gb < hi) nx.push([a0, gb, a0, hi]); }
      } segs = nx;
    }
    for (const s of segs) wallSeg(...s);
  }
}
const GATE_NW = [-17.6, -13.6], GATE_NE = [26.3, 30.3], GATE_S1 = [1.5, 5.5], GATE_S2 = [26.6, 30.6];
fenceLine([[PW, PN], [PE - 9.3, PN]], [[...GATE_NW], [GATE_PED[0] - 0.3, GATE_PED[1]], [...GATE_NE]]);
fenceLine(arc(PE - 9.3, PN + 9.3, 9.3, -Math.PI / 2, 0, 12));
fenceLine([[PE, PN + 9.3], [PE, PS - 9.7]], [[31.39, 32.86]]);
fenceLine(arc(PE - 9.7, PS - 9.7, 9.7, 0, Math.PI / 2, 12));
fenceLine([[PE - 9.7, PS], [PIX, PS]].map(p => p).reverse(), [[...GATE_S1], [...GATE_S2]]);
fenceLine([[PIX, PSZ], [PIX, PS]]); fenceLine([[PW, PSZ], [PIX, PSZ]]); fenceLine([[PW, PN], [PW, PSZ]], [[7.74, 8.46]]);
// vehicle gates: dark sliding panels parked open beside each opening
for (const [a, b] of [GATE_NW, GATE_NE]) box(b + 0.15, GY + 0.02, PN - 0.32, b + 0.15 + (b - a), GY + 1.55, PN - 0.26, N.portal, { parent: site });
for (const [a, b] of [GATE_S1, GATE_S2]) box(b + 0.15, GY + 0.02, PS + 0.26, b + 0.15 + (b - a), GY + 1.55, PS + 0.32, N.portal, { parent: site });
// pedestrian entrance: dark canopy portal with LED edge, double gate, mailbox wall (render “entrance”)
{
  const x0 = GATE_PED[0] - 0.3, x1 = GATE_PED[1], z = PN;
  box(x1, GY, z - 0.25, x1 + 0.38, GY + 3.05, z + 0.25, N.portal);
  box(x1 + 0.38 - 2.3, GY + 3.0, z - 1.05, x1 + 0.38, GY + 3.14, z + 1.55, N.portal);   // flat canopy (straight, as in the plans)
  box(x1 + 0.02, GY + 0.25, z - 0.26, x1 + 0.05, GY + 2.95, z - 0.25, M.led, { cast: false });
  box(x0, GY + 2.98, z - 0.3, x1 + 0.38, GY + 3.0, z - 0.27, M.led, { cast: false });
  const leafM = N.portal;
  addDoor({ hx: x0 + 0.02, hz: z, y0: GY, dir: [1, 0], open: [0, 1], w: (x1 - x0) / 2 - 0.02, h: 1.6, t: 0.05, mat: leafM, center: [(x0 + x1) / 2, z], dist: 2.6, handle: M.steel });
  addDoor({ hx: x1 - 0.02, hz: z, y0: GY, dir: [-1, 0], open: [0, 1], w: (x1 - x0) / 2 - 0.02, h: 1.6, t: 0.05, mat: leafM, center: [(x0 + x1) / 2, z], dist: 2.6, handle: M.steel });
  // mailbox wall 7×4 (Block B | Block A)
  const mb = box(x1 + 0.38, GY, z - 0.35, x1 + 3.2, GY + 1.45, z - 0.05, N.portal, { parent: site }); solid0(x1 + 0.38, z - 0.4, x1 + 3.2, z);
  const c = mkC(512, 256), g = c.getContext('2d'); g.fillStyle = '#2a2c2f'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#d9d6cf'; g.font = '600 15px Heebo, sans-serif';
  g.fillText('BLOCK B', 18, 26); g.fillText('BLOCK A', 270, 26);
  const B = ['B 101', 'B 102', 'B 103', 'B 104', 'B 201', 'B 202', 'B 203', 'B 204', 'B 301', 'B 302', 'B 303', 'B 304', 'B 401', 'B 402'], A = B.map(s => s.replace('B', 'A'));
  for (let i = 0; i < 14; i++) { const col = i % 2, row = i >> 1; g.fillStyle = '#d9d6cf'; g.font = '12px Heebo, sans-serif'; g.fillText(B[i], 22 + col * 120, 52 + row * 28); g.fillText(A[i], 274 + col * 120, 52 + row * 28); g.fillStyle = '#121314'; g.fillRect(80 + col * 120, 44 + row * 28, 34, 4); g.fillRect(332 + col * 120, 44 + row * 28, 34, 4); }
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), S({ map: toTex(c, true, false), roughness: 0.5, metalness: 0.2 }, { out: true })); mp.position.set(x1 + 1.79, GY + 0.75, z - 0.355); mp.rotation.y = Math.PI; site.add(mp);
}

/* ---------- streets (north, east, south) ---------- */
{
  const R = (x0, z0, x1, z1, mat, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; site.add(m); return m; };
  const SW = 1.95, RD = 7.5;
  R(-130, PN - SW - RD, 150, PN - SW, M.asphalt, GY - 0.12); R(PE + SW, -40, PE + SW + RD, 150, M.asphalt, GY - 0.12); R(-130, PS + SW, 150, PS + SW + RD, M.asphalt, GY - 0.12);
  R(PE - 9.3, PN - SW, PE + SW, PN + 9.3, M.asphalt, GY - 0.12); R(PE - 9.7, PS - 9.7, PE + SW, PS + SW, M.asphalt, GY - 0.12);
  R(-130, PN - SW, PE - 9.3, PN, N.sideWalk, GY - 0.005); R(PE, PN + 9.3, PE + SW, PS - 9.7, N.sideWalk, GY - 0.005); R(-130, PS, PE - 9.7, PS + SW, N.sideWalk, GY - 0.005);
  R(-130, PN - SW - RD - 2, 150, PN - SW - RD, M.sidewalk, GY - 0.005); R(PE + SW + RD, -40, PE + SW + RD + 2, 150, M.sidewalk, GY - 0.005); R(-130, PS + SW + RD, 150, PS + SW + RD + 2, M.sidewalk, GY - 0.005);
  const ring = (cx, cz, a0) => { const m = new THREE.Mesh(new THREE.RingGeometry(9.3, 9.3 + SW, 32, 1, 0, Math.PI / 2).rotateX(-Math.PI / 2), N.sideWalk); m.geometry.rotateY(-a0); m.position.set(cx, GY - 0.005, cz); site.add(m); };
  ring(PE - 9.3, PN + 9.3, 0); ring(PE - 9.7, PS - 9.7, Math.PI / 2);
  for (const [x0, z0, x1, z1] of [[-130, PN - SW - 0.1, PE - 9.3, PN - SW + 0.06], [PE + SW - 0.06, PN + 9.3, PE + SW + 0.1, PS - 9.7], [-130, PS + SW - 0.06, PE - 9.7, PS + SW + 0.1]]) box(x0, GY - 0.13, z0, x1, GY, z1, N.curb, { parent: site, cast: false });
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.01, 0.15), M.roadLine, 150), m4 = new THREE.Matrix4(); let k = 0;
  for (let x = -120; x < 145; x += 7) { m4.makeTranslation(x, GY - 0.11, PN - SW - RD / 2); dash.setMatrixAt(k++, m4); m4.makeTranslation(x, GY - 0.11, PS + SW + RD / 2); dash.setMatrixAt(k++, m4); }
  for (let z = -35; z < 145 && k < 150; z += 7) { m4.makeRotationY(Math.PI / 2); m4.setPosition(PE + SW + RD / 2, GY - 0.11, z); dash.setMatrixAt(k++, m4); }
  dash.count = k; site.add(dash);
  const lampPos = [];
  for (let x = -40; x <= 30; x += 16) lampPos.push([x, PN - SW + 0.4, 1]);
  for (let z = 10; z <= 32; z += 14) lampPos.push([PE + SW - 0.4, z, 2]);
  for (let x = 4; x <= 30; x += 16) lampPos.push([x, PS + SW - 0.4, 3]);
  for (const [x, z, s] of lampPos) {
    cyl(x, GY + 2.5, z, 0.05, 0.07, 5, N.pole, { seg: 10, parent: site });
    const o = s === 1 ? [0, -0.6] : s === 2 ? [0.6, 0] : [0, 0.6];
    box(x + o[0] - 0.18, GY + 4.88, z + o[1] - 0.08, x + o[0] + 0.18, GY + 4.95, z + o[1] + 0.08, N.lampHead, { parent: site, cast: false });
    box(Math.min(x, x + o[0]) - 0.03, GY + 4.95, Math.min(z, z + o[1]) - 0.03, Math.max(x, x + o[0]) + 0.03, GY + 5.0, Math.max(z, z + o[1]) + 0.03, N.pole, { parent: site });
  }
}

/* ---------- cars, trees ---------- */
function car(x, z, ry, paint, parent = site) {
  const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; parent.add(g);
  rbox(0, 0.6, 0, 4.45, 0.5, 1.82, 0.1, paint, { parent: g });
  rbox(0, 0.34, 0, 4.3, 0.18, 1.7, 0.05, N.tire, { parent: g });
  rbox(-0.25, 1.06, 0, 2.5, 0.48, 1.64, 0.14, N.carGlass, { parent: g });
  rbox(-0.25, 1.31, 0, 2.2, 0.05, 1.56, 0.02, paint, { parent: g });
  for (const s of [-1, 1]) box(-1.55, 0.83, s * 0.8 - 0.02, 1.05, 0.86, s * 0.8 + 0.02, paint, { parent: g, cast: false });
  for (const [a, b] of [[1.38, 0.8], [1.38, -0.8], [-1.38, 0.8], [-1.38, -0.8]]) cyl(a, 0.34, b, 0.34, 0.34, 0.24, N.tire, { rx: Math.PI / 2, seg: 20, parent: g });
  box(2.2, 0.55, -0.75, 2.24, 0.66, -0.45, N.lampHead, { parent: g, cast: false }); box(2.2, 0.55, 0.45, 2.24, 0.66, 0.75, N.lampHead, { parent: g, cast: false });
  return g;
}
function treeRound(x, z, h, r, mat = M.leafOut, parent = site, y0 = GY) {
  cyl(x, y0 + h * 0.35, z, 0.07 * r, 0.11 * r, h * 0.7, M.trunk, { seg: 8, parent });
  const R = mulberry32((x * 97 + z * 13) | 0);
  for (let k = 0; k < 7; k++) { const a = R() * 6.28, rr = k ? r * 0.5 : 0; sph(x + Math.cos(a) * rr, y0 + h * 0.75 + (R() - 0.4) * r * 0.6, z + Math.sin(a) * rr, r * 0.55, r * 0.5, r * 0.55, mat, { geo: leafGeo, parent }); }
}
const frondG = (() => { const g = new THREE.PlaneGeometry(0.5, 2.2, 1, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.1, t = y / 2.2; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.9); p.setY(i, y); p.setZ(i, -0.9 * t * t); } g.computeVertexNormals(); return g; })();
function palm(x, z, h, parent = site, y0 = GY) {
  cyl(x, y0 + h / 2, z, 0.12, 0.18, h, N.palmTrunk, { seg: 10, parent });
  for (let i = 0; i < 11; i++) { const f = new THREE.Mesh(frondG, N.palmLeaf); f.position.set(x, y0 + h, z); f.rotation.set(-0.5 - (i % 3) * 0.25, i * 0.571, 0, 'YXZ'); f.castShadow = true; parent.add(f); }
}

/* =====================================================================
   BUILDING A+B — three volumes (west wing A101/A102, centre A103/A104/B101/B102, east wing B103/B104)
   with rounded micro-cement slab bands, glass balustrades and a roof garden with a light canopy (renders).
   ===================================================================== */
const mirrorPoly = poly => poly.map(([x, z]) => [AX - x, z]).reverse();
const WEST = [[-13.8, -2.35], [-3.2, -1.8], [-3.2, 16.5], [-15.5, 17.2], [-14.65, 8.4], [-13.8, 8.4]];
const CENTRE = [[-0.25, -1.85], [6.2, -1.85], [14.19, -1.0], [14.19, 17.0], [-0.25, 17.0]];
const EAST = mirrorPoly(WEST);
const CORE_A = [[-3.2, 4.4], [-0.25, 4.4], [-0.25, 16.6], [-3.2, 16.6]], CORE_B = mirrorPoly(CORE_A);
const LIGHTWELL = rect(1.1, 6.75, 12.84, 8.2);
function roundedShape(poly, r = 0.55, holes = []) {
  const n = poly.length, sh = new THREE.Shape(), V = poly.map(([x, z]) => new THREE.Vector2(x, -z));
  for (let i = 0; i < n; i++) {
    const p = V[(i + n - 1) % n], c = V[i], q = V[(i + 1) % n];
    const a = c.clone().add(p.clone().sub(c).setLength(Math.min(r, p.distanceTo(c) / 2))), b = c.clone().add(q.clone().sub(c).setLength(Math.min(r, q.distanceTo(c) / 2)));
    if (i === 0) sh.moveTo(a.x, a.y); else sh.lineTo(a.x, a.y);
    sh.quadraticCurveTo(c.x, c.y, b.x, b.y);
  }
  sh.closePath();
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  return sh;
}
function slab(poly, y, mats, o = {}) {
  const t = o.t ?? (y === 0 ? 0.42 : 0.38);
  const g = new THREE.ExtrudeGeometry(roundedShape(poly, o.r ?? 0.55, o.holes || []), { depth: t, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  const m = new THREE.Mesh(g, mats); m.position.y = y - t - 0.01; m.castShadow = m.receiveShadow = true; (o.parent || scene).add(m); return m;
}
const massMats = [N.white, N.white, N.white, N.white, N.facade, N.facade];
const massMatsAll = [N.facade, N.facade, N.white, N.white, N.facade, N.facade];
function massBox(x0, z0, x1, z1, y0, all = false, parent = scene) {
  const h = 2.8, m = new THREE.Mesh(boxUV(x1 - x0, h, z1 - z0, 3.2), all ? massMatsAll : massMats);
  m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function railRun(x0, z0, x1, z1, y0, h = 1.05) {
  const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.05) return;
  const ry = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 0.05), M.glass); g.position.set(cx, y0 + h / 2, cz); g.rotation.y = ry; scene.add(g);
  const c = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.05), N.railCap); c.position.set(cx, y0 + h, cz); c.rotation.y = ry; c.castShadow = true; scene.add(c);
}
const LV = [0, FL, 2 * FL, 3 * FL], ROOF = 4 * FL;
const slabMats = [N.soffit2, N.micro], slabMats0 = [N.soffit, N.micro];
// slabs: first floor (= parking ceiling), floors 2–4, roof
for (const y of [...LV, ROOF]) {
  const mats = y === 0 ? slabMats0 : slabMats;
  slab(WEST, y, mats); slab(EAST, y, mats); slab(y === FL || y === 3 * FL ? mirrorPoly(CENTRE) : CENTRE, y, mats, { holes: [LIGHTWELL] });   // balconies alternate A / B by floor
  if (y === 0) for (const c of [0, 1]) {                 // core slab with the lift shaft open at ground level
    const sx = c ? mx(-0.9) : -2.0, ex = c ? mx(-2.0) : -0.9;
    slab(c ? CORE_B : CORE_A, y, mats, { r: 0.05, holes: [rect(sx, 5.0, ex, 6.6)] });
  } else { slab(CORE_A, y, mats, { r: 0.05, holes: y < 3 * FL ? [rect(-2.0, 5.0, -0.9, 6.6)] : [] }); slab(CORE_B, y, mats, { r: 0.05 }); }
}
// apartments (massing with glazing), floor 1 around A103 and floors 2–4 complete
{
  const W = [-13.6, 0.2, -3.15, 16.3], E = [mx(-3.15), 0.2, mx(-13.6), 16.3];
  const F1 = [W, [-3.15, 9.95, -0.1, 15.3], [-0.1, 8.35, 1.1, 15.3], [1.1, 8.2, 6.97, 15.3], [6.97, 0.0, 14.19, 6.75], [6.97, 8.2, 12.84, 15.3], [12.84, 4.4, mx(-3.15), 15.3], E];
  const FU = [W, [-3.15, 4.4, 1.1, 15.3], [-0.25, 0.0, 6.97, 6.75], [1.1, 8.2, 12.84, 15.3], [6.97, 0.0, 14.19, 6.75], [12.84, 4.4, mx(-3.15), 15.3], E];
  for (const r of F1) { massBox(r[0], r[1], r[2], r[3], 0); cap(r[0], r[1], r[2], r[3]); solid(r[0], r[1], r[2], r[3]); }
  const FU23 = FU.filter((r, i) => i !== 1 && i !== 2).concat([[-3.15, 9.95, -0.1, 15.3], [-0.1, 8.35, 1.1, 15.3]]);   // A203/A303 + their lobby are built for real
  for (const y of LV.slice(1)) for (const r of (y < 3 * FL ? FU23 : FU)) massBox(r[0], r[1], r[2], r[3], y);
  const WR = [[-13.8, 0.2, -13.8, -2.35], [-13.8, -2.35, -3.2, -1.8], [-3.2, -1.8, -3.2, 0.2], [-13.8, 8.4, -14.65, 8.4], [-14.65, 8.4, -15.5, 17.2], [-15.5, 17.2, -3.2, 16.5], [-3.2, 16.5, -3.2, 16.3]];
  const ER = WR.map(([a, b, c, d]) => [mx(a), b, mx(c), d]);
  const CR = [[-0.25, 0, -0.25, -1.85], [-0.25, -1.85, 6.2, -1.85], [6.2, -1.85, 14.19, -1.0], [14.19, -1.0, 14.19, 0], [-0.25, 15.3, -0.25, 17.0], [-0.25, 17.0, 14.19, 17.0], [14.19, 17.0, 14.19, 15.3]];
  for (const y of [...LV, ROOF]) {
    for (const r of [...WR, ...ER]) railRun(r[0], r[1], r[2], r[3], y);
    const flip = y === FL || y === 3 * FL;
    (flip ? CR.map(([a, b, c, d]) => [mx(a), b, mx(c), d]) : CR).forEach((r, i) => { if (!flip && y < 3 * FL && i < 2) return; railRun(r[0], r[1], r[2], r[3], y); });
    if (y < ROOF) { box(6.72, y, -1.85, 7.22, y + 2.78, 0, N.white); box(6.72, y, 15.3, 7.22, y + 2.78, 17.0, N.white); }
  }
  solid(6.72, -1.9, 7.22, -0.15);
  // roof garden: light canopy band following each volume + slim posts (the curved top line in the render)
  const canopy = poly => {
    const outer = roundedShape(poly, 0.9), inner = poly.map(p => p), cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const shrink = inner.map(([x, z]) => [x + (cx - x) * 0.07, z + (cz - z) * 0.07]);
    outer.holes.push(new THREE.Path(roundedShape(shrink, 0.9).getPoints(6).reverse()));
    const g = new THREE.ExtrudeGeometry(outer, { depth: 0.22, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, [N.white, N.micro]); m.position.y = ROOF + 2.75; m.castShadow = true; scene.add(m);
    for (const [x, z] of shrink) cyl(x, ROOF + 1.4, z, 0.06, 0.06, 2.8, N.railCap, { seg: 10 });
  };
  canopy(WEST); canopy(EAST); canopy(CENTRE);
  box(-2.6, ROOF, 5.0, -0.5, ROOF + 2.6, 9.0, N.white); box(mx(-0.5), ROOF, 5.0, mx(-2.6), ROOF + 2.6, 9.0, N.white);   // stair/lift heads
  for (const [x, z] of [[-9, 4], [-6, 12], [3, 3], [10.5, 12], [20, 4], [23, 12]]) { const p = plant(x, z, 1.2, M.potDark); p.position.y = ROOF; }
}

/* =====================================================================
   GROUND FLOOR (pilotis): columns, cores, lobby A, storage, planters, parking
   ===================================================================== */
const COLS = [[-12.64, 0.28, -12.14, 0.53], [-12.64, 8.28, -12.14, 8.53], [-12.64, 15.23, -12.39, 15.73], [-7.09, 0.58, -6.84, 1.08], [-7.09, 8.28, -5.99, 8.53], [-6.24, 15.23, -5.99, 15.73],
  [-3.29, 8.28, -2.79, 8.53], [-3.04, 0.58, -2.79, 1.78], [-3.04, 14.43, -2.79, 14.93], [-0.19, 0.58, 0.06, 1.78], [-0.19, 8.28, 0.06, 8.78], [-0.19, 14.43, 0.06, 14.93],
  [6.76, 0.58, 7.01, 1.78], [6.76, 14.53, 7.01, 15.03], [13.71, 0.58, 13.96, 1.78], [13.71, 8.28, 13.96, 8.78], [13.71, 14.43, 13.96, 14.93], [16.56, 0.58, 16.81, 1.78], [16.56, 8.28, 17.06, 8.53],
  [16.56, 14.43, 16.81, 14.93], [19.76, 8.28, 20.86, 8.53], [19.76, 15.23, 20.01, 15.73], [20.61, 0.58, 20.86, 1.08], [25.91, 0.28, 26.41, 0.53], [25.91, 8.28, 26.41, 8.53], [26.16, 15.23, 26.41, 15.73],
  // Block C
  [6.76, 25.93, 7.26, 26.18], [13.76, 25.93, 14.01, 26.43], [23.51, 25.93, 23.76, 26.43], [31.36, 25.93, 31.86, 26.18], [13.76, 30.88, 14.01, 31.38], [17.81, 30.53, 18.06, 31.38], [23.51, 30.88, 23.76, 31.38],
  [11.16, 32.88, 12.26, 33.13], [15.21, 32.88, 15.46, 33.38], [22.06, 32.88, 22.31, 33.38], [25.86, 32.88, 26.36, 33.13], [31.36, 32.88, 31.86, 33.13],
  [5.66, 40.93, 6.16, 41.18], [11.16, 40.68, 11.41, 41.18], [15.06, 40.93, 15.86, 41.18], [21.66, 40.93, 22.46, 41.18], [26.11, 40.68, 26.36, 41.18], [31.36, 40.93, 31.86, 41.18]];
for (const [a, b, c, d] of COLS) { const cx = (a + c) / 2, cz = (b + d) / 2, w = Math.max(0.3, c - a), dd = Math.max(0.3, d - b); gbox(cx - w / 2, cz - dd / 2, cx + w / 2, cz + dd / 2, 2.78, N.column, { cap: true }); }
// --- core A: storage A101, lift shaft, lobby, stairs
gbox(-2.85, 2.9, -0.25, 4.9, 2.78, N.core, { cap: true });
box(-0.24, GY, 3.6, -0.2, GY + 2.1, 4.4, N.woodG, { parent: site });
gbox(-2.9, 4.9, -2.0, 6.6, 2.78, M.concrete, { cap: true }); gbox(-0.9, 4.9, -0.25, 6.6, 2.78, M.concrete, { cap: true }); gbox(-2.0, 4.9, -0.9, 5.0, 2.78, M.concrete, { cap: true });
gbox(-3.0, 6.6, -1.85, 6.75, 2.78, N.wallG, { cap: true }); gbox(-1.05, 6.6, -0.1, 6.75, 2.78, N.wallG, { cap: true });
box(-1.85, GY + 2.1, 6.6, -1.05, -0.43, 6.75, N.wallG);
frame(-1.85, 6.6, -1.05, 6.75, 2.1, N.steelG); for (const o of scene.children.slice(-3)) o.position.y += GY;
const landing0 = { L: box(-1.85, GY, 6.77, -1.45, GY + 2.08, 6.81, N.steelG), R: box(-1.45, GY, 6.77, -1.05, GY + 2.08, 6.81, N.steelG), k: 0 };
box(-0.85, GY + 1.05, 6.81, -0.78, GY + 1.2, 6.825, M.lift, { cast: false });
for (const [x0, x1] of [[-3.0, -2.85], [-0.25, -0.1]]) { gbox(x0, 6.75, x1, 7.2, 2.78, N.wallG, { cap: true }); gbox(x0, 8.3, x1, 11.4, 2.78, N.wallG, { cap: true }); box(x0, GY + 2.3, 7.2, x1, -0.43, 8.3, N.wallG); }
const glassDoors = [];
for (const x of [-2.925, -0.175]) {
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.28), M.glass), b = a.clone();
  a.rotation.y = b.rotation.y = Math.PI / 2; a.position.set(x, GY + 1.15, 7.475); b.position.set(x, GY + 1.15, 8.025); scene.add(a, b);
  box(x - 0.02, GY, 7.2, x + 0.02, GY + 2.3, 7.24, M.alu); box(x - 0.02, GY, 8.26, x + 0.02, GY + 2.3, 8.3, M.alu);
  glassDoors.push({ a, b, x, k: 0 });
}
gbox(-3.0, 11.4, -0.1, 11.55, 2.78, N.wallG, { cap: true });
box(-2.3, GY, 11.38, -1.3, GY + 2.1, 11.4, N.woodG);
gbox(-3.0, 11.55, -0.1, 16.0, 2.78, N.core, { cap: true });
floor(-2.85, 6.75, -0.25, 11.4, N.stoneG, 2.4, GY + 0.015);
ceil(-2.85, 6.75, -0.25, 11.4, N.wallG, -0.44);
downlights([[-2.1, 7.6], [-1.0, 7.6], [-2.1, 9.0], [-1.0, 9.0], [-2.1, 10.5], [-1.0, 10.5]], -0.44);
box(-2.85, GY, 8.6, -2.82, GY + 2.6, 10.9, N.woodG, { cast: false });
rbox(-2.6, GY + 0.45, 9.75, 0.42, 0.06, 1.3, 0.01, N.woodG); solid0(-2.85, 9.0, -2.35, 10.5);
{ const p = plant(-0.55, 10.9, 1.2, M.potDark); p.position.y = GY; solid0(-0.75, 10.7, -0.25, 11.2); }
textPlate('LOBBY A', 0.7, 0.16, -0.098, GY + 2.5, 7.75, Math.PI / 2, '#16181a', '#e8dcc2');
textPlate('מעלית', 0.36, 0.11, -1.45, GY + 2.3, 6.752, 0);
// core B (mirrored, closed)
gbox(mx(-0.25), 2.9, mx(-3.0), 16.0, 2.78, N.core, { cap: true });
{ const d = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.28), M.glass); d.rotation.y = Math.PI / 2; d.position.set(mx(-0.25) - 0.01, GY + 1.15, 7.75); scene.add(d); }
textPlate('LOBBY B', 0.7, 0.16, mx(-0.25) - 0.012, GY + 2.5, 7.75, -Math.PI / 2, '#16181a', '#e8dcc2');
// planters under the garden voids (the trees grow up through the void past the first floor)
for (const [x0, x1] of [[-2.78, -0.21], [mx(-0.21), mx(-2.78)]]) {
  gbox(x0, 0.03, x1, 2.52, 0.45, N.micro, { cap: true }); box(x0 + 0.08, GY + 0.44, 0.11, x1 - 0.08, GY + 0.46, 2.44, M.soil, { cast: false });
  const cx = (x0 + x1) / 2; cyl(cx, GY + 3.2, 1.3, 0.13, 0.2, 6.4, M.trunk, { seg: 10 });
  const R = mulberry32((cx * 100) | 0);
  for (let k = 0; k < 16; k++) { const a = R() * 6.28, rr = 0.2 + R() * 0.55; sph(cx + Math.cos(a) * rr, 3.6 + R() * 3.0, 1.0 + Math.sin(a) * rr * 2.2, 0.62, 0.55, 0.62, N.leafVoid, { geo: leafGeo }); }
}
// light-well planter (open to the sky through every floor) with palms
gbox(1.57, 6.81, 12.19, 8.25, 0.35, N.micro, { cap: true }); box(1.65, GY + 0.34, 6.89, 12.11, GY + 0.36, 8.17, M.soil, { cast: false });
for (const x of [2.6, 4.6, 6.6, 8.6, 10.6]) palm(x + 0.3, 7.55, 5.2 + (x % 3) * 0.6, scene, GY + 0.35);
{ const b2 = mulberry32(3), bush = new THREE.InstancedMesh(leafGeo, leafInst, 26), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < 26; i++) { const r = 0.25 + b2() * 0.25; m4.compose(new THREE.Vector3(1.9 + b2() * 10.0, GY + 0.36 + r * 0.6, 7.05 + b2() * 1.0), q, new THREE.Vector3(r, r * 0.8, r)); bush.setMatrixAt(i, m4); c.setHSL(0.25 + b2() * 0.05, 0.42, 0.18 + b2() * 0.1); bush.setColorAt(i, c); }
  bush.castShadow = true; scene.add(bush); }
textPlate('LOTUS RESIDENCES · A · B', 2.6, 0.22, 6.9, GY + 0.62, 6.805, Math.PI, '#1c1d1f', '#e8dcc2');
function storeRow(x0, z0, x1, z1, n, doorFace) {
  gbox(x0, z0, x1, z1, 2.78, N.core, { cap: true });
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.25, b = a + 0.8; if (doorFace === 's') box(a, GY, z1, b, GY + 2.05, z1 + 0.02, N.woodG); else box(a, GY, z0 - 0.02, b, GY + 2.05, z0, N.woodG); }
}
// storage rooms (ground plan): labelled doors; storage A103 is fully built inside
function namePlate(txt, x, y, z, ry, accent = false) { textPlate(txt, 0.42, 0.13, x, y, z, ry, accent ? '#1f5f52' : '#1c1d1f', accent ? '#ffffff' : '#e8dcc2'); }
function storeRoom(x0, z0, x1, z1, name, face, o = {}) {      // closed room: wall block, door leaf + name plate on `face`
  gbox(x0, z0, x1, z1, 2.78, N.core, { cap: true });
  const along = face === 's' || face === 'n', a0 = along ? x0 : z0, a1 = along ? x1 : z1, w = Math.min(0.8, a1 - a0 - 0.3);
  const da = o.door ?? a1 - 0.12 - w, db = da + w;
  const t = 0.025, at = face === 's' ? z1 : face === 'n' ? z0 : face === 'e' ? x1 : x0, sg = face === 's' || face === 'e' ? 1 : -1;
  if (along) { box(da, GY, Math.min(at, at + sg * t), db, GY + 2.05, Math.max(at, at + sg * t), N.woodG); box(db - 0.12, GY + 1.0, Math.min(at, at + sg * 0.06), db - 0.08, GY + 1.03, Math.max(at, at + sg * 0.06), N.steelG); }
  else { box(Math.min(at, at + sg * t), GY, da, Math.max(at, at + sg * t), GY + 2.05, db, N.woodG); box(Math.min(at, at + sg * 0.06), GY + 1.0, db - 0.12, Math.max(at, at + sg * 0.06), GY + 1.03, db - 0.08, N.steelG); }
  if (name) {
    const ry = face === 's' ? 0 : face === 'n' ? Math.PI : face === 'e' ? Math.PI / 2 : -Math.PI / 2, c = (da + db) / 2, off = at + sg * 0.032;
    if (along) namePlate('ΑΠΟΘ. ' + name, c, GY + 1.62, off, ry); else namePlate('ΑΠΟΘ. ' + name, off, GY + 1.62, c, ry);
  }
}
// west of lobby A: A202 · A201 · A104 (doors south, onto the entrance path), A101 behind the lift
[['A202', -7.09, -5.64], ['A201', -5.64, -4.37], ['A104', -4.37, -3.04]].forEach(([n, a, b]) => storeRoom(a, 4.83, b, 6.78, n, 's'));
storeRoom(-2.95, 3.23, 0.0, 4.2, 'A101', 'n');
// south cluster A102/A302 | corridor | A301/A304
gbox(-7.45, 8.3, -3.04, 8.53, 2.78, N.core, { cap: true });
storeRoom(-7.45, 8.53, -5.5, 9.68, 'A102', 'e'); storeRoom(-7.45, 9.68, -5.5, 10.93, 'A302', 'e');
storeRoom(-4.7, 8.53, -3.04, 9.68, 'A301', 'w'); storeRoom(-4.7, 9.68, -3.04, 10.93, 'A304', 'w');
// B side (mirror)
[[-7.09, -5.64], [-5.64, -4.37], [-4.37, -3.04]].forEach(([a, b]) => storeRoom(mx(b), 4.83, mx(a), 6.78, '', 's'));
gbox(mx(-3.04), 8.3, mx(-7.45), 8.53, 2.78, N.core, { cap: true });
storeRoom(mx(-5.5), 8.53, mx(-7.45), 9.68, '', 'w'); storeRoom(mx(-5.5), 9.68, mx(-7.45), 10.93, '', 'w');
storeRoom(mx(-3.04), 8.53, mx(-4.7), 9.68, '', 'e'); storeRoom(mx(-3.04), 9.68, mx(-4.7), 10.93, '', 'e');
// storage row under the light well (plan: B203 B301 A401 B101 B102 A103 B303 B204, 1.30–1.35 × 1.75, doors south)
const SROW = [1.09, 2.61, 4.02, 5.34, 6.79, 8.17, 9.61, 11.02, 12.43], SNAMES = ['B203', 'B301', 'A401', 'B101', 'B102', 'A103', 'B303', 'B204'];
gbox(1.09, 8.2, 12.43, 8.32, 2.78, N.core, { cap: true });                          // back wall (duct / riser behind)
SNAMES.forEach((n, i) => { if (n !== 'A103') storeRoom(SROW[i] + (i ? 0.05 : 0), 8.32, SROW[i + 1] - 0.05, 10.2, n, 's'); });
const ST = {
  wall: S({ color: 0xeeece8, roughness: 0.9 }, { room: 'ground' }),
  floor: P({ map: TX.lobbyG, roughness: 0.4, clearcoat: 0.2 }, { room: 'ground' }),
  rack: S({ color: 0x2a2c2f, metalness: 0.6, roughness: 0.4 }, { room: 'ground' }),
  shelf: S({ color: 0xd9d4cb, roughness: 0.6 }, { room: 'ground' }),
  boxK: S({ color: 0xb48a5c, roughness: 0.95 }, { room: 'ground' }),
  boxW: S({ color: 0xe9e6e0, roughness: 0.5 }, { room: 'ground' }),
  boxG: S({ color: 0x5f6a70, roughness: 0.45 }, { room: 'ground' }),
  case: P({ color: 0x1e2a36, roughness: 0.35, clearcoat: 0.6 }, { room: 'ground' })
};
{ // ΑΠΟΘ. A103 — x 8.22…9.56, z 8.32…10.1 (1.30 × 1.75 clear), door 0.80 in the south wall, opens inward
  const X0 = 8.17, X1 = 9.61, Z0 = 8.32, Z1 = 10.2, h = 2.78;
  gbox(X0, Z0, X0 + 0.06, Z1, h, ST.wall, { cap: true }); gbox(X1 - 0.06, Z0, X1, Z1, h, ST.wall, { cap: true });
  gbox(X0, Z1 - 0.1, 8.62, Z1, h, ST.wall, { cap: true }); gbox(9.48, Z1 - 0.1, X1, Z1, h, ST.wall, { cap: true });
  box(8.62, GY + 2.1, Z1 - 0.1, 9.48, GY + h, Z1, ST.wall);
  box(X0, GY + 2.5, Z0, X1, GY + 2.52, Z1 - 0.1, ST.wall);                              // ceiling
  gfloor(X0 + 0.06, Z0, X1 - 0.06, Z1 - 0.1, ST.floor, 1.2, 0.012, null);
  box(8.55, GY + 2.47, 9.0, 9.25, GY + 2.5, 9.25, M.led, { cast: false });
  addDoor({ hx: 9.47, hz: Z1 - 0.05, y0: GY, dir: [-1, 0], open: [0, -1], w: 0.84, h: 2.08, t: 0.045, mat: N.woodG, center: [9.05, Z1 + 0.2], dist: 1.6 });
  namePlate('ΑΠΟΘ. A103', 9.05, GY + 2.25, Z1 + 0.006, 0, true);
  // metal shelving on the west and north walls
  const rack = (x0, z0, x1, z1) => { for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) box(a - 0.02, GY, b - 0.02, a + 0.02, GY + 2.1, b + 0.02, ST.rack); for (const y of [0.15, 0.6, 1.05, 1.5, 1.95]) box(x0, GY + y, z0, x1, GY + y + 0.025, z1, ST.shelf); };
  rack(8.25, 8.36, 8.7, 10.0); rack(8.72, 8.36, 9.52, 8.78);
  const bx = (x, y, z, w, hh, d, m) => box(x - w / 2, GY + y, z - d / 2, x + w / 2, GY + y + hh, z + d / 2, m);
  bx(8.47, 0.175, 8.7, 0.38, 0.3, 0.42, ST.boxK); bx(8.47, 0.175, 9.25, 0.38, 0.26, 0.5, ST.boxW); bx(8.47, 0.625, 8.9, 0.38, 0.32, 0.55, ST.boxG);
  bx(8.47, 0.625, 9.6, 0.38, 0.28, 0.4, ST.boxK); bx(8.47, 1.075, 9.0, 0.36, 0.3, 0.7, ST.boxW); bx(8.47, 1.525, 8.75, 0.36, 0.22, 0.4, ST.boxK);
  bx(8.95, 0.175, 8.57, 0.38, 0.3, 0.38, ST.boxG); bx(9.3, 0.625, 8.57, 0.36, 0.26, 0.38, ST.boxK); bx(9.0, 1.075, 8.57, 0.4, 0.2, 0.38, ST.boxW);
  rbox(9.12, GY + 1.68, 8.57, 0.42, 0.26, 0.3, 0.05, ST.case);
  solid0(8.22, 8.36, 8.72, 10.02); solid0(8.72, 8.36, 9.54, 8.8);
  // two folding guest beds (80 × 190) folded and standing — taken up to the flat at bedtime
  const alu = S({ color: 0x2b2d30, metalness: 0.6, roughness: 0.4 }, { room: 'ground' }), mat = S({ color: 0xd9a58a, roughness: 1 }, { room: 'ground' }), cover = S({ color: 0xeeeae2, roughness: 0.9 }, { room: 'ground' });
  into(dayG, () => {
    for (const z0 of [8.84, 9.2]) {
      box(8.76, GY + 0.08, z0 + 0.04, 9.52, GY + 1.02, z0 + 0.3, mat);
      box(8.78, GY + 0.1, z0 + 0.03, 9.5, GY + 1.0, z0 + 0.04, cover, { cast: false });
      for (const x of [8.75, 9.51]) box(x - 0.015, GY + 0.06, z0 + 0.02, x + 0.015, GY + 1.05, z0 + 0.32, alu);
      box(8.75, GY + 1.03, z0 + 0.02, 9.52, GY + 1.06, z0 + 0.32, alu);
      for (const x of [8.82, 9.44]) cyl(x, GY + 0.04, z0 + 0.17, 0.04, 0.04, 0.03, alu, { rx: Math.PI / 2, seg: 14 });
    }
  });
  solD(solids0, [8.72, 8.8, 9.54, 9.54]);
}
gbox(6.1, 11.3, 8.4, 16.2, 2.78, N.core, { cap: true });
// linear LED lights in the parking ceiling (render)
{
  const L = []; for (const z of [2.6, 12.8]) for (const x of [-10, -5, 2.5, 10.5, 19, 24]) L.push([x, z]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.03, 0.06), M.led, L.length), m4 = new THREE.Matrix4();
  L.forEach(([x, z], i) => { m4.makeTranslation(x, -0.45, z); im.setMatrixAt(i, m4); }); scene.add(im);
}
// parking bays + parked cars — bays measured from the ground-floor plan; names painted on the floor
const lines = [];
const bays = (x0, x1, z0, z1, n, alongX = true) => {
  if (alongX) { const w = (x1 - x0) / n; for (let i = 0; i <= n; i++) lines.push([x0 + i * w, z0, x0 + i * w, z1]); return Array.from({ length: n }, (_, i) => [x0 + (i + 0.5) * w, (z0 + z1) / 2, Math.PI / 2]); }
  const w = (z1 - z0) / n; for (let i = 0; i <= n; i++) lines.push([x0, z0 + i * w, x1, z0 + i * w]); return Array.from({ length: n }, (_, i) => [(x0 + x1) / 2, z0 + (i + 0.5) * w, 0]);
};
const bayTexts = [];
function bayText(txt, x, z, ry, accent = false) {
  const c = mkC(512, 192), g = c.getContext('2d'); g.fillStyle = accent ? '#ffffff' : '#f2f2f0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 112px Heebo, Arial, sans-serif'; g.fillText(txt, 256, 100);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56).rotateX(-Math.PI / 2), S({ map: toTex(c, true, false), transparent: true, roughness: 0.7, depthWrite: false }, { room: 'pilotis' }));
  m.position.set(x, GY + 0.018, z); m.rotation.y = ry; site.add(m); bayTexts.push(m); return m;
}
const spots = [], carAt = [];
const addBays = (list, names, cars, mir = false) => list.forEach((s, i) => { spots.push(s); if (cars[i]) carAt.push(s); if (names && names[i]) bayText(names[i], s[0], s[1] - (s[2] ? 1.7 : 0), s[2] ? Math.PI : -Math.PI / 2, names[i] === 'P A103'); });
// block A — west pilotis (mirrored for block B where the ramp allows)
const WB = [
  [[-12.45, -7.4, 0.6, 7.6, 3, false], ['P A301', 'P A102', 'P A202'], [1, 0, 1]],
  [[-12.45, -7.4, 8.5, 10.95, 1, false], ['P A302'], [1]],
  [[-6.4, -3.9, 0.0, 4.7, 1, true], ['P A201'], [1]],
  [[-12.45, -6.35, 11.0, 16.6, 2, true], ['P A401', 'P A401'], [1, 0]],
  [[-6.0, -3.3, 11.0, 16.6, 1, true], ['P A303'], [1]]
];
for (const [b, n, c] of WB) addBays(bays(...b), n, c);
for (const [b, n, c] of WB) { const [x0, x1, ...r] = b; addBays(bays(Math.max(mx(x1), 0), Math.min(mx(x0), 26.2), ...r), null, c.map((v, i) => (v + i + 1) % 2)); }
addBays(bays(-15.43, -12.66, 11.0, 16.6, 1, true), ['P A103'], [0]);                       // ★ P A103
addBays(bays(-20.53, -18.2, -2.37, 2.43, 1, true), ['P A104'], [1]);
addBays(bays(-20.53, -18.2, 8.5, 13.9, 1, true), ['P A204'], [1]);
addBays(bays(-20.53, -18.2, 14.6, 19.4, 1, true), ['P extra'], [0]);
addBays([...bays(0.2, 5.1, 1.9, 5.0, 2), ...bays(7.1, 9.6, 1.9, 5.0, 1), ...bays(11.1, 13.6, 1.9, 5.0, 1)], null, [1, 0, 1, 0]);
addBays([...bays(0.2, 6.0, 11.35, 16.3, 2), ...bays(8.5, 13.6, 11.35, 16.3, 2)], null, [1, 0, 0, 1]);
addBays(bays(5.6, 26.5, 21.1, 25.7, 8), null, [1, 0, 1, 1, 0, 1, 0, 1]);
addBays([...bays(6.0, 11.0, 27.0, 32.0, 2, false), ...bays(6.0, 11.0, 34.5, 39.5, 2, false), ...bays(24.0, 29.0, 34.0, 39.0, 2, false), ...bays(31.5, 36.0, PN + 0.2, -0.5, 1)], null, [1, 0, 1, 1, 0, 1, 1]);
{
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.004, 1), N.paint, lines.length), m4 = new THREE.Matrix4();
  lines.forEach(([x0, z0, x1, z1], i) => { m4.makeScale(Math.max(0.1, Math.abs(x1 - x0)), 1, Math.max(0.1, Math.abs(z1 - z0))); m4.setPosition((x0 + x1) / 2, GY + 0.014, (z0 + z1) / 2); im.setMatrixAt(i, m4); });
  site.add(im);
  gfloor(9.6, 1.9, 11.1, 5.0, N.paint, 1, 0.013); gfloor(7.7, 3.0, 9.0, 4.3, N.paintBlue, 1, 0.016); gfloor(11.7, 3.0, 13.0, 4.3, N.paintBlue, 1, 0.016);
}
{ // ★ my bay: tinted surface, bold outline, wheel stop and a sign on a post at the head of the bay
  const X0 = -15.43, X1 = -12.66, Z0 = 11.0, Z1 = 16.6, myM = S({ color: 0x2f8f7a, roughness: 0.75, transparent: true, opacity: 0.42, depthWrite: false }, { room: 'pilotis' });
  gfloor(X0 + 0.08, Z0 + 0.08, X1 - 0.08, Z1 - 0.08, myM, 1, 0.011);
  const acc = S({ color: 0x3fb89c, roughness: 0.6 }, { room: 'pilotis' });
  for (const [a, b, c, d] of [[X0, Z0, X1, Z0 + 0.12], [X0, Z1 - 0.12, X1, Z1], [X0, Z0, X0 + 0.12, Z1], [X1 - 0.12, Z0, X1, Z1]]) box(a, GY, b, c, GY + 0.02, d, acc, { parent: site, cast: false });
  rbox((X0 + X1) / 2, GY + 0.06, Z1 - 0.55, 1.6, 0.12, 0.16, 0.04, N.dark, { parent: site });
  cyl(X0 + 0.25, GY + 1.0, Z1 - 0.2, 0.035, 0.035, 2.0, N.pole, { seg: 10, parent: site }); solid0(X0 + 0.18, Z1 - 0.27, X0 + 0.32, Z1 - 0.13);
  textPlate('P A103', 0.62, 0.3, X0 + 0.25, GY + 1.72, Z1 - 0.22, Math.PI, '#1f5f52', '#ffffff');
  textPlate('החניה שלי', 0.62, 0.18, X0 + 0.25, GY + 1.45, Z1 - 0.22, Math.PI, '#f2f2f0', '#1f5f52');
}
{
  const R = mulberry32(8);
  for (const s of carAt) { car(s[0], s[1], s[2] + (R() - 0.5) * 0.04, carPaints[(R() * carPaints.length) | 0]); if (s[2]) solid0(s[0] - 0.95, s[1] - 2.3, s[0] + 0.95, s[1] + 2.3); else solid0(s[0] - 2.3, s[1] - 0.95, s[0] + 2.3, s[1] + 0.95); }
  for (const x of [-30, -18, 14, 22]) car(x, PN - 2.6, 0, carPaints[(R() * carPaints.length) | 0], city);
}
downlights([[6.0, -1.0], [6.0, 1.5], [6.0, 4.0], [3.0, 5.9], [10.6, 5.9], [0.4, 7.5]], -0.44);

/* =====================================================================
   POOL AREA (pool plan), SERVICE BUILDING, REFUSE ROOM, OUTDOOR / PLAY AREA
   ===================================================================== */
function lounger(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; site.add(g);
  box(-0.95, 0.22, -0.33, 0.95, 0.3, 0.33, N.white, { parent: g });
  rbox(-0.05, 0.36, 0, 1.75, 0.08, 0.6, 0.03, N.fabricOut, { parent: g });
  rbox(-0.8, 0.55, 0, 0.55, 0.06, 0.6, 0.03, N.fabricOut, { parent: g, rz: 0.75 });
  for (const [a, b] of [[-0.85, -0.28], [-0.85, 0.28], [0.85, -0.28], [0.85, 0.28]]) box(a - 0.03, 0, b - 0.03, a + 0.03, 0.22, b + 0.03, N.white, { parent: g });
}
for (const [z1, z2] of [[11.94, 13.4], [14.6, 16.06], [17.7, 19.15], [20.1, 21.45], [23.06, 24.3]]) {
  lounger(32.58, z1, 0); lounger(32.58, z2, 0); solid0(31.55, z1 - 0.34, 33.6, z2 + 0.34);
  const zu = (z1 + z2) / 2; cyl(31.9, GY + 1.2, zu, 0.025, 0.025, 2.4, N.dark, { seg: 8, parent: site });
  const u = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.42, 8, 1, true), N.umbrella); u.position.set(31.9, GY + 2.3, zu); u.castShadow = true; site.add(u);
}
for (const z of [14.4, 16.3, 19.0, 21.8]) { lounger(41.6, z, -1.0); solid0(40.9, z - 0.9, 42.3, z + 0.9); }
{ // south lounge
  const sofa = (x, z, w, ry) => { const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; site.add(g); rbox(0, 0.22, 0, w, 0.44, 0.82, 0.05, N.dark, { parent: g }); rbox(0, 0.5, 0.05, w - 0.1, 0.14, 0.72, 0.05, N.fabricOut, { parent: g }); rbox(0, 0.72, 0.35, w, 0.45, 0.14, 0.05, N.fabricOut, { parent: g }); };
  const chair = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; site.add(g); rbox(0, 0.22, 0, 0.75, 0.44, 0.75, 0.08, N.dark, { parent: g }); rbox(0, 0.5, 0.04, 0.62, 0.13, 0.62, 0.06, N.fabricOut, { parent: g }); rbox(0, 0.66, 0.31, 0.75, 0.34, 0.14, 0.06, N.fabricOut, { parent: g }); };
  sofa(32.0, 28.15, 2.1, Math.PI / 2); sofa(33.2, 30.0, 1.6, Math.PI); chair(37.4, 28.5, -Math.PI / 2); chair(37.3, 29.6, -Math.PI / 2);
  box(38.2, GY, 27.8, 39.3, GY + 0.38, 29.4, M.deck, { parent: site }); sofa(39.8, 30.0, 2.2, Math.PI); chair(41.4, 27.6, Math.PI / 2); chair(41.4, 28.8, Math.PI / 2);
  solid0(31.5, 27.0, 32.5, 29.3); solid0(32.3, 29.5, 34.1, 30.5); solid0(36.9, 28.0, 39.4, 30.1); solid0(38.6, 29.5, 41.0, 30.5); solid0(40.9, 27.1, 41.9, 29.3);
}
treeRound(32.2, 9.0, 3.2, 1.2); treeRound(32.6, 25.4, 3.4, 1.3); treeRound(41.4, 25.7, 3.4, 1.3); treeRound(41.5, 11.6, 2.6, 1.0);
for (const [x, z] of [[32.2, 9.0], [32.6, 25.4], [41.4, 25.7], [41.5, 11.6]]) solid0(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
// ===== SERVICE BUILDING (pool plan): showers + WCs + vanity | sauna | gym; outdoor showers, BBQ; dining tables to the east =====
const SV = {
  wall: S({ color: 0xefede9, roughness: 0.9 }, { room: 'service' }),
  tile: P({ map: T.onyxGray, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.08 }, { room: 'service' }),
  floor: P({ map: TX.lobbyG, roughness: 0.32, clearcoat: 0.3 }, { room: 'service' }),
  wet: P({ color: 0x8e8c88, roughness: 0.5, bumpMap: TX.rubber, bumpScale: 0.4 }, { room: 'service' }),
  ceil: S({ color: 0xf7f7f5, roughness: 0.95 }, { room: 'service' }),
  rubber: S({ color: 0x2b2d30, roughness: 1, bumpMap: TX.rubber, bumpScale: 1.4 }, { room: 'service' }),
  sauna: S({ map: texWood({ base: [204, 162, 114], lines: 60, grain: 0.07, rows: 10, planks: true, vary: 14, seed: 21 }), roughness: 0.62 }, { room: 'service' }),
  saunaD: S({ map: T.woodDark, roughness: 0.55 }, { room: 'service' }),
  ceramic: P({ color: 0xfbfbfa, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }, { room: 'service' }),
  chrome: S({ color: 0xe2e4e6, metalness: 1, roughness: 0.08 }, { room: 'service' }),
  mirror: S({ color: 0xdfe5e8, metalness: 0.65, roughness: 0.07 }, { room: "service" }),
  black: S({ color: 0x1b1c1e, metalness: 0.55, roughness: 0.35 }, { room: 'service' }),
  steel: S({ color: 0xb9bdc1, metalness: 1, roughness: 0.3 }, { room: 'service' }),
  pad: S({ color: 0x232427, roughness: 0.65 }, { room: 'service' }),
  stone: P({ map: T.calacatta, roughness: 0.15, clearcoat: 0.8 }, { room: 'service' }),
  door: S({ color: 0xe4e1db, roughness: 0.5 }, { room: 'service' }),
  stones: S({ color: 0x55524e, roughness: 1, bumpMap: TX.rubber, bumpScale: 3 }, { room: 'service' }),
  screen: P({ color: 0x0a0c0e, roughness: 0.05, clearcoat: 1 }, { room: 'service' }),
  bronze: P({ color: 0xb08860, roughness: 0.04, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }, { room: 'service' }),
  plate: S({ color: 0x111214, metalness: 0.4, roughness: 0.5 }, { room: 'service' }),
  mat: S({ color: 0x3f6b62, roughness: 0.9 }, { room: 'service' })
};
const OUTS = { tile: P({ map: T.onyxGray, color: 0x8d8880, roughness: 0.2, clearcoat: 0.5 }, { out: true }), chrome: S({ color: 0xdfe1e3, metalness: 1, roughness: 0.1 }, { out: true }) };
// wall along its long axis with openings [a, b, top, sill=0]; collisions + top-view caps
function gwall(x0, z0, x1, z1, mat, holes = [], h = 3.0, tile) {
  const ax = x1 - x0 >= z1 - z0, A1 = ax ? x1 : z1;
  const seg = (a, b, y0, y1, sol) => { if (b - a < 1e-3 || y1 - y0 < 1e-3) return; const r = ax ? [a, z0, b, z1] : [x0, a, x1, b]; box(r[0], GY + y0, r[1], r[2], GY + y1, r[3], mat, { tile }); if (sol) { solid0(...r); cap0(...r); } };
  let cur = ax ? x0 : z0;
  for (const [a, b, top = 2.1, sill = 0] of holes.slice().sort((p, q) => p[0] - q[0])) { seg(cur, a, 0, h, true); seg(a, b, top, h, false); seg(a, b, 0, sill, sill > 0.3); cur = b; }
  seg(cur, A1, 0, h, true);
}
const line = (x0, z0, x1, z1, y0, y1, m) => box(x0, GY + y0, z0, x1, GY + y1, z1, m, { tile: 1.2, cast: false });   // thin lining
{
  const HC = 2.75;                                                                       // interior ceiling
  // ---- shell
  gwall(30.9, 0.29, 36.13, 0.47, SV.wall);                                               // north (WC block + sauna)
  gwall(36.13, 0.29, 39.66, 0.47, SV.wall, [[36.6, 39.2, 2.65, 1.95]]);                  // gym north, clerestory strip
  glazeX(36.6, 39.2, 0.38, GY + 1.95, GY + 2.65, 4);
  gwall(30.9, 0.47, 31.1, 5.95, SV.wall);                                                 // west
  gwall(31.1, 4.95, 34.45, 5.05, SV.wall);                                                // south (vanity / outdoor showers)
  gwall(34.3, 3.35, 34.45, 5.05, SV.wall, [[3.45, 4.35]]);                               // WC block entrance from the passage
  gwall(34.15, 0.47, 34.3, 3.35, SV.wall);                                               // sauna west
  gwall(34.3, 3.24, 35.95, 3.35, SV.wall);                                               // sauna south
  gwall(35.95, 0.47, 36.13, 4.85, SV.wall, [[2.48, 3.18], [3.55, 4.5]]);                 // sauna east / gym west: sauna door, gym door
  gwall(36.13, 4.85, 39.66, 5.0, SV.wall);                                               // gym south (BBQ counter outside)
  solid0(39.48, 0.47, 39.66, 4.85); box(39.48, GY, 0.29, 39.66, GY + 0.08, 5.0, SV.black);
  glazeZ(0.47, 4.85, 39.57, GY + 0.08, GY + 2.72, 4);                                     // gym: full-height glass to the pool deck
  box(39.48, GY + 2.72, 0.29, 39.66, GY + 3.0, 5.0, SV.wall);
  // ---- partitions
  gwall(32.2, 0.47, 32.3, 2.1, SV.wall, [], HC); gwall(33.25, 0.47, 33.35, 2.1, SV.wall, [], HC);
  gwall(31.1, 2.1, 34.15, 2.2, SV.wall, [[31.38, 32.1], [32.42, 33.14], [33.4, 34.12]], HC);
  gwall(31.1, 3.35, 32.2, 3.45, SV.wall, [], HC); gwall(32.2, 3.35, 32.3, 4.95, SV.wall, [[3.52, 4.24]], HC);
  gwall(32.0, 5.05, 32.08, 5.9, N.white, [], 2.3); gwall(33.0, 5.05, 33.1, 5.9, N.white, [], 2.3);
  // ---- floors & ceilings
  gfloor(31.1, 0.47, 34.3, 4.95, SV.floor, 1.2, 0.012, null); gfloor(34.3, 0.47, 35.95, 3.24, SV.saunaD, 1.0, 0.012, null);
  gfloor(36.13, 0.47, 39.48, 4.85, SV.rubber, 1.0, 0.012, null);
  gfloor(31.1, 0.47, 32.2, 1.3, SV.wet, 1, 0.016, null); gfloor(31.1, 4.05, 32.2, 4.95, SV.wet, 1, 0.016, null);
  ceil(31.1, 0.47, 39.48, 4.95, SV.ceil, GY + HC); ceil(34.3, 3.35, 35.95, 5.95, SV.ceil, GY + HC);
  // ---- labels on doors
  textPlate('WC', 0.3, 0.12, 32.78, GY + 2.25, 2.21, 0, '#1c1d1f', '#e8dcc2'); textPlate('WC', 0.3, 0.12, 33.76, GY + 2.25, 2.21, 0, '#1c1d1f', '#e8dcc2');
  textPlate('SHOWER', 0.5, 0.12, 31.74, GY + 2.25, 2.21, 0, '#1c1d1f', '#e8dcc2');
  textPlate('SAUNA', 0.5, 0.13, 36.14, GY + 2.3, 2.83, Math.PI / 2, '#1c1d1f', '#e8dcc2'); textPlate('GYM', 0.4, 0.13, 35.94, GY + 2.3, 4.03, -Math.PI / 2, '#1c1d1f', '#e8dcc2');
  textPlate('WC · SHOWERS', 0.8, 0.13, 34.46, GY + 2.3, 3.9, Math.PI / 2, '#1c1d1f', '#e8dcc2');
  // ---- doors (open automatically when you come close)
  for (const [a, cx] of [[31.38, 31.74], [32.42, 32.78], [33.4, 33.76]]) addDoor({ hx: a + 0.02, hz: 2.15, y0: GY, dir: [1, 0], open: [0, -1], w: 0.68, mat: SV.door, center: [cx, 2.15], dist: 1.3 });
  addDoor({ hx: 32.25, hz: 3.54, y0: GY, dir: [0, 1], open: [-1, 0], w: 0.68, mat: SV.door, center: [32.25, 3.88], dist: 1.3 });
  addDoor({ hx: 34.37, hz: 4.33, y0: GY, dir: [0, -1], open: [-1, 0], w: 0.86, mat: SV.door, center: [34.37, 3.9], dist: 1.6 });
  addDoor({ hx: 36.04, hz: 3.16, y0: GY, dir: [0, -1], open: [1, 0], w: 0.66, mat: SV.bronze, t: 0.02, center: [36.04, 2.83], dist: 1.3, handle: SV.saunaD });
  addDoor({ hx: 36.04, hz: 4.48, y0: GY, dir: [0, -1], open: [1, 0], w: 0.91, mat: M.glass, t: 0.02, center: [36.04, 4.03], dist: 1.8 });

  // ---- WC 1 + WC 2 (wall-hung toilets, flush plates, tiled back wall)
  for (const [x0, x1] of [[32.3, 33.25], [33.35, 34.15]]) {
    const cx = (x0 + x1) / 2; line(x0, 0.47, x1, 0.49, 0, 2.4, SV.tile);
    box(x0, GY, 0.49, x1, GY + 1.05, 0.66, SV.tile, { tile: 1.2 }); solid0(x0, 0.47, x1, 0.66);
    rbox(cx, GY + 0.34, 0.92, 0.36, 0.3, 0.52, 0.12, SV.ceramic); rbox(cx, GY + 0.5, 0.92, 0.38, 0.035, 0.54, 0.015, SV.ceramic); solid0(cx - 0.2, 0.66, cx + 0.2, 1.18);
    box(cx - 0.12, GY + 1.12, 0.49, cx + 0.12, GY + 1.28, 0.5, SV.black, { cast: false });
    cyl(x1 - 0.1, GY + 0.78, 1.0, 0.012, 0.012, 0.62, SV.chrome, { rx: Math.PI / 2, seg: 10 }); cyl(x0 + 0.08, GY + 0.8, 0.95, 0.06, 0.06, 0.1, SV.chrome, { rz: Math.PI / 2 });
  }
  // ---- showers: north (1) and south (2) — tiled walls, rain head, glass screen, niche
  const shower = (x0, z0, x1, z1, headZ, screenZ, dir) => {
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.02], [x0, z1 - 0.02, x1, z1], [x0, z0, x0 + 0.02, z1], [x1 - 0.02, z0, x1, z1]]) line(a, b, c, d, 0, 2.4, SV.tile);
    const hx = (x0 + x1) / 2;
    cyl(hx, GY + 2.25, headZ + dir * 0.22, 0.13, 0.13, 0.012, SV.chrome); cyl(hx, GY + 2.3, headZ + dir * 0.11, 0.01, 0.01, 0.22, SV.chrome, { rx: Math.PI / 2, seg: 8 });
    cyl(hx, GY + 1.35, headZ + dir * 0.03, 0.012, 0.012, 1.9, SV.chrome, { seg: 8 }); box(hx - 0.06, GY + 1.0, headZ, hx + 0.06, GY + 1.12, headZ + dir * 0.05, SV.chrome);
    box(x0 + 0.02, GY + 1.25, Math.min(headZ, headZ + dir * 0.1), x0 + 0.1, GY + 1.55, Math.max(headZ, headZ + dir * 0.1), SV.black);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.0), M.showerGlass); g.position.set(x0 + 0.3, GY + 1.0, screenZ); scene.add(g);
    box(x0 + 0.02, GY + 1.95, screenZ - 0.01, x0 + 0.58, GY + 1.97, screenZ + 0.01, SV.chrome); solid0(x0, screenZ - 0.02, x0 + 0.58, screenZ + 0.02);
    rbox(x1 - 0.35, GY + 1.5, (z0 + z1) / 2 + dir * 0.35, 0.05, 0.05, 0.4, 0.02, SV.chrome);
  };
  shower(31.1, 0.47, 32.2, 2.1, 0.49, 1.3, 1); shower(31.1, 3.45, 32.2, 4.95, 4.93, 4.05, -1);
  rbox(31.65, GY + 0.45, 1.85, 0.7, 0.05, 0.36, 0.02, SV.saunaD); for (const x of [31.38, 31.92]) box(x - 0.02, GY, 1.7, x + 0.02, GY + 0.43, 2.0, SV.black);
  // ---- corridor: hooks and bench
  box(31.12, GY + 1.7, 2.3, 31.14, GY + 1.75, 3.25, SV.saunaD); for (let k = 0; k < 5; k++) cyl(31.17, GY + 1.66, 2.42 + k * 0.2, 0.012, 0.012, 0.08, SV.chrome, { rz: Math.PI / 2, seg: 8 });
  rbox(31.33, GY + 0.45, 2.78, 0.42, 0.05, 0.95, 0.02, SV.saunaD); box(31.15, GY, 2.36, 31.5, GY + 0.43, 2.4, SV.black); box(31.15, GY, 3.16, 31.5, GY + 0.43, 3.2, SV.black); solid0(31.1, 2.3, 31.55, 3.25);
  // ---- vanity: stone counter with two vessel basins, mirror wall, linear light
  line(32.3, 4.93, 34.3, 4.95, 0, 2.4, SV.tile);
  box(32.4, GY + 0.82, 4.47, 34.22, GY + 0.88, 4.93, SV.stone); box(32.42, GY + 0.55, 4.5, 34.2, GY + 0.82, 4.93, SV.saunaD); solid0(32.4, 4.45, 34.22, 4.95);
  for (const x of [33.0, 33.72]) { lathe(x, GY + 0.88, 4.69, [[0, 0], [0.17, 0.01], [0.2, 0.06], [0.2, 0.13], [0.185, 0.13], [0.18, 0.07], [0, 0.03]], SV.ceramic); cyl(x, GY + 1.08, 4.89, 0.012, 0.012, 0.4, SV.chrome, { seg: 10 }); cyl(x, GY + 1.27, 4.79, 0.012, 0.012, 0.2, SV.chrome, { rx: Math.PI / 2, seg: 10 }); }
  box(32.45, GY + 1.1, 4.925, 34.18, GY + 2.15, 4.93, SV.mirror, { cast: false }); box(32.45, GY + 2.18, 4.88, 34.18, GY + 2.2, 4.93, M.led, { cast: false });
  // ---- SAUNA: spruce lining, two-tier benches along the west wall, heater with stones, glass door
  for (const [a, b, c, d] of [[34.3, 0.47, 35.95, 0.5], [34.3, 3.21, 35.95, 3.24], [34.3, 0.47, 34.33, 3.24], [35.92, 0.47, 35.95, 2.48], [35.92, 3.18, 35.95, 3.24]]) line(a, b, c, d, 0, 2.3, SV.sauna);
  box(34.3, GY + 2.3, 0.47, 35.95, GY + 2.33, 3.24, SV.sauna, { tile: 1.2 });
  const slats = (x0, x1, z0, z1, y, n) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) box(x0 + i * w + 0.008, GY + y, z0, x0 + (i + 1) * w - 0.008, GY + y + 0.035, z1, SV.sauna); };
  slats(34.33, 34.93, 0.5, 3.21, 0.95, 6); box(34.36, GY, 0.55, 34.9, GY + 0.95, 3.15, SV.saunaD);                    // upper bench
  slats(34.93, 35.4, 0.5, 3.21, 0.46, 5); box(34.96, GY, 0.55, 35.37, GY + 0.46, 3.15, SV.saunaD);                    // lower bench
  for (let k = 0; k < 4; k++) box(34.33, GY + 1.25 + k * 0.14, 0.5, 34.36, GY + 1.34 + k * 0.14, 3.21, SV.sauna);       // backrest
  box(34.36, GY + 0.92, 0.55, 34.9, GY + 0.94, 3.15, M.glow, { cast: false });                                          // warm LED under the bench
  box(35.52, GY, 0.55, 35.9, GY + 0.78, 1.0, SV.steel); for (let k = 0; k < 26; k++) { const R = mulberry32(k + 5); sph(35.56 + R() * 0.3, GY + 0.8 + R() * 0.06, 0.6 + R() * 0.36, 0.06, 0.045, 0.06, SV.stones); }
  for (const z of [0.5, 1.05]) box(35.47, GY + 0.1, z, 35.5, GY + 0.95, z + 0.02, SV.sauna); box(35.47, GY + 0.1, 0.5, 35.49, GY + 0.95, 1.07, SV.sauna);
  lathe(35.2, GY + 0.495, 2.85, [[0, 0], [0.12, 0], [0.13, 0.2], [0.125, 0.2], [0.115, 0.01], [0, 0.01]], SV.saunaD); cyl(35.25, GY + 0.72, 2.85, 0.012, 0.012, 0.42, SV.saunaD, { rz: 0.9, seg: 8 });
  box(35.93, GY + 1.5, 1.6, 35.95, GY + 1.7, 1.75, SV.saunaD);
  solid0(34.3, 0.47, 35.4, 3.24); solid0(35.45, 0.5, 35.95, 1.1);
  // ---- GYM: rubber floor, mirror wall, treadmill, bike, bench press with rack, dumbbells, TV, mats
  box(36.14, GY + 0.25, 0.6, 36.16, GY + 2.3, 2.38, SV.mirror, { cast: false });
  box(36.6, GY + 1.45, 0.47, 37.85, GY + 2.15, 0.52, SV.screen); box(36.62, GY + 1.47, 0.52, 37.83, GY + 2.13, 0.521, SV.black, { cast: false });
  { // treadmill (runs east–west, faces the pool)
    const x = 38.05, z = 1.15; rbox(x, GY + 0.12, z, 1.9, 0.18, 0.82, 0.05, SV.pad); box(x - 0.85, GY + 0.215, z - 0.25, x + 0.75, GY + 0.22, z + 0.25, SV.rubber);
    for (const s of [-1, 1]) { box(x + 0.82, GY + 0.2, z + s * 0.36 - 0.025, x + 0.88, GY + 1.25, z + s * 0.36 + 0.025, SV.black); box(x + 0.45, GY + 1.0, z + s * 0.36 - 0.02, x + 0.88, GY + 1.04, z + s * 0.36 + 0.02, SV.black); }
    rbox(x + 0.9, GY + 1.3, z, 0.14, 0.32, 0.78, 0.03, SV.black, { rz: 0.35 }); box(x + 0.84, GY + 1.2, z - 0.25, x + 0.85, GY + 1.4, z + 0.25, SV.screen, { cast: false });
    solid0(x - 0.97, z - 0.45, x + 0.97, z + 0.45);
  }
  { // spin bike
    const x = 38.6, z = 2.35; rbox(x + 0.28, GY + 0.33, z, 0.14, 0.5, 0.06, 0.06, SV.black); cyl(x + 0.32, GY + 0.36, z, 0.24, 0.24, 0.05, SV.steel, { rx: Math.PI / 2 });
    box(x - 0.42, GY, z - 0.25, x + 0.48, GY + 0.05, z + 0.25, SV.black); box(x - 0.08, GY + 0.05, z - 0.03, x - 0.02, GY + 0.8, z + 0.03, SV.black);
    rbox(x - 0.08, GY + 0.86, z, 0.28, 0.07, 0.16, 0.03, SV.pad); box(x + 0.32, GY + 0.6, z - 0.03, x + 0.37, GY + 1.05, z + 0.03, SV.black); box(x + 0.32, GY + 1.03, z - 0.25, x + 0.5, GY + 1.07, z + 0.25, SV.black);
    solid0(x - 0.45, z - 0.3, x + 0.55, z + 0.3);
  }
  { // flat bench + squat rack + barbell with plates
    const z = 3.3; rbox(38.4, GY + 0.43, z, 1.15, 0.08, 0.3, 0.03, SV.pad); for (const x of [37.95, 38.85]) box(x - 0.03, GY, z - 0.12, x + 0.03, GY + 0.4, z + 0.12, SV.black);
    for (const x of [37.55, 39.15]) for (const s of [-1, 1]) box(x - 0.03, GY, z + s * 0.62 - 0.03, x + 0.03, GY + 2.15, z + s * 0.62 + 0.03, SV.black);
    for (const s of [-1, 1]) box(37.52, GY + 2.12, z + s * 0.62 - 0.03, 39.18, GY + 2.16, z + s * 0.62 + 0.03, SV.black);
    cyl(37.75, GY + 1.08, z, 0.014, 0.014, 2.1, SV.steel, { rx: Math.PI / 2, seg: 10 });
    for (const s of [-1, 1]) for (const [o, r] of [[0.72, 0.225], [0.78, 0.225], [0.84, 0.16]]) cyl(37.75, GY + 1.08, z + s * o, r, r, 0.04, SV.plate, { rx: Math.PI / 2, seg: 28 });
    solid0(37.45, z - 0.7, 39.2, z + 0.7);
  }
  { // dumbbell rack along the south wall
    box(36.5, GY, 4.5, 38.2, GY + 0.06, 4.82, SV.black); for (const y of [0.35, 0.68]) box(36.5, GY + y, 4.52, 38.2, GY + y + 0.04, 4.8, SV.black);
    for (const x of [36.52, 38.15]) box(x, GY, 4.5, x + 0.04, GY + 0.75, 4.82, SV.black);
    for (let k = 0; k < 8; k++) for (const y of [0.39, 0.72]) { const x = 36.65 + k * 0.2, r = 0.045 + (k % 4) * 0.008; for (const s of [-1, 1]) cyl(x, GY + y + r, 4.66 + s * 0.08, r, r, 0.04, SV.plate, { rx: Math.PI / 2, seg: 14 }); cyl(x, GY + y + r, 4.66, 0.012, 0.012, 0.14, SV.steel, { rx: Math.PI / 2, seg: 8 }); }
    solid0(36.5, 4.45, 38.2, 4.85);
    for (const [x, c] of [[38.45, SV.mat], [38.6, SV.pad], [38.75, SV.mat]]) cyl(x, GY + 0.33, 4.72, 0.065, 0.065, 0.62, c, { seg: 16 });
    box(38.95, GY, 4.4, 39.4, GY + 0.04, 4.8, SV.black); sph(39.05, GY + 0.16, 4.6, 0.12, 0.12, 0.12, SV.pad); sph(39.3, GY + 0.16, 4.6, 0.12, 0.12, 0.12, SV.mat);
  }
  // linear lights
  for (const x of [37.0, 38.7]) box(x - 0.04, GY + HC - 0.02, 0.9, x + 0.04, GY + HC, 4.4, M.led, { cast: false });
  box(32.4, GY + HC - 0.02, 2.72, 34.1, GY + HC, 2.78, M.led, { cast: false });
  downlights([[31.65, 1.2], [32.78, 1.25], [33.76, 1.25], [31.65, 4.2], [33.3, 3.9], [35.2, 4.4], [35.2, 5.4]], GY + HC);
  // ---- outdoor showers (two open stalls on the south side) + steps
  for (const [x0, x1] of [[31.1, 32.0], [32.08, 33.0]]) {
    const cx = (x0 + x1) / 2; box(x0, GY, 5.06, x1, GY + 2.3, 5.08, OUTS.tile, { tile: 1.2 });
    box(x0 + 0.05, GY + 0.01, 5.12, x1 - 0.05, GY + 0.045, 5.88, N.woodOut, { tile: 1.0 });
    cyl(cx, GY + 1.1, 5.12, 0.02, 0.02, 2.2, OUTS.chrome, { seg: 10 }); cyl(cx, GY + 2.2, 5.24, 0.012, 0.012, 0.25, OUTS.chrome, { rx: Math.PI / 2, seg: 8 }); cyl(cx, GY + 2.19, 5.36, 0.12, 0.12, 0.012, OUTS.chrome);
    cyl(cx, GY + 1.05, 5.15, 0.03, 0.03, 0.06, OUTS.chrome, { rx: Math.PI / 2 });
  }
  for (const [z0, y] of [[5.15, 0.1], [5.5, 0.05]]) box(33.1, GY, z0, 34.45, GY + y, z0 + 0.35, N.travertine, { parent: site });
  // ---- roof, BBQ counter, dining tables, refuse room
  box(30.6, GY + 3.0, 0.0, 39.9, GY + 3.2, 6.2, N.micro, { parent: site });
  box(36.13, GY, 5.0, 39.66, GY + 0.9, 5.6, M.calacatta, { parent: site }); box(37.2, GY + 0.9, 5.08, 38.5, GY + 1.0, 5.52, N.dark, { parent: site });
  box(36.13, GY + 0.05, 5.58, 39.66, GY + 0.85, 5.6, N.woodOut, { parent: site }); solid0(36.13, 5.0, 39.66, 5.6);
  for (const z of [1.4, 3.5, 5.6]) { cyl(41.6, GY + 0.74, z, 0.45, 0.45, 0.04, N.white, { parent: site }); cyl(41.6, GY + 0.37, z, 0.05, 0.05, 0.74, N.dark, { seg: 8, parent: site }); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.3; rbox(41.6 + Math.cos(a) * 0.7, GY + 0.42, z + Math.sin(a) * 0.7, 0.42, 0.06, 0.42, 0.02, N.dark, { parent: site }); } solid0(40.9, z - 0.75, 42.3, z + 0.75); }
  gbox(36.0, -4.0, 38.8, -2.4, 2.3, N.woodOut, { cap: true });            // refuse & recycling
}
// outdoor play area (lawn): climbing frame with slide, swings, benches, trees
{
  const P0 = (x, z, h) => box(x - 0.06, GY, z - 0.06, x + 0.06, GY + h, z + 0.06, N.woodOut, { parent: site });
  const X = 37.6, Z = 36.0;
  for (const [x, z] of [[X, Z], [X + 1.6, Z], [X, Z + 1.6], [X + 1.6, Z + 1.6]]) P0(x, z, 2.8);
  box(X - 0.1, GY + 1.2, Z - 0.1, X + 1.7, GY + 1.28, Z + 1.7, N.woodOut, { parent: site });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.8, 4), N.red); roof.position.set(X + 0.8, GY + 3.1, Z + 0.8); roof.rotation.y = Math.PI / 4; roof.castShadow = true; site.add(roof);
  const slide = box(-0.3, -0.03, 0, 0.3, 0.03, 2.6, N.yellow, { parent: site }); slide.position.set(X + 0.8, GY + 0.65, Z + 2.8); slide.rotation.x = 0.5;
  for (let i = 0; i < 5; i++) box(X - 0.6, GY + 0.25 + i * 0.24, Z + 0.4, X - 0.1, GY + 0.28 + i * 0.24, Z + 1.2, N.blue, { parent: site });
  const SX = 39.0, SZ = 40.5;
  for (const x of [SX - 1.4, SX + 1.4]) { const l1 = box(-0.04, 0, -0.04, 0.04, 2.4, 0.04, N.dark, { parent: site }); l1.position.set(x, GY + 1.15, SZ - 0.6); l1.rotation.x = 0.25; const l2 = l1.clone(); l2.rotation.x = -0.25; l2.position.z = SZ + 0.6; site.add(l2); }
  cyl(SX, GY + 2.3, SZ, 0.04, 0.04, 2.9, N.dark, { rz: Math.PI / 2, seg: 8, parent: site });
  for (const x of [SX - 0.6, SX + 0.6]) { box(x - 0.25, GY + 0.45, SZ - 0.15, x + 0.25, GY + 0.5, SZ + 0.15, N.dark, { parent: site }); cyl(x - 0.2, GY + 1.4, SZ, 0.006, 0.006, 1.85, N.dark, { seg: 4, parent: site, cast: false }); cyl(x + 0.2, GY + 1.4, SZ, 0.006, 0.006, 1.85, N.dark, { seg: 4, parent: site, cast: false }); }
  solid0(X - 0.7, Z - 0.3, X + 1.9, Z + 4.4); solid0(SX - 1.6, SZ - 0.8, SX + 1.6, SZ + 0.8);
  for (const [x, z] of [[42.5, 34.6], [36.9, 43.4], [41.8, 38.6]]) { treeRound(x, z, 3.6, 1.6); solid0(x - 0.2, z - 0.2, x + 0.2, z + 0.2); }
}
// hedges along the NE curve and the east fence
{
  const pts = [...arc(PE - 9.3, PN + 9.3, 8.4, -Math.PI / 2 + 0.12, -0.05, 14), ...Array.from({ length: 13 }, (_, i) => [PE - 0.9, PN + 10.5 + i * 1.9]).filter(([x, z]) => z < 30.8 || z > 33.4)];
  const im = new THREE.InstancedMesh(leafGeo, leafInst, pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), R = mulberry32(19);
  pts.forEach(([x, z], i) => { const r = 0.75 + R() * 0.3; m4.compose(new THREE.Vector3(x, GY + r * 0.7, z), q, new THREE.Vector3(r, r, r)); im.setMatrixAt(i, m4); c.setHSL(0.26, 0.45, 0.2 + R() * 0.08); im.setColorAt(i, c); });
  im.castShadow = true; site.add(im);
}

/* =====================================================================
   BLOCK C (first-floor plan): north wings C101 / C105 around the core, C102–C104 to the south, pilotis + 4 floors
   ===================================================================== */
{
  const CPOLY = [[3.8, 25.3], [14.0, 25.3], [14.0, 27.4], [23.6, 27.4], [23.6, 25.3], [33.0, 25.3], [33.0, 41.3], [32.7, 44.1], [4.6, 43.6], [3.8, 41.3]];
  for (const y of [...LV, ROOF]) slab(CPOLY, y, y === 0 ? slabMats0 : slabMats, { r: 0.7 });
  const UN = [[5.4, 25.9, 14.0, 32.9], [23.6, 25.9, 31.4, 32.9], [14.0, 27.4, 23.6, 32.9], [5.4, 32.9, 31.4, 41.3]];
  for (const y of LV) {
    for (const r of UN) massBox(r[0], r[1], r[2], r[3], y, true);
    for (let i = 0; i < CPOLY.length; i++) { const a = CPOLY[i], b = CPOLY[(i + 1) % CPOLY.length]; railRun(a[0], a[1], b[0], b[1], y); }
  }
  for (let i = 0; i < CPOLY.length; i++) { const a = CPOLY[i], b = CPOLY[(i + 1) % CPOLY.length]; railRun(a[0], a[1], b[0], b[1], ROOF); }
  box(19.0, ROOF, 28.5, 22.5, ROOF + 2.6, 32.0, N.white);
  // ground floor core: stairs, lift C (door to the south), storage
  gbox(14.0, 27.4, 23.6, 33.0, 2.78, N.core, { cap: true });
  box(19.9, GY, 33.0, 20.9, GY + 2.08, 33.03, N.steelG); textPlate('C', 0.3, 0.3, 20.4, GY + 2.5, 33.035, 0, '#16181a', '#e8dcc2');
  storeRow(12.2, 34.8, 19.6, 36.4, 4, 's');
  treeRound(22.4, 35.2, 3.0, 1.2); solid0(22.2, 35.0, 22.6, 35.4);
}
// keep walkers on the plot + public sidewalk
solid0(PW - 3, -17, PW - 2, PSZ); solid0(PIX - 2.2, PSZ, PIX - 1.2, 60); solid0(PW - 3, PSZ - 0.6, PIX - 1.2, PSZ - 0.4 + 0.0);
solid0(PE + 13, -20, PE + 14, 62); solid0(-60, PN - 13.5, 70, PN - 12.5); solid0(-60, PS + 12.5, 70, PS + 13.5); solid0(-61, -20, -60, 62); solid0(69, -20, 70, 62);

/* =====================================================================
   RAMP + UNDERGROUND PARKING (basement plan A-00)
   ===================================================================== */
const solidsB = [], capsB = [];
const solidB = (x0, z0, x1, z1) => solidsB.push([x0, z0, x1, z1]);
const bbox = (x0, z0, x1, z1, mat, o = {}) => { const m = box(x0, BY, z0, x1, o.top ?? -3.62, z1, mat, { tile: o.tile }); if (o.solid !== false) solidB(x0, z0, x1, z1); if (o.cap !== false) capsB.push([x0, z0, x1, z1]); return m; };
{
  const groove = (() => { const c = mkC(256), g = c.getContext('2d'); g.fillStyle = '#8f8d89'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6d6b67'; for (let i = 0; i < 8; i++) { g.save(); g.translate(0, i * 32); g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 14); g.lineTo(256, 0); g.lineTo(256, 6); g.lineTo(128, 20); g.lineTo(0, 6); g.fill(); g.restore(); } clouds(g, 256, mulberry32(4), '0,0,0', 10, 0.03, 0.08, 20, 60); const t = toTex(c); t.repeat.set(1.3, 7); return t; })();
  N.ramp = S({ map: groove, roughness: 0.92 }, { out: true });
  N.rampWall = S({ color: 0xc4c1bb, roughness: 0.95 }, { out: true });
  N.epoxy = P({ color: 0xa9adb2, roughness: 0.3, clearcoat: 0.35 }, { room: 'basement' });
  N.bwall = S({ color: 0xcfccc6, roughness: 0.95 }, { room: 'basement' });
  N.bceil = S({ color: 0xbcbab5, roughness: 1 }, { room: 'basement' });
  N.bline = S({ color: 0xf0f0ea, roughness: 0.7 }, { room: 'basement' });
  N.byellow = S({ color: 0xe0b62c, roughness: 0.6 }, { room: 'basement' });
  N.bdoor = S({ color: 0x5a5e63, metalness: 0.4, roughness: 0.5 }, { room: 'basement' });
  N.tube = B({ color: 0xffffff }, { room: 'basement' });
  const dz = RAMP[3] - RAMP[1], dy = GY - BY, L = Math.hypot(dz, dy);
  const rm = new THREE.Mesh(new THREE.PlaneGeometry(RAMP[2] - RAMP[0], L).rotateX(-Math.PI / 2), N.ramp);
  rm.position.set((RAMP[0] + RAMP[2]) / 2, (GY + BY) / 2, (RAMP[1] + RAMP[3]) / 2); rm.rotation.x = Math.atan2(dy, dz); rm.receiveShadow = true; site.add(rm);
  for (const [x0, x1] of [[RAMP[0] - 0.15, RAMP[0]], [RAMP[2], RAMP[2] + 0.15]]) {
    box(x0, BY, RAMP[1], x1, GY + 1.0, RAMP[3], N.micro, { tile: 3 });
    solid0(x0, RAMP[1], x1, RAMP_IN + 0.25); solidB(x0, RAMP[1], x1, RAMP[3]); cap0(x0, RAMP[1], x1, RAMP_IN); capsB.push([x0, RAMP[1], x1, RAMP[3]]);
  }
  box(RAMP[0], GY - 0.3, RAMP_IN, RAMP[2], GY + 1.0, RAMP_IN + 0.25, N.micro); solid0(RAMP[0], RAMP_IN, RAMP[2], RAMP_IN + 0.25); cap0(RAMP[0], RAMP_IN, RAMP[2], RAMP_IN + 0.25);
  textPlate('חניון תת־קרקעי · C', 2.2, 0.32, (RAMP[0] + RAMP[2]) / 2, GY + 0.6, RAMP_IN - 0.002, Math.PI, '#16181a', '#e8dcc2');
  // basement shell (plan A-00): main hall, core zone, stair head, east wing
  const R = [[0.9, 32.6, 36.3, 43.2], [14.3, 29.3, 30.6, 32.6], [14.3, 28.15, 17.7, 29.3], [30.6, 28.15, 36.3, 32.6], [RAMP[0], RAMP_IN, RAMP[2], 32.6]];
  for (const r of R) { floor(r[0], r[1], r[2], r[3], N.epoxy, 3, BY); ceil(r[0], r[1], r[2], r[3], N.bceil, -3.63); }
  bbox(0.65, 32.35, 0.9, 43.45, N.bwall); bbox(0.65, 43.2, 36.55, 43.45, N.bwall); bbox(36.3, 27.9, 36.55, 43.45, N.bwall);
  bbox(30.6, 27.9, 36.3, 28.15, N.bwall); bbox(RAMP[2] + 0.15, 28.15, 30.6, 29.3, N.bwall);
  bbox(17.7, 29.05, RAMP[0] - 0.15, 29.3, N.bwall); bbox(14.05, 27.9, 17.95, 28.15, N.bwall); bbox(14.05, 28.15, 14.3, 32.6, N.bwall);
  bbox(0.65, 32.35, 14.3, 32.6, N.bwall); bbox(17.7, 28.15, 17.95, 29.3, N.bwall);
  bbox(14.3, 28.15, 17.7, 31.2, N.bwall); box(15.5, BY, 31.2, 16.4, BY + 2.05, 31.22, N.bdoor);
  bbox(19.6, 29.3, 21.2, 31.3, M.concrete); box(19.95, BY, 31.3, 20.85, BY + 2.08, 31.33, N.steelG); textPlate('C', 0.3, 0.3, 20.4, BY + 2.4, 31.335, 0, '#16181a', '#e8dcc2');
  bbox(23.8, 29.6, 26.0, 33.3, N.bwall); for (const z of [30.2, 31.9]) box(23.78, BY, z, 23.8, BY + 2.05, z + 0.8, N.bdoor);
  bbox(1.0, 37.6, 7.5, 39.8, N.bwall); bbox(1.0, 41.0, 7.5, 43.2, N.bwall);
  for (let i = 0; i < 4; i++) { const x = 1.2 + i * 1.6; box(x, BY, 39.8, x + 0.8, BY + 2.0, 39.82, N.bdoor); box(x, BY, 40.98, x + 0.8, BY + 2.0, 41.0, N.bdoor); }
  bbox(30.6, 39.3, 36.3, 43.2, N.bwall); box(31.2, BY, 39.28, 32.1, BY + 2.05, 39.3, N.bdoor);
  for (const [x, z] of [[11.0, 41.2], [14.0, 41.2], [19.7, 41.2], [23.8, 41.2], [12.2, 33.0], [30.3, 33.2]]) { bbox(x - 0.15, z - 0.3, x + 0.15, z + 0.3, N.bwall); box(x - 0.16, BY, z - 0.31, x + 0.16, BY + 0.5, z + 0.31, N.byellow); }
  const ln = [];
  for (const [a, b] of [[10.7, 13.4], [14.9, 17.0], [17.0, 19.2], [21.3, 23.5], [24.1, 26.1]]) ln.push([a, 38.1, a, 43.1], [b, 38.1, b, 43.1]);
  for (const z of [30.8, 33.1, 33.8, 36.2, 38.6]) ln.push([30.3, z, 36.0, z]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.004, 1), N.bline, ln.length), m4 = new THREE.Matrix4();
  ln.forEach(([x0, z0, x1, z1], i) => { m4.makeScale(Math.max(0.1, Math.abs(x1 - x0)), 1, Math.max(0.1, Math.abs(z1 - z0))); m4.setPosition((x0 + x1) / 2, BY + 0.006, (z0 + z1) / 2); im.setMatrixAt(i, m4); }); scene.add(im);
  for (const [x, z, ry, c] of [[12.05, 40.6, Math.PI / 2, 2], [18.1, 40.6, Math.PI / 2, 0], [22.4, 40.6, Math.PI / 2, 3], [33.15, 35.0, 0, 1], [33.15, 37.4, 0, 5]]) {
    const g = car(x, z, ry, carPaints[c], scene); g.position.y = BY;
    if (ry) solidB(x - 0.95, z - 2.3, x + 0.95, z + 2.3); else solidB(x - 2.3, z - 0.95, x + 2.3, z + 0.95);
  }
  const tubes = []; for (let x = 3; x < 36; x += 4) for (const z of [34.5, 37.0, 40.5]) tubes.push([x, z]); for (let x = 31.5; x < 36; x += 4) tubes.push([x, 30.0]); tubes.push([28.25, 31.5]);
  const ti = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.04, 0.06), N.tube, tubes.length);
  tubes.forEach(([x, z], i) => { m4.makeTranslation(x, -3.66, z); ti.setMatrixAt(i, m4); }); scene.add(ti);
  solidB(-1, 27, 0.65, 46); solidB(36.55, 27, 38, 46);
}

/* =====================================================================
   NEIGHBOURHOOD (outside the plot) + sea to the north
   ===================================================================== */
{
  const gm = new THREE.Mesh(flatShape(rect(-2000, -2000, 2000, 2000), [rect(-21, -16, 57, 58.2)]), M.grass); gm.position.y = GY - 0.13; gm.receiveShadow = true; city.add(gm);
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(PIX - PW + 0.4, PS - PSZ + 2).rotateX(-Math.PI / 2), M.grass); sw.position.set((PW + PIX) / 2 - 0.2, GY - 0.03, (PSZ + PS) / 2 + 1); city.add(sw);
  const nb = new THREE.Mesh(boxUV(12, 7.5, 13, 12), M.bldB); nb.position.set(-11, GY + 3.75, 34); nb.castShadow = nb.receiveShadow = true; city.add(nb);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 4000).rotateX(-Math.PI / 2), M.sea); sea.position.set(0, GY - 1, -2600); city.add(sea);
  const bR = mulberry32(11), bm = [M.bldA, M.bldB, M.bldC];
  for (let i = 0; i < 300; i++) {
    const w = 12 + bR() * 16, d = 12 + bR() * 14, h = 7 + bR() * (bR() < 0.15 ? 24 : 11);
    let x, z; const zone = bR();
    if (zone < 0.5) { x = -380 + bR() * 760; z = -22 - bR() * 560; }
    else if (zone < 0.75) { x = (bR() < 0.5 ? -1 : 1) * (32 + bR() * 230) + 18; z = -22 + bR() * 110; }
    else { x = -300 + bR() * 600; z = 62 + bR() * 300; }
    if (x > -24 - w / 2 && x < 60 + w / 2 && z > -20 - d / 2 && z < 62 + d / 2) continue;
    const m = new THREE.Mesh(boxUV(w, h, d, 12), bm[i % 3]); m.position.set(x, GY + h / 2, z); m.castShadow = Math.abs(x) < 90 && Math.abs(z) < 90; m.receiveShadow = true; city.add(m);
  }
  const tR = mulberry32(5), pts = [];
  for (let x = -60; x <= 90; x += 9) { pts.push([x + tR() * 2, PN - 13.0]); const xx = x + 4 + tR() * 2; if (x < PE - 12 && Math.abs(xx - 6.0) > 3.8 && Math.abs(xx - 28.3) > 3.5 && Math.abs(xx + 15.6) > 3.5) pts.push([xx, PN - 1.0]); }
  for (let z = 6; z <= 30; z += 9) pts.push([PE + 1.2, z + tR() * 2]);
  for (let z = -10; z <= 90; z += 9) pts.push([PE + 11.4, z + tR() * 2]);
  for (let x = -60; x <= 90; x += 10) pts.push([x + tR() * 2, PS + 12.2]);
  const Nn = pts.length, trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 7), M.trunk, Nn), leafI = new THREE.InstancedMesh(leafGeo, leafInst, Nn * 6);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
  pts.forEach(([x, z], i) => {
    const h = 5 + tR() * 3.5; pv.set(x, GY + h * 0.3, z); sv.set(1, h * 0.6, 1); q.identity(); mt.compose(pv, q, sv); trunkI.setMatrixAt(i, mt);
    const hue = 0.22 + tR() * 0.07, lum = 0.17 + tR() * 0.08;
    for (let k = 0; k < 6; k++) { const r = 0.8 + tR() * 0.8, a = tR() * 6.28, rr = k ? 0.8 + tR() * 0.7 : 0; pv.set(x + Math.cos(a) * rr, GY + h * 0.78 + (k ? (tR() - 0.3) * 1.2 : 0.5), z + Math.sin(a) * rr); sv.set(r, r * 0.85, r); q.setFromEuler(new THREE.Euler(tR() * 6, tR() * 6, tR() * 6)); mt.compose(pv, q, sv); leafI.setMatrixAt(i * 6 + k, mt); col.setHSL(hue, 0.42, lum + (tR() - 0.5) * 0.05); leafI.setColorAt(i * 6 + k, col); }
  });
  trunkI.castShadow = leafI.castShadow = true; leafI.receiveShadow = true; city.add(trunkI, leafI);
}
