
/* =====================================================================
   STRUCTURE — metres. x = east, z = south (top of the plan = north = −z).
   Origin = inner north-west corner of the living room (at the glazing).
   All sizes read from plan A103: living 3.65×6.50, bedroom 2.95×3.80 + 0.60 wardrobe,
   hallway 1.15, bathroom 1.70×2.00, covered veranda 6.80×1.85.
   ===================================================================== */
const lamps = [];
function lamp(x, y, z, color, I, dist) { const l = new THREE.PointLight(color, I, dist, 2); l.position.set(x, y, z); scene.add(l); lamps.push({ l, I }); return l; }
const discG = new THREE.CircleGeometry(0.06, 28); discG.rotateX(Math.PI / 2);
const ringG = new THREE.RingGeometry(0.06, 0.075, 28); ringG.rotateX(Math.PI / 2);
function downlights(pts, y = H) { for (const [x, z] of pts) { const d = new THREE.Mesh(discG, M.disc); d.position.set(x, y - 0.004, z); scene.add(d); const r = new THREE.Mesh(ringG, M.black); r.position.set(x, y - 0.003, z); scene.add(r); } }

// ---- building masses (below, above, neighbours)
box(-3.15, -3.2, -1.85, 6.97, -0.02, 14, M.wallOut, { cast: false });
box(-3.15, H + 0.01, -1.85, 6.97, 16, 6.75, M.wallOut);
box(-3.15, H + 0.01, 6.75, 1.1, 16, 9.95, M.wallOut);
box(1.1, -0.02, 8.2, 6.97, 16, 14, M.wallOut); solid(1.1, 8.2, 6.97, 14); cap(1.1, 8.2, 6.97, 14);
box(-3.15, -0.02, 9.95, 1.1, 16, 14, M.wallOut); solid(-3.15, 9.95, 1.1, 14); cap(-3.15, 9.95, 1.1, 14);
box(6.72, -0.02, 6.75, 6.97, 16, 8.2, M.wallOut); solid(6.72, 6.75, 6.97, 8.2); cap(6.72, 6.75, 6.97, 8.2);
box(-2.9, 0, 4.4, -0.25, H, 4.9, M.wallOut); solid(-2.9, 4.4, -0.25, 4.9); cap(-2.9, 4.4, -0.25, 4.9);                  // service duct
box(-3.15, 0, -1.85, -2.9, 1.0, 4.4, M.wallOut); solid(-3.15, -1.85, -2.9, 4.4);             // garden parapet
box(-3.15, -0.02, 4.4, -2.9, H, 4.9, M.wallOut);

// ---- apartment shell
wallZ(-0.25, 0, -0.15, 6.75, [], M.wall);                                                              // west (TV wall)
wallZ(6.72, 6.97, -1.85, 6.75, [], M.wall);                                                            // east
wallX(-0.25, 6.97, 6.5, 6.75, [{ a: 0.03, b: 1.0, y0: 0, y1: 2.1 }], M.wall);                         // south + entrance
wallX(0, 3.65, -0.15, 0, [{ a: 0.05, b: 3.6, y0: 0, y1: 2.55 }], M.wall);                              // living glazing
wallX(3.77, 6.72, -0.15, 0, [{ a: 3.82, b: 6.67, y0: 0, y1: 2.55 }], M.wallBed);                       // bedroom glazing
wallZ(3.65, 3.77, -0.15, 4.79, [], M.wall);                                                            // living | bedroom
wallX(3.77, 6.72, 4.4, 4.5, [{ a: 3.8, b: 4.62, y0: 0, y1: 2.1 }], M.wallBed);                         // bedroom south + door
wallZ(4.92, 5.02, 4.5, 6.5, [{ a: 4.64, b: 5.46, y0: 0, y1: 2.1 }], M.wall);                           // hallway | bathroom + door
glazeX(0.05, 3.6, -0.075, 0, 2.55, 3);
glazeX(3.82, 6.67, -0.075, 0, 2.55, 2);
frame(0.03, 6.5, 1.0, 6.75, 2.1, M.woodDark);
frame(3.8, 4.4, 4.62, 4.5, 2.1, M.woodDark);
frame(4.92, 4.64, 5.02, 5.46, 2.1, M.woodDark);

// ---- floors & ceilings
floor(0, 0, 3.65, 6.5, M.floorMarble, 2.4);
floor(3.65, 4.5, 4.92, 6.5, M.floorMarble, 2.4); floor(3.65, 4.79, 3.77, 6.5, M.floorMarble, 2.4);
floor(0.03, 6.5, 1.0, 6.75, M.floorMarble, 2.4);
floor(3.77, 0, 6.72, 4.4, M.oakFloor, 1.8); floor(3.8, 4.4, 4.62, 4.5, M.oakFloor, 1.8);
floor(5.02, 4.5, 6.72, 6.5, M.onyxBath, 2.4); floor(4.92, 4.64, 5.02, 5.46, M.onyxBath, 2.4);
floor(-0.25, -1.85, 6.72, 0, M.deck, 1.6);
ceil(0, 0, 3.65, 6.5, M.ceiling); ceil(3.65, 4.5, 5.02, 6.5, M.ceiling);
ceil(3.77, 0, 6.72, 4.4, M.ceilingBed);
ceil(5.02, 4.5, 6.72, 6.5, M.ceilingBath, 2.45);
ceil(-0.25, -1.85, 6.72, -0.15, M.wallOut);

// ---- living-room tray ceiling with LED cove
{
  const y0 = 2.62, x0 = 0.5, x1 = 3.15, z0 = 0.45, z1 = 3.2;
  box(0, y0, 0, 3.65, H, z0, M.ceiling, { cast: false });
  box(0, y0, z1, 3.65, H, 3.6, M.ceiling, { cast: false });
  box(0, y0, z0, x0, H, z1, M.ceiling, { cast: false });
  box(x1, y0, z0, 3.65, H, z1, M.ceiling, { cast: false });
  box(x0 - 0.02, y0 + 0.02, z0 - 0.02, x1 + 0.02, y0 + 0.035, z0, M.led, { cast: false });
  box(x0 - 0.02, y0 + 0.02, z1, x1 + 0.02, y0 + 0.035, z1 + 0.02, M.led, { cast: false });
  box(x0 - 0.02, y0 + 0.02, z0, x0, y0 + 0.035, z1, M.led, { cast: false });
  box(x1, y0 + 0.02, z0, x1 + 0.02, y0 + 0.035, z1, M.led, { cast: false });
  downlights([[0.25, 0.9], [0.25, 2.0], [0.25, 3.0], [3.4, 0.9], [3.4, 2.0], [3.4, 3.0], [1.2, 3.4], [2.5, 3.4]], y0);
  // hidden curtain track in the bulkhead by the glazing
  box(0.05, y0 - 0.005, 0.1, 3.6, y0, 0.16, M.black, { cast: false });
}
downlights([[1.0, 5.0], [2.3, 5.0], [3.3, 5.0], [1.0, 4.1], [3.3, 4.1], [4.35, 5.0], [0.5, 6.0]]);
downlights([[4.5, 0.9], [6.0, 0.9], [4.5, 2.4], [4.4, 3.7], [6.0, 3.6]]);
downlights([[5.5, 5.0], [5.5, 6.0], [6.3, 6.1]], 2.45);
downlights([[1.0, -0.9], [2.6, -0.9], [4.2, -0.9], [5.8, -0.9]]);

// ---- covered veranda: frameless glass balustrade
{
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), M.glass);
    g.position.set((x0 + x1) / 2, 0.55, (z0 + z1) / 2); g.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(g);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.04), M.steel); cap.position.set(g.position.x, 1.06, g.position.z); cap.rotation.y = g.rotation.y; scene.add(cap);
    box(Math.min(x0, x1) - 0.03, 0, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, 0.06, Math.max(z0, z1) + 0.03, M.outFrame, { cast: false });
    solid(Math.min(x0, x1) - 0.04, Math.min(z0, z1) - 0.04, Math.max(x0, x1) + 0.04, Math.max(z0, z1) + 0.04);
  };
  rail(-0.25, -1.85, 6.72, -1.85); rail(-0.25, -1.85, -0.25, -0.15);
}

// ---- doors (all hinged exactly as drawn on the plan)
addDoor({ hx: 0.07, hz: 6.625, dir: [1, 0], open: [0, -1], w: 0.9, h: 2.08, t: 0.055, mat: M.woodDark, center: [0.52, 6.55], dist: 1.8 });   // entrance: hinge west, opens into the flat
addDoor({ hx: 3.83, hz: 4.45, dir: [1, 0], open: [0, -1], w: 0.77, mat: M.woodDark, center: [4.2, 4.5] });                                   // bedroom: hinge west, opens into the bedroom
addDoor({ hx: 4.97, hz: 4.67, dir: [0, 1], open: [1, 0], w: 0.77, mat: M.woodDark, center: [5.0, 5.05] });                                   // bathroom: hinge north, opens into the bathroom

/* ---------- lift + common lobby ---------- */
box(-2.9, 0, 4.9, -2.0, H, 6.6, M.concrete); solid(-2.9, 4.9, -2.0, 6.6); cap(-2.9, 4.9, -2.0, 6.6);
box(-0.9, 0, 4.9, -0.25, H, 6.6, M.concrete); solid(-0.9, 4.9, -0.25, 6.6); cap(-0.9, 4.9, -0.25, 6.6);
box(-2.0, 0, 4.9, -0.9, H, 5.0, M.concrete); solid(-2.0, 4.9, -0.9, 5.0); cap(-2.0, 4.9, -0.9, 5.0);
wallX(-3.15, -0.25, 6.6, 6.75, [{ a: -1.85, b: -1.05, y0: 0, y1: 2.1 }], M.wallLobby);
frame(-1.85, 6.6, -1.05, 6.75, 2.1, M.liftSteel);
floor(-2.0, 5.0, -0.9, 6.6, M.liftFloor, 1.0); floor(-1.85, 6.6, -1.05, 6.75, M.liftSteel, 1.0);
box(-2.0, 2.35, 5.0, -0.9, 2.4, 6.6, M.liftSteel, { cast: false });
box(-1.9, 2.335, 5.1, -1.0, 2.35, 6.5, M.lift, { cast: false });
box(-2.0, 0, 5.0, -1.98, 2.35, 6.6, M.liftSteel, { cast: false }); box(-0.92, 0, 5.0, -0.9, 2.35, 6.6, M.liftSteel, { cast: false });
box(-2.0, 0, 5.0, -0.9, 2.35, 5.02, M.liftSteel, { cast: false });
box(-1.8, 0.3, 5.02, -1.1, 2.1, 5.03, M.mirror, { cast: false });
cyl(-1.45, 0.92, 5.07, 0.015, 0.015, 0.95, M.steel, { rz: Math.PI / 2, seg: 12 });
box(-0.93, 1.0, 6.2, -0.92, 1.5, 6.36, M.black, { cast: false });
for (let i = 0; i < 6; i++) box(-0.925, 1.05 + i * 0.07, 6.26, -0.918, 1.09 + i * 0.07, 6.3, M.lift, { cast: false });
const liftDoor = { L: box(-1.85, 0, 6.62, -1.45, 2.08, 6.66, M.liftSteel), R: box(-1.45, 0, 6.62, -1.05, 2.08, 6.66, M.liftSteel), k: 0, at: Infinity };
box(-0.85, 1.05, 6.75, -0.78, 1.2, 6.765, M.lift, { cast: false });

wallZ(-3.15, -2.9, 4.9, 9.95, [{ a: 8.0, b: 9.4, y0: 0.9, y1: 2.3 }], M.wallLobby);
glazeZ(8.0, 9.4, -3.025, 0.9, 2.3, 2);
wallX(-2.9, 1.1, 9.7, 9.95, [], M.wallLobby);
wallZ(1.0, 1.1, 8.2, 9.7, [], M.wallLobby);
box(1.02, 0, 6.75, 1.08, 0.04, 8.2, M.alu); glazeZ(6.75, 8.2, 1.05, 0.04, H, 2); solid(1.0, 6.75, 1.1, 8.2); cap(1.0, 6.75, 1.1, 8.2);
floor(-2.9, 6.75, 1.0, 9.7, M.lobbyStone, 2.4);
ceil(-2.9, 6.75, 1.0, 9.7, M.wallLobby);
box(-2.3, 0, 9.68, -1.3, 2.1, 9.7, M.woodDarkLobby);           // stair door
box(0.98, 0, 8.65, 1.0, 2.1, 9.55, M.woodDarkLobby);           // A104 door
box(-2.9, 0, 7.0, -2.88, H, 7.9, M.woodDarkLobby, { cast: false });
textPlate('A103', 0.26, 0.1, 0.52, 2.3, 6.752, 0);
textPlate('A104', 0.26, 0.1, 0.978, 2.3, 9.1, -Math.PI / 2);
textPlate('מעלית', 0.36, 0.11, -1.45, 2.3, 6.752, 0);
textPlate('מדרגות', 0.4, 0.11, -1.8, 2.3, 9.678, Math.PI);
downlights([[-2.2, 7.4], [-1.0, 7.4], [0.3, 7.4], [-2.2, 8.9], [-1.0, 8.9], [0.3, 8.9]]);
downlights([[-1.45, 5.6], [-1.45, 6.2]], 2.35);
rbox(-2.65, 0.45, 7.45, 0.42, 0.06, 1.1, 0.01, M.woodDarkLobby); box(-2.8, 0, 7.0, -2.5, 0.42, 7.04, M.black); box(-2.8, 0, 7.86, -2.5, 0.42, 7.9, M.black); solid(-2.9, 6.9, -2.42, 8.0);

/* ---------- planted light-well between A103 and A104 (open to the sky) ---------- */
floor(1.1, 6.75, 6.72, 8.2, M.soil, 1.0, 0.02);
