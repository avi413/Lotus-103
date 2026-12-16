
/* =====================================================================
   OUTSIDE: street, trees, mid-rise neighbourhood, sea to the north
   ===================================================================== */
const GY = -3.2;
const leafGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.13 * Math.sin(x * 5 + 1) * Math.cos(y * 4.4) * Math.sin(z * 5.5 + 2) + 0.07 * Math.sin(x * 13 + y * 11) * Math.cos(z * 12 - y * 7) + 0.04 * Math.sin(x * 29 + z * 23);
    const d = 1 + n; p.setXYZ(i, x * d, y * d * 0.9, z * d);
    const shade = 0.55 + 0.45 * (y * 0.5 + 0.5) + n * 1.2; c.push(shade, shade, shade);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals(); return g;
})();
const leafNoise = texNoise(160, 128); leafNoise.repeat.set(6, 6);
const leafInst = S({ color: 0xffffff, roughness: 0.85, vertexColors: true, bumpMap: leafNoise, bumpScale: 4 }, { out: true, city: true });
M.leafOut.vertexColors = true; M.leafOut.bumpMap = leafNoise; M.leafOut.bumpScale = 4; M.leafOut.color.set(0x4a6e3a);
const city = new THREE.Group(); scene.add(city);
{
  const g = new THREE.PlaneGeometry(4000, 4000); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1500, uv.getY(i) * 1500);
  const gm = new THREE.Mesh(g, M.grass); gm.position.set(0, GY, 1600); gm.receiveShadow = true; city.add(gm);
  const strip = (x0, z0, x1, z1, mat, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; city.add(m); };
  strip(-900, -22, 900, -13, M.asphalt, GY + 0.02); strip(-900, -13, 900, -9.5, M.sidewalk, GY + 0.05); strip(-900, -25.5, 900, -22, M.sidewalk, GY + 0.05);
  strip(-900, 17, 900, 24, M.asphalt, GY + 0.02);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 4000).rotateX(-Math.PI / 2), M.sea); sea.position.set(0, GY - 1, -2600); city.add(sea);
  // neighbourhood
  const bR = mulberry32(11), bm = [M.bldA, M.bldB, M.bldC];
  for (let i = 0; i < 260; i++) {
    const w = 12 + bR() * 16, d = 12 + bR() * 14, h = 7 + bR() * (bR() < 0.15 ? 26 : 12);
    let x, z; const zone = bR();
    if (zone < 0.62) { x = -380 + bR() * 760; z = -32 - bR() * 560; }
    else if (zone < 0.82) { x = (bR() < 0.5 ? -1 : 1) * (22 + bR() * 220); z = -30 + bR() * 70; }
    else { x = -300 + bR() * 600; z = 30 + bR() * 300; }
    if (x > -30 - w / 2 && x < 40 + w / 2 && z > -30 - d / 2 && z < 30 + d / 2) continue;
    const geo = new THREE.BoxGeometry(w, h, d), u = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const j = f * 4 + k; u.setXY(j, u.getX(j) * dims[f][0] / 12, u.getY(j) * dims[f][1] / 12); }
    const m = new THREE.Mesh(geo, bm[i % 3]); m.position.set(x, GY + h / 2, z); m.castShadow = Math.abs(x) < 80 && Math.abs(z) < 80; m.receiveShadow = true; city.add(m);
  }
  // street trees
  const tR = mulberry32(5), N = 90;
  const trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 1, 7), M.trunk, N), leafI = new THREE.InstancedMesh(leafGeo, leafInst, N * 7);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x = -90 + tR() * 180, z = tR() < 0.55 ? -10.5 - tR() * 2 : -24 - tR() * 2;
    if (tR() < 0.25) { x = (tR() < 0.5 ? -1 : 1) * (10 + tR() * 40); z = -6 + tR() * 30; }
    const h = 5 + tR() * 4;
    pv.set(x, GY + h * 0.3, z); sv.set(1, h * 0.6, 1); mt.compose(pv, q, sv); trunkI.setMatrixAt(i, mt);
    const hue = 0.22 + tR() * 0.07, lum = 0.17 + tR() * 0.08;
    for (let k = 0; k < 7; k++) {
      const r = 0.9 + tR() * 0.9, a = tR() * 6.28, rr = k === 0 ? 0 : 0.9 + tR() * 0.9;
      pv.set(x + Math.cos(a) * rr, GY + h * 0.75 + (k === 0 ? 0.6 : (tR() - 0.3) * 1.4), z + Math.sin(a) * rr); sv.set(r, r * 0.85, r);
      q.setFromEuler(new THREE.Euler(tR() * 6, tR() * 6, tR() * 6)); mt.compose(pv, q, sv); q.identity();
      leafI.setMatrixAt(i * 7 + k, mt); col.setHSL(hue + (tR() - 0.5) * 0.03, 0.42, lum + (tR() - 0.5) * 0.05); leafI.setColorAt(i * 7 + k, col);
    }
  }
  trunkI.castShadow = leafI.castShadow = true; leafI.receiveShadow = true; city.add(trunkI, leafI);
}
{
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
  // garden planter west of the living room (green area on the plan) + planted light-well
  floor(-2.9, -1.85, -0.25, 4.4, M.grass, 1.5, 0.3); box(-2.9, 0, -1.85, -0.25, 0.3, 4.4, M.soil, { cast: false });
  cyl(-1.6, 1.6, 1.4, 0.07, 0.11, 2.6, M.trunk, { seg: 8, parent: city });
  for (let k = 0; k < 8; k++) sph(-1.6 + Math.cos(k * 1.3) * 0.7, 2.9 + (k % 3) * 0.4, 1.4 + Math.sin(k * 1.3) * 0.7, 0.75, 0.65, 0.75, M.leafOut, { geo: leafGeo, parent: city });
  const bush = new THREE.InstancedMesh(leafGeo, leafInst, 40), b2 = mulberry32(3);
  for (let i = 0; i < 40; i++) {
    const r = 0.22 + b2() * 0.3; pv.set(1.4 + b2() * 5.1, 0.02 + r * 0.7, 6.95 + b2() * 1.1); sv.set(r, r * 0.8, r);
    mt.compose(pv, q, sv); bush.setMatrixAt(i, mt); col.setHSL(0.24 + b2() * 0.06, 0.42, 0.16 + b2() * 0.1); bush.setColorAt(i, col);
  }
  bush.castShadow = bush.receiveShadow = true; scene.add(bush);
  for (const bx of [2.3, 5.4]) { cyl(bx, 1.2, 7.5, 0.05, 0.08, 2.4, M.trunk, { seg: 8, parent: city }); for (let k = 0; k < 4; k++) sph(bx + Math.cos(k * 1.7) * 0.35, 2.4 + (k % 2) * 0.35, 7.5 + Math.sin(k * 1.7) * 0.3, 0.5, 0.45, 0.5, M.leafOut, { geo: leafGeo, parent: city }); }
}

/* =====================================================================
   SKY, SUN, LAMPS, LIGHT PROBES (baked interior reflections / bounce light)
   ===================================================================== */
const sky = new Sky(); sky.scale.setScalar(10000);
const skyScene = new THREE.Scene(); skyScene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let skyRT = null;
scene.fog = new THREE.Fog(0xcfdde8, 160, 2600);

const sun = new THREE.DirectionalLight(0xfff2e0, 3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const c = sun.shadow.camera; c.left = -16; c.right = 16; c.top = 16; c.bottom = -16; c.near = 1; c.far = 160; }
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.target.position.set(2, 0, 3.5); scene.add(sun, sun.target);

// Larnaca (34.9°N) in mid-December
const TIMES = {
  morning: { n: 'בוקר', t: '07:50', el: 10, az: 124, turb: 4, ray: 1.8, sun: 0xffd2a0, sunI: 2.2, exp: 0.62, lamps: 0.6, fog: 0xd6dbe0, win: 0 },
  noon: { n: 'צהריים', t: '12:10', el: 31, az: 183, turb: 2.5, ray: 1.2, sun: 0xfff4e6, sunI: 3.2, exp: 0.5, lamps: 0.45, fog: 0xcfdde8, win: 0 },
  after: { n: 'אחר הצהריים', t: '15:30', el: 12, az: 228, turb: 3.5, ray: 1.6, sun: 0xffdcb4, sunI: 2.5, exp: 0.6, lamps: 0.6, fog: 0xd8dbdc, win: 0 },
  sunset: { n: 'שקיעה', t: '16:40', el: 0.8, az: 242, turb: 7, ray: 2.6, sun: 0xff9550, sunI: 1.4, exp: 0.62, lamps: 1.0, fog: 0xe0b498, win: 0.25 },
  evening: { n: 'ערב', t: '17:30', el: -5, az: 250, lEl: 30, turb: 4, ray: 3, sun: 0x9fb2ff, sunI: 0.12, exp: 0.6, lamps: 1.0, fog: 0x2a3550, win: 0.8 },
  night: { n: 'לילה', t: '22:00', el: -30, az: 330, lEl: 50, turb: 2, ray: 0.5, sun: 0x8fa6ff, sunI: 0.08, exp: 0.6, lamps: 1.0, fog: 0x0b1020, win: 1.0 }
};
let curTime = 'noon', lampMode = 'auto', userExp = 1;
const dirFrom = (el, az) => { const e = el * Math.PI / 180, a = az * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

const probeDefs = { living: [1.85, 1.45, 2.8], bed: [5.2, 1.45, 1.9], bath: [5.55, 1.3, 5.25], lobby: [-1.2, 1.45, 7.9] };
const probes = {};
for (const k in probeDefs) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cam = new THREE.CubeCamera(0.03, 3000, rt); cam.position.fromArray(probeDefs[k]); scene.add(cam);
  probes[k] = { rt, cam, env: null };
}
const lampMul = () => { const T = TIMES[curTime]; return lampMode === 'off' ? 0 : lampMode === 'on' ? Math.max(1, T.lamps) : T.lamps; };
function setEmitters() {
  const m = lampMul(), k = m === 0 ? 0.25 : 1.2 + 2.4 * m;
  M.disc.color.setRGB(k, k * 0.93, k * 0.84); M.led.color.setRGB(k * 1.0, k * 0.82, k * 0.6); M.glow.color.setRGB(k * 1.1, k * 0.9, k * 0.66);
  M.lift.color.setRGB(1.6, 1.75, 1.95);
  for (const L of lamps) L.l.intensity = L.I * m;
}
function bakeProbes() {
  const clipC = clipPlane.constant, cityV = city.visible, bg = scene.background; city.visible = true; caps.visible = false; scene.background = skyRT.texture; clipPlane.constant = 1e4;
  const doorK = doors.map(d => d.pivot.rotation.y); for (const d of doors) d.pivot.rotation.y = d.th0 + d.d;   // open doors so light flows between rooms
  for (const m of mats) if (!m.userData.out && !m.isMeshBasicMaterial) { m.envMap = skyRT.texture; m.envMapIntensity = 0.12; }
  renderer.shadowMap.needsUpdate = true;
  for (const k in probes) {
    const p = probes[k]; p.cam.update(renderer, scene);
    if (p.env) p.env.dispose(); p.env = pmrem.fromCubemap(p.rt.texture);
  }
  for (const m of mats) if (!m.userData.out && !m.isMeshBasicMaterial) { m.envMap = probes[m.userData.room].env.texture; m.envMapIntensity = 1; }
  doors.forEach((d, i) => d.pivot.rotation.y = doorK[i]);
  clipPlane.constant = clipC; city.visible = cityV; caps.visible = mode === 'top'; scene.background = bg;
}
let envReady = false;
function applyTime(key, bake = true) {
  curTime = key; const T = TIMES[key], u = sky.material.uniforms;
  u.turbidity.value = T.turb; u.rayleigh.value = T.ray; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
  u.sunPosition.value.copy(dirFrom(T.el, T.az));
  const rt = pmrem.fromScene(skyScene); if (skyRT) skyRT.dispose(); skyRT = rt;
  scene.background = (typeof mode !== 'undefined' && mode === 'top') ? topBg : rt.texture;
  for (const m of mats) if (m.userData.out && !m.isMeshBasicMaterial) { m.envMap = rt.texture; m.envMapIntensity = 1; }
  sun.position.copy(sun.target.position).addScaledVector(dirFrom(T.lEl ?? T.el, T.az), 70);
  sun.color.set(T.sun); sun.intensity = T.sunI;
  scene.fog.color.set(T.fog);
  for (const m of [M.bldA, M.bldB, M.bldC]) m.emissiveIntensity = T.win * 1.6;
  setEmitters(); updateExposure();
  if (bloom) bloom.strength = T.win > 0.5 ? 0.3 : 0.16;
  if (bake) bakeProbes();
  if (!envReady) { for (const m of mats) m.needsUpdate = true; envReady = true; }
  document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === key));
  refreshTitle();
}
function updateExposure() { renderer.toneMappingExposure = TIMES[curTime].exp * userExp; }

// interior lamps (a few physical point lights stand in for the downlights)
lamp(1.85, 2.4, 1.4, 0xffe6c8, 22, 7); lamp(2.3, 2.3, 4.1, 0xffe3c4, 16, 5.5); lamp(2.6, 2.45, 5.6, 0xfff0e0, 14, 5);
lamp(4.4, 2.5, 5.2, 0xffecd8, 10, 4); lamp(5.3, 2.5, 2.0, 0xffe2c0, 18, 6.5); lamp(5.75, 2.3, 5.5, 0xfff4ea, 12, 4);
lamp(-1.2, 2.55, 7.6, 0xfff2e2, 16, 7); lamp(-1.45, 2.2, 5.8, 0xf2f6ff, 8, 3.5); lamp(3.2, 2.55, -0.9, 0xffe2b8, 10, 7);

/* =====================================================================
   SECTION CLIP (top view) — cuts walls at 1.3 m / removes ceilings
   ===================================================================== */
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
for (const m of mats) if (!m.userData.city) m.clippingPlanes = [clipPlane];
const caps = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a302e }), capRects.length);
capRects.forEach((r, i) => { const m4 = new THREE.Matrix4().makeScale(r[2] - r[0], 1, r[3] - r[1]); m4.setPosition((r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2); caps.setMatrixAt(i, m4); });
caps.visible = false; scene.add(caps);
const topBg = new THREE.Color(0x101413);

/* =====================================================================
   ROOMS (for labels, current-room title, jump list)
   ===================================================================== */
const ROOMS = [
  { id: 'lift', n: 'מעלית', r: [-2.0, 5.0, -0.9, 6.6], dim: '1.10 × 1.60', go: [-1.45, 5.5, Math.PI] },
  { id: 'lobby', n: 'לובי קומתי', r: [-2.9, 6.75, 1.0, 9.7], dim: '23.31 מ״ר', go: [-1.6, 8.4, -0.55] },
  { id: 'bath', n: 'רחצה', r: [5.02, 4.5, 6.72, 6.5], dim: '1.70 × 2.00', go: [5.5, 5.05, -2.45] },
  { id: 'hall', n: 'מבואת חדרים', r: [3.65, 4.4, 4.92, 6.5], dim: 'רוחב 1.15', go: [4.35, 5.4, 0.15] },
  { id: 'bed', n: 'חדר שינה', r: [3.77, 0, 6.72, 4.4], dim: '2.95 × 3.80 + ארון', go: [4.25, 3.55, -0.62] },
  { id: 'kitchen', n: 'מטבח', r: [0, 5.0, 3.65, 6.5], dim: 'חזית 2.50', go: [2.2, 2.0, Math.PI - 0.1] },
  { id: 'dining', n: 'פינת אוכל', r: [0, 3.0, 3.65, 5.0], dim: '', go: [0.75, 5.7, -0.55] },
  { id: 'living', n: 'סלון', r: [0, 0, 3.65, 3.0], dim: '3.65 × 6.50', go: [2.4, 5.2, 0.12] },
  { id: 'veranda', n: 'מרפסת מקורה', r: [-0.25, -1.85, 6.72, -0.15], dim: '6.80 × 1.85', go: [0.6, -1.0, -Math.PI / 2] }
];
const LABELS = [
  { n: 'סלון, פינת אוכל ומטבח', d: '3.65 × 6.50', p: [1.6, 2.9] }, { n: 'חדר שינה', d: '2.95 × 3.80', p: [5.2, 1.9] },
  { n: 'רחצה', d: '1.70 × 2.00', p: [5.85, 5.3] }, { n: 'מבואה', d: '1.15', p: [4.35, 5.25] },
  { n: 'מרפסת', d: '6.80 × 1.85', p: [3.3, -1.0] }, { n: 'מעלית', d: '', p: [-1.45, 5.8] },
  { n: 'לובי', d: '23.31 מ״ר', p: [-1.3, 8.4] }, { n: 'כניסה', d: '', p: [0.52, 6.62], accent: true }
];
function roomAt(x, z) { for (const R of ROOMS) if (x >= R.r[0] && x <= R.r[2] && z >= R.r[1] && z <= R.r[3]) return R; return null; }

/* =====================================================================
   PLAYER + COLLISION
   ===================================================================== */
const player = { x: -1.45, z: 5.5, yaw: Math.PI, pitch: -0.02, bob: 0 };
const EYE = 1.62, RAD = 0.22;
function collide(p) {
  for (let it = 0; it < 3; it++) for (const s of solids) {
    const cx = Math.max(s[0], Math.min(p.x, s[2])), cz = Math.max(s[1], Math.min(p.z, s[3])), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < RAD * RAD) {
      if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (RAD - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const l = p.x - s[0], r = s[2] - p.x, t = p.z - s[1], b = s[3] - p.z, m = Math.min(l, r, t, b); if (m === l) p.x = s[0] - RAD; else if (m === r) p.x = s[2] + RAD; else if (m === t) p.z = s[1] - RAD; else p.z = s[3] + RAD; }
    }
  }
}
const inSolid = (x, z) => solids.some(s => x > s[0] - 0.05 && x < s[2] + 0.05 && z > s[1] - 0.05 && z < s[3] + 0.05);
const walkable = (x, z) => !!roomAt(x, z) && !inSolid(x, z);

/* =====================================================================
   VIEW MODES: walk (first person) / top (orbit above a cut-away model)
   ===================================================================== */
let mode = 'walk', topStyle = 'angle', cutaway = true, showLabels = true;
const orbit = { tx: 2.0, tz: 3.4, theta: -0.5, phi: 0.75, r: 10.5 }, orbitGoal = { ...orbit };
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  document.body.classList.toggle('top', m === 'top');
  if (m === 'top') { orbitGoal.phi = topStyle === 'flat' ? 0.001 : 0.78; orbitGoal.r = innerWidth < innerHeight ? 15 : 10.5; }
  applyCut();
  city.visible = m !== 'top'; scene.background = m === 'top' ? topBg : skyRT.texture; scene.fog.near = m === 'top' ? 1e5 : 160; scene.fog.far = m === 'top' ? 2e5 : 2600;
  refreshTitle();
}
function applyCut() {
  const y = mode === 'top' ? (cutaway ? 1.3 : H - 0.05) : 1e4;
  clipPlane.constant = y; caps.visible = mode === 'top'; caps.position.y = Math.min(y, 5) - 0.002;
}
function setTopStyle(s) {
  topStyle = s; orbitGoal.phi = s === 'flat' ? 0.001 : 0.78; if (s === 'flat') orbitGoal.theta = 0;
  document.querySelectorAll('[data-top]').forEach(b => b.classList.toggle('on', b.dataset.top === s));
  if (mode !== 'top') setMode('top');
}

/* ---------- input ---------- */
const keys = {};
let started = false;
addEventListener('keydown', e => { keys[e.code] = true; if (started && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function stick(baseId, knobId) {
  const S = { x: 0, y: 0, id: null }, base = $(baseId), knob = $(knobId);
  const mv = e => { const r = base.getBoundingClientRect(), max = r.width * 0.36; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const l = Math.hypot(dx, dy); if (l > max) { dx *= max / l; dy *= max / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; S.x = dx / max; S.y = -dy / max; };
  const end = e => { if (e.pointerId === S.id) { S.id = null; S.x = S.y = 0; knob.style.transform = ''; base.classList.remove('act'); } };
  base.addEventListener('pointerdown', e => { S.id = e.pointerId; try { base.setPointerCapture(e.pointerId); } catch (_) { } base.classList.add('act'); mv(e); e.preventDefault(); e.stopPropagation(); });
  base.addEventListener('pointermove', e => { if (e.pointerId === S.id) mv(e); });
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  return S;
}
const moveStick = stick('joyL', 'knobL'), lookStick = stick('joyR', 'knobR');

const ptrs = new Map(); let pinch0 = 0, r0 = 0, lastTap = 0;
canvas.addEventListener('pointerdown', e => {
  if (!started) return; closePanel();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); r0 = orbitGoal.r; }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (mode === 'walk') {
    if (ptrs.size !== 1) return;
    const s = e.pointerType === 'mouse' ? 0.0032 : 0.005;
    player.yaw -= dx * s; player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - dy * s));
  } else {
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) orbitGoal.r = Math.max(5, Math.min(40, r0 * pinch0 / d)); return; }
    if (e.buttons === 2 || e.shiftKey) { const c = Math.cos(orbit.theta), s = Math.sin(orbit.theta), k = orbit.r * 0.0016; orbitGoal.tx += (-dx * c - dy * s) * k; orbitGoal.tz += (dx * s - dy * c) * k; return; }
    orbitGoal.theta -= dx * 0.006;
    if (topStyle !== 'flat') orbitGoal.phi = Math.max(0.12, Math.min(1.35, orbitGoal.phi - dy * 0.005));
  }
});
const ptrEnd = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0;
  if (!p || mode !== 'top') return;
  if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 8 && performance.now() - p.t < 300) {
    const now = performance.now();
    if (now - lastTap < 350) walkTo(e.clientX, e.clientY); lastTap = now;
  }
};
canvas.addEventListener('pointerup', ptrEnd); canvas.addEventListener('pointercancel', ptrEnd);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { if (mode === 'top') { orbitGoal.r = Math.max(5, Math.min(40, orbitGoal.r * (1 + e.deltaY * 0.001))); e.preventDefault(); } }, { passive: false });
const ray = new THREE.Raycaster(), floorPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function walkTo(cx, cy) {
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -cy / innerHeight * 2 + 1), camera);
  if (!ray.ray.intersectPlane(floorPl, hit)) return;
  if (!walkable(hit.x, hit.z)) { toast('אי אפשר לעמוד שם — נסו נקודה פנויה על הרצפה'); return; }
  player.x = hit.x; player.z = hit.z; player.yaw = orbit.theta; player.pitch = -0.05; setMode('walk');
}

/* ---------- per-frame update ---------- */
let curRoom = null;
function update(dt, now) {
  if (mode === 'walk') {
    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    let my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    let speed = keys.ShiftLeft || keys.ShiftRight ? 3.0 : 1.5;
    const jm = Math.hypot(moveStick.x, moveStick.y);
    if (jm > 0.08) { mx += moveStick.x; my += moveStick.y; speed = 0.6 + 2.2 * Math.min(1, jm); }
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    if (Math.hypot(lookStick.x, lookStick.y) > 0.06) { player.yaw -= lookStick.x * Math.abs(lookStick.x) * 2.6 * dt; player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + lookStick.y * Math.abs(lookStick.y) * 1.6 * dt)); }
    if (keys.KeyQ) player.yaw += dt * 1.6; if (keys.KeyE) player.yaw -= dt * 1.6;
    const moving = started && l > 0.05;
    if (moving) {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw), n = Math.ceil(dt * speed / 0.05) || 1;
      for (let i = 0; i < n; i++) { player.x += (fx * my + rx * mx) * speed * dt / n; player.z += (fz * my + rz * mx) * speed * dt / n; collide(player); }
      player.bob += dt * speed * 3.3;
    }
    camera.position.set(player.x, EYE + (moving ? Math.sin(player.bob) * 0.012 : 0), player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    const R = roomAt(player.x, player.z); if (R !== curRoom) { curRoom = R; refreshTitle(); }
  } else {
    const k = Math.min(1, dt * 6);
    for (const p of ['tx', 'tz', 'theta', 'phi', 'r']) orbit[p] += (orbitGoal[p] - orbit[p]) * k;
    const sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
    camera.position.set(orbit.tx + orbit.r * sp * -Math.sin(orbit.theta) * -1, orbit.r * cp, orbit.tz + orbit.r * sp * Math.cos(orbit.theta));
    camera.up.set(-Math.sin(orbit.theta), 0, -Math.cos(orbit.theta)).multiplyScalar(cp > 0.99 ? 1 : 0).add(new THREE.Vector3(0, cp > 0.99 ? 0 : 1, 0)).normalize();
    camera.lookAt(orbit.tx, 0, orbit.tz);
  }
  for (const d of doors) {
    const target = mode === 'top' ? 1 : (Math.hypot(player.x - d.cx, player.z - d.cz) < d.dist ? 1 : 0);
    d.k += (target - d.k) * Math.min(1, dt * 4); const e = d.k * d.k * (3 - 2 * d.k); d.pivot.rotation.y = d.th0 + d.d * e;
  }
  {
    const near = mode === 'top' || (Math.hypot(player.x + 1.45, player.z - 6.4) < 2.6 && now > liftDoor.at);
    liftDoor.k += ((near ? 1 : 0) - liftDoor.k) * Math.min(1, dt * 1.8); const e = liftDoor.k * liftDoor.k * (3 - 2 * liftDoor.k);
    liftDoor.L.position.x = -1.65 - 0.38 * e; liftDoor.R.position.x = -1.25 + 0.38 * e;
  }
  if (mode === 'top' && showLabels) placeLabels();
}

/* ---------- labels in top view ---------- */
const labelEls = LABELS.map(L => { const d = document.createElement('div'); d.className = 'lbl' + (L.accent ? ' acc' : ''); d.innerHTML = `<b>${L.n}</b>${L.d ? `<span>${L.d}</span>` : ''}`; $('labels').appendChild(d); return d; });
const pv3 = new THREE.Vector3();
function placeLabels() {
  LABELS.forEach((L, i) => {
    pv3.set(L.p[0], 1.35, L.p[1]).project(camera);
    const el = labelEls[i], vis = pv3.z < 1 && Math.abs(pv3.x) < 1.1 && Math.abs(pv3.y) < 1.1;
    el.style.display = vis ? '' : 'none';
    if (vis) el.style.transform = `translate(-50%,-50%) translate(${(pv3.x + 1) / 2 * innerWidth}px,${(1 - pv3.y) / 2 * innerHeight}px)`;
  });
}

/* =====================================================================
   RENDERING + QUALITY
   ===================================================================== */
let quality = 'high', composer = null, gtao = null, bloom = null, useComposer = false, composerFailed = false;
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = camera.aspect < 0.8 ? 78 : 64; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
}
addEventListener('resize', resize);
async function ensureComposer() {
  if (composer || composerFailed) return composer;
  try {
    const b = 'three/addons/postprocessing/';
    const [EC, RP, UB, OP] = await Promise.all([import(b + 'EffectComposer.js'), import(b + 'RenderPass.js'), import(b + 'UnrealBloomPass.js'), import(b + 'OutputPass.js')]);
    let GT = null; try { GT = (await import(b + 'GTAOPass.js')).GTAOPass; } catch (e) { console.warn(e); }
    const w = innerWidth, h = innerHeight;
    const c = new EC.EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }));
    c.addPass(new RP.RenderPass(scene, camera));
    if (GT) try { gtao = new GT(scene, camera, w, h); gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: isTouch ? 8 : 16 }); gtao.blendIntensity = 0.85; c.addPass(gtao); } catch (e) { gtao = null; console.warn(e); }
    bloom = new UB.UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.5, 2.4); c.addPass(bloom);
    c.addPass(new OP.OutputPass());
    composer = c; return c;
  } catch (e) { composerFailed = true; console.warn(e); return null; }
}
function setQuality(q) {
  quality = q; const dpr = devicePixelRatio || 1;
  renderer.setPixelRatio(Math.min(dpr, q === 'high' ? (isTouch ? 1.35 : 1.5) : q === 'med' ? 1.5 : 1));
  const ss = q === 'low' ? 1024 : (isTouch ? 2048 : 4096); sun.shadow.mapSize.set(ss, ss); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  useComposer = false;
  if (q === 'high') ensureComposer().then(c => { useComposer = !!c && quality === 'high'; resize(); });
  resize(); document.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', b.dataset.q === q));
}
function render() {
  if (useComposer && composer) { try { composer.render(); return; } catch (e) { console.warn(e); useComposer = false; } }
  renderer.render(scene, camera);
}

/* =====================================================================
   UI
   ===================================================================== */
let toastT = 0;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600); }
function refreshTitle() {
  const T = TIMES[curTime];
  if (mode === 'top') { $('tName').textContent = 'מבט מלמעלה'; $('tSub').textContent = `דצמבר · ${T.t}`; return; }
  const R = curRoom; $('tName').textContent = R ? R.n : 'דירה A103';
  $('tSub').textContent = `דצמבר · ${T.t}` + (R && R.dim ? ` · ${R.dim}` : '');
}
function openPanel() { $('panel').classList.add('open'); }
function closePanel() { $('panel').classList.remove('open'); }
$('menuBtn').onclick = () => $('panel').classList.contains('open') ? closePanel() : openPanel();
$('closeBtn').onclick = closePanel;
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { setMode(b.dataset.mode); if (isTouch) closePanel(); });
document.querySelectorAll('[data-top]').forEach(b => b.onclick = () => { setTopStyle(b.dataset.top); });
$('cutBtn').onclick = () => { cutaway = !cutaway; $('cutBtn').classList.toggle('on', cutaway); if (mode === 'top') applyCut(); else setMode('top'); };
$('lblBtn').onclick = () => { showLabels = !showLabels; $('lblBtn').classList.toggle('on', showLabels); $('labels').hidden = !showLabels; };
document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { applyTime(b.dataset.t); });
document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lampMode = b.dataset.l; document.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === b)); setEmitters(); bakeProbes(); });
document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => setQuality(b.dataset.q));
$('expo').oninput = e => { userExp = parseFloat(e.target.value); updateExposure(); };
$('fsBtn').onclick = () => { try { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else d.requestFullscreen && d.requestFullscreen().catch(() => toast('מסך מלא לא זמין כאן')); } catch (_) { } };
{
  const box = $('roomList');
  for (const R of ROOMS) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = R.n; b.onclick = () => { player.x = R.go[0]; player.z = R.go[1]; player.yaw = R.go[2]; player.pitch = -0.04; setMode('walk'); if (isTouch) closePanel(); }; box.appendChild(b); }
}
$('startBtn').onclick = () => {
  $('intro').classList.add('gone'); started = true; document.body.classList.add('run');
  liftDoor.at = performance.now() + 1000;
  toast(isTouch ? 'ג׳ויסטיק שמאל — הליכה · ימין — הסתכלות' : 'W A S D — הליכה · גרירה — הסתכלות · Shift — מהר');
  perf.t0 = performance.now() + 2500; perf.n = 0;
};
const perf = { t0: Infinity, n: 0, sum: 0, done: false };

/* ---------- boot ---------- */
resize();
setQuality(TEST ? (location.search.includes('hq') ? 'high' : 'med') : 'high');
applyTime('noon');
setMode('walk');
update(0.016, 0);
$('loadMsg').textContent = '';
$('startBtn').disabled = false; $('startBtn').textContent = 'כניסה לסיור';
let last = performance.now();
function loop(now) {
  if (!TEST) requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  try { update(dt, now); } catch (e) { showErr('update: ' + e.message); }
  render();
  if (!perf.done && now > perf.t0) { perf.n++; perf.sum += dt; if (perf.n === 90) { perf.done = true; if (perf.sum / perf.n > 0.042 && quality === 'high') { setQuality('med'); toast('האיכות הותאמה למכשיר — אפשר לשנות בתפריט'); } } }
}
requestAnimationFrame(loop);
window.__tour = { player, setMode, setTopStyle, applyTime, orbitGoal, orbit, frame: (dt = 0.016) => { update(dt, performance.now() + 5000); render(); }, setQuality, get useComposer() { return useComposer; }, start: () => $('startBtn').click(), liftDoor, doors };
