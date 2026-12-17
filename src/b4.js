
/* =====================================================================
   SKY, SUN, LAMPS, LIGHT PROBES (baked reflections / bounce light)
   ===================================================================== */
const sky = new Sky(); sky.scale.setScalar(10000);
const skyScene = new THREE.Scene(); skyScene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let skyRT = null;
scene.fog = new THREE.Fog(0xcfdde8, 160, 2600);

const sun = new THREE.DirectionalLight(0xfff2e0, 3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04; sun.target.position.set(6, GY, 4); scene.add(sun, sun.target);
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // sun shadows are re-rendered only when something changes
const dirtyShadow = () => { renderer.shadowMap.needsUpdate = true; };
let shadowExt = 0;
function setShadowExt(e) { if (e === shadowExt) return; shadowExt = e; const c = sun.shadow.camera; c.left = c.bottom = -e; c.right = c.top = e; c.near = 1; c.far = 220; c.updateProjectionMatrix(); dirtyShadow(); }
setShadowExt(24);

// Larnaca (34.9°N) mid-December. The plan's "up" points ~12° east of true north (north arrow on the plan).
const PLAN_ROT = 12.5;
const TIMES = {
  morning: { n: 'בוקר', t: '07:50', el: 10, az: 124, turb: 4, ray: 1.8, sun: 0xffd2a0, sunI: 2.2, exp: 0.62, lamps: 0.6, fog: 0xd6dbe0, win: 0 },
  noon: { n: 'צהריים', t: '12:10', el: 31, az: 183, turb: 2.5, ray: 1.2, sun: 0xfff4e6, sunI: 3.2, exp: 0.5, lamps: 0.45, fog: 0xcfdde8, win: 0 },
  after: { n: 'אחר הצהריים', t: '15:30', el: 12, az: 228, turb: 3.5, ray: 1.6, sun: 0xffdcb4, sunI: 2.5, exp: 0.6, lamps: 0.6, fog: 0xd8dbdc, win: 0 },
  sunset: { n: 'שקיעה', t: '16:40', el: 0.8, az: 242, turb: 7, ray: 2.6, sun: 0xff9550, sunI: 1.4, exp: 0.62, lamps: 1.0, fog: 0xe0b498, win: 0.25 },
  evening: { n: 'ערב', t: '17:30', el: -5, az: 250, lEl: 30, turb: 4, ray: 3, sun: 0x9fb2ff, sunI: 0.12, exp: 0.55, lamps: 1.0, fog: 0x2a3550, win: 0.8 },
  night: { n: 'לילה', t: '22:00', el: -30, az: 330, lEl: 50, turb: 2, ray: 0.5, sun: 0x8fa6ff, sunI: 0.08, exp: 0.52, lamps: 1.0, fog: 0x0b1020, win: 1.0 }
};
let curTime = 'noon', lampMode = 'auto', userExp = 1;
const dirFrom = (el, az) => { const e = el * Math.PI / 180, a = (az - PLAN_ROT) * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
const sunDir = new THREE.Vector3(0, 1, 0);

const probeDefs = { living: [1.85, 1.45, 2.8, 256], bed: [5.2, 1.45, 1.9, 256], bath: [5.55, 1.3, 5.25, 128], lobby: [-1.2, 1.45, 7.6, 128], ground: [-1.55, GY + 1.6, 9.0, 128], pilotis: [6.3, GY + 1.5, 2.4, 128], basement: [20.0, BY + 1.5, 36.0, 128], service: [37.4, GY + 1.5, 2.0, 128] };
const probes = {};
for (const k in probeDefs) {
  const d = probeDefs[k], rt = new THREE.WebGLCubeRenderTarget(d[3], { type: THREE.HalfFloatType });
  const cam = new THREE.CubeCamera(0.03, 3000, rt); cam.position.set(d[0], d[1], d[2]); scene.add(cam);
  probes[k] = { rt, cam, env: null };
}
const lampMul = () => { const T = TIMES[curTime]; return lampMode === 'off' ? 0 : lampMode === 'on' ? Math.max(1, T.lamps) : T.lamps; };
function setEmitters() {
  const m = lampMul(), k = m === 0 ? 0.25 : 1.2 + 2.4 * m, w = TIMES[curTime].win;
  M.disc.color.setRGB(k, k * 0.93, k * 0.84); M.led.color.setRGB(k, k * 0.82, k * 0.6); M.glow.color.setRGB(k * 1.1, k * 0.9, k * 0.66);
  M.lift.color.setRGB(1.6, 1.75, 1.95);
  const s = 0.6 + 3.2 * w; N.lampHead.color.setRGB(s, s * 0.92, s * 0.78);
  for (const L of lamps) L.l.intensity = L.I * (L.night ? w : m);
}
function bakeProbes() {
  const clipC = clipPlane.constant, cityV = city.visible, bg = scene.background;
  city.visible = true; site.visible = true; caps.visible = caps0m.visible = capsBm.visible = false; scene.background = skyRT.texture; clipPlane.constant = 1e4;
  const doorK = doors.map(d => d.pivot.rotation.y); for (const d of doors) d.pivot.rotation.y = d.th0 + d.d;
  for (const m of mats) if (!m.userData.out && !m.isMeshBasicMaterial) { m.envMap = skyRT.texture; m.envMapIntensity = 0.12; }
  renderer.shadowMap.needsUpdate = true;
  for (const k in probes) { const p = probes[k]; p.cam.update(renderer, scene); if (p.env) p.env.dispose(); p.env = pmrem.fromCubemap(p.rt.texture); }
  for (const m of mats) if (!m.userData.out && !m.isMeshBasicMaterial) { m.envMap = probes[m.userData.room].env.texture; m.envMapIntensity = 1; }
  doors.forEach((d, i) => d.pivot.rotation.y = doorK[i]);
  clipPlane.constant = clipC; city.visible = cityV; site.visible = !(mode === 'top' && topLvl === -1); scene.background = bg; applyCut();
}
let envReady = false;
function applyTime(key, bake = true) {
  curTime = key; const T = TIMES[key], u = sky.material.uniforms;
  u.turbidity.value = T.turb; u.rayleigh.value = T.ray; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
  u.sunPosition.value.copy(dirFrom(T.el, T.az));
  const rt = pmrem.fromScene(skyScene); if (skyRT) skyRT.dispose(); skyRT = rt;
  scene.background = mode === 'top' ? topBg : rt.texture;
  for (const m of mats) if (m.userData.out && !m.isMeshBasicMaterial) { m.envMap = rt.texture; m.envMapIntensity = 1; }
  dirtyShadow(); sunDir.copy(dirFrom(T.lEl ?? T.el, T.az)); sun.position.copy(sun.target.position).addScaledVector(sunDir, 90);
  sun.color.set(T.sun); sun.intensity = T.sunI;
  scene.fog.color.set(T.fog);
  for (const m of [M.bldA, M.bldB, M.bldC]) m.emissiveIntensity = T.win * 1.6;
  N.facade.emissiveIntensity = T.win * 0.9;
  setEmitters(); updateExposure();
  if (bloom) bloom.strength = T.win > 0.5 ? 0.3 : 0.16;
  if (bake) bakeProbes();
  if (!envReady) { for (const m of mats) m.needsUpdate = true; envReady = true; }
  document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === key));
  refreshTitle();
}
function updateExposure() { renderer.toneMappingExposure = TIMES[curTime].exp * userExp; }

// interior lamps (point lights stand in for groups of downlights)
lamp(1.85, 2.4, 1.4, 0xffe6c8, 22, 7); lamp(2.3, 2.3, 4.1, 0xffe3c4, 16, 5.5); lamp(2.6, 2.45, 5.6, 0xfff0e0, 14, 5);
lamp(4.4, 2.5, 5.2, 0xffecd8, 10, 4); lamp(5.3, 2.5, 2.0, 0xffe2c0, 18, 6.5); lamp(5.75, 2.3, 5.5, 0xfff4ea, 12, 4);
lamp(-1.2, 2.55, 7.6, 0xfff2e2, 16, 7); lamp(3.2, 2.55, -0.9, 0xffe2b8, 10, 7);
cab.add(lamp(-1.45, 2.2, 5.8, 0xf2f6ff, 8, 3.5));
lamp(-1.55, GY + 2.5, 9.0, 0xfff2e2, 16, 7); lamp(6.3, GY + 2.2, 2.0, 0xfff2e2, 6, 9);
lamp(37.8, GY + 2.5, 2.6, 0xfff4e8, 14, 6.5); lamp(32.8, GY + 2.5, 3.0, 0xfff2e2, 11, 6); lamp(35.15, GY + 2.1, 1.8, 0xffb070, 5, 3.2); lamp(8.9, GY + 2.3, 9.2, 0xfff2e2, 3, 2.6);
lamp(8.0, BY + 2.3, 36.5, 0xf4f7ff, 34, 16); lamp(20.0, BY + 2.3, 37.0, 0xf4f7ff, 34, 16); lamp(31.0, BY + 2.3, 33.0, 0xf4f7ff, 34, 16);
lamps.push({ l: (() => { const l = new THREE.PointLight(0xffd9a8, 1, 26, 2); l.position.set(6.0, GY + 4.0, -5.4); scene.add(l); return l; })(), I: 60, night: true });

// Only the lights of the level you are on are switched on: every point light costs per pixel on every surface (big win on phones).
for (const L of lamps.slice()) { const p = L.l.position; if (L.l.parent === scene && !L.night && p.y >= 0 && p.y < FL) for (const f of [2, 3]) { const c = lamp(p.x, p.y + (f - 1) * FL, p.z, L.l.color.getHex(), L.I, L.l.distance); Object.assign(lamps[lamps.length - 1], { I: L.I }); } }
for (const L of lamps) { const y = L.l.parent === scene ? L.l.position.y : 0; L.lvl = L.night || L.l.parent !== scene ? 'all' : y >= 0 ? Math.floor(y / FL) + 1 : y >= GY ? 0 : -1; }
let lightLvl = null;
function applyLightLvl(lv) { if (lv === lightLvl) return; lightLvl = lv; for (const L of lamps) L.l.visible = L.lvl === 'all' || L.lvl === lv; }
/* =====================================================================
   SECTION CLIP (top view)
   ===================================================================== */
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
for (const m of mats) if (!m.userData.city) m.clippingPlanes = [clipPlane];
function capMesh(list) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a302e }), Math.max(1, list.length));
  list.forEach((r, i) => { const m4 = new THREE.Matrix4().makeScale(r[2] - r[0], 1, r[3] - r[1]); m4.setPosition((r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2); im.setMatrixAt(i, m4); });
  im.count = list.length; im.visible = false; scene.add(im); return im;
}
const caps = capMesh(capRects), caps0m = capMesh(caps0), capsBm = capMesh(capsB);
const topBg = new THREE.Color(0x101413);

/* =====================================================================
   PLACES (titles, jump list, labels)
   ===================================================================== */
const ROOMS = [
  { n: 'מעלית', lvl: -1, r: [-2.0, 5.0, -0.9, 6.62], dim: '1.10 × 1.60' },
  // floor 1
  { n: 'לובי קומתי', lvl: 1, r: [-2.9, 6.62, -0.25, 9.7], dim: '' },
  { n: 'מבואה לדירה', lvl: 1, r: [-0.25, 6.75, 1.0, 8.2], dim: '', go: [0.5, 7.5, 0] },
  { n: 'רחצה', lvl: 1, r: [5.02, 4.5, 6.72, 6.5], dim: '1.70 × 2.00', go: [5.5, 5.05, -2.45] },
  { n: 'מבואת חדרים', lvl: 1, r: [3.65, 4.4, 4.92, 6.5], dim: 'רוחב 1.15', go: [4.35, 5.4, 0.15] },
  { n: 'חדר שינה', lvl: 1, r: [3.77, 0, 6.72, 4.4], dim: '2.95 × 3.80 + ארון', go: [4.25, 3.55, -0.62] },
  { n: 'מטבח', lvl: 1, r: [0, 5.0, 3.65, 6.5], dim: 'חזית 2.50', go: [2.2, 2.0, Math.PI - 0.1] },
  { n: 'פינת אוכל', lvl: 1, r: [0, 3.0, 3.65, 5.0], dim: '', go: [0.75, 5.7, -0.55] },
  { n: 'סלון', lvl: 1, r: [0, 0, 3.65, 3.0], dim: '3.65 × 6.50', go: [2.4, 5.2, 0.12] },
  { n: 'מרפסת מקורה', lvl: 1, r: [-0.25, -1.85, 6.72, -0.15], dim: '6.80 × 1.85', go: [0.6, -1.0, -Math.PI / 2] },
  // ground
  { n: 'לובי A', lvl: 0, r: [-2.85, 6.75, -0.25, 11.4], dim: '2.60 × 4.65', go: [-1.55, 10.4, 0] },
  { n: 'המחסן שלי · ΑΠΟΘ. A103', lvl: 0, r: [8.22, 8.32, 9.56, 10.1], dim: '1.30 × 1.75' },
  { n: 'החניה שלי · P A103', lvl: 0, r: [-15.43, 11.0, -12.66, 16.6], dim: '2.75 × 5.60' },
  { n: 'מחסנים', lvl: 0, r: [1.09, 8.2, 12.43, 10.2], dim: '' },
  { n: 'חדר כושר', lvl: 0, r: [36.13, 0.47, 39.48, 4.85], dim: '3.30 × 4.35' },
  { n: 'סאונה', lvl: 0, r: [34.3, 0.47, 35.95, 3.24], dim: '1.60 × 2.75' },
  { n: 'מקלחת', lvl: 0, r: [31.1, 0.47, 32.2, 2.1], dim: '1.10 × 1.60' }, { n: 'מקלחת', lvl: 0, r: [31.1, 3.45, 32.2, 4.95], dim: '1.10 × 1.50' },
  { n: 'שירותים', lvl: 0, r: [32.3, 0.47, 34.15, 2.1], dim: '0.90 × 1.60' },
  { n: 'מסדרון ועמדת כיורים', lvl: 0, r: [31.1, 2.1, 34.3, 4.95], dim: 'רוחב 1.10' },
  { n: 'מקלחות חוץ', lvl: 0, r: [31.1, 5.05, 33.0, 5.95], dim: '' },
  { n: 'ברביקיו', lvl: 0, r: [35.95, 4.95, 39.66, 6.3], dim: '' },
  { n: 'מעבר למבנה השירות', lvl: 0, r: [34.45, 3.24, 35.95, 6.0], dim: 'רוחב 1.40' },
  { n: 'שביל הכניסה', lvl: 0, r: [GATE_PED[0], PN, GATE_PED[1], 5.04], dim: '' },
  { n: 'בריכה', lvl: 0, r: [30.55, 6.2, 42.7, 31.39], dim: '5.00 × 16.50' },
  { n: 'חצר משחקים', lvl: 0, r: [36.6, 32.86, PE, PS], dim: '' },
  { n: 'בניין C', lvl: 0, r: [3.8, 25.3, 33.0, 44.1], dim: '' },
  { n: 'חניה מקורה', lvl: 0, r: [-15.5, -2.4, 29.4, 17.2], dim: '' },
  { n: 'רחוב', lvl: 0, r: [-60, -20, 90, PN], dim: '' },
  { n: 'רחוב', lvl: 0, r: [PE, -20, 70, 62], dim: '' }, { n: 'רחוב', lvl: 0, r: [-60, PS, 90, 62], dim: '' },
  { n: 'חצר הבניין', lvl: 0, r: [PW, PN, PE, PS], dim: '' },
  // basement
  { n: 'רמפה לחניון', lvl: -1, r: [RAMP[0], RAMP[1], RAMP[2], RAMP[3]], dim: 'רוחב 3.90' },
  { n: 'חניון תת־קרקעי', lvl: -1, r: [0.9, 28.15, 36.3, 43.2], dim: 'בלוק C' }
];
ROOMS.splice(ROOMS.length - 3, 0, { n: 'רמפה לחניון', lvl: 0, r: [RAMP[0], RAMP[1], RAMP[2], RAMP[3]], dim: 'רוחב 3.90' });
const JUMPS = [
  { n: 'שער הכניסה', lvl: 0, go: [6.0, -5.7, Math.PI] }, { n: 'החזית מהרחוב', lvl: 0, go: [3.0, -12.5, Math.PI + 0.15] }, { n: 'לובי A', lvl: 0, go: [-1.55, 10.4, 0] }, { n: 'חניה מקורה', lvl: 0, go: [3.2, -2.6, Math.PI + 0.5] },
  { n: '★ החניה שלי P A103', lvl: 0, go: [-13.45, 9.3, Math.PI - 0.12] }, { n: '★ המחסן שלי A103', lvl: 0, go: [8.95, 11.25, 0] },
  { n: 'חדר כושר', lvl: 0, go: [36.55, 0.85, -2.25] }, { n: 'סאונה', lvl: 0, go: [35.68, 2.95, 0.55] }, { n: 'מקלחות ושירותים', lvl: 0, go: [33.95, 4.05, 0.75] },
  { n: 'מקלחות חוץ וברביקיו', lvl: 0, go: [34.2, 8.4, 0.35] },
  { n: 'בריכה', lvl: 0, go: [34.1, 27.3, 0] }, { n: 'חצר משחקים', lvl: 0, go: [36.2, 33.5, -2.3] },
  { n: 'ירידה לחניון', lvl: 0, go: [28.25, 8.9, Math.PI] }, { n: 'חניון במרתף', lvl: -1, go: [28.25, 34.2, Math.PI / 2 + 0.3] },
  { n: 'לובי קומה 1', lvl: 1, go: [-1.6, 8.4, -0.55] }, { n: 'דירה A203 (קומה 2)', lvl: 2, go: [0.5, 5.4, -0.35] }, { n: 'דירה A303 (קומה 3)', lvl: 3, go: [0.5, 5.4, -0.35] }, { n: '7 מיטות — מבט על הסלון', lvl: 1, go: [0.75, 5.45, -0.35], night: true }, { n: 'סלון', lvl: 1, go: [2.4, 5.2, 0.12] }, { n: 'מטבח', lvl: 1, go: [2.2, 2.0, Math.PI - 0.1] },
  { n: 'חדר שינה', lvl: 1, go: [4.25, 3.55, -0.62] }, { n: 'רחצה', lvl: 1, go: [5.5, 5.05, -2.45] }, { n: 'מרפסת', lvl: 1, go: [0.6, -1.0, -Math.PI / 2] }
];
const LABELS = [
  { lvl: 1, n: 'סלון, פינת אוכל ומטבח', d: '3.65 × 6.50', p: [1.6, 2.9] }, { lvl: 1, n: 'חדר שינה', d: '2.95 × 3.80', p: [5.2, 1.9] },
  { lvl: 1, n: 'רחצה', d: '1.70 × 2.00', p: [5.85, 5.3] }, { lvl: 1, n: 'מבואה', d: '1.15', p: [4.35, 5.25] },
  { lvl: 1, n: 'מרפסת', d: '6.80 × 1.85', p: [3.3, -1.0] },
  { lvl: 1, n: 'ספה נפתחת', d: '160 × 190', p: [2.3, 1.5], night: true, accent: true }, { lvl: 1, n: 'מיטה מתקפלת', d: '80 × 190', p: [2.4, 3.52], night: true, accent: true },
  { lvl: 1, n: 'מיטה מתקפלת', d: '80 × 190', p: [2.4, 4.58], night: true, accent: true }, { lvl: 1, n: 'מיטה זוגית', d: '180 × 200', p: [5.3, 2.0], night: true, accent: true },
  { lvl: 1, n: 'מיטה נשלפת', d: '80 × 190', p: [5.3, 0.62], night: true, accent: true }, { lvl: 1, n: 'מעלית', d: '', p: [-1.45, 5.8] },
  { lvl: 1, n: 'לובי', d: '', p: [-1.6, 8.3] }, { lvl: 1, n: 'כניסה', d: 'A103', p: [0.52, 6.62], accent: true },
  { lvl: 0, n: 'שער הכניסה', d: '', p: [6.0, -4.35], accent: true }, { lvl: 0, n: 'לובי A', d: 'מעלית ומדרגות', p: [-1.55, 9.0] },
  { lvl: 0, n: 'לובי B', d: '', p: [15.4, 9.0] }, { lvl: 0, n: 'חניה מקורה', d: '', p: [2.5, 2.8] }, { lvl: 0, n: 'מחסנים', d: '', p: [4.0, 9.3] }, { lvl: 0, n: 'המחסן שלי', d: 'A103', p: [8.9, 9.25], accent: true },
  { lvl: 0, n: 'החניה שלי', d: 'P A103', p: [-14.05, 13.8], accent: true },
  { lvl: 0, n: 'בריכה', d: '5.00 × 16.50', p: [37.1, 18.2] }, { lvl: 0, n: 'חדר כושר', d: '3.30 × 4.35', p: [37.8, 2.6] }, { lvl: 0, n: 'סאונה', d: '', p: [35.1, 1.9] },
  { lvl: 0, n: 'שירותים ומקלחות', d: '', p: [32.6, 2.75] }, { lvl: 0, n: 'מקלחות חוץ', d: '', p: [32.05, 5.5] }, { lvl: 0, n: 'ברביקיו', d: '', p: [37.9, 5.9] }, { lvl: 0, n: 'ירידה לחניון', d: 'רוחב 3.90', p: [28.25, 12.0], accent: true },
  { lvl: 0, n: 'חצר משחקים', d: '', p: [39.5, 38.5] }, { lvl: 0, n: 'בניין C', d: '', p: [18.6, 35.0] }, { lvl: 0, n: 'רחוב', d: '', p: [6.0, -10.0] },
  { lvl: -1, n: 'רמפה', d: 'מהחצר', p: [28.25, 24.0], accent: true }, { lvl: -1, n: 'חניון תת־קרקעי', d: 'בלוק C', p: [18.0, 36.5] },
  { lvl: -1, n: 'מעלית C ומדרגות', d: '', p: [18.0, 30.0] }, { lvl: -1, n: 'מחסנים', d: '', p: [4.2, 40.4] }, { lvl: -1, n: 'חדרי חשמל', d: '', p: [24.9, 31.4] }
];
function roomAt(x, z, lvl) { if (lvl >= 2) lvl = 1; for (const R of ROOMS) if ((R.lvl === lvl || (R.lvl === -1 && R.n === 'מעלית' && lvl >= 0)) && x >= R.r[0] && x <= R.r[2] && z >= R.r[1] && z <= R.r[3]) return R; return null; }

/* =====================================================================
   PLAYER, COLLISION, LIFT
   ===================================================================== */
const lvlY = l => l >= 1 ? (l - 1) * FL : l === 0 ? GY : BY;
const onRamp = (x, z) => x > RAMP[0] && x < RAMP[2] && z > RAMP[1] && z < RAMP[3];
const player = { x: 6.0, z: -5.7, yaw: Math.PI, pitch: -0.03, bob: 0, lvl: 0, fy: GY };
const EYE = 1.62, RAD = 0.22;
const SOL = { 0: solids0, 1: solids, 2: solids, 3: solids, '-1': solidsB };   // A203 / A303 share A103's plan
const LIFT = { lvl: 0, y: GY, state: 'idle', t: 0, from: 0, to: 0, ride: false, hold: Infinity };
const landings = [landing0, liftDoor, upLandings[2], upLandings[3]];
const inCabRect = (x, z) => x > -2.0 && x < -0.9 && z > 5.0 && z < 6.64;
function dynSolids(lvl) {
  const out = []; if (lvl < 0) return out;
  if (landings[lvl].k < 0.6) out.push([-1.85, 6.6, -1.05, lvl === 0 ? 6.84 : 6.7]);
  if (lvl === 2) for (let x = -0.25; x < 6.72; x += 0.5) out.push([x, -2.2, x + 0.5, -1.04 - 0.85 * (x + 0.25) / 7.99]);   // A203: shallower veranda edge
  if (lvl === 0) for (const g of glassDoors) if (g.k < 0.6) out.push([g.x - 0.08, 7.2, g.x + 0.08, 8.3]);
  return out;
}
function collide(p) {
  const list = SOL[p.lvl].concat(dynSolids(p.lvl));
  for (let it = 0; it < 3; it++) for (const s of list) {
    if (p.x < s[0] - RAD || p.x > s[2] + RAD || p.z < s[1] - RAD || p.z > s[3] + RAD) continue;
    const cx = Math.max(s[0], Math.min(p.x, s[2])), cz = Math.max(s[1], Math.min(p.z, s[3])), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < RAD * RAD) {
      if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (RAD - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const l = p.x - s[0], r = s[2] - p.x, t = p.z - s[1], b = s[3] - p.z, m = Math.min(l, r, t, b); if (m === l) p.x = s[0] - RAD; else if (m === r) p.x = s[2] + RAD; else if (m === t) p.z = s[1] - RAD; else p.z = s[3] + RAD; }
    }
  }
}
const inSolid = (x, z, lvl) => SOL[lvl].some(s => x > s[0] - 0.05 && x < s[2] + 0.05 && z > s[1] - 0.05 && z < s[3] + 0.05);
const walkable = (x, z, lvl) => !!roomAt(x, z, lvl) && !inSolid(x, z, lvl);
function liftCall(to, ride) { if (LIFT.state !== 'idle' || to === LIFT.lvl) return false; LIFT.state = 'closing'; LIFT.to = to; LIFT.ride = ride; return true; }
function teleport(lvl, x, z, yaw) { player.lvl = lvl; player.fy = onRamp(x, z) && lvl <= 0 ? rampY(z) : lvlY(lvl); player.x = x; player.z = z; player.yaw = yaw; player.pitch = -0.04; curRoom = null; }

/* =====================================================================
   VIEW MODES: walk / top (orbit above a cut-away model, per level)
   ===================================================================== */
let mode = 'walk', topStyle = 'angle', cutaway = true, showLabels = true, topLvl = 1;
const orbit = { tx: 2.0, tz: 3.4, theta: -0.5, phi: 0.75, r: 10.5 }, orbitGoal = { ...orbit };
const rLim = () => topLvl >= 1 ? [4, 40] : [8, 160];
function frameTop() {
  const portrait = innerWidth < innerHeight;
  if (topLvl === 0) Object.assign(orbitGoal, { tx: 12, tz: 21, r: portrait ? 95 : 68 });
  else if (topLvl === -1) Object.assign(orbitGoal, { tx: 19, tz: 34, r: portrait ? 60 : 42 });
  else Object.assign(orbitGoal, { tx: 2.0, tz: 3.4, r: portrait ? 15 : 10.5 });
  orbitGoal.theta = topStyle === 'flat' ? 0 : -0.5;
  orbitGoal.phi = topStyle === 'flat' ? 0.001 : (topLvl >= 1 ? 0.78 : 0.85);
}
function setMode(m) {
  const was = mode; mode = m; dirtyShadow();
  if (m === 'top' && document.pointerLockElement) document.exitPointerLock();
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  document.body.classList.toggle('top', m === 'top');
  if (m === 'top' && was !== 'top') { topLvl = player.lvl; frameTop(); markLvl(); }
  applyCut();
  city.visible = m !== 'top'; site.visible = !(m === 'top' && topLvl === -1); scene.background = m === 'top' ? topBg : skyRT.texture; scene.fog.near = m === 'top' ? 1e5 : 160; scene.fog.far = m === 'top' ? 2e5 : 2600;
  setShadowExt(m === 'top' && topLvl !== 1 ? 60 : 24);
  refreshTitle(); buildLabels();
}
function applyCut() { dirtyShadow();
  let y = 1e4;
  if (mode === 'top') y = topLvl === -1 ? BY + 1.4 : topLvl === 0 ? (cutaway ? -0.45 : 1e4) : (cutaway ? 1.3 : H - 0.05);
  clipPlane.constant = y;
  caps.visible = mode === 'top' && topLvl >= 1 && y < 1e3; caps.position.y = y - 0.002;
  caps0m.visible = mode === 'top' && topLvl === 0 && y < 1e3; caps0m.position.y = y - 0.002;
  capsBm.visible = mode === 'top' && topLvl === -1; capsBm.position.y = y - 0.002;
}
function setTopStyle(s) {
  topStyle = s; frameTop();
  document.querySelectorAll('[data-top]').forEach(b => b.classList.toggle('on', b.dataset.top === s));
  if (mode !== 'top') setMode('top');
}
function setTopLvl(l) { if (mode !== 'top') setMode('top'); topLvl = l; frameTop(); markLvl(); { site.visible = l !== -1; city.visible = false; applyCut(); site.visible = l !== -1; setShadowExt(l !== 1 ? 60 : 24); refreshTitle(); buildLabels(); } }
function markLvl() { document.querySelectorAll('[data-lv]').forEach(b => b.classList.toggle('on', +b.dataset.lv === topLvl)); }

/* ---------- input ---------- */
const keys = {};
let started = false;
if (isTouch) document.body.classList.add('touch');
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (started && /^(Arrow|Space|Key[WASDQE])/.test(e.code)) { const a = document.activeElement; if (a && a !== document.body && /INPUT|BUTTON|SELECT/.test(a.tagName)) a.blur(); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); }
});
/* desktop: game-style mouse look (pointer lock); falls back to click-and-drag where the browser refuses */
const locked = () => document.pointerLockElement === canvas;
function tryLock() {
  if (isTouch || mode !== 'walk' || !started || locked()) return;
  try { const r = canvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(() => { try { const r2 = canvas.requestPointerLock(); if (r2 && r2.catch) r2.catch(() => noLock()); } catch (_) { noLock(); } }); } catch (_) { noLock(); }
}
function noLock() { if (locked() || document.body.classList.contains('nolock')) return; document.body.classList.add('nolock'); toast('גרירה עם העכבר — הסתכלות · חצים — הליכה וסיבוב'); }
document.addEventListener('pointerlockchange', () => { document.body.classList.toggle('locked', locked()); if (locked()) document.body.classList.remove('nolock'); });
document.addEventListener('mousemove', e => { if (!locked() || mode !== 'walk') return; const s = 0.0022; player.yaw -= e.movementX * s; player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - e.movementY * s)); });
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
const ptrs = new Map(); let pinch0 = 0, r0 = 0, lastTap = 0, lastMid = null, panMode = false;
function panBy(dx, dy) { const c = Math.cos(orbit.theta), s = Math.sin(orbit.theta), k = orbit.r * 0.0017; orbitGoal.tx = Math.max(-45, Math.min(80, orbitGoal.tx + (-dx * c - dy * s) * k)); orbitGoal.tz = Math.max(-35, Math.min(80, orbitGoal.tz + (dx * s - dy * c) * k)); }
canvas.addEventListener('pointerdown', e => {
  if (!started) return; closePanel();
  if (e.pointerType === 'mouse' && mode === 'walk' && !isTouch) { if (locked()) return; tryLock(); }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
  lastMid = null;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); r0 = orbitGoal.r; }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (mode === 'walk') {
    if (ptrs.size !== 1 || locked()) return;
    const s = e.pointerType === 'mouse' ? 0.0032 : 0.005;
    player.yaw -= dx * s; player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - dy * s));
  } else {
    const [lo, hi] = rLim();
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinch0 > 0) orbitGoal.r = Math.max(lo, Math.min(hi, r0 * pinch0 / d));
      if (lastMid) panBy(mid.x - lastMid.x, mid.y - lastMid.y); lastMid = mid; return;
    }
    if (panMode || e.buttons === 2 || e.shiftKey) { panBy(dx, dy); return; }
    orbitGoal.theta -= dx * 0.006;
    orbitGoal.phi = Math.max(0.001, Math.min(1.5, orbitGoal.phi - dy * 0.005));
  }
});
const ptrEnd = e => {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); lastMid = null; if (ptrs.size < 2) pinch0 = 0;
  if (!p || mode !== 'top') return;
  if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 8 && performance.now() - p.t < 300) { const now = performance.now(); if (now - lastTap < 350) walkTo(e.clientX, e.clientY); lastTap = now; }
};
canvas.addEventListener('pointerup', ptrEnd); canvas.addEventListener('pointercancel', ptrEnd);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { if (mode === 'top') { const [lo, hi] = rLim(); orbitGoal.r = Math.max(lo, Math.min(hi, orbitGoal.r * (1 + e.deltaY * 0.001))); e.preventDefault(); } }, { passive: false });
const ray = new THREE.Raycaster(), floorPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function walkTo(cx, cy) {
  floorPl.constant = -lvlY(topLvl);
  ray.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -cy / innerHeight * 2 + 1), camera);
  if (!ray.ray.intersectPlane(floorPl, hit)) return;
  if (!walkable(hit.x, hit.z, topLvl)) { toast('אי אפשר לעמוד שם — נסו נקודה פנויה על הרצפה'); return; }
  teleport(topLvl, hit.x, hit.z, orbit.theta); setMode('walk');
}

/* ---------- per-frame update ---------- */
let curRoom = null, sunSnap = '';
const smooth = t => t * t * (3 - 2 * t);
function update(dt, now) {
  applyLightLvl(mode === 'top' ? topLvl : player.lvl);
  const inCab = player.lvl === LIFT.lvl && inCabRect(player.x, player.z);
  if (mode === 'walk') {
    let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0); if (turn) player.yaw += turn * dt * 1.9;
    let my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    let speed = keys.ShiftLeft || keys.ShiftRight ? 3.2 : 1.5;
    const jm = Math.hypot(moveStick.x, moveStick.y);
    if (jm > 0.08) { mx += moveStick.x; my += moveStick.y; speed = 0.6 + 2.4 * Math.min(1, jm); }
    const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    if (Math.hypot(lookStick.x, lookStick.y) > 0.06) { player.yaw -= lookStick.x * Math.abs(lookStick.x) * 2.6 * dt; player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + lookStick.y * Math.abs(lookStick.y) * 1.6 * dt)); }
    if (keys.KeyQ) player.yaw += dt * 1.6; if (keys.KeyE) player.yaw -= dt * 1.6;
    const riding = LIFT.state === 'moving' && LIFT.ride;
    const moving = started && l > 0.05 && !riding;
    if (moving) {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw), n = Math.ceil(dt * speed / 0.05) || 1;
      for (let i = 0; i < n; i++) { player.x += (fx * my + rx * mx) * speed * dt / n; player.z += (fz * my + rz * mx) * speed * dt / n; collide(player); }
      player.bob += dt * speed * 3.3;
    }
    if (player.lvl <= 0 && !riding) {
      if (onRamp(player.x, player.z)) { player.fy = rampY(player.z); const want = player.z > 20 ? -1 : 0; if (want !== player.lvl) { player.lvl = want; curRoom = null; } }
      else player.fy = lvlY(player.lvl);
    }
    camera.position.set(player.x, player.fy + EYE + (moving ? Math.sin(player.bob) * 0.012 : 0), player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    const R = roomAt(player.x, player.z, player.lvl); if (R !== curRoom) { curRoom = R; refreshTitle(); }
  } else {
    { // keyboard in top view: WASD / arrows pan, Q E rotate, R F zoom, T G tilt
      const kp = 600 * dt, [lo, hi] = rLim();
      if (keys.KeyW || keys.ArrowUp) panBy(0, kp); if (keys.KeyS || keys.ArrowDown) panBy(0, -kp);
      if (keys.KeyA || keys.ArrowLeft) panBy(kp, 0); if (keys.KeyD || keys.ArrowRight) panBy(-kp, 0);
      if (keys.KeyQ) orbitGoal.theta += dt * 1.5; if (keys.KeyE) orbitGoal.theta -= dt * 1.5;
      if (keys.KeyR) orbitGoal.r = Math.max(lo, orbitGoal.r * (1 - dt)); if (keys.KeyF) orbitGoal.r = Math.min(hi, orbitGoal.r * (1 + dt));
      if (keys.KeyT) orbitGoal.phi = Math.max(0.001, orbitGoal.phi - dt); if (keys.KeyG) orbitGoal.phi = Math.min(1.5, orbitGoal.phi + dt);
    }
    const k = Math.min(1, dt * 6);
    for (const p of ['tx', 'tz', 'theta', 'phi', 'r']) orbit[p] += (orbitGoal[p] - orbit[p]) * k;
    const sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi), by = lvlY(topLvl);
    camera.position.set(orbit.tx + orbit.r * sp * Math.sin(orbit.theta), by + orbit.r * cp, orbit.tz + orbit.r * sp * Math.cos(orbit.theta));
    if (cp > 0.99) camera.up.set(-Math.sin(orbit.theta), 0, -Math.cos(orbit.theta)); else camera.up.set(0, 1, 0);
    camera.lookAt(orbit.tx, by, orbit.tz);
  }
  // sun / shadow frustum follows the viewer
  {
    const fx = mode === 'walk' ? player.x : orbit.tx, fz = mode === 'walk' ? player.z : orbit.tz, s = 3, tx = Math.round(fx / s) * s, tz = Math.round(fz / s) * s, key = tx + ',' + tz;
    if (key !== sunSnap) { sunSnap = key; dirtyShadow(); sun.target.position.set(tx, GY, tz); sun.position.copy(sun.target.position).addScaledVector(sunDir, 90); }
  }
  // hinged doors & gate
  for (const d of doors) {
    const target = mode === 'top' ? 1 : (d.lvl === player.lvl && Math.hypot(player.x - d.cx, player.z - d.cz) < d.dist ? 1 : 0);
    const k0 = d.k; d.k += (target - d.k) * Math.min(1, dt * 4); if (Math.abs(d.k - k0) > 0.002) dirtyShadow(); const e = smooth(d.k); d.pivot.rotation.y = d.th0 + d.d * e;
  }
  // ground-lobby sliding glass doors
  for (const g of glassDoors) {
    const target = mode === 'top' || (player.lvl === 0 && Math.hypot(player.x - g.x, player.z - 7.75) < 2.2) ? 1 : 0;
    g.k += (target - g.k) * Math.min(1, dt * 3.5); const e = smooth(g.k); g.a.position.z = 7.475 - 0.52 * e; g.b.position.z = 8.025 + 0.52 * e;
  }
  // lift
  if (mode === 'walk' && LIFT.state === 'idle' && player.lvl !== LIFT.lvl && Math.hypot(player.x + 1.45, player.z - 6.9) < 2.6 && now > LIFT.hold) { liftCall(player.lvl, false); toast('המעלית בדרך…'); }
  if (LIFT.state === 'closing' && landings[LIFT.lvl].k < 0.03) { LIFT.state = 'moving'; LIFT.t = 0; LIFT.from = LIFT.lvl; LIFT.ride = LIFT.ride && inCab; }
  if (LIFT.state !== 'idle') dirtyShadow();
  if (LIFT.state === 'moving') {
    LIFT.t += dt / 3.2; const e = smooth(Math.min(1, LIFT.t));
    LIFT.y = lvlY(LIFT.from) + (lvlY(LIFT.to) - lvlY(LIFT.from)) * e; if (LIFT.ride) player.fy = LIFT.y;
    if (LIFT.t >= 1) { LIFT.lvl = LIFT.to; LIFT.state = 'opening'; if (LIFT.ride) { player.lvl = LIFT.to; player.fy = lvlY(LIFT.to); curRoom = null; } }
  }
  if (LIFT.state === 'opening' && landings[LIFT.lvl].k > 0.97) LIFT.state = 'idle';
  cab.position.y = LIFT.y;
  for (let L = 0; L < landings.length; L++) {
    const D = landings[L];
    const open = mode === 'top' ? LIFT.lvl === L : (LIFT.lvl === L && (LIFT.state === 'idle' || LIFT.state === 'opening') && now > LIFT.hold && ((player.lvl === L && Math.hypot(player.x + 1.45, player.z - 6.7) < 2.8) || LIFT.state === 'opening'));
    D.k += ((open ? 1 : 0) - D.k) * Math.min(1, dt * 2.2); const e = smooth(D.k);
    D.L.position.x = -1.65 - 0.38 * e; D.R.position.x = -1.25 + 0.38 * e;
  }
  const showPanel = mode === 'walk' && started && inCab;
  const lp = $('liftPanel'); if (lp.hidden === showPanel) lp.hidden = !showPanel;
  if (showPanel) { const busy = LIFT.state !== 'idle'; lp.classList.toggle('busy', busy); document.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => {
  const a = b.dataset.tc, [lo, hi] = rLim();
  if (a === 'zin') orbitGoal.r = Math.max(lo, orbitGoal.r * 0.75); if (a === 'zout') orbitGoal.r = Math.min(hi, orbitGoal.r / 0.75);
  if (a === 'rl') orbitGoal.theta += Math.PI / 8; if (a === 'rr') orbitGoal.theta -= Math.PI / 8;
  if (a === 'up') orbitGoal.phi = Math.max(0.001, orbitGoal.phi - 0.2); if (a === 'down') orbitGoal.phi = Math.min(1.5, orbitGoal.phi + 0.2);
  if (a === 'pan') { panMode = !panMode; b.classList.toggle('on', panMode); toast(panMode ? 'גרירה באצבע אחת מזיזה את המבנה' : 'גרירה באצבע אחת מסובבת ומטה'); }
  if (a === 'reset') frameTop();
});
document.querySelectorAll('[data-floor]').forEach(b => b.classList.toggle('on', +b.dataset.floor === (LIFT.state === 'moving' ? LIFT.to : LIFT.lvl))); }
  if (mode === 'top' && showLabels) placeLabels();
}

/* ---------- labels in top view ---------- */
let labelEls = [];
function buildLabels() {
  const box = $('labels'); box.innerHTML = '';
  labelEls = LABELS.filter(L => (L.lvl === topLvl || (topLvl >= 2 && L.lvl === 1)) && (!L.night || sleepMode)).map(L => { const d = document.createElement('div'); d.className = 'lbl' + (L.accent ? ' acc' : ''); d.innerHTML = `<b>${L.n}</b>${L.d ? `<span>${L.d}</span>` : ''}`; box.appendChild(d); return { L, d }; });
}
const pv3 = new THREE.Vector3();
function placeLabels() {
  const by = lvlY(topLvl) + (topLvl === 0 ? 0.6 : 1.35);
  for (const { L, d } of labelEls) {
    pv3.set(L.p[0], by, L.p[1]).project(camera);
    const vis = pv3.z < 1 && Math.abs(pv3.x) < 1.05 && Math.abs(pv3.y) < 1.05;
    d.style.display = vis ? '' : 'none';
    if (vis) d.style.transform = `translate(-50%,-50%) translate(${(pv3.x + 1) / 2 * innerWidth}px,${(1 - pv3.y) / 2 * innerHeight}px)`;
  }
}

/* =====================================================================
   MERGE STATIC MESHES (fewer draw calls → smooth on phones)
   ===================================================================== */
function mergeStatic() {
  scene.updateMatrixWorld(true);
  const dyn = new Set(), mark = o => o && o.traverse(c => dyn.add(c));
  doors.forEach(d => mark(d.pivot)); mark(dayG); mark(nightG); mark(cab); [liftDoor.L, liftDoor.R, landing0.L, landing0.R, upLandings[2].L, upLandings[2].R, upLandings[3].L, upLandings[3].R].forEach(mark); glassDoors.forEach(g => { mark(g.a); mark(g.b); }); mark(caps); mark(caps0m); mark(capsBm);
  const groups = new Map();
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || dyn.has(o) || Array.isArray(o.material) || o.material.transparent) return;
    const keys = Object.keys(o.geometry.attributes).sort().join(','); if (keys !== 'normal,position,uv') return;
    let top = o; while (top.parent && top.parent !== scene) top = top.parent;
    const home = top === city || top === site ? top : scene;
    const k = o.material.uuid + '|' + (+o.castShadow) + (+o.receiveShadow) + '|' + (home === city ? 'c' : home === site ? 'y' : 's');
    if (!groups.has(k)) groups.set(k, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, home, list: [] });
    groups.get(k).list.push(o);
  });
  let before = 0, after = 0;
  for (const g of groups.values()) {
    before += g.list.length; if (g.list.length < 2) { after++; continue; }
    const geos = g.list.map(o => { const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(o.matrixWorld); return gg; });
    const merged = mergeGeometries(geos, false); geos.forEach(x => x.dispose());
    if (!merged) { after += g.list.length; continue; }
    g.list.forEach(o => o.parent.remove(o));
    const m = new THREE.Mesh(merged, g.mat); m.castShadow = g.cast; m.receiveShadow = g.recv; g.home.add(m); after++;
  }
  for (const G of [dayG, nightG]) {            // the day/night layouts are merged inside their own group
    const gm = new Map(), list = []; G.updateMatrixWorld(true);
    G.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent && Object.keys(o.geometry.attributes).sort().join(',') === 'normal,position,uv') list.push(o); });
    for (const o of list) { const k = o.material.uuid + '|' + (+o.castShadow); if (!gm.has(k)) gm.set(k, []); gm.get(k).push(o); }
    for (const arr of gm.values()) {
      before += arr.length; if (arr.length < 2) { after++; continue; }
      const geos = arr.map(o => { const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(o.matrixWorld); return gg; });
      const merged = mergeGeometries(geos, false); geos.forEach(x => x.dispose()); if (!merged) { after += arr.length; continue; }
      arr.forEach(o => o.parent.remove(o)); const m = new THREE.Mesh(merged, arr[0].material); m.castShadow = arr[0].castShadow; m.receiveShadow = true; G.add(m); after++;
    }
  }
  console.log('merged meshes', before, '→', after);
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
  const ss = q === 'low' ? 1024 : (isTouch ? 2048 : 4096); sun.shadow.mapSize.set(ss, ss); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } dirtyShadow();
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
  const LN = { '-1': 'מרתף', 0: 'קומת קרקע', 1: 'קומה 1 · A103', 2: 'קומה 2 · A203', 3: 'קומה 3 · A303' };
  if (mode === 'top') { $('tName').textContent = 'מבט מלמעלה'; $('tSub').textContent = `${topLvl === 0 ? 'קומת קרקע וחצר' : LN[topLvl]} · דצמבר ${T.t}`; return; }
  const R = curRoom, ln = LN[player.lvl];
  $('tName').textContent = R ? R.n : (player.lvl === 0 ? 'חצר הבניין' : player.lvl < 0 ? 'חניון תת־קרקעי' : 'דירה A' + player.lvl + '03');
  $('tSub').textContent = `${ln} · דצמבר ${T.t}` + (R && R.dim ? ` · ${R.dim}` : '');
}
function openPanel() { $('panel').classList.add('open'); }
function closePanel() { $('panel').classList.remove('open'); }
$('menuBtn').onclick = () => $('panel').classList.contains('open') ? closePanel() : openPanel();
$('closeBtn').onclick = closePanel;
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { setMode(b.dataset.mode); if (isTouch) closePanel(); });
document.querySelectorAll('[data-top]').forEach(b => b.onclick = () => setTopStyle(b.dataset.top));
document.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => setTopLvl(+b.dataset.lv));
$('cutBtn').onclick = () => { cutaway = !cutaway; $('cutBtn').classList.toggle('on', cutaway); if (mode === 'top') applyCut(); else setMode('top'); };
$('lblBtn').onclick = () => { showLabels = !showLabels; $('lblBtn').classList.toggle('on', showLabels); $('labels').hidden = !showLabels; };
document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => applyTime(b.dataset.t));
function setSleepUI(on) {
  setSleep(on); dirtyShadow(); document.querySelectorAll('[data-sleep]').forEach(x => x.classList.toggle('on', (x.dataset.sleep === 'n') === on));
  toast(on ? 'מצב לילה · 7 מקומות שינה: זוגית + מיטה נשלפת בחדר, הספה נפתחת לזוגית, פינת האוכל יוצאת למרפסת ו־2 מיטות מתקפלות מהמחסן נכנסות במקומה' : 'מצב יום: המיטות מקופלות, מיטות האורחים חזרו למחסן A103');
  const p = player; for (let k = 0; k < 3; k++) collide(p);
  if (mode === 'top') buildLabels();
}
document.querySelectorAll('[data-sleep]').forEach(b => b.onclick = () => setSleepUI(b.dataset.sleep === 'n'));
document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lampMode = b.dataset.l; document.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === b)); setEmitters(); bakeProbes(); });
document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => setQuality(b.dataset.q));
document.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => {
  const a = b.dataset.tc, [lo, hi] = rLim();
  if (a === 'zin') orbitGoal.r = Math.max(lo, orbitGoal.r * 0.75); if (a === 'zout') orbitGoal.r = Math.min(hi, orbitGoal.r / 0.75);
  if (a === 'rl') orbitGoal.theta += Math.PI / 8; if (a === 'rr') orbitGoal.theta -= Math.PI / 8;
  if (a === 'up') orbitGoal.phi = Math.max(0.001, orbitGoal.phi - 0.2); if (a === 'down') orbitGoal.phi = Math.min(1.5, orbitGoal.phi + 0.2);
  if (a === 'pan') { panMode = !panMode; b.classList.toggle('on', panMode); toast(panMode ? 'גרירה באצבע אחת מזיזה את המבנה' : 'גרירה באצבע אחת מסובבת ומטה'); }
  if (a === 'reset') frameTop();
});
document.querySelectorAll('[data-floor]').forEach(b => b.onclick = () => { const f = +b.dataset.floor; if (f === LIFT.lvl) return; if (liftCall(f, true)) toast(f === 0 ? 'יורדים לקומת הקרקע…' : (f > LIFT.lvl ? 'עולים' : 'יורדים') + ' לקומה ' + f + '…'); });
$('expo').oninput = e => { userExp = parseFloat(e.target.value); updateExposure(); };
$('fsBtn').onclick = () => { try { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else d.requestFullscreen && d.requestFullscreen().catch(() => toast('מסך מלא לא זמין כאן')); } catch (_) { } };
for (const J of JUMPS) {
  const b = document.createElement('button'); b.className = 'chip'; b.textContent = J.n;
  b.onclick = () => { if (J.night && !sleepMode) setSleepUI(true); teleport(J.lvl, J.go[0], J.go[1], J.go[2]); setMode('walk'); if (isTouch) closePanel(); };
  $(J.lvl >= 1 ? 'roomList1' : 'roomList0').appendChild(b);
}
$('startBtn').onclick = () => {
  $('intro').classList.add('gone'); started = true; document.body.classList.add('run'); tryLock();
  LIFT.hold = performance.now() + 800;
  toast(isTouch ? 'ג׳ויסטיק שמאל — הליכה · ימין — הסתכלות. השביל מוביל ללובי A' : 'חצים — הליכה וסיבוב · לחיצה על המסך — מבט עם העכבר. השביל מוביל ללובי A');
  perf.t0 = performance.now() + 2500; perf.n = 0;
};
const perf = { t0: Infinity, n: 0, sum: 0, done: false };

/* ---------- boot ---------- */
mergeStatic();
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
window.__tour = { lampsInfo: () => lamps.map(L => [L.lvl, +L.l.position.x.toFixed(1), +L.l.position.y.toFixed(1), +L.l.position.z.toFixed(1), L.l.distance]), info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, progs: renderer.info.programs.length, lights: lamps.filter(L => L.l.visible).length }), setSleep: v => setSleepUI(v), collide, player, LIFT, setMode, setTopStyle, setTopLvl, applyTime, orbitGoal, orbit, teleport, liftCall, frame: (dt = 0.016) => { update(dt, performance.now() + 5000); render(); }, step: (dt = 0.016) => update(dt, performance.now() + 5000), shot: (x, z, eye, yaw, pitch, dt) => { player.x = x; player.z = z; player.yaw = yaw; player.pitch = pitch; update(dt, performance.now() + 5000); camera.position.set(x, player.fy + eye, z); camera.rotation.set(pitch, yaw, 0); render(); }, setQuality, get useComposer() { return useComposer; }, start: () => $('startBtn').click(), doors };
