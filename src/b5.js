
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

/* ---------- plot outline (from the site plan): fence north z −4.6, east x 47, south z 48.6, rounded NE corner r 9.6 ---------- */
const PLOT = [[-19.5, -4.6], ...arc(37.4, 5.0, 9.6, -Math.PI / 2, 0), [47, 48.6], [-19.5, 48.6]];
const POOL = [36.33, 10.4, 41.38, 26.9];                       // 5.05 × 16.50 (pool plan)
const BY = -6.2, RAMP = [28.0, 10.15, 32.0, 30.4], RAMP_IN = 28.86;   // ramp 3.90 wide down to the Block C basement
const rampY = z => GY + (BY - GY) * Math.min(1, Math.max(0, (z - RAMP[1]) / (RAMP[3] - RAMP[1])));

/* ---------- ground surfaces ---------- */
{
  const g = new THREE.Mesh(flatShape(PLOT, [rect(...POOL), rect(RAMP[0], RAMP[1], RAMP[2], RAMP_IN)]), N.paverGray); g.position.y = GY; g.receiveShadow = true; site.add(g);
  // pedestrian paving (pink on the plan)
  gfloor(5.55, -4.6, 7.0, 5.3, N.paverBeige, 2.4, 0.012);           // street gate → lobbies
  gfloor(-0.25, 5.3, 14.19, 7.0, N.paverBeige, 2.4, 0.012);          // band between lobby A and lobby B
  gfloor(-0.25, 7.0, 1.1, 8.6, N.paverBeige, 2.4, 0.012); gfloor(12.84, 7.0, 14.19, 8.6, N.paverBeige, 2.4, 0.012);
  gfloor(-19.5, 7.1, -3.0, 8.2, N.paverBeige, 2.4, 0.012);           // west band
  gfloor(16.9, 8.9, 33.9, 10.15, N.paverBeige, 2.4, 0.012); gfloor(32.7, 7.8, 33.9, 8.9, N.paverBeige, 2.4, 0.012);   // east band → pool deck
  gfloor(21.3, 33.0, 47, 34.3, N.paverBeige, 2.4, 0.012);            // south band block C → east gate
  // pool enclosure
  // pool deck (travertine) between the service building and the south lounge
  const D0 = 33.06, D1 = 44.4, DZ0 = 6.2, DZ1 = 30.85;
  gfloor(D0, DZ0, D1, POOL[1], N.travertine, 2.4, 0.014); gfloor(D0, POOL[3], D1, DZ1, N.travertine, 2.4, 0.014);
  gfloor(D0, POOL[1], POOL[0], POOL[3], N.travertine, 2.4, 0.014); gfloor(POOL[2], POOL[1], D1, POOL[3], N.travertine, 2.4, 0.014);
  gfloor(32.15, 10.15, D0, 31.4, N.lawn, 3, 0.03); box(32.15, GY, 10.15, 32.25, GY + 0.12, 31.4, N.curb, { parent: site, cast: false });
  gfloor(32.15, DZ1, 36.4, 31.4, N.lawn, 3, 0.03); gfloor(38.5, DZ1, D1, 31.4, N.lawn, 3, 0.03); gfloor(36.4, DZ1, 38.5, 31.4, N.travertine, 2.4, 0.014);
  gfloor(D1, 6.2, 45.6, 31.4, N.lawn, 3, 0.03);
  box(POOL[0], GY - 1.4, POOL[1], POOL[2], GY + 0.001, POOL[3], N.poolTile, { tile: 0.8, cast: false, parent: site });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(POOL[2] - POOL[0], POOL[3] - POOL[1]).rotateX(-Math.PI / 2), N.water);
  w.position.set((POOL[0] + POOL[2]) / 2, GY - 0.12, (POOL[1] + POOL[3]) / 2); site.add(w);
  for (const [a, b, c, d] of [[POOL[0] - 0.3, POOL[1] - 0.3, POOL[2] + 0.3, POOL[1]], [POOL[0] - 0.3, POOL[3], POOL[2] + 0.3, POOL[3] + 0.3], [POOL[0] - 0.3, POOL[1], POOL[0], POOL[3]], [POOL[2], POOL[1], POOL[2] + 0.3, POOL[3]]]) box(a, GY, b, c, GY + 0.04, d, N.curb, { parent: site, cast: false });
  for (const dz of [0, 0.55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 8, 24, Math.PI), M.chrome); r.position.set(POOL[0] + 0.05, GY + 0.35, 11.0 + dz); r.rotation.y = Math.PI / 2; site.add(r); }
  solid0(POOL[0], POOL[1], POOL[2], POOL[3]);
  // green strips, playground, gravel
  const green = new THREE.Mesh(flatShape([...arc(37.4, 5.0, 9.6, -Math.PI / 2, 0), [47, 48.6], [45.6, 48.6], [45.6, 5.0], ...arc(37.4, 5.0, 8.2, 0, -Math.PI / 2)]), N.lawn);
  green.position.y = GY + 0.02; site.add(green);
  gfloor(38.6, 34.5, 45.6, 48.6, N.lawn, 3, 0.02); gfloor(33.0, 34.5, 38.6, 48.0, N.gravel, 3, 0.018);
  gfloor(39.0, 36.0, 45.0, 47.0, N.rubber, 3, 0.024);
  gfloor(-19.5, -4.6, -18.4, 48.6, N.lawn, 3, 0.02); gfloor(-18.4, 47.4, 47, 48.6, N.lawn, 3, 0.02);
}

/* ---------- fence + gates ---------- */
const bars = [];
function fenceSeg(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.05) return;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.45, 0.25), M.wallOut); m.position.set((x0 + x1) / 2, GY + 0.225, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = m.receiveShadow = true; site.add(m);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), fenceBarsMat); rail.position.set(m.position.x, GY + 1.55, m.position.z); rail.rotation.y = m.rotation.y; site.add(rail);
  const n = Math.floor(len / 0.13); for (let i = 0; i <= n; i++) { const t = i / n; bars.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]); }
  // collision: thin rectangle along the segment (axis aligned enough for our segments, else a chain of points)
  const k = Math.ceil(len / 0.4); for (let i = 0; i < k; i++) { const a = i / k, b = (i + 1) / k; const xa = x0 + (x1 - x0) * a, za = z0 + (z1 - z0) * a, xb = x0 + (x1 - x0) * b, zb = z0 + (z1 - z0) * b; solid0(Math.min(xa, xb) - 0.12, Math.min(za, zb) - 0.12, Math.max(xa, xb) + 0.12, Math.max(za, zb) + 0.12); }
}
function fenceLine(pts, gaps = []) {
  for (let i = 0; i < pts.length - 1; i++) {
    let [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const segs = [[x0, z0, x1, z1]];
    for (const [ga, gb] of gaps) {             // gaps given along x for horizontal runs, along z for vertical runs
      for (let s = segs.length - 1; s >= 0; s--) {
        const [a0, b0, a1, b1] = segs[s], horiz = Math.abs(b1 - b0) < 0.01, lo = horiz ? Math.min(a0, a1) : Math.min(b0, b1), hi = horiz ? Math.max(a0, a1) : Math.max(b0, b1);
        if (ga >= hi || gb <= lo) continue;
        segs.splice(s, 1);
        if (horiz) { if (ga > lo) segs.push([lo, b0, ga, b0]); if (gb < hi) segs.push([gb, b0, hi, b0]); }
        else { if (ga > lo) segs.push([a0, lo, a0, ga]); if (gb < hi) segs.push([a0, gb, a0, hi]); }
      }
    }
    for (const s of segs) fenceSeg(...s);
  }
}
fenceLine([[-19.5, -4.6], [37.4, -4.6]], [[-18.2, -13.8], [5.55, 7.0], [27.7, 32.1]]);
fenceLine(arc(37.4, 5.0, 9.6, -Math.PI / 2, 0, 12));
fenceLine([[47, 5.0], [47, 48.6]], [[33.0, 34.3]]);
fenceLine([[-19.5, 48.6], [47, 48.6]], [[1.6, 6.1], [28.1, 32.6]]);
fenceLine([[-19.5, -4.6], [-19.5, 48.6]]);
{
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 1.1, 0.025), fenceBarsMat, bars.length), m4 = new THREE.Matrix4();
  bars.forEach(([x, z], i) => { m4.makeTranslation(x, GY + 1.0, z); im.setMatrixAt(i, m4); }); im.castShadow = true; site.add(im);
}
// pedestrian gate (bars), mailbox 7×4, sliding vehicle gates parked open
const gateTex = (() => { const c = mkC(256, 256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; for (let x = 4; x < 256; x += 20) g.fillRect(x, 0, 5, 256); g.fillRect(0, 0, 256, 10); g.fillRect(0, 246, 256, 10); g.fillRect(0, 120, 256, 8); const t = toTex(c, false, true); t.repeat.set(0.7, 0.62); return t; })();
const gateMat = S({ color: 0x202224, metalness: 0.5, roughness: 0.5, alphaMap: gateTex, alphaTest: 0.5, side: THREE.DoubleSide }, { out: true });
const gate = addDoor({ hx: 5.58, hz: -4.6, y0: GY, dir: [1, 0], open: [0, 1], w: 1.4, h: 1.6, t: 0.02, mat: gateMat, center: [6.3, -4.6], dist: 2.4, handle: N.dark });
box(7.25, GY, -4.48, 8.75, GY + 1.75, -4.18, N.dark, { parent: site });
{ const c = mkC(256, 256), g = c.getContext('2d'); g.fillStyle = '#2a2b2d'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#111'; g.lineWidth = 3; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(i * 256 / 7, 0); g.lineTo(i * 256 / 7, 256); g.stroke(); } for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(256, j * 64); g.stroke(); } g.fillStyle = '#b9bcc0'; for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 36.6 + 12, j * 64 + 26, 12, 3);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), S({ map: toTex(c, true, false), roughness: 0.5, metalness: 0.3 }, { out: true })); p.position.set(8.0, GY + 1.05, -4.485); p.rotation.y = Math.PI; site.add(p); }
solid0(7.2, -4.5, 8.8, -4.15);
for (const [a, b] of [[-18.2, -13.8], [27.7, 32.1]]) { box(b + 0.1, GY + 0.05, -4.75, b + 4.5, GY + 1.6, -4.71, gateMat, { parent: site }); }

/* ---------- streets ---------- */
{
  const R = (x0, z0, x1, z1, mat, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; site.add(m); return m; };
  R(-120, -14, 140, -6.2, M.asphalt, GY - 0.12); R(48.6, -14, 56.4, 140, M.asphalt, GY - 0.12); R(-120, 50.4, 140, 58.2, M.asphalt, GY - 0.12);
  R(37.4, -6.2, 48.6, 5.0, M.asphalt, GY - 0.12);
  R(-120, -6.2, 37.4, -4.6, M.sidewalk, GY - 0.005); R(47, 5.0, 48.6, 50.4, M.sidewalk, GY - 0.005); R(-120, 48.6, 140, 50.4, M.sidewalk, GY - 0.005);
  R(-120, -16, 140, -14, M.sidewalk, GY - 0.005); R(56.4, -16, 58.4, 140, M.sidewalk, GY - 0.005); R(-120, 58.2, 140, 60.2, M.sidewalk, GY - 0.005);
  const ring = new THREE.Mesh(new THREE.RingGeometry(9.6, 11.2, 32, 1, 0, Math.PI / 2).rotateX(-Math.PI / 2), M.sidewalk); ring.rotation.y = 0; ring.position.set(37.4, GY - 0.005, 5.0);
  ring.geometry.rotateY(Math.PI / 2 * 3); site.add(ring);
  const ringCurb = new THREE.Mesh(new THREE.TorusGeometry(11.2, 0.08, 4, 40, Math.PI / 2), N.curb); ringCurb.rotation.x = Math.PI / 2; ringCurb.rotation.z = -Math.PI / 2; ringCurb.position.set(37.4, GY - 0.05, 5.0); site.add(ringCurb);
  for (const [x0, z0, x1, z1] of [[-120, -6.3, 37.4, -6.1], [48.5, 5.0, 48.7, 50.4], [-120, 50.3, 140, 50.5]]) box(x0, GY - 0.13, z0, x1, GY, z1, N.curb, { parent: site, cast: false });
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.01, 0.15), M.roadLine, 120), m4 = new THREE.Matrix4(); let k = 0;
  for (let x = -110; x < 135 && k < 60; x += 7) { m4.makeTranslation(x, GY - 0.11, -10.1); dash.setMatrixAt(k++, m4); }
  for (let x = -110; x < 135 && k < 120; x += 7) { m4.makeTranslation(x, GY - 0.11, 54.3); dash.setMatrixAt(k++, m4); }
  dash.count = k; site.add(dash);
  // street lamps
  const lampPos = [];
  for (let x = -40; x <= 36; x += 16) lampPos.push([x, -5.0, 1]);
  for (let z = 10; z <= 46; z += 16) lampPos.push([48.2, z, 2]);
  for (const [x, z, s] of lampPos) {
    cyl(x, GY + 2.5, z, 0.05, 0.07, 5, N.pole, { seg: 10, parent: site });
    const arm = box(x - 0.03, GY + 4.95, z - 0.6, x + 0.03, GY + 5.0, z, N.pole, { parent: site });
    if (s === 2) { arm.rotation.y = Math.PI / 2; arm.position.set(x + 0.3, GY + 4.97, z); }
    const hx = s === 2 ? x + 0.6 : x, hz = s === 2 ? z : z - 0.6;
    box(hx - 0.18, GY + 4.88, hz - 0.08, hx + 0.18, GY + 4.95, hz + 0.08, N.lampHead, { parent: site, cast: false });
  }
}

/* ---------- cars ---------- */
function car(x, z, ry, paint, parent = site) {
  const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; parent.add(g);
  rbox(0, 0.6, 0, 4.45, 0.5, 1.82, 0.1, paint, { parent: g });
  rbox(0, 0.34, 0, 4.3, 0.18, 1.7, 0.05, N.tire, { parent: g });
  rbox(-0.25, 1.06, 0, 2.5, 0.48, 1.64, 0.14, N.carGlass, { parent: g });
  rbox(-0.25, 1.31, 0, 2.2, 0.05, 1.56, 0.02, paint, { parent: g });
  for (const s of [-1, 1]) { box(-1.55, 0.83, s * 0.8 - 0.02, 1.05, 0.86, s * 0.8 + 0.02, paint, { parent: g, cast: false }); }
  for (const [a, b] of [[1.38, 0.8], [1.38, -0.8], [-1.38, 0.8], [-1.38, -0.8]]) cyl(a, 0.34, b, 0.34, 0.34, 0.24, N.tire, { rx: Math.PI / 2, seg: 20, parent: g });
  box(2.2, 0.55, -0.75, 2.24, 0.66, -0.45, N.lampHead, { parent: g, cast: false }); box(2.2, 0.55, 0.45, 2.24, 0.66, 0.75, N.lampHead, { parent: g, cast: false });
  return g;
}

/* ---------- trees ---------- */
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
   BUILDING A+B — slabs, upper-floor apartments (massing with real glazing look), verandas, roof
   ===================================================================== */
const VOID_A = [-2.9, -1.9, -0.25, 4.4], VOID_B = [mx(-0.25), -1.9, mx(-2.9), 4.4];
function slabRects(lvl0) {
  const r = [[-13.2, -1.9, -2.9, 16.9], [-0.25, -1.9, 14.19, 6.75], [-0.25, 6.75, 1.1, 8.2], [12.84, 6.75, 14.19, 8.2], [-0.25, 8.2, 14.19, 16.9], [16.84, -1.9, 27.14, 16.9]];
  if (lvl0) r.push([-2.9, 4.4, -0.25, 5.0], [-2.9, 5.0, -2.0, 6.6], [-0.9, 5.0, -0.25, 6.6], [-2.9, 6.6, -0.25, 16.9], [14.19, 4.4, 16.84, 5.0], [15.94, 5.0, 16.84, 6.6], [14.19, 5.0, 14.84, 6.6], [14.19, 6.6, 16.84, 16.9]);
  else r.push([-2.9, 4.4, -0.25, 16.9], [14.19, 4.4, 16.84, 16.9]);
  return r;
}
const massMats = [N.white, N.white, N.white, N.white, N.facade, N.facade];
const massMatsAll = [N.facade, N.facade, N.white, N.white, N.facade, N.facade];
function massBox(x0, z0, x1, z1, y0, all = false, parent = scene) {
  const h = 2.85, m = new THREE.Mesh(boxUV(x1 - x0, h, z1 - z0, 3.2), all ? massMatsAll : massMats);
  m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const railMat = M.glass;
function railRun(x0, z0, x1, z1, y0) {
  const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.05) return;
  const ry = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), railMat); g.position.set(cx, y0 + 0.55, cz); g.rotation.y = ry; scene.add(g);
  const c = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.04), M.steel); c.position.set(cx, y0 + 1.06, cz); c.rotation.y = ry; scene.add(c);
}
const LV = [0, FL, 2 * FL, 3 * FL];
// first-floor slab = ground-floor soffit
for (const r of slabRects(true)) box(r[0], -0.35, r[1], r[2], -0.01, r[3], N.soffit, { tile: 3 });
// upper slabs + roof
for (const y of [FL, 2 * FL, 3 * FL, 4 * FL]) for (const r of slabRects(false)) box(r[0], y - 0.35, r[1], r[2], y - 0.01, r[3], y === 4 * FL ? N.white : N.slabEdge, { tile: 3 });
// apartments around A103 on floor 1, all apartments on floors 2–4
{
  const F1 = [[-13.2, -0.15, -3.15, 15.2], [-3.15, 9.95, -0.1, 15.2], [-0.1, 8.35, 1.1, 15.2], [1.1, 8.2, 6.97, 15.2], [6.97, -0.15, 14.19, 6.75], [6.97, 8.2, 12.84, 15.2], [12.84, 4.4, 16.84, 15.2], [16.84, -0.15, 27.14, 15.2]];
  const FU = [[-13.2, -0.15, -2.9, 15.2], [-2.9, 4.4, 1.1, 15.2], [-0.25, -0.15, 6.97, 6.75], [1.1, 8.2, 12.84, 15.2], [6.97, -0.15, 14.19, 6.75], [12.84, 4.4, 16.84, 15.2], [16.84, -0.15, 27.14, 15.2]];
  for (const r of F1) { massBox(r[0], r[1], r[2], r[3], 0); cap(r[0], r[1], r[2], r[3]); solid(r[0], r[1], r[2], r[3]); }
  for (const y of LV.slice(1)) for (const r of FU) massBox(r[0], r[1], r[2], r[3], y);
  // verandas: glass rails + party-wall dividers
  for (const y of LV) {
    const N1 = y === 0 ? [[-13.2, -2.9], [6.97, 14.19], [16.84, 27.14]] : [[-13.2, -2.9], [-0.25, 14.19], [16.84, 27.14]];
    for (const [a, b] of N1) railRun(a, -1.9, b, -1.9, y);
    railRun(-13.2, 16.9, 27.14, 16.9, y);
    for (const x of [-13.2, -2.9, 16.84, 27.14]) { railRun(x, -1.9, x, -0.15, y); railRun(x, 15.2, x, 16.9, y); }
    if (y > 0) railRun(-0.25, -1.9, -0.25, -0.15, y);
    railRun(14.19, -1.9, 14.19, -0.15, y);
    box(6.72, y, -1.9, 7.22, y + 2.85, -0.15, N.white); box(6.72, y, 15.2, 7.22, y + 2.85, 16.9, N.white);
    if (y > 0) for (const sgn of [0, 1]) { /* soffit lights on veranda ceilings above */ }
  }
  solid(6.72, -1.9, 7.22, -0.15);
  // roof parapet
  const yR = 4 * FL;
  box(-13.2, yR, -1.9, 27.14, yR + 0.9, -1.7, N.white); box(-13.2, yR, 16.7, 27.14, yR + 0.9, 16.9, N.white);
  box(-13.2, yR, -1.9, -13.0, yR + 0.9, 16.9, N.white); box(26.94, yR, -1.9, 27.14, yR + 0.9, 16.9, N.white);
  box(4.0, yR, 9.5, 10.0, yR + 1.6, 13.5, N.white); box(-2.6, yR, 5.0, -0.5, yR + 1.8, 9.0, N.white); box(mx(-0.5), yR, 5.0, mx(-2.6), yR + 1.8, 9.0, N.white);
}

/* =====================================================================
   GROUND FLOOR (pilotis): cores, lobby A, storage, planters, columns, parking
   ===================================================================== */
// columns
{
  const xs = [-13.0, -10.1, -7.25, 5.2, 8.75, 21.2, 24.0, 27.0];
  for (const z of [0.0, 15.3]) for (const x of xs) gbox(x - 0.15, z, x + 0.15, z + 0.6, 2.85, N.column, { cap: true });
  for (const x of [-13.0, -7.25, 21.2, 27.0]) gbox(x - 0.15, 10.6, x + 0.15, 11.2, 2.85, N.column, { cap: true });
}
// --- core A: storage A101, lift shaft, lobby, stairs
gbox(-2.85, 2.9, -0.25, 4.9, 2.85, N.core, { cap: true });
box(-0.24, GY, 3.6, -0.2, GY + 2.1, 4.4, N.woodG, { parent: site });
gbox(-2.9, 4.9, -2.0, 6.6, 2.85, M.concrete, { cap: true }); gbox(-0.9, 4.9, -0.25, 6.6, 2.85, M.concrete, { cap: true }); gbox(-2.0, 4.9, -0.9, 5.0, 2.85, M.concrete, { cap: true });
gbox(-3.0, 6.6, -1.85, 6.75, 2.85, N.wallG, { cap: true }); gbox(-1.05, 6.6, -0.1, 6.75, 2.85, N.wallG, { cap: true });
box(-1.85, GY + 2.1, 6.6, -1.05, -0.35, 6.75, N.wallG);
frame(-1.85, 6.6, -1.05, 6.75, 2.1, N.steelG); for (const o of scene.children.slice(-3)) o.position.y += GY;
const landing0 = { L: box(-1.85, GY, 6.77, -1.45, GY + 2.08, 6.81, N.steelG), R: box(-1.45, GY, 6.77, -1.05, GY + 2.08, 6.81, N.steelG), k: 0 };
box(-0.85, GY + 1.05, 6.81, -0.78, GY + 1.2, 6.825, M.lift, { cast: false });
// lobby walls with glass entrance doors on both sides (z 7.2–8.3)
for (const [x0, x1] of [[-3.0, -2.85], [-0.25, -0.1]]) { gbox(x0, 6.75, x1, 7.2, 2.85, N.wallG, { cap: true }); gbox(x0, 8.3, x1, 11.4, 2.85, N.wallG, { cap: true }); box(x0, GY + 2.3, 7.2, x1, -0.35, 8.3, N.wallG); }
const glassDoors = [];
for (const x of [-2.925, -0.175]) {
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.28), M.glass), b = a.clone();
  a.rotation.y = b.rotation.y = Math.PI / 2; a.position.set(x, GY + 1.15, 7.475); b.position.set(x, GY + 1.15, 8.025); scene.add(a, b);
  const fa = box(x - 0.02, GY, 7.2, x + 0.02, GY + 2.3, 7.24, M.alu); const fb = box(x - 0.02, GY, 8.26, x + 0.02, GY + 2.3, 8.3, M.alu);
  glassDoors.push({ a, b, x, k: 0 });
}
gbox(-3.0, 11.4, -0.1, 11.55, 2.85, N.wallG, { cap: true });
box(-2.3, GY, 11.38, -1.3, GY + 2.1, 11.4, N.woodG);
gbox(-3.0, 11.55, -0.1, 16.0, 2.85, N.core, { cap: true });
floor(-2.85, 6.75, -0.25, 11.4, N.stoneG, 2.4, GY + 0.015);
ceil(-2.85, 6.75, -0.25, 11.4, N.wallG, -0.36);
downlights([[-2.1, 7.6], [-1.0, 7.6], [-2.1, 9.0], [-1.0, 9.0], [-2.1, 10.5], [-1.0, 10.5]], -0.36);
box(-2.85, GY, 8.6, -2.82, GY + 2.6, 10.9, N.woodG, { cast: false });
rbox(-2.6, GY + 0.45, 9.75, 0.42, 0.06, 1.3, 0.01, N.woodG); solid0(-2.85, 9.0, -2.35, 10.5);
{ const p = plant(-0.55, 10.9, 1.2, M.potDark); p.position.y = GY; solid0(-0.75, 10.7, -0.25, 11.2); }
textPlate('LOBBY A', 0.7, 0.16, -0.098, GY + 2.5, 7.75, Math.PI / 2, '#16181a', '#e8dcc2');
textPlate('מעלית', 0.36, 0.11, -1.45, GY + 2.3, 6.752, 0);
// core B (mirrored, closed)
gbox(mx(-0.25), 2.9, mx(-3.0), 16.0, 2.85, N.core, { cap: true });
for (const z of [7.2]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.28), M.glass); d.rotation.y = Math.PI / 2; d.position.set(mx(-0.25) - 0.01, GY + 1.15, 7.75); scene.add(d); }
textPlate('LOBBY B', 0.7, 0.16, mx(-0.25) - 0.012, GY + 2.5, 7.75, -Math.PI / 2, '#16181a', '#e8dcc2');
// planters under the garden voids (trees grow up past the first floor)
for (const [x0, x1] of [[-2.85, -0.05], [mx(-0.05), mx(-2.85)]]) {
  gbox(x0, -0.1, x1, 2.7, 0.45, N.white, { cap: true }); box(x0 + 0.08, GY + 0.44, -0.02, x1 - 0.08, GY + 0.46, 2.62, M.soil, { cast: false });
  const cx = (x0 + x1) / 2; cyl(cx, GY + 3.2, 1.3, 0.13, 0.2, 6.4, M.trunk, { seg: 10 });
  const R = mulberry32((cx * 100) | 0);
  for (let k = 0; k < 16; k++) { const a = R() * 6.28, rr = 0.2 + R() * 0.55; sph(cx + Math.cos(a) * rr, 3.6 + R() * 3.0, 1.0 + Math.sin(a) * rr * 2.2, 0.62, 0.55, 0.62, N.leafVoid, { geo: leafGeo }); }
}
// light-well planter (open to the sky through all floors) with palms
gbox(1.1, 7.0, 12.84, 8.6, 0.35, N.white, { cap: true }); box(1.18, GY + 0.34, 7.08, 12.76, GY + 0.36, 8.52, M.soil, { cast: false });
for (const x of [2.2, 4.3, 6.4, 8.5, 10.6]) palm(x + 0.5, 7.8, 5.2 + (x % 3) * 0.6, scene, GY + 0.35);
{ const b2 = mulberry32(3), bush = new THREE.InstancedMesh(leafGeo, leafInst, 26), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < 26; i++) { const r = 0.25 + b2() * 0.25; m4.compose(new THREE.Vector3(1.4 + b2() * 11.1, GY + 0.36 + r * 0.6, 7.3 + b2() * 1.0), q, new THREE.Vector3(r, r * 0.8, r)); bush.setMatrixAt(i, m4); c.setHSL(0.25 + b2() * 0.05, 0.42, 0.18 + b2() * 0.1); bush.setColorAt(i, c); }
  bush.castShadow = true; scene.add(bush); }
textPlate('A103 · A104 · B101 · B102', 2.2, 0.22, 6.97, GY + 0.62, 6.995, Math.PI, '#1c1d1f', '#e8dcc2');
// storage rooms
function storeRow(x0, z0, x1, z1, n, doorFace) {
  gbox(x0, z0, x1, z1, 2.85, N.core, { cap: true });
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.25, b = a + 0.8; if (doorFace === 's') box(a, GY, z1, b, GY + 2.05, z1 + 0.02, N.woodG); else box(a, GY, z0 - 0.02, b, GY + 2.05, z0, N.woodG); }
}
storeRow(1.1, 8.6, 12.84, 10.5, 8, 's');
storeRow(-7.3, 4.4, -3.0, 6.3, 3, 's'); storeRow(-7.3, 8.2, -3.0, 10.9, 3, 'n');
storeRow(mx(-3.0), 4.4, mx(-7.3), 6.3, 3, 's'); storeRow(mx(-3.0), 8.2, mx(-7.3), 10.9, 3, 'n');
gbox(6.1, 11.3, 8.4, 16.2, 2.85, N.core, { cap: true });
// parking lines + parked cars
const lines = [];
const bays = (x0, x1, z0, z1, n) => { const w = (x1 - x0) / n; for (let i = 0; i <= n; i++) lines.push([x0 + i * w, z0, x0 + i * w, z1]); lines.push([x0, z1, x1, z1]); return Array.from({ length: n }, (_, i) => [x0 + (i + 0.5) * w, (z0 + z1) / 2]); };
const spots = [
  ...bays(-12.85, -7.4, 0.6, 5.4, 2), ...bays(-7.1, -3.05, 0.6, 4.3, 1), ...bays(0.0, 5.05, 0.6, 5.2, 2), ...bays(8.9, 13.9, 0.6, 5.2, 2), ...bays(16.95, 21.05, 0.6, 4.3, 1), ...bays(21.35, 26.85, 0.6, 5.4, 2),
  ...bays(-12.85, -7.4, 11.3, 15.2, 2), ...bays(0.75, 6.0, 11.3, 15.9, 2), ...bays(8.5, 13.4, 11.3, 15.9, 2), ...bays(16.95, 21.05, 11.3, 15.9, 1), ...bays(21.35, 26.85, 11.3, 15.2, 2),
  ...bays(6.0, 27.0, 22.6, 27.2, 9)
];
lines.push([7.3, 0.6, 7.3, 5.2]);
{
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.004, 1), N.paint, lines.length), m4 = new THREE.Matrix4();
  lines.forEach(([x0, z0, x1, z1], i) => { const w = Math.max(0.1, Math.abs(x1 - x0)), d = Math.max(0.1, Math.abs(z1 - z0)); m4.makeScale(w, 1, d); m4.setPosition((x0 + x1) / 2, GY + 0.014, (z0 + z1) / 2); im.setMatrixAt(i, m4); });
  site.add(im);
  const hatch = gfloor(7.3, 0.6, 8.9, 5.2, N.paint, 1, 0.013); hatch.scale.set(1, 1, 1);
  const blue = gfloor(9.5, 3.0, 10.9, 4.4, N.paintBlue, 1, 0.016);
}
{
  const R = mulberry32(8), used = [1, 3, 4, 7, 9, 11, 12, 14, 16, 19, 22, 24, 25, 27];
  for (const i of used) { const s = spots[i]; if (!s) continue; const front = s[1] < 6 ? -1 : s[1] < 18 ? 1 : -1; const c = car(s[0], s[1], Math.PI / 2 + (R() - 0.5) * 0.04, carPaints[(R() * carPaints.length) | 0]); solid0(s[0] - 0.95, s[1] - 2.3, s[0] + 0.95, s[1] + 2.3); }
  for (const x of [-30, -18, 14, 24]) car(x, -7.3, 0, carPaints[(R() * carPaints.length) | 0], city);
}
// ground-floor downlights under the slab along the walk
downlights([[6.3, -1.0], [6.3, 1.5], [6.3, 4.0], [3.0, 6.1], [10.6, 6.1], [0.4, 7.8]], -0.36);

/* =====================================================================
   POOL AREA, SERVICE BUILDING, REFUSE, PLAYGROUND
   ===================================================================== */
function lounger(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; site.add(g);
  box(-0.95, 0.22, -0.33, 0.95, 0.3, 0.33, N.white, { parent: g });
  rbox(-0.05, 0.36, 0, 1.75, 0.08, 0.6, 0.03, N.fabricOut, { parent: g });
  rbox(-0.8, 0.55, 0, 0.55, 0.06, 0.6, 0.03, N.fabricOut, { parent: g, rz: 0.75 });
  for (const [a, b] of [[-0.85, -0.28], [-0.85, 0.28], [0.85, -0.28], [0.85, 0.28]]) box(a - 0.03, 0, b - 0.03, a + 0.03, 0.22, b + 0.03, N.white, { parent: g });
}
// west deck: 5 pairs of sun loungers with umbrellas (backrest to the west), as on the pool plan
for (const [z1, z2, zu] of [[12.57, 13.89, 13.24], [15.4, 16.63, 15.98], [18.24, 19.56, 18.85], [20.78, 22.04, 21.36], [23.43, 24.75, 24.05]]) {
  lounger(34.29, z1, 0); lounger(34.29, z2, 0); solid0(33.25, z1 - 0.34, 35.33, z2 + 0.34);
  cyl(33.8, GY + 1.2, zu, 0.025, 0.025, 2.4, N.dark, { seg: 8, parent: site });
  const u = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.42, 8, 1, true), N.umbrella); u.position.set(33.8, GY + 2.3, zu); u.castShadow = true; site.add(u);
}
// east deck: lounger + three lounge cubes
lounger(43.35, 14.5, -1.15); solid0(42.6, 13.6, 44.1, 15.4);
for (const [x, z] of [[43.5, 16.5], [43.2, 19.1], [43.1, 21.7]]) { rbox(x, GY + 0.22, z, 0.7, 0.44, 0.7, 0.06, N.fabricOut, { parent: site, ry: 0.45 }); solid0(x - 0.45, z - 0.45, x + 0.45, z + 0.45); }
{ // south lounge (plan: corner sofas, armchairs, coffee tables)
  const sofa = (x, z, w, ry) => { const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; site.add(g); rbox(0, 0.22, 0, w, 0.44, 0.82, 0.05, N.dark, { parent: g }); rbox(0, 0.5, 0.05, w - 0.1, 0.14, 0.72, 0.05, N.fabricOut, { parent: g }); rbox(0, 0.72, 0.35, w, 0.45, 0.14, 0.05, N.fabricOut, { parent: g }); };
  const chair = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, GY, z); g.rotation.y = ry; site.add(g); rbox(0, 0.22, 0, 0.75, 0.44, 0.75, 0.08, N.dark, { parent: g }); rbox(0, 0.5, 0.04, 0.62, 0.13, 0.62, 0.06, N.fabricOut, { parent: g }); rbox(0, 0.66, 0.31, 0.75, 0.34, 0.14, 0.06, N.fabricOut, { parent: g }); };
  sofa(33.7, 28.3, 1.95, Math.PI / 2); box(33.35, GY, 30.05, 33.85, GY + 0.45, 30.55, M.deck, { parent: site });
  chair(34.76, 30.3, Math.PI); chair(35.6, 30.3, Math.PI);
  chair(39.1, 28.5, -Math.PI / 2); chair(39.1, 29.6, -Math.PI / 2);
  box(40.6, GY, 28.1, 41.65, GY + 0.38, 29.4, M.deck, { parent: site }); box(41.9, GY, 28.55, 42.3, GY + 0.45, 29.05, N.white, { parent: site });
  sofa(41.5, 30.3, 2.4, Math.PI); chair(43.4, 27.95, Math.PI / 2); chair(43.4, 29.1, Math.PI / 2);
  solid0(33.2, 27.3, 34.2, 29.3); solid0(33.3, 29.9, 36.0, 30.8); solid0(38.6, 28.0, 42.4, 29.5); solid0(40.2, 29.85, 42.8, 30.8); solid0(42.9, 27.5, 43.9, 29.6);
}
treeRound(34.5, 9.4, 3.2, 1.2); treeRound(34.2, 26.3, 3.4, 1.3); treeRound(43.5, 26.3, 3.4, 1.3); treeRound(43.4, 11.9, 2.6, 1.0);
for (const [x, z] of [[34.5, 9.4], [34.2, 26.3], [43.5, 26.3], [43.4, 11.9]]) solid0(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
// service building (pool plan): WC + showers, storage, common room with gym equipment; BBQ along its south side; dining tables to the east
{
  const x0 = 32.77, x1 = 41.38, z0 = 0.7, z1 = 6.2;
  gbox(x0, z0, x1, z1, 3.0, N.white, { cap: true });
  box(x0 - 0.3, GY + 3.0, z0 - 0.3, x1 + 0.3, GY + 3.2, z1 + 0.6, N.white, { parent: site });
  box(x0 + 0.2, GY + 0.3, z1, x0 + 3.0, GY + 2.7, z1 + 0.01, N.woodOut, { parent: site, cast: false });
  for (const x of [x0 + 0.4, x0 + 1.4]) box(x, GY, z1, x + 0.8, GY + 2.1, z1 + 0.02, N.dark, { parent: site });
  box(35.1, GY, z1, 35.9, GY + 2.1, z1 + 0.02, N.dark, { parent: site });
  const gw = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.3), M.glass); gw.rotation.y = Math.PI / 2; gw.position.set(x1 + 0.011, GY + 1.3, 3.1); site.add(gw);
  box(x1, GY, 1.2, x1 + 0.03, GY + 2.5, 1.26, N.dark, { parent: site }); box(x1, GY, 4.94, x1 + 0.03, GY + 2.5, 5.0, N.dark, { parent: site });
  box(37.6, GY, z1, 41.3, GY + 0.9, z1 + 0.65, M.calacatta, { parent: site }); box(38.6, GY + 0.9, z1 + 0.08, 39.8, GY + 1.0, z1 + 0.55, N.dark, { parent: site }); solid0(37.6, z1, 41.3, z1 + 0.65);
  for (const z of [1.4, 3.7, 6.1]) { cyl(43.08, GY + 0.74, z, 0.45, 0.45, 0.04, N.white, { parent: site }); cyl(43.08, GY + 0.37, z, 0.05, 0.05, 0.74, N.dark, { seg: 8, parent: site }); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.3; rbox(43.08 + Math.cos(a) * 0.7, GY + 0.42, z + Math.sin(a) * 0.7, 0.42, 0.06, 0.42, 0.02, N.dark, { parent: site }); } solid0(42.4, z - 0.75, 43.8, z + 0.75); }
  // refuse & recycling room
  gbox(33.0, -4.4, 38.2, -1.4, 2.3, N.woodOut, { cap: true });
}
// playground: climbing frame with slide, swings
{
  const P0 = (x, z, h) => box(x - 0.06, GY, z - 0.06, x + 0.06, GY + h, z + 0.06, N.woodOut, { parent: site });
  for (const [x, z] of [[40.4, 38.2], [42.0, 38.2], [40.4, 39.8], [42.0, 39.8]]) P0(x, z, 2.8);
  box(40.3, GY + 1.2, 38.1, 42.1, GY + 1.28, 39.9, N.woodOut, { parent: site });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.8, 4), N.red); roof.position.set(41.2, GY + 3.1, 39.0); roof.rotation.y = Math.PI / 4; roof.castShadow = true; site.add(roof);
  const slide = box(-0.3, -0.03, 0, 0.3, 0.03, 2.6, N.yellow, { parent: site }); slide.position.set(41.2, GY + 0.65, 41.0); slide.rotation.x = 0.5;
  for (let i = 0; i < 5; i++) box(39.8, GY + 0.25 + i * 0.24, 38.6, 40.3, GY + 0.28 + i * 0.24, 39.4, N.blue, { parent: site });
  for (const x of [39.8, 42.6]) { const l1 = box(-0.04, 0, -0.04, 0.04, 2.4, 0.04, N.dark, { parent: site }); l1.position.set(x, GY + 1.15, 43.3); l1.rotation.x = 0.25; const l2 = l1.clone(); l2.rotation.x = -0.25; l2.position.z = 44.5; site.add(l2); }
  cyl(41.2, GY + 2.3, 43.9, 0.04, 0.04, 2.9, N.dark, { rz: Math.PI / 2, seg: 8, parent: site });
  for (const x of [40.6, 41.8]) { box(x - 0.25, GY + 0.45, 43.75, x + 0.25, GY + 0.5, 44.05, N.dark, { parent: site }); cyl(x - 0.2, GY + 1.4, 43.9, 0.006, 0.006, 1.85, N.dark, { seg: 4, parent: site, cast: false }); cyl(x + 0.2, GY + 1.4, 43.9, 0.006, 0.006, 1.85, N.dark, { seg: 4, parent: site, cast: false }); }
  solid0(39.7, 37.9, 42.2, 42.4); solid0(39.7, 43.1, 42.7, 44.7);
  box(33.3, GY, 34.9, 36.3, GY + 2.4, 41.2, N.white, { parent: site }); solid0(33.3, 34.9, 36.3, 41.2); cap0(33.3, 34.9, 36.3, 41.2);
  for (const [x, z] of [[44.8, 36.2], [37.6, 46.8], [44.6, 46.6]]) { treeRound(x, z, 3.6, 1.6); solid0(x - 0.2, z - 0.2, x + 0.2, z + 0.2); }
}
// hedges along the curved NE boundary and the east fence
{
  const pts = [...arc(37.4, 5.0, 8.9, -Math.PI / 2 + 0.1, -0.05, 14).map(p => [...p]), ...Array.from({ length: 22 }, (_, i) => [46.3, 6 + i * 1.95])].filter(([x, z]) => !(z > 32.5 && z < 34.8));
  const im = new THREE.InstancedMesh(leafGeo, leafInst, pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), R = mulberry32(19);
  pts.forEach(([x, z], i) => { const r = 0.75 + R() * 0.3; m4.compose(new THREE.Vector3(x, GY + r * 0.7, z), q, new THREE.Vector3(r, r, r)); im.setMatrixAt(i, m4); c.setHSL(0.26, 0.45, 0.2 + R() * 0.08); im.setColorAt(i, c); });
  im.castShadow = true; site.add(im);
}

/* =====================================================================
   BLOCK C (south) — pilotis + 4 floors (massing)
   ===================================================================== */
{
  const cx0 = 5.75, cx1 = 27.8, cz0 = 22.0, cz1 = 44.3;
  for (const x of [6.0, 10.2, 14.4, 18.6, 22.8, 27.5]) for (const z of [22.2, 43.5]) gbox(x - 0.15, z, x + 0.15, z + 0.6, 2.85, N.column, { cap: true });
  gbox(12.0, 27.4, 25.6, 33.0, 2.85, N.core, { cap: true });
  box(20.6, GY, 33.0, 21.5, GY + 2.08, 33.03, N.steelG); textPlate('C', 0.3, 0.3, 21.05, GY + 2.5, 33.035, 0, '#16181a', '#e8dcc2');
  storeRow(13.3, 34.8, 20.7, 36.4, 4, 's');
  treeRound(23.9, 35.6, 3.2, 1.3); solid0(23.6, 35.3, 24.2, 35.9);
  for (const r of [[cx0, cz0, cx1, cz1]]) {
    box(r[0], -0.35, r[1], r[2], -0.01, r[3], N.soffit, { tile: 3 });
    for (const y of [FL, 2 * FL, 3 * FL, 4 * FL]) box(r[0], y - 0.35, r[1], r[2], y - 0.01, r[3], N.slabEdge, { tile: 3 });
  }
  for (const y of LV) {
    massBox(6.9, 23.4, 26.6, 42.9, y, true);
    railRun(cx0, cz0, cx1, cz0, y); railRun(cx0, cz1, cx1, cz1, y); railRun(cx0, cz0, cx0, cz1, y); railRun(cx1, cz0, cx1, cz1, y);
  }
  const yR = 4 * FL;
  box(cx0, yR, cz0, cx1, yR + 0.9, cz0 + 0.2, N.white); box(cx0, yR, cz1 - 0.2, cx1, yR + 0.9, cz1, N.white); box(cx0, yR, cz0, cx0 + 0.2, yR + 0.9, cz1, N.white); box(cx1 - 0.2, yR, cz0, cx1, yR + 0.9, cz1, N.white);
  for (const s of [[8.0, 37.0], [11.0, 39.5], [24.5, 40.0], [16.0, 41.5]]) { car(s[0], s[1], Math.PI / 2, carPaints[(s[0] | 0) % carPaints.length]); solid0(s[0] - 0.95, s[1] - 2.3, s[0] + 0.95, s[1] + 2.3); }
}
/* =====================================================================
   RAMP + UNDERGROUND PARKING (Block C basement plan)
   ===================================================================== */
const solidsB = [], capsB = [];
const solidB = (x0, z0, x1, z1) => solidsB.push([x0, z0, x1, z1]);
const bbox = (x0, z0, x1, z1, mat, o = {}) => { const m = box(x0, BY, z0, x1, o.top ?? -3.5, z1, mat, { tile: o.tile }); if (o.solid !== false) solidB(x0, z0, x1, z1); if (o.cap !== false) capsB.push([x0, z0, x1, z1]); return m; };
{
  const groove = (() => { const c = mkC(256), g = c.getContext('2d'); g.fillStyle = '#8f8d89'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6d6b67'; for (let i = 0; i < 8; i++) { g.save(); g.translate(0, i * 32); g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 14); g.lineTo(256, 0); g.lineTo(256, 6); g.lineTo(128, 20); g.lineTo(0, 6); g.fill(); g.restore(); } clouds(g, 256, mulberry32(4), '0,0,0', 10, 0.03, 0.08, 20, 60); const t = toTex(c); t.repeat.set(1.3, 6); return t; })();
  N.ramp = S({ map: groove, roughness: 0.92 }, { out: true });
  N.rampWall = S({ color: 0xc4c1bb, roughness: 0.95 }, { out: true });
  N.epoxy = P({ color: 0xa9adb2, roughness: 0.3, clearcoat: 0.35 }, { room: 'basement' });
  N.bwall = S({ color: 0xcfccc6, roughness: 0.95 }, { room: 'basement' });
  N.bceil = S({ color: 0xbcbab5, roughness: 1 }, { room: 'basement' });
  N.bline = S({ color: 0xf0f0ea, roughness: 0.7 }, { room: 'basement' });
  N.byellow = S({ color: 0xe0b62c, roughness: 0.6 }, { room: 'basement' });
  N.bdoor = S({ color: 0x5a5e63, metalness: 0.4, roughness: 0.5 }, { room: 'basement' });
  N.tube = B({ color: 0xffffff }, { room: 'basement' });
  // ramp surface + side walls (parapet 1.0 m above the yard) + closing wall at the yard where it dives under the slab
  const dz = RAMP[3] - RAMP[1], dy = GY - BY, L = Math.hypot(dz, dy);
  const rg = new THREE.PlaneGeometry(RAMP[2] - RAMP[0], L).rotateX(-Math.PI / 2), rm = new THREE.Mesh(rg, N.ramp);
  rm.position.set((RAMP[0] + RAMP[2]) / 2, (GY + BY) / 2, (RAMP[1] + RAMP[3]) / 2); rm.rotation.x = Math.atan2(dy, dz); rm.receiveShadow = true; site.add(rm);
  for (const [x0, x1] of [[RAMP[0] - 0.15, RAMP[0]], [RAMP[2], RAMP[2] + 0.15]]) {
    box(x0, BY, RAMP[1], x1, GY + 1.0, RAMP[3], N.rampWall, { tile: 3 });
    solid0(x0, RAMP[1], x1, RAMP_IN + 0.25); solidB(x0, RAMP[1], x1, RAMP[3]); cap0(x0, RAMP[1], x1, RAMP_IN); capsB.push([x0, RAMP[1], x1, RAMP[3]]);
    box(x0, GY + 1.0, RAMP[1], x1, GY + 1.04, RAMP_IN, M.steel, { parent: site });
  }
  box(RAMP[0], GY - 0.3, RAMP_IN, RAMP[2], GY + 1.0, RAMP_IN + 0.25, N.rampWall); solid0(RAMP[0], RAMP_IN, RAMP[2], RAMP_IN + 0.25); cap0(RAMP[0], RAMP_IN, RAMP[2], RAMP_IN + 0.25);
  textPlate('חניון תת־קרקעי · C', 2.2, 0.32, 30.0, GY + 0.6, RAMP_IN - 0.002, Math.PI, '#16181a', '#e8dcc2');
  // basement floor / ceiling
  const R = [[0.64, 33.78, 38.86, 44.73], [14.27, 29.98, 27.76, 33.78], [14.27, 28.16, 18.62, 29.98], [27.76, 28.86, 38.86, 33.78]];
  for (const r of R) { floor(r[0], r[1], r[2], r[3], N.epoxy, 3, BY); ceil(r[0], r[1], r[2], r[3], N.bceil, -3.5); }
  // perimeter walls
  bbox(0.39, 33.53, 0.64, 44.98, N.bwall); bbox(0.39, 44.73, 39.11, 44.98, N.bwall); bbox(38.86, 28.61, 39.11, 44.98, N.bwall);
  bbox(32.0, 28.61, 38.86, 28.86, N.bwall); bbox(27.51, 28.61, 28.0, 29.98, N.bwall);
  bbox(18.62, 29.73, 27.51, 29.98, N.bwall); bbox(14.02, 27.91, 18.87, 28.16, N.bwall); bbox(14.02, 28.16, 14.27, 33.78, N.bwall);
  bbox(0.39, 33.53, 14.27, 33.78, N.bwall); bbox(18.62, 28.16, 18.87, 29.98, N.bwall);
  // core: stairs, lift C, electrical rooms; storage rooms; utility room
  bbox(14.27, 28.16, 18.62, 31.9, N.bwall); box(15.9, BY, 31.9, 16.8, BY + 2.05, 31.92, N.bdoor);
  bbox(19.6, 29.98, 22.7, 32.0, M.concrete); box(20.7, BY, 32.0, 21.6, BY + 2.08, 32.03, N.steelG); textPlate('C', 0.3, 0.3, 21.15, BY + 2.4, 32.035, 0, '#16181a', '#e8dcc2');
  bbox(22.9, 29.98, 27.51, 34.1, N.bwall); for (const z of [30.6, 32.3]) box(22.88, BY, z, 22.9, BY + 2.05, z + 0.8, N.bdoor);
  bbox(0.78, 38.7, 7.24, 40.9, N.bwall); bbox(0.78, 42.3, 7.24, 44.5, N.bwall);
  for (let i = 0; i < 4; i++) { const x = 1.0 + i * 1.6; box(x, BY, 40.9, x + 0.8, BY + 2.0, 40.92, N.bdoor); box(x, BY, 42.28, x + 0.8, BY + 2.0, 42.3, N.bdoor); }
  bbox(32.95, 40.1, 38.86, 44.73, N.bwall); box(33.6, BY, 40.08, 34.5, BY + 2.05, 40.1, N.bdoor);
  for (const [x, z] of [[15.95, 34.06], [11.6, 42.5], [15.95, 42.5], [23.1, 42.5], [27.6, 42.5], [33.4, 33.9], [7.0, 33.9], [12.6, 33.9]]) {
    bbox(x - 0.15, z - 0.3, x + 0.15, z + 0.3, N.bwall); box(x - 0.16, BY, z - 0.31, x + 0.16, BY + 0.5, z + 0.31, N.byellow);
  }
  // parking bays + cars
  const ln = [];
  const bayRow = (xs, z0, z1) => { for (const [a, b] of xs) { ln.push([a, z0, a, z1], [b, z0, b, z1]); } };
  bayRow([[8.5, 11.0], [12.2, 14.7], [16.8, 19.3], [19.3, 21.85], [24.2, 26.8], [28.5, 31.0]], 39.4, 44.6);
  ln.push([0.9, 34.2, 6.1, 34.2], [0.9, 36.9, 6.1, 36.9]);
  for (const z of [30.7, 33.2, 34.3, 36.9, 39.5]) ln.push([33.4, z, 38.6, z]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.004, 1), N.bline, ln.length), m4 = new THREE.Matrix4();
  ln.forEach(([x0, z0, x1, z1], i) => { m4.makeScale(Math.max(0.1, Math.abs(x1 - x0)), 1, Math.max(0.1, Math.abs(z1 - z0))); m4.setPosition((x0 + x1) / 2, BY + 0.006, (z0 + z1) / 2); im.setMatrixAt(i, m4); }); scene.add(im);
  for (const [x, z, ry, c] of [[9.75, 42.0, Math.PI / 2, 2], [17.95, 42.0, Math.PI / 2, 0], [25.5, 42.0, Math.PI / 2, 3], [36.0, 35.6, 0, 1], [3.5, 35.55, 0, 5]]) {
    const g = car(x, z, ry, carPaints[c], scene); g.position.y = BY;
    if (ry) solidB(x - 0.95, z - 2.3, x + 0.95, z + 2.3); else solidB(x - 2.3, z - 0.95, x + 2.3, z + 0.95);
  }
  // LED tube lights
  const tubes = []; for (let x = 3; x < 38; x += 4) for (const z of [35.5, 38.5, 42.0]) tubes.push([x, z]); for (let x = 29; x < 38; x += 4) tubes.push([x, 31.0]);
  const ti = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.04, 0.06), N.tube, tubes.length);
  tubes.forEach(([x, z], i) => { m4.makeTranslation(x, -3.53, z); ti.setMatrixAt(i, m4); }); scene.add(ti);
  solidB(-1, 27, 0.39, 46); solidB(39.11, 27, 40, 46);
}

// keep walkers on the plot + public sidewalk
solid0(-20.5, -17, -19.5, 52); solid0(58.4, -17, 59.4, 62); solid0(-20.5, -17, 59.4, -16); solid0(-20.5, 60.2, 59.4, 61.2);

/* =====================================================================
   NEIGHBOURHOOD (outside the plot) + sea to the north
   ===================================================================== */
{
  const holeR = rect(-22, -16.5, 60, 61);
  const gm = new THREE.Mesh(flatShape(rect(-2000, -2000, 2000, 2000), [holeR]), M.grass); gm.position.y = GY - 0.13; gm.receiveShadow = true; city.add(gm);
  M.grass.map = null;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 4000).rotateX(-Math.PI / 2), M.sea); sea.position.set(0, GY - 1, -2600); city.add(sea);
  const bR = mulberry32(11), bm = [M.bldA, M.bldB, M.bldC];
  for (let i = 0; i < 300; i++) {
    const w = 12 + bR() * 16, d = 12 + bR() * 14, h = 7 + bR() * (bR() < 0.15 ? 24 : 11);
    let x, z; const zone = bR();
    if (zone < 0.5) { x = -380 + bR() * 760; z = -20 - bR() * 560; }
    else if (zone < 0.75) { x = (bR() < 0.5 ? -1 : 1) * (30 + bR() * 230) + 20; z = -20 + bR() * 110; }
    else { x = -300 + bR() * 600; z = 64 + bR() * 300; }
    if (x > -26 - w / 2 && x < 62 + w / 2 && z > -20 - d / 2 && z < 64 + d / 2) continue;
    const geo = new THREE.BoxGeometry(w, h, d), u = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const j = f * 4 + k; u.setXY(j, u.getX(j) * dims[f][0] / 12, u.getY(j) * dims[f][1] / 12); }
    const m = new THREE.Mesh(geo, bm[i % 3]); m.position.set(x, GY + h / 2, z); m.castShadow = Math.abs(x) < 90 && Math.abs(z) < 90; m.receiveShadow = true; city.add(m);
  }
  const tR = mulberry32(5), pts = [];
  for (let x = -60; x <= 90; x += 9) { pts.push([x + tR() * 2, -15.2]); if (x < 36 || x > 60) pts.push([x + 4 + tR() * 2, -5.4]); }
  for (let z = -10; z <= 90; z += 9) pts.push([57.4, z + tR() * 2]);
  for (let x = -60; x <= 90; x += 10) pts.push([x + tR() * 2, 59.2]);
  const Nn = pts.length, trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 7), M.trunk, Nn), leafI = new THREE.InstancedMesh(leafGeo, leafInst, Nn * 6);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
  pts.forEach(([x, z], i) => {
    const h = 5 + tR() * 3.5; pv.set(x, GY + h * 0.3, z); sv.set(1, h * 0.6, 1); q.identity(); mt.compose(pv, q, sv); trunkI.setMatrixAt(i, mt);
    const hue = 0.22 + tR() * 0.07, lum = 0.17 + tR() * 0.08;
    for (let k = 0; k < 6; k++) { const r = 0.8 + tR() * 0.8, a = tR() * 6.28, rr = k ? 0.8 + tR() * 0.7 : 0; pv.set(x + Math.cos(a) * rr, GY + h * 0.78 + (k ? (tR() - 0.3) * 1.2 : 0.5), z + Math.sin(a) * rr); sv.set(r, r * 0.85, r); q.setFromEuler(new THREE.Euler(tR() * 6, tR() * 6, tR() * 6)); mt.compose(pv, q, sv); leafI.setMatrixAt(i * 6 + k, mt); col.setHSL(hue, 0.42, lum + (tR() - 0.5) * 0.05); leafI.setColorAt(i * 6 + k, col); }
  });
  trunkI.castShadow = leafI.castShadow = true; leafI.receiveShadow = true; city.add(trunkI, leafI);
}
