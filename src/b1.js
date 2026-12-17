import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

window.__started = true;
const $ = id => document.getElementById(id);
const TEST = /[?&]test/.test(location.search);
function showErr(m) { const e = $('err'); e.style.display = 'block'; e.textContent += m + '\n'; }
addEventListener('error', e => showErr(String(e.message || e)));
addEventListener('unhandledrejection', e => showErr(String((e.reason && e.reason.stack) || e.reason)));

/* ---------- renderer ---------- */
const isTouch = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, 1, 0.04, 4000);
camera.rotation.order = 'YXZ';
scene.add(camera);

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = mulberry32(20261216);

const H = 2.8;              // ceiling height
const solids = [];          // collision rectangles [x0,z0,x1,z1]
const solid = (x0, z0, x1, z1) => solids.push([x0, z0, x1, z1]);
const capRects = [];       // full-height wall footprints (drawn as solid cuts in the top view)
const cap = (x0, z0, x1, z1) => capRects.push([x0, z0, x1, z1]);

/* =====================================================================
   PROCEDURAL TEXTURES
   ===================================================================== */
function mkC(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function wrapDraw(s, fn) { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) fn(dx, dy); }
function clouds(g, s, R, rgb, n, a0, a1, r0, r1, wrap = true) {
  for (let i = 0; i < n; i++) {
    const x = R() * s, y = R() * s, r = r0 + R() * (r1 - r0), a = a0 + R() * (a1 - a0);
    const draw = (dx, dy) => {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    };
    if (wrap) wrapDraw(s, draw); else draw(0, 0);
  }
}
function vein(g, s, R, o, wrap = true) {
  let x = R() * s, y = R() * s, a = (o.angle ?? R() * 6.28) + (R() - 0.5) * 0.5;
  const pts = [[x, y]];
  for (let k = 0; k < o.steps; k++) { a += (R() - 0.5) * o.wig; x += Math.cos(a) * o.step; y += Math.sin(a) * o.step; pts.push([x, y]); }
  const stroke = (dx, dy, w, al, blur) => {
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.strokeStyle = `rgba(${o.rgb},${al})`; g.lineWidth = w; g.lineJoin = g.lineCap = 'round';
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.stroke();
  };
  const draw = (dx, dy) => { stroke(dx, dy, o.w * 4, o.al * 0.25, o.w * 3); stroke(dx, dy, o.w, o.al, 0); };
  if (wrap) wrapDraw(s, draw); else draw(0, 0);
  g.filter = 'none';
  return pts;
}
function grid(g, s, n, col, w = 2) { g.fillStyle = col; const t = s / n; for (let i = 0; i <= n; i++) { g.fillRect(i * t - w / 2, 0, w, s); g.fillRect(0, i * t - w / 2, s, w); } }

function texMarble(o) {
  const s = o.size || 1024, c = mkC(s), g = c.getContext('2d'), R = mulberry32(o.seed || 1);
  g.fillStyle = o.base; g.fillRect(0, 0, s, s);
  clouds(g, s, R, o.cloud, o.clouds ?? 40, 0.04, o.cloudA ?? 0.12, 60, 260, o.wrap !== false);
  for (let i = 0; i < (o.veins ?? 8); i++) {
    const p = vein(g, s, R, { rgb: o.vein, w: (o.vw ?? 2) * (0.5 + R()), al: o.va ?? 0.5, steps: 60 + (R() * 60 | 0), step: 9, wig: o.wig ?? 0.35, angle: o.angle }, o.wrap !== false);
    for (let b = 0; b < (o.branch ?? 2); b++) {
      const q = p[(R() * p.length) | 0];
      const R2 = () => R();
      let x = q[0], y = q[1], a = R() * 6.28; g.strokeStyle = `rgba(${o.vein},${(o.va ?? 0.5) * 0.6})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 25; k++) { a += (R2() - 0.5) * 0.7; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); } g.stroke();
    }
  }
  if (o.grid) grid(g, s, o.grid, o.grout || 'rgba(160,158,152,0.9)', o.gw || 2.5);
  return toTex(c);
}
function texOnyx(o) {
  const s = 1024, c = mkC(s), g = c.getContext('2d'), R = mulberry32(o.seed || 7);
  g.fillStyle = o.base; g.fillRect(0, 0, s, s);
  clouds(g, s, R, o.dark, 30, 0.05, 0.16, 120, 360);
  clouds(g, s, R, '255,255,255', 25, 0.05, 0.22, 90, 300);
  for (let i = 0; i < 14; i++) vein(g, s, R, { rgb: i % 2 ? o.dark : '255,255,255', w: 14 + R() * 30, al: 0.10, steps: 50, step: 14, wig: 0.22, angle: o.angle ?? -0.5 });
  for (let i = 0; i < 6; i++) vein(g, s, R, { rgb: o.dark, w: 1.2, al: 0.35, steps: 70, step: 8, wig: 0.3, angle: o.angle ?? -0.5 });
  if (o.grid) grid(g, s, o.grid, o.grout, 2);
  return toTex(c);
}
function texWood(o) {
  const s = 1024, c = mkC(s), g = c.getContext('2d'), R = mulberry32(o.seed || 3), [r0, g0, b0] = o.base;
  const rows = o.rows || 1, rh = s / rows;
  for (let r = 0; r < rows; r++) {
    const cuts = o.planks ? [0, (R() * 0.5 + 0.25) * s, s] : [0, s];
    for (let k = 0; k < cuts.length - 1; k++) {
      const a = cuts[k], b = cuts[k + 1], v = (R() - 0.5) * (o.vary ?? 22);
      g.fillStyle = `rgb(${r0 + v | 0},${g0 + v * 0.9 | 0},${b0 + v * 0.8 | 0})`; g.fillRect(a, r * rh, b - a, rh);
      for (let i = 0; i < (o.lines ?? 70); i++) {
        const y = r * rh + R() * rh, d = R() < 0.5 ? -1 : 1;
        g.strokeStyle = `rgba(${d > 0 ? '255,240,220' : '20,12,6'},${0.03 + R() * (o.grain ?? 0.09)})`;
        g.lineWidth = 0.6 + R() * 2.2; g.beginPath(); g.moveTo(a, y);
        g.bezierCurveTo(a + (b - a) * 0.33, y + (R() - 0.5) * 7, a + (b - a) * 0.66, y + (R() - 0.5) * 7, b, y + (R() - 0.5) * 4); g.stroke();
      }
      if (o.planks) { g.fillStyle = 'rgba(15,10,6,0.45)'; g.fillRect(a, r * rh, 2, rh); }
    }
    if (o.planks) { g.fillStyle = 'rgba(15,10,6,0.5)'; g.fillRect(0, r * rh, s, 2); }
  }
  return toTex(c);
}
function texNoise(amp, size = 256) {
  const c = mkC(size), g = c.getContext('2d'), img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = 128 + (rand() - 0.5) * amp; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); return toTex(c, false);
}
function texRug() {
  const s = 1024, c = mkC(s), g = c.getContext('2d'), R = mulberry32(21);
  g.fillStyle = '#d9d1c6'; g.fillRect(0, 0, s, s);
  const cols = ['#a8988a', '#8d7f74', '#c4b8aa', '#6f655f', '#e7e0d6', '#b7a08c'];
  for (let i = 0; i < 900; i++) {
    const y = R() * s, x = R() * s, w = 30 + R() * 260, h = 3 + R() * 6;
    g.fillStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = 0.35 + R() * 0.5; g.fillRect(x, y, w, h); g.fillRect(x - s, y, w, h);
  }
  g.globalAlpha = 1; return toTex(c);
}
function texHound() {
  const s = 256, c = mkC(s), g = c.getContext('2d'); g.fillStyle = '#e9e7e3'; g.fillRect(0, 0, s, s); g.fillStyle = '#2d3036';
  const t = 16;
  for (let y = 0; y < s / t; y++) for (let x = 0; x < s / t; x++) if ((x + y) % 2 === 0) {
    const X = x * t, Y = y * t; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + t, Y); g.lineTo(X + t * 1.5, Y + t * 0.5); g.lineTo(X + t, Y + t); g.lineTo(X, Y + t); g.lineTo(X - t * 0.5, Y + t * 0.5); g.closePath(); g.fill();
  }
  return toTex(c);
}
function texFacade(seed, base, glass) {
  const lit = [], R = mulberry32(seed);
  const map = (() => {
    const c = mkC(256), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) {
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, r * 64 + 56, 256, 8);
      for (let k = 0; k < 4; k++) {
        const x = k * 64 + 8, y = r * 64 + 10; lit.push([x, y, R() < 0.4]);
        g.fillStyle = glass; g.fillRect(x, y, 48, 42); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, 48, 8);
      }
    }
    return toTex(c);
  })();
  const emis = (() => {
    const c = mkC(256), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (const [x, y, on] of lit) if (on) { g.fillStyle = R() < 0.5 ? '#ffd7a0' : '#fff0d6'; g.fillRect(x, y, 48, 42); }
    return toTex(c);
  })();
  return { map, emis };
}

/* =====================================================================
   MATERIALS
   room: which light probe lights it (living / bed / bath / lobby); out: exterior; city: never clipped
   ===================================================================== */
const mats = [];
function reg(m, o = {}) { m.userData.room = o.room || 'living'; m.userData.out = !!o.out; m.userData.city = !!o.city; mats.push(m); return m; }
const S = (p, o) => reg(new THREE.MeshStandardMaterial(p), o);
const P = (p, o) => reg(new THREE.MeshPhysicalMaterial(p), o);
const B = (p, o) => reg(new THREE.MeshBasicMaterial(p), o);

const T = {
  floorMarble: texMarble({ base: '#efedea', cloud: '170,165,160', vein: '150,148,146', veins: 7, vw: 1.4, va: 0.35, grid: 2, grout: 'rgba(175,172,166,0.9)', seed: 3 }),
  calacatta: texMarble({ base: '#f6f5f3', cloud: '180,180,182', vein: '95,96,100', veins: 9, vw: 2.6, va: 0.65, branch: 4, wig: 0.28, seed: 9, wrap: false }),
  grayMarble: texMarble({ base: '#d7d6d4', cloud: '150,150,150', vein: '245,245,245', veins: 12, vw: 3, va: 0.35, angle: -1.2, wig: 0.15, seed: 12 }),
  backsplash: texMarble({ base: '#dedbd5', cloud: '160,152,142', vein: '120,112,104', veins: 6, vw: 1.6, va: 0.35, seed: 15 }),
  onyxBeige: texOnyx({ base: '#e8dccb', dark: '196,172,140', seed: 4, angle: -0.3 }),
  onyxGray: texOnyx({ base: '#d9d9d6', dark: '150,150,152', seed: 5, grid: 2, grout: 'rgba(190,190,188,0.8)' }),
  lobbyStone: texMarble({ base: '#bdbab4', cloud: '120,118,112', vein: '230,228,224', veins: 6, vw: 1.4, va: 0.3, grid: 2, grout: 'rgba(110,108,104,0.8)', seed: 31 }),
  woodDark: texWood({ base: [58, 46, 39], lines: 90, grain: 0.11, seed: 2 }),
  oakGray: texWood({ base: [170, 160, 147], rows: 6, planks: true, lines: 50, grain: 0.10, seed: 8 }),
  deck: texWood({ base: [139, 99, 68], rows: 8, planks: true, vary: 28, seed: 10 }),
  grayWood: texWood({ base: [104, 101, 98], lines: 110, grain: 0.14, vary: 8, seed: 13 }),
  rug: texRug(), hound: texHound(), noise: texNoise(90)
};
const fA = texFacade(1, '#e6e0d4', '#5a6670'), fB = texFacade(2, '#d6d2ca', '#4d5a63'), fC = texFacade(3, '#efe9de', '#64727b');

const M = {
  wall: S({ color: 0xf2f1ee, roughness: 0.92 }),
  wallBed: S({ color: 0xf1f1f3, roughness: 0.92 }, { room: 'bed' }),
  wallLobby: S({ color: 0xebe8e2, roughness: 0.9 }, { room: 'lobby' }),
  wallOut: S({ color: 0xe9e5dc, roughness: 0.95 }, { out: true }),
  ceiling: S({ color: 0xfafaf9, roughness: 0.95 }),
  ceilingBed: S({ color: 0xfafaf9, roughness: 0.95 }, { room: 'bed' }),
  ceilingBath: S({ color: 0xf6f6f5, roughness: 0.9 }, { room: 'bath' }),
  floorMarble: P({ map: T.floorMarble, roughness: 0.14, clearcoat: 0.8, clearcoatRoughness: 0.05 }),
  calacatta: P({ map: T.calacatta, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }),
  grayMarble: P({ map: T.grayMarble, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.08 }),
  backsplash: P({ map: T.backsplash, roughness: 0.18, clearcoat: 0.5 }),
  onyxTop: P({ map: T.onyxBeige, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
  onyxBath: P({ map: T.onyxGray, roughness: 0.14, clearcoat: 0.7, clearcoatRoughness: 0.05 }, { room: 'bath' }),
  lobbyStone: P({ map: T.lobbyStone, roughness: 0.25, clearcoat: 0.4 }, { room: 'lobby' }),
  slat: S({ map: T.woodDark, roughness: 0.55 }),
  slatBack: S({ color: 0x15120f, roughness: 0.9 }),
  woodDark: S({ map: T.woodDark, roughness: 0.48 }),
  woodDarkLobby: S({ map: T.woodDark, roughness: 0.48 }, { room: 'lobby' }),
  glossDark: P({ color: 0x2b2522, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
  oakFloor: P({ map: T.oakGray, roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.3 }, { room: 'bed' }),
  deck: S({ map: T.deck, roughness: 0.75 }, { out: true }),
  grayWood: S({ map: T.grayWood, roughness: 0.55 }, { room: 'bath' }),
  wardrobe: S({ color: 0xdedcd8, roughness: 0.6 }, { room: 'bed' }),
  fabricSofa: P({ color: 0xd8d5cf, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xf0ede8), sheenRoughness: 0.5, bumpMap: T.noise, bumpScale: 0.3 }),
  fabricCream: P({ color: 0xe6dccb, roughness: 1, sheen: 0.9, sheenColor: new THREE.Color(0xfff6e6), sheenRoughness: 0.5, bumpMap: T.noise, bumpScale: 0.25 }),
  cushionGray: P({ color: 0x8f9194, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xc0c2c6), bumpMap: T.noise, bumpScale: 0.3 }),
  cushionTaupe: P({ color: 0xa89585, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xd8c6b4), bumpMap: T.noise, bumpScale: 0.3 }),
  hound: S({ map: T.hound, roughness: 1, bumpMap: T.noise, bumpScale: 0.6 }),
  bedFrame: P({ color: 0x8d8e92, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xbfc1c6), bumpMap: T.noise, bumpScale: 0.3 }, { room: 'bed' }),
  bedding: P({ color: 0xf7f6f3, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff), bumpMap: T.noise, bumpScale: 0.15 }, { room: 'bed' }),
  throwBed: P({ color: 0x6d6f73, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x9a9ca0), bumpMap: T.noise, bumpScale: 0.5 }, { room: 'bed' }),
  rug: S({ map: T.rug, roughness: 1, bumpMap: T.noise, bumpScale: 1.2 }),
  rugBed: S({ color: 0x77787b, roughness: 1, bumpMap: T.noise, bumpScale: 1.4 }, { room: 'bed' }),
  curtain: P({ color: 0x4a4d53, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x7a7e86), side: THREE.DoubleSide, bumpMap: T.noise, bumpScale: 0.3 }),
  sheer: S({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
  black: S({ color: 0x151515, metalness: 0.5, roughness: 0.35 }),
  charcoal: S({ color: 0x3a3b3d, roughness: 0.4 }),
  brass: S({ color: 0xc9a45c, metalness: 1, roughness: 0.22 }),
  chrome: S({ color: 0xe2e4e6, metalness: 1, roughness: 0.06 }, { room: 'bath' }),
  steel: S({ color: 0xbcc0c4, metalness: 1, roughness: 0.28 }),
  tv: P({ color: 0x040404, roughness: 0.05, metalness: 0.2, clearcoat: 1 }),
  mirror: S({ color: 0xffffff, metalness: 1, roughness: 0.02 }, { room: 'bath' }),
  ceramic: P({ color: 0xfbfbfa, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }, { room: 'bath' }),
  glass: P({ color: 0xe6f0f0, roughness: 0.02, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }),
  showerGlass: P({ color: 0xdfe8ee, roughness: 0.02, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }, { room: 'bath' }),
  drinkGlass: P({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }),
  alu: S({ color: 0x1c1d1f, metalness: 0.6, roughness: 0.4 }),
  artPink: S({ color: 0xe5c2b4, roughness: 0.45 }), artBlue: S({ color: 0x3e5466, roughness: 0.4 }), artOlive: S({ color: 0x8b7f5b, metalness: 0.4, roughness: 0.35 }),
  plate: P({ color: 0xf4f1ea, roughness: 0.15, clearcoat: 1 }),
  linen: S({ color: 0xbfb39f, roughness: 1, bumpMap: T.noise, bumpScale: 0.6 }),
  book1: S({ color: 0x2f3a36, roughness: 0.8 }), book2: S({ color: 0xe9e3d8, roughness: 0.8 }), book3: S({ color: 0x9a7d62, roughness: 0.8 }),
  pot: S({ color: 0xd9d4cc, roughness: 0.85 }), potDark: S({ color: 0x2e2e30, roughness: 0.7 }),
  leaf: S({ color: 0x4a6b3c, roughness: 0.6, side: THREE.DoubleSide }),
  leafOut: S({ color: 0x527a40, roughness: 0.75 }, { out: true, city: true }),
  trunk: S({ color: 0x5b4838, roughness: 1 }, { out: true, city: true }),
  soil: S({ color: 0x3b3129, roughness: 1 }, { out: true }),
  grass: S({ color: 0x6b8a50, roughness: 1, bumpMap: T.noise, bumpScale: 2 }, { out: true, city: true }),
  asphalt: S({ color: 0x3c3e41, roughness: 0.95 }, { out: true, city: true }),
  sidewalk: S({ color: 0xb6b2aa, roughness: 0.95 }, { out: true, city: true }),
  sea: P({ color: 0x1f5878, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }, { out: true, city: true }),
  outFabric: S({ color: 0xe3dbcc, roughness: 1 }, { out: true }),
  outFrame: S({ color: 0x2a2b2d, metalness: 0.5, roughness: 0.45 }, { out: true }),
  liftSteel: S({ color: 0xc6cacd, metalness: 1, roughness: 0.3 }, { room: 'lobby' }),
  liftFloor: P({ color: 0x2c2d2f, roughness: 0.3, clearcoat: 0.5 }, { room: 'lobby' }),
  concrete: S({ color: 0x8b8986, roughness: 1 }, { room: 'lobby' }),
  bldA: S({ map: fA.map, emissive: 0xffffff, emissiveMap: fA.emis, emissiveIntensity: 0, roughness: 0.85 }, { out: true, city: true }),
  bldB: S({ map: fB.map, emissive: 0xffffff, emissiveMap: fB.emis, emissiveIntensity: 0, roughness: 0.85 }, { out: true, city: true }),
  bldC: S({ map: fC.map, emissive: 0xffffff, emissiveMap: fC.emis, emissiveIntensity: 0, roughness: 0.85 }, { out: true, city: true }),
  // emitters (colour is driven by the lamp setting)
  led: B({ color: 0xffd9a8 }), disc: B({ color: 0xfff0dc }), glow: B({ color: 0xffe2b8 }), lift: B({ color: 0xeaf2ff })
};

/* =====================================================================
   GEOMETRY HELPERS
   ===================================================================== */
function boxUV(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (!tile) return g;
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
function box(x0, y0, z0, x1, y1, z1, mat, o = {}) {
  const m = new THREE.Mesh(boxUV(x1 - x0, y1 - y0, z1 - z0, o.tile), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  (o.parent || scene).add(m); return m;
}
function rbox(cx, cy, cz, w, h, d, r, mat, o = {}) {
  const rr = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, rr), mat);
  m.position.set(cx, cy, cz); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true; (o.parent || scene).add(m); return m;
}
function cyl(cx, cy, cz, rt, rb, h, mat, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 32), mat);
  m.position.set(cx, cy, cz); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.ry) m.rotation.y = o.ry;
  m.castShadow = o.cast !== false; m.receiveShadow = true; (o.parent || scene).add(m); return m;
}
const sphG = new THREE.SphereGeometry(1, 20, 14);
function sph(cx, cy, cz, sx, sy, sz, mat, o = {}) {
  const m = new THREE.Mesh(o.geo || sphG, mat); m.position.set(cx, cy, cz); m.scale.set(sx, sy, sz);
  m.castShadow = o.cast !== false; m.receiveShadow = true; (o.parent || scene).add(m); return m;
}
function torus(cx, cy, cz, R, r, mat, o = {}) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 96), mat); m.position.set(cx, cy, cz);
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); m.castShadow = o.cast !== false; (o.parent || scene).add(m); return m;
}
function lathe(cx, cy, cz, pts, mat, o = {}) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 48), mat);
  m.position.set(cx, cy, cz); if (o.sx) m.scale.set(o.sx, 1, o.sz || 1); m.castShadow = o.cast !== false; m.receiveShadow = true; (o.parent || scene).add(m); return m;
}
function floor(x0, z0, x1, z1, mat, tile, y = 0) {
  const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w + x0) / tile, (uv.getY(i) * d - z1) / tile);
  const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m;
}
function ceil(x0, z0, x1, z1, mat, y = H) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m;
}
/* textured cladding plane, faces given direction: 'n' (-z), 's' (+z), 'e' (+x), 'w' (-x) */
function clad(face, a0, a1, y0, y1, at, mat, tile) {
  const w = a1 - a0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w + a0) / tile, (uv.getY(i) * h + y0) / tile);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
  const c = (a0 + a1) / 2, cy = (y0 + y1) / 2;
  if (face === 's') m.position.set(c, cy, at);
  if (face === 'n') { m.position.set(c, cy, at); m.rotation.y = Math.PI; }
  if (face === 'e') { m.position.set(at, cy, c); m.rotation.y = Math.PI / 2; }
  if (face === 'w') { m.position.set(at, cy, c); m.rotation.y = -Math.PI / 2; }
  scene.add(m); return m;
}
/* wall along x (spanning x0..x1, thickness z0..z1) with openings {a,b,y0,y1} */
function wallX(x0, x1, z0, z1, holes, mat, y1w = H) {
  let cur = x0;
  for (const h of (holes || []).slice().sort((p, q) => p.a - q.a)) {
    if (h.a > cur + 1e-4) { box(cur, 0, z0, h.a, y1w, z1, mat); solid(cur, z0, h.a, z1); cap(cur, z0, h.a, z1); }
    if (h.y0 > 0.001) { box(h.a, 0, z0, h.b, h.y0, z1, mat); solid(h.a, z0, h.b, z1); }
    if (h.y1 < y1w - 0.001) box(h.a, h.y1, z0, h.b, y1w, z1, mat);
    cur = h.b;
  }
  if (cur < x1 - 1e-4) { box(cur, 0, z0, x1, y1w, z1, mat); solid(cur, z0, x1, z1); cap(cur, z0, x1, z1); }
}
function wallZ(x0, x1, z0, z1, holes, mat, y1w = H) {
  let cur = z0;
  for (const h of (holes || []).slice().sort((p, q) => p.a - q.a)) {
    if (h.a > cur + 1e-4) { box(x0, 0, cur, x1, y1w, h.a, mat); solid(x0, cur, x1, h.a); cap(x0, cur, x1, h.a); }
    if (h.y0 > 0.001) { box(x0, 0, h.a, x1, h.y0, h.b, mat); solid(x0, h.a, x1, h.b); }
    if (h.y1 < y1w - 0.001) box(x0, h.y1, h.a, x1, y1w, h.b, mat);
    cur = h.b;
  }
  if (cur < z1 - 1e-4) { box(x0, 0, cur, x1, y1w, z1, mat); solid(x0, cur, x1, z1); cap(x0, cur, x1, z1); }
}
/* window glazing in a plane z = const (frames + glass) */
function glazeX(x0, x1, z, y0, y1, panes, frameMat = M.alu, glass = M.glass) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), glass); p.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); scene.add(p);
  for (let i = 0; i <= panes; i++) { const x = x0 + (x1 - x0) * i / panes; box(x - 0.025, y0, z - 0.04, x + 0.025, y1, z + 0.04, frameMat); }
  box(x0, y1 - 0.05, z - 0.04, x1, y1, z + 0.04, frameMat); box(x0, y0, z - 0.04, x1, y0 + 0.03, z + 0.04, frameMat);
}
function glazeZ(z0, z1, x, y0, y1, panes, frameMat = M.alu, glass = M.glass) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), glass); p.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); p.rotation.y = Math.PI / 2; scene.add(p);
  for (let i = 0; i <= panes; i++) { const z = z0 + (z1 - z0) * i / panes; box(x - 0.04, y0, z - 0.025, x + 0.04, y1, z + 0.025, frameMat); }
  box(x - 0.04, y1 - 0.05, z0, x + 0.04, y1, z1, frameMat); box(x - 0.04, y0, z0, x + 0.04, y0 + 0.03, z1, frameMat);
}
/* ---------- hinged doors: open automatically when you come close ---------- */
const doors = [];
function addDoor({ hx, hz, y0 = 0, dir, open, w, mat, h = 2.08, t = 0.045, center, dist = 1.5, handle = M.steel }) {
  const pivot = new THREE.Group(); pivot.position.set(hx, y0, hz); scene.add(pivot);
  const leaf = new THREE.Mesh(boxUV(w, h, t, 1.0), mat); leaf.position.set(w / 2, h / 2, 0); leaf.castShadow = leaf.receiveShadow = true; pivot.add(leaf);
  for (const sg of [-1, 1]) {
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 24), handle); rose.rotation.x = Math.PI / 2; rose.position.set(w - 0.07, 1.02, sg * (t / 2 + 0.006)); pivot.add(rose);
    const lev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.018), handle); lev.position.set(w - 0.13, 1.02, sg * (t / 2 + 0.04)); pivot.add(lev);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 12), handle); st.rotation.x = Math.PI / 2; st.position.set(w - 0.07, 1.02, sg * (t / 2 + 0.022)); pivot.add(st);
  }
  const th0 = Math.atan2(-dir[1], dir[0]), th1 = Math.atan2(-open[1], open[0]);
  let d = th1 - th0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  pivot.rotation.y = th0;
  const D = { pivot, th0, d, k: 0, cx: center[0], cz: center[1], dist, lvl: y0 < -1 ? 0 : 1 }; doors.push(D); return D;
}
function frame(x0, z0, x1, z1, top = 2.1, mat = M.wall) {   // door casing around an opening (rectangle = wall thickness)
  const e = 0.012;
  if (x1 - x0 > z1 - z0) { box(x0, 0, z0 - e, x0 + 0.03, top, z1 + e, mat, { cast: false }); box(x1 - 0.03, 0, z0 - e, x1, top, z1 + e, mat, { cast: false }); box(x0, top - 0.03, z0 - e, x1, top, z1 + e, mat, { cast: false }); }
  else { box(x0 - e, 0, z0, x1 + e, top, z0 + 0.03, mat, { cast: false }); box(x0 - e, 0, z1 - 0.03, x1 + e, top, z1, mat, { cast: false }); box(x0 - e, top - 0.03, z0, x1 + e, top, z1, mat, { cast: false }); }
}
function textPlate(lines, w, h, x, y, z, ry, bg = '#141414', fg = '#e8dcc2') {
  const c = mkC(512, Math.round(512 * h / w)), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(c.height * 0.55)}px Heebo, sans-serif`;
  g.fillText(lines, c.width / 2, c.height / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), reg(new THREE.MeshBasicMaterial({ map: toTex(c, true, false) }), { room: 'lobby' }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}
