
/* =====================================================================
   INTERIOR DESIGN — following the developer's renders:
   white polished marble floor, dark fluted wood, Calacatta TV wall, grey-marble sofa wall,
   charcoal kitchen, beige onyx dining top, grey upholstered bedroom, grey onyx bathroom.
   Furniture positions follow the plan.
   ===================================================================== */
function slats(axis, at, a0, a1, y0, y1, dirOut, step = 0.055, w = 0.032, depth = 0.035) {
  const n = Math.floor((a1 - a0) / step), geo = new THREE.BoxGeometry(axis === 'z' ? depth : w, y1 - y0, axis === 'z' ? w : depth);
  const im = new THREE.InstancedMesh(geo, M.slat, n), mt = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = a0 + step * (i + 0.5);
    if (axis === 'z') mt.makeTranslation(at + dirOut * depth / 2, (y0 + y1) / 2, a); else mt.makeTranslation(a, (y0 + y1) / 2, at + dirOut * depth / 2);
    im.setMatrixAt(i, mt);
  }
  im.castShadow = true; im.receiveShadow = true; scene.add(im);
  if (axis === 'z') box(Math.min(at, at + dirOut * 0.004), y0, a0, Math.max(at, at + dirOut * 0.004), y1, a1, M.slatBack, { cast: false });
  else box(a0, y0, Math.min(at, at + dirOut * 0.004), a1, y1, Math.max(at, at + dirOut * 0.004), M.slatBack, { cast: false });
}
function plant(x, z, s = 1, pot = M.pot) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  lathe(0, 0, 0, [[0, 0], [0.13 * s, 0], [0.17 * s, 0.05 * s], [0.18 * s, 0.42 * s], [0.16 * s, 0.43 * s], [0, 0.43 * s]], pot, { parent: g });
  const R = mulberry32((x * 1000 + z * 77) | 0), leafG = new THREE.PlaneGeometry(1, 1, 1, 4);
  const p = leafG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - Math.abs(y * 2) ** 2) ); p.setZ(i, 0.12 * (y + 0.5) ** 2); }
  leafG.computeVertexNormals();
  for (let i = 0; i < 34; i++) {
    const a = R() * 6.28, h = (0.45 + R() * 0.75) * s, rr = (0.05 + R() * 0.22) * s;
    const l = new THREE.Mesh(leafG, M.leaf); l.scale.set(0.11 * s, 0.32 * s, 0.1 * s);
    l.position.set(Math.cos(a) * rr, 0.43 * s + h, Math.sin(a) * rr); l.rotation.set(-0.6 - R() * 0.6, a + Math.PI / 2, 0, 'YXZ');
    l.castShadow = true; g.add(l);
    if (i % 5 === 0) cyl(Math.cos(a) * rr * 0.5, 0.43 * s + h * 0.5, Math.sin(a) * rr * 0.5, 0.006, 0.009, h, M.trunk, { parent: g, seg: 5 });
  }
  return g;
}
function drapes(x0, x1, z, y1 = 2.6) {
  const mk = (a, b, mat, amp, n) => {
    const g = new THREE.PlaneGeometry(b - a, y1, Math.max(8, Math.round((b - a) * 60)), 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, amp * Math.sin((p.getX(i) + 0.5) * n));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.position.set((a + b) / 2, y1 / 2, z); m.receiveShadow = true; m.castShadow = mat === M.curtain; scene.add(m);
  };
  mk(x0, x0 + 0.5, M.curtain, 0.035, 42); mk(x1 - 0.5, x1, M.curtain, 0.035, 42);
  mk(x0 + 0.42, x0 + 1.0, M.sheer, 0.025, 50); mk(x1 - 1.0, x1 - 0.42, M.sheer, 0.025, 50);
}
function books(x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  [[M.book2, 0.03], [M.book1, 0.025], [M.book3, 0.02]].reduce((yy, [m, h]) => { rbox(0, yy + h / 2, 0, 0.26, h, 0.19, 0.004, m, { parent: g }); return yy + h; }, 0);
  return g;
}
function vase(x, y, z, h = 0.26, branch = false) {
  lathe(x, y, z, [[0, 0], [0.05, 0], [0.065, h * 0.35], [0.03, h * 0.85], [0.035, h], [0, h]], M.drinkGlass);
  if (branch) { const p = plant(x, z, 0.24, M.drinkGlass); p.position.y = y + h * 0.4; p.children[0].visible = false; }
}

/* ===== FAMILY MODE: 7 sleeping places — day/night layouts (toggle in the menu) ===== */
const dayG = new THREE.Group(), nightG = new THREE.Group(); scene.add(dayG); scene.add(nightG); nightG.visible = false;
const sleepSol = [];                                   // [array, rect, 'd'|'n'] — collisions that change with the layout
const solD = (arr, r) => { sleepSol.push([arr, r, 'd']); arr.push(r); }, solN = (arr, r) => sleepSol.push([arr, r, 'n']);
let sleepMode = false;
function setSleep(on) {
  sleepMode = on; dayG.visible = !on; nightG.visible = on;
  for (const [arr, r, k] of sleepSol) { const i = arr.indexOf(r); if (i >= 0) arr.splice(i, 1); if ((k === 'n') === on) arr.push(r); }
}
const F = {   // warm Mediterranean palette: sand, sage, terracotta, mustard, natural oak
  sage: S({ color: 0x8e9e86, roughness: 0.75 }), sageBed: S({ color: 0x8e9e86, roughness: 0.75 }, { room: 'bed' }),
  oak: S({ map: T.oakGray, color: 0xf0dcc0, roughness: 0.55 }), oakBed: S({ map: T.oakGray, color: 0xf0dcc0, roughness: 0.55 }, { room: 'bed' }),
  terra: P({ color: 0xb8643f, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xe39a74), bumpMap: T.noise, bumpScale: 0.3 }),
  terraBed: P({ color: 0xb8643f, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xe39a74), bumpMap: T.noise, bumpScale: 0.3 }, { room: 'bed' }),
  mustard: P({ color: 0xcf9a3e, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xf0c878), bumpMap: T.noise, bumpScale: 0.3 }),
  sageF: P({ color: 0x7f9378, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xb4c6aa), bumpMap: T.noise, bumpScale: 0.3 }),
  sand: P({ color: 0xe3d6c2, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xfff3e0), bumpMap: T.noise, bumpScale: 0.3 }),
  sheet: P({ color: 0xf6f3ec, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff), bumpMap: T.noise, bumpScale: 0.15 }),
  sheetBed: P({ color: 0xf6f3ec, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff), bumpMap: T.noise, bumpScale: 0.15 }, { room: 'bed' }),
  stripe: P({ color: 0xd9a58a, roughness: 1, bumpMap: T.noise, bumpScale: 0.3 }),
  alu: S({ color: 0x2b2d30, metalness: 0.6, roughness: 0.4 })
};
M.rug.color.set(0xf2cfb2); M.throwBed.color.set(0xb8643f); M.throwBed.sheenColor.set(0xe39a74);
// folding guest bed (80 × 190, aluminium frame, 10 cm mattress) — opened, along x or z
function cot(cx, cz, alongX, parent, pillowEnd = -1) {
  const L = 1.9, W = 0.8, g = new THREE.Group(); g.position.set(cx, 0, cz); if (alongX) g.rotation.y = Math.PI / 2; parent.add(g);
  for (const s of [-1, 1]) { box(s * W / 2 - 0.02, 0.27, -L / 2, s * W / 2 + 0.02, 0.3, L / 2, F.alu, { parent: g }); for (const t of [-0.8, 0, 0.8]) box(s * (W / 2 - 0.02) - 0.012, 0, t - 0.012, s * (W / 2 - 0.02) + 0.012, 0.28, t + 0.012, F.alu, { parent: g }); }
  rbox(0, 0.35, 0, W - 0.04, 0.1, L - 0.04, 0.04, F.sheet, { parent: g });
  rbox(0, 0.42, 0.1, W - 0.02, 0.05, L * 0.62, 0.025, F.stripe, { parent: g });
  rbox(0, 0.45, pillowEnd * (L / 2 - 0.25), 0.55, 0.1, 0.34, 0.05, F.sheet, { parent: g });
  return g;
}

/* ================= LIVING ROOM ================= */
// West wall: dark fluted wood full height, Calacatta slab with floating marble console, TV, dark display shelving
slats('z', 0, 0, 4.0, 0, 2.62, 1);
{
  box(0.035, 0.0, 0.3, 0.075, 2.3, 2.85, M.calacatta, { tile: 2.6 });
  box(0.075, 0.2, 0.35, 0.47, 0.5, 2.8, M.calacatta, { tile: 2.6 }); solid(0, 0.3, 0.5, 2.85);
  box(0.08, 0.17, 0.4, 0.44, 0.2, 2.75, M.led, { cast: false });
  rbox(0.105, 1.35, 1.575, 0.04, 0.86, 1.48, 0.008, M.tv);
  box(0.08, 0.92, 0.84, 0.084, 1.78, 2.31, M.black, { cast: false });
  books(0.28, 0.5, 2.3, 0.3); sph(0.26, 0.56, 0.75, 0.07, 0.06, 0.07, M.brass); cyl(0.26, 0.62, 1.1, 0.05, 0.05, 0.24, M.potDark, { seg: 24 });
  // shelving niche
  box(0.0, 0, 2.95, 0.38, 2.62, 3.0, M.woodDark); box(0.0, 0, 3.6, 0.38, 2.62, 3.65, M.woodDark);
  box(0.0, 0, 3.0, 0.05, 2.62, 3.6, M.woodDark); box(0.0, 0, 3.0, 0.38, 0.45, 3.6, M.woodDark);
  for (const y of [0.95, 1.45, 1.95]) { box(0.05, y - 0.025, 3.0, 0.36, y, 3.6, M.woodDark); box(0.05, y - 0.03, 3.0, 0.36, y - 0.025, 3.6, M.led, { cast: false }); }
  books(0.2, 0.45, 3.3, 0.1); vase(0.2, 0.95, 3.2, 0.22, false); books(0.2, 1.45, 3.35, -0.2); sph(0.2, 1.53, 3.15, 0.05, 0.06, 0.05, M.brass); cyl(0.2, 2.06, 3.3, 0.06, 0.08, 0.22, M.pot);
  solid(0, 2.95, 0.4, 3.65);
}
// East (sofa) wall: grey marble slab + modern disc art; dark fluting continues by the dining area
box(3.6, 0, 0, 3.65, 2.62, 3.1, M.grayMarble, { tile: 2.4 });
slats('z', 3.65, 3.1, 4.79, 0, H, -1);
{
  const art = (y, z, r, mat, dx) => { const d = cyl(3.585 - dx, y, z, r, r, 0.012, mat, { rz: Math.PI / 2, seg: 64 }); d.castShadow = true; };
  art(1.65, 1.15, 0.33, M.artPink, 0); art(1.85, 1.6, 0.42, M.artBlue, 0.012); art(1.35, 1.98, 0.2, M.artOlive, 0.024);
  const bar = box(3.55, 1.0, -0.6, 3.565, 1.03, 0.6, M.black); bar.position.set(3.55, 1.7, 1.55); bar.rotation.x = 0.95;
}
function into(G, fn) { const n = scene.children.length; fn(); for (const o of scene.children.slice(n)) G.add(o); }
// SOFA + HORIZONTAL WALL BED (140 × 200) on the east wall: by day a sofa in front of a low sage cabinet, at night the bed folds down over the sofa
{
  const X0 = 3.14, X1 = 3.6, Z0 = 0.42, Z1 = 2.58, HC = 1.12;
  box(X0, 0, Z0, X1, HC, Z0 + 0.03, F.oak); box(X0, 0, Z1 - 0.03, X1, HC, Z1, F.oak); box(X0 - 0.02, HC, Z0 - 0.02, X1, HC + 0.035, Z1 + 0.02, F.oak);
  box(X0 + 0.04, 0, Z0, X1, HC, Z1, F.sage);
  // on the cabinet: family photos, books, a small lamp
  for (const [z, w, h] of [[0.7, 0.22, 0.28], [0.98, 0.3, 0.22], [2.25, 0.18, 0.24]]) { box(3.42, HC + 0.035, z - w / 2, 3.45, HC + 0.035 + h, z + w / 2, M.black); box(3.418, HC + 0.055, z - w / 2 + 0.02, 3.42, HC + 0.015 + h, z + w / 2 - 0.02, M.plate, { cast: false }); }
  books(3.35, HC + 0.035, 1.55, 0.05); lathe(3.38, HC + 0.035, 1.95, [[0, 0], [0.07, 0], [0.05, 0.03], [0.012, 0.05], [0.012, 0.3], [0.09, 0.3], [0.12, 0.42], [0, 0.42]], F.oak); sph(3.38, HC + 0.38, 1.95, 0.05, 0.03, 0.05, M.glow, { cast: false });
  // sofa base (stays), seat + backs + cushions by day
  rbox(2.73, 0.19, 1.5, 0.82, 0.38, 2.1, 0.05, F.sand);
  into(dayG, () => {
    for (let i = 0; i < 3; i++) rbox(2.66, 0.44, 0.8 + i * 0.7, 0.68, 0.14, 0.68, 0.06, F.sand);
    for (let i = 0; i < 3; i++) rbox(3.03, 0.68, 0.8 + i * 0.7, 0.2, 0.42, 0.66, 0.08, F.sand, { rz: -0.12 });
    for (const z of [0.47, 2.53]) rbox(2.73, 0.48, z, 0.82, 0.22, 0.12, 0.05, F.sand);
    for (const [z, m, r] of [[0.68, F.terra, 0.15], [1.18, F.mustard, -0.1], [1.9, F.sageF, 0.12], [2.32, F.terra, -0.2]]) rbox(2.86, 0.68, z, 0.14, 0.36, 0.38, 0.07, m, { ry: r, rz: -0.2, cast: false });
    rbox(2.6, 0.53, 2.05, 0.5, 0.03, 0.55, 0.02, F.stripe, { cast: false, ry: 0.1 });
  });
  // night: bed platform over the sofa, two kids
  into(nightG, () => {
    box(1.72, 0.46, Z0 + 0.03, X0 + 0.04, 0.54, Z1 - 0.03, F.sage);
    box(1.72, 0.2, Z0 + 0.03, 1.76, 0.54, Z1 - 0.03, F.oak);
    for (const z of [Z0 + 0.12, Z1 - 0.12]) box(1.8, 0, z - 0.02, 1.84, 0.46, z + 0.02, F.alu);
    rbox(2.44, 0.64, 1.5, 1.38, 0.2, 2.02, 0.06, F.sheet);
    rbox(2.36, 0.76, 1.15, 1.42, 0.06, 1.35, 0.03, F.sageF, { cast: false });
    for (const x of [2.1, 2.8]) rbox(x, 0.8, 2.26, 0.55, 0.12, 0.34, 0.06, F.sheet, { cast: false });
    rbox(2.7, 0.8, 1.2, 0.45, 0.05, 0.5, 0.02, F.terra, { cast: false, ry: 0.4 });
  });
  solid(2.3, Z0, X1, Z1); solid(X0, Z0, X1, Z1); solN(solids, [1.7, Z0, X1, Z1]);
}
// rug + round nesting coffee tables (by day; stacked away at night)
box(0.85, 0, 0.35, 2.55, 0.012, 2.6, M.rug, { cast: false, tile: 1.7 });
into(dayG, () => {
  const table = (x, z, r, h) => { cyl(x, h - 0.015, z, r, r, 0.03, M.charcoal, { seg: 64 }); cyl(x, h - 0.05, z, r - 0.01, r - 0.04, 0.05, M.charcoal, { seg: 64 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; cyl(x + Math.cos(a) * r * 0.6, (h - 0.06) / 2, z + Math.sin(a) * r * 0.6, 0.012, 0.012, h - 0.06, M.black, { seg: 8 }); } };
  books(1.7, 0.4, 1.25, 0.3); vase(1.92, 0.4, 1.52, 0.2); sph(1.3, 0.33, 2.1, 0.09, 0.03, 0.09, M.plate);
  table(1.75, 1.4, 0.42, 0.4); table(1.3, 2.1, 0.27, 0.3);
});
solD(solids, [1.33, 0.98, 2.17, 1.82]); solD(solids, [1.03, 1.83, 1.57, 2.37]);
// night: folding guest bed by the window (comes up from storage A103)
cot(1.0, 1.32, false, nightG, 1); solN(solids, [0.58, 0.35, 1.42, 2.3]);
// nesting tables stacked away at night, under the shelving niche
into(nightG, () => { cyl(0.8, 0.385, 2.72, 0.27, 0.27, 0.03, M.charcoal, { seg: 48 }); cyl(0.8, 0.2, 2.72, 0.012, 0.012, 0.37, M.black, { seg: 8 }); });
// ring chandelier (two brass LED rings)
{
  const cx = 1.85, cz = 1.4, g = new THREE.Group(); g.position.set(cx, 1.95, cz); scene.add(g);
  const r1 = torus(0, 0, 0, 0.42, 0.018, M.brass, { parent: g, rx: Math.PI / 2 - 0.25 }); torus(0, -0.012, 0, 0.42, 0.008, M.glow, { parent: g, rx: Math.PI / 2 - 0.25, cast: false });
  const r2 = torus(0.08, 0.05, 0.02, 0.27, 0.016, M.brass, { parent: g, rx: Math.PI / 2 + 0.35, rz: 0.4 }); torus(0.08, 0.04, 0.02, 0.27, 0.007, M.glow, { parent: g, rx: Math.PI / 2 + 0.35, rz: 0.4, cast: false });
  for (const a of [0.3, 2.4, 4.4]) cyl(cx + Math.cos(a) * 0.38, 2.29, cz + Math.sin(a) * 0.38, 0.0015, 0.0015, 0.66, M.black, { seg: 4, cast: false });
  cyl(cx, 2.6, cz, 0.12, 0.12, 0.02, M.brass);
}
drapes(0.05, 3.6, 0.13, 2.6);

/* ================= DINING — a table for seven: storage bench on the fluted wall, 4 chairs, extending table ================= */
{
  // bench (bedding is stored inside) — x 3.05..3.58, z 3.25..4.8
  box(3.05, 0, 3.25, 3.58, 0.42, 4.8, F.oak); box(3.06, 0.05, 3.26, 3.07, 0.4, 4.79, F.sage, { cast: false });
  for (const z of [3.77, 4.29]) box(3.045, 0.06, z - 0.004, 3.05, 0.4, z + 0.004, M.black, { cast: false });
  rbox(3.31, 0.46, 4.02, 0.5, 0.08, 1.5, 0.03, F.sageF); for (const [z, m] of [[3.55, F.terra], [4.45, F.mustard]]) rbox(3.5, 0.68, z, 0.12, 0.34, 0.38, 0.06, m, { rz: -0.15, cast: false });
  solid(3.05, 3.25, 3.6, 4.8);
  const chair = (x, z, ry, parent) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    rbox(0, 0.46, 0, 0.45, 0.07, 0.45, 0.03, F.terra, { parent: g });
    rbox(0, 0.78, -0.2, 0.45, 0.32, 0.05, 0.025, F.oak, { parent: g, rx: -0.08 });
    for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) cyl(a, 0.21, b, 0.014, 0.011, 0.42, F.oak, { parent: g, seg: 8 });
  };
  // DAY: table 0.90 × 1.60 (extends to 2.00 for seven)
  into(dayG, () => {
    const tx0 = 1.98, tx1 = 2.88, tz0 = 3.3, tz1 = 4.9;
    rbox((tx0 + tx1) / 2, 0.74, (tz0 + tz1) / 2, tx1 - tx0, 0.04, tz1 - tz0, 0.01, F.oak);
    for (const [x, z] of [[tx0 + 0.06, tz0 + 0.06], [tx1 - 0.06, tz0 + 0.06], [tx0 + 0.06, tz1 - 0.06], [tx1 - 0.06, tz1 - 0.06]]) box(x - 0.025, 0, z - 0.025, x + 0.025, 0.72, z + 0.025, F.oak);
    for (const [x, z] of [[2.2, 3.75], [2.2, 4.45], [2.68, 3.55], [2.68, 4.1], [2.68, 4.65], [2.43, 3.45], [2.43, 4.78]]) lathe(x, 0.76, z, [[0, 0], [0.11, 0], [0.12, 0.014], [0, 0.014]], M.plate, { cast: false });
    vase(2.43, 0.76, 4.1, 0.24);
  });
  for (const [x, z, ry] of [[1.62, 3.75, Math.PI / 2], [1.62, 4.45, Math.PI / 2], [2.43, 3.0, 0], [2.43, 5.2, Math.PI]]) chair(x, z, ry, dayG);
  solD(solids, [1.36, 2.75, 3.02, 5.45]);
  // NIGHT: table folded to a 40 cm console against the bench, chairs folded flat by the fridge, guest bed across the dining area
  into(nightG, () => {
    box(2.5, 0.72, 3.3, 2.95, 0.76, 4.9, F.oak); for (const z of [3.36, 4.84]) box(2.86, 0, z - 0.025, 2.91, 0.72, z + 0.025, F.oak);
    for (let i = 0; i < 4; i++) { const x = 0.03 + i * 0.05; box(x, 0.02, 4.4, x + 0.035, 0.92, 4.9, F.oak); }
  });
  solN(solids, [2.48, 3.28, 3.05, 4.92]); solN(solids, [0.0, 4.35, 0.25, 4.95]);
  cot(1.4, 3.85, true, nightG, -1); solN(solids, [0.43, 3.43, 2.37, 4.27]);
}

/* ================= KITCHEN (plan: run along the south wall, fridge + washer column at the end of the hallway) ================= */
{
  const z0 = 5.9, z1 = 6.5;
  box(1.11, 0, z0 + 0.06, 4.92, 0.1, z1, M.black, { cast: false });
  for (let x = 1.11; x < 3.59; x += 0.6) { const x1 = Math.min(x + 0.6, 3.6); box(x + 0.002, 0.1, z0, x1 - 0.002, 0.88, z1, M.woodDark); }
  box(1.09, 0.88, z0 - 0.02, 3.6, 0.92, z1, M.calacatta, { tile: 2.6 });
  box(1.11, 0.92, z1 - 0.02, 3.6, 1.5, z1, M.backsplash, { tile: 2.4 });
  // hob + oven
  box(1.3, 0.92, 6.0, 1.88, 0.926, 6.42, M.tv);
  for (const [x, z, r] of [[1.45, 6.1, 0.09], [1.73, 6.1, 0.07], [1.45, 6.32, 0.07], [1.73, 6.32, 0.09]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.006, r, 40).rotateX(-Math.PI / 2), M.charcoal); ring.position.set(x, 0.927, z); scene.add(ring); }
  box(1.29, 0.2, z0 - 0.005, 1.89, 0.8, z0 + 0.01, M.tv); box(1.32, 0.72, z0 - 0.04, 1.86, 0.74, z0 - 0.02, M.steel); box(1.29, 0.75, z0 - 0.006, 1.89, 0.8, z0, M.steel, { cast: false });
  // sink + tap
  box(2.6, 0.84, 6.02, 3.08, 0.921, 6.38, M.charcoal, { cast: false });
  cyl(2.84, 1.08, 6.44, 0.014, 0.014, 0.32, M.black, { seg: 12 }); box(2.83, 1.22, 6.27, 2.85, 1.24, 6.45, M.black); cyl(2.84, 1.2, 6.28, 0.011, 0.011, 0.06, M.black, { seg: 12 });
  // upper cabinets + LED + hood
  box(1.11, 1.5, 6.14, 3.6, 2.3, z1, M.glossDark);
  for (let x = 1.11; x < 3.59; x += 0.5) box(x + 0.003, 1.5, 6.13, Math.min(x + 0.5, 3.6) - 0.003, 2.3, 6.14, M.glossDark, { cast: false });
  box(1.13, 1.49, 6.16, 3.58, 1.5, 6.22, M.led, { cast: false });
  box(1.29, 1.46, 6.14, 1.89, 1.5, 6.48, M.steel);
  // tall fridge + washer/dryer column (Ψ / DP on the plan)
  box(3.6, 0.1, z0, 4.24, 2.3, z1, M.woodDark); box(3.605, 1.2, z0 - 0.005, 4.235, 1.22, z0, M.black, { cast: false });
  box(4.25, 0.1, z0, 4.92, 2.3, z1, M.woodDark); box(4.255, 0.95, z0 - 0.005, 4.915, 0.97, z0, M.black, { cast: false });
  box(4.24, 0.1, z0 - 0.004, 4.25, 2.3, z0, M.black, { cast: false });
  // white bulkhead with wall-wash lights (as in the render)
  box(1.11, 2.3, 5.85, 4.92, H, z1, M.ceiling, { cast: false });
  downlights([[1.6, 6.0], [2.4, 6.0], [3.2, 6.0], [3.92, 6.0], [4.6, 6.0]], 2.3);
  sph(3.35, 0.95, 6.3, 0.1, 0.04, 0.1, M.plate); for (let i = 0; i < 4; i++) sph(3.3 + (i % 2) * 0.07, 1.0, 6.27 + (i >> 1) * 0.07, 0.035, 0.035, 0.035, reg(new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.5 })));
  solid(1.09, 5.86, 4.92, 6.5);
}

/* ================= BEDROOM ================= */
box(4.1, 0, 0.55, 6.15, 0.012, 3.1, M.rugBed, { cast: false });
{
  const bx0 = 4.45, bx1 = 6.44, bz0 = 0.9, bz1 = 2.7;
  rbox((bx0 + bx1) / 2, 0.17, (bz0 + bz1) / 2, bx1 - bx0, 0.3, bz1 - bz0, 0.06, M.bedFrame);
  rbox((bx0 + bx1) / 2 + 0.02, 0.42, (bz0 + bz1) / 2, bx1 - bx0 - 0.08, 0.22, bz1 - bz0 - 0.08, 0.06, M.bedding);
  rbox(bx0 + 0.75, 0.55, (bz0 + bz1) / 2, 1.4, 0.07, bz1 - bz0 - 0.02, 0.035, M.bedding, { cast: false });
  rbox(bx0 + 0.28, 0.6, (bz0 + bz1) / 2 + 0.1, 0.5, 0.04, 1.05, 0.02, M.throwBed, { cast: false, ry: 0.15 });
  rbox(6.53, 0.62, (bz0 + bz1) / 2, 0.16, 1.15, 2.0, 0.07, M.bedFrame);
  for (const z of [1.37, 2.23]) { rbox(6.27, 0.68, z, 0.22, 0.16, 0.66, 0.08, M.bedding, { rz: 0.25, cast: false }); rbox(6.08, 0.66, z, 0.2, 0.14, 0.6, 0.07, M.bedding, { rz: 0.3, cast: false }); }
  rbox(5.92, 0.66, 1.8, 0.16, 0.2, 0.5, 0.07, M.throwBed, { rz: 0.3, cast: false });
  rbox(6.47, 0.27, 0.64, 0.42, 0.44, 0.42, 0.02, M.woodDark); box(6.26, 0.49, 0.43, 6.68, 0.5, 0.85, M.black);
  books(6.45, 0.5, 0.64, 0.4); sph(6.55, 0.55, 0.74, 0.04, 0.05, 0.04, M.brass);
  // south: floating nightstand (the trundle slides out beneath it)
  rbox(6.5, 0.5, 2.96, 0.38, 0.12, 0.4, 0.02, M.woodDark); books(6.48, 0.56, 2.96, 0.4);
  // TRUNDLE (90 × 190) under the parents' bed — the 3rd bed of the room
  box(4.62, 0.05, 2.7, 6.3, 0.27, 2.715, F.oakBed); box(5.3, 0.15, 2.715, 5.6, 0.17, 2.73, M.black, { cast: false });
  into(nightG, () => {
    box(4.5, 0.04, 2.74, 6.42, 0.2, 3.62, F.oakBed); for (const x of [4.56, 6.36]) for (const z of [2.8, 3.56]) cyl(x, 0.025, z, 0.025, 0.025, 0.05, M.black, { seg: 10 });
    rbox(5.46, 0.25, 3.18, 1.88, 0.1, 0.84, 0.04, F.sheetBed); rbox(5.3, 0.31, 3.18, 1.3, 0.04, 0.86, 0.02, F.terraBed, { cast: false }); rbox(6.15, 0.33, 3.18, 0.32, 0.1, 0.55, 0.05, F.sheetBed, { cast: false });
  });
  solN(solids, [4.45, 2.7, 6.45, 3.64]);
  // ring wall light with glass disc (render) above the north nightstand; slim pendant above the south one
  torus(6.69, 1.6, 0.55, 0.3, 0.012, M.brass, { ry: Math.PI / 2 }); torus(6.685, 1.6, 0.55, 0.3, 0.006, M.glow, { ry: Math.PI / 2, cast: false });
  cyl(6.69, 1.62, 0.75, 0.2, 0.2, 0.006, reg(new THREE.MeshPhysicalMaterial({ color: 0xe8d8c0, roughness: 0.15, transparent: true, opacity: 0.45 }), { room: 'bed' }), { rz: Math.PI / 2, seg: 48 });
  cyl(6.45, 2.1, 2.96, 0.0015, 0.0015, 1.4, M.black, { seg: 4, cast: false }); cyl(6.45, 1.32, 2.96, 0.018, 0.018, 0.22, M.black, { seg: 16 }); torus(6.45, 1.12, 2.96, 0.07, 0.006, M.glow, { cast: false });
  // TV on the partition wall facing the bed
  rbox(3.8, 1.3, 1.8, 0.035, 0.72, 1.25, 0.008, M.tv);
  // wardrobe (plan: 60 cm deep along the south wall)
  box(4.82, 0, 3.8, 6.72, 2.62, 4.4, M.wardrobe);
  for (let i = 0; i < 4; i++) { const x0 = 4.82 + i * 0.475; box(x0 + 0.003, 0.03, 3.79, x0 + 0.472, 2.6, 3.8, M.wardrobe, { cast: false }); box(x0 + (i % 2 ? 0.03 : 0.43), 0.9, 3.775, x0 + (i % 2 ? 0.045 : 0.445), 1.5, 3.79, M.black); }
  box(4.82, 2.62, 3.8, 6.72, H, 4.4, M.ceilingBed, { cast: false });
  solid(bx0, bz0, 6.72, bz1); solid(6.25, 0.42, 6.72, 0.86); solid(6.25, 2.74, 6.72, 3.18); solid(4.82, 3.8, 6.72, 4.4);
}
drapes(3.82, 6.67, 0.13, 2.6);

/* ================= BATHROOM (plan: vanity on the east wall, toilet on the south wall, 80×80 shower in the SE corner) ================= */
{
  const t = 2.4;
  clad('s', 5.02, 6.72, 0, 2.45, 4.505, M.onyxBath, t);
  clad('n', 5.02, 6.72, 0, 2.45, 6.495, M.onyxBath, t);
  clad('w', 4.5, 6.5, 0, 2.45, 6.715, M.onyxBath, t);
  clad('e', 5.46, 6.5, 0, 2.45, 5.025, M.onyxBath, t); clad('e', 4.5, 4.64, 0, 2.45, 5.025, M.onyxBath, t);
  clad('e', 4.64, 5.46, 2.1, 2.45, 5.025, M.onyxBath, t);
  // floating vanity (grey wood) + vessel basin + tall tap
  box(6.25, 0.42, 4.58, 6.72, 0.82, 5.48, M.grayWood); box(6.245, 0.42, 5.03, 6.25, 0.82, 5.035, M.black, { cast: false });
  box(6.22, 0.82, 4.56, 6.72, 0.85, 5.5, M.charcoal);
  lathe(6.46, 0.85, 5.05, [[0, 0], [0.09, 0], [0.17, 0.04], [0.21, 0.1], [0.215, 0.14], [0.205, 0.14], [0.16, 0.07], [0, 0.06]], M.ceramic, { sx: 0.8, sz: 1.0 });
  cyl(6.66, 1.0, 5.05, 0.014, 0.016, 0.3, M.chrome, { seg: 16 }); box(6.57, 1.14, 5.04, 6.67, 1.155, 5.06, M.chrome);
  // LED mirror
  box(6.705, 1.1, 4.65, 6.715, 1.95, 5.45, M.mirror, { cast: false });
  box(6.70, 1.12, 4.68, 6.705, 1.93, 4.7, M.led, { cast: false }); box(6.70, 1.12, 5.4, 6.705, 1.93, 5.42, M.led, { cast: false });
  // wall-hung toilet against the south wall
  rbox(5.42, 0.38, 6.24, 0.36, 0.3, 0.5, 0.14, M.ceramic);
  rbox(5.42, 0.54, 6.24, 0.37, 0.03, 0.5, 0.015, M.ceramic, { cast: false });
  rbox(5.42, 1.02, 6.493, 0.24, 0.15, 0.012, 0.004, M.chrome, { cast: false }); box(5.42 - 0.001, 0.97, 6.48, 5.42 + 0.001, 1.07, 6.487, M.black, { cast: false });
  // shower: 80×80 tray in the SE corner, glass on the west and north sides, rain shower on the east wall
  box(5.9, 0, 5.72, 6.72, 0.05, 6.5, M.ceramic);
  const gW = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.95), M.showerGlass); gW.position.set(5.905, 1.025, 6.11); gW.rotation.y = Math.PI / 2; scene.add(gW);
  const gN = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.95), M.showerGlass); gN.position.set(6.31, 1.025, 5.725); scene.add(gN);
  box(5.9, 0.05, 5.72, 5.915, 2.0, 5.735, M.chrome); box(5.9, 1.99, 5.72, 6.72, 2.0, 5.735, M.chrome); box(5.9, 1.99, 5.72, 5.915, 2.0, 6.5, M.chrome);
  for (const y of [0.3, 1.7]) box(6.69, y, 5.73, 6.715, y + 0.06, 5.75, M.chrome);
  cyl(6.69, 1.25, 6.2, 0.012, 0.012, 1.0, M.chrome, { seg: 12 }); box(6.48, 2.05, 6.19, 6.7, 2.065, 6.21, M.chrome); box(6.33, 2.035, 6.04, 6.53, 2.05, 6.36, M.chrome);
  box(6.67, 1.0, 6.14, 6.72, 1.12, 6.26, M.chrome); cyl(6.64, 1.35, 6.12, 0.018, 0.022, 0.22, M.chrome, { seg: 12 });
  box(5.03, 1.25, 5.85, 5.06, 1.27, 6.3, M.chrome); rbox(5.08, 1.1, 6.07, 0.05, 0.3, 0.4, 0.02, M.bedding, { cast: false });
  solid(6.22, 4.55, 6.72, 5.5); solid(5.22, 5.98, 5.62, 6.5); solid(5.88, 5.7, 6.72, 6.5);
}

/* ================= VERANDA — light, practical, comfortable: slim teak bench, bistro table, two folding chairs ================= */
{
  const teak = M.deck;
  // bench along the east wall (x 6.22..6.66, z -1.72..-0.42): slim aluminium frame, teak slats, thin cushion, back cushions on the wall
  for (const z of [-1.68, -1.07, -0.46]) { box(6.24, 0, z - 0.02, 6.27, 0.4, z + 0.02, M.outFrame); box(6.6, 0, z - 0.02, 6.63, 0.4, z + 0.02, M.outFrame); }
  for (let i = 0; i < 5; i++) box(6.24 + i * 0.08, 0.4, -1.72, 6.24 + i * 0.08 + 0.065, 0.43, -0.42, teak);
  rbox(6.43, 0.47, -1.07, 0.42, 0.06, 1.28, 0.025, M.outFabric);
  for (const z of [-1.5, -0.95, -0.62]) rbox(6.62, 0.68, z, 0.1, 0.34, z === -0.62 ? 0.3 : 0.5, 0.04, M.outFabric, { rz: 0.12, cast: false });
  // round bistro table Ø 60 and two slim folding chairs
  cyl(5.62, 0.72, -1.07, 0.3, 0.3, 0.025, teak, { seg: 48 }); cyl(5.62, 0.36, -1.07, 0.018, 0.018, 0.7, M.outFrame, { seg: 10 }); cyl(5.62, 0.01, -1.07, 0.2, 0.2, 0.02, M.outFrame, { seg: 32 });
  const chair = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    for (const s of [-1, 1]) { box(s * 0.2 - 0.012, 0, -0.2, s * 0.2 + 0.012, 0.45, -0.17, M.outFrame, { parent: g }); box(s * 0.2 - 0.012, 0, 0.17, s * 0.2 + 0.012, 0.85, 0.2, M.outFrame, { parent: g }); }
    for (let i = 0; i < 5; i++) box(-0.21, 0.44, -0.2 + i * 0.08, 0.21, 0.46, -0.2 + i * 0.08 + 0.065, teak, { parent: g });
    for (let i = 0; i < 3; i++) box(-0.21, 0.58 + i * 0.09, 0.19, 0.21, 0.65 + i * 0.09, 0.21, teak, { parent: g });
  };
  chair(5.02, -1.07, -Math.PI / 2); chair(5.62, -0.47, Math.PI);
  solid(6.22, -1.74, 6.68, -0.4); solid(5.3, -1.38, 5.94, -0.76); solid(4.8, -1.3, 5.24, -0.84); solid(5.4, -0.69, 5.84, -0.25);
  // folding drying rack on the west end of the veranda (for seven, laundry is daily)
  for (const z of [-1.65, -0.55]) box(0.1, 0, z - 0.012, 0.13, 1.05, z + 0.012, M.outFrame);
  for (let i = 0; i < 6; i++) cyl(0.115 + 0.0, 0.55 + i * 0.09, -1.1, 0.005, 0.005, 1.1, M.outFrame, { rx: Math.PI / 2, seg: 6 });
  solid(0.05, -1.7, 0.2, -0.5);
}
