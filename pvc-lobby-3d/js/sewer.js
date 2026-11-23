import * as THREE from 'three';
import { S } from './core.js';
import { $, V, addCollider, animate, canvasTex, mesh, std, toast } from './util.js';
import { addInteractable } from './interact.js';
import { sfx } from './audio.js';

const FLOOR = -3.4, CEILING = -.55, HALF = 1.55;
const A = { x0: 18, x1: 24, z: -20 };
const B = { x: 58, z0: 16, z1: 22 };
const SECURE_ROOM = { x: 43, z: -25, w: 8, d: 7, doorW: 1.7 };
const SEWER_CODE = '167789';
let sewerCode = '', secureDoor, secureDoorCollider, secureDoorUnlocked = false, secureDoorOpen = false, secureDoorRun = 0;
export const SEWER_OPENINGS = [
  { minX: A.x0 - .3, maxX: A.x1 + .2, minZ: A.z - 1.6, maxZ: A.z + 1.6 },
  { minX: B.x - 1.6, maxX: B.x + 1.6, minZ: B.z0 - .2, maxZ: B.z1 + .3 },
];

export function buildSewer() {
  const concrete = std({ color: 0x303a36, roughness: .96, metalness: .04 });
  const wet = std({ color: 0x172622, roughness: .38, metalness: .08 });
  const rust = std({ color: 0x5a3b2d, roughness: .82, metalness: .48 });
  const retaining = concrete.clone(); retaining.side = THREE.DoubleSide;
  const rail = std({ color: 0x7c5a32, roughness: .65, metalness: .72 });
  const hazard = std({ color: 0xd59825, emissive: 0x5a2a05, emissiveIntensity: .55, roughness: .68, metalness: .35 });
  const signTexture = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#121715'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d59825'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#efb84c'; g.font = '700 48px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SEWER ACCESS', w / 2, h / 2 + 2);
  });
  const sign = new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false, fog: false });
  const wallOpts = { minY: FLOOR - .5, maxY: -.35, kind: 'sewer-wall' };
  const addPart = (geometry, material, position, opts = {}) => {
    const part = mesh(geometry, material, position, { cast: false, receive: true, ...opts });
    S.camBlockers.push(part); return part;
  };

  // Main L-shaped network: far east of the house, then north to a second exit.
  addPart(new THREE.BoxGeometry(34, .16, HALF * 2), wet, [41, FLOOR - .08, A.z]);
  addPart(new THREE.BoxGeometry(34, .16, HALF * 2 + 3), concrete, [41, CEILING, A.z]);
  // Fill the complete turning square. The two straight slabs only overlap in half
  // of it, which previously left the outer corner open to the surface. The roof
  // deliberately overhangs the walls so the outdoor scene cannot leak through
  // the seam at shallow first-person viewing angles.
  addPart(new THREE.BoxGeometry(HALF * 2, .16, HALF * 2), wet, [B.x, FLOOR - .08, A.z]);
  addPart(new THREE.BoxGeometry(HALF * 2 + 2.4, .16, HALF * 2 + 2.4), concrete, [B.x, CEILING, A.z]);
  const horizontalInnerLength = B.x - HALF - A.x1;
  const horizontalInnerX = (A.x1 + B.x - HALF) / 2;
  const secureDoorMinX = SECURE_ROOM.x - SECURE_ROOM.doorW / 2;
  const secureDoorMaxX = SECURE_ROOM.x + SECURE_ROOM.doorW / 2;
  const outerStartX = A.x1, outerEndX = B.x + HALF;
  for (const [start, end] of [[outerStartX, secureDoorMinX], [secureDoorMaxX, outerEndX]]) {
    const length = end - start, center = (start + end) / 2;
    addPart(new THREE.BoxGeometry(length, CEILING - FLOOR, .18), concrete,
      [center, (FLOOR + CEILING) / 2, A.z - HALF]);
    addCollider(center, A.z - HALF, length, .24, wallOpts);
  }
  addPart(new THREE.BoxGeometry(horizontalInnerLength, CEILING - FLOOR, .18), concrete,
    [horizontalInnerX, (FLOOR + CEILING) / 2, A.z + HALF]);
  addCollider(horizontalInnerX, A.z + HALF, horizontalInnerLength, .24, wallOpts);
  addPart(new THREE.BoxGeometry(HALF * 2, .16, 36), wet, [B.x, FLOOR - .08, -2]);
  addPart(new THREE.BoxGeometry(HALF * 2 + 3, .16, 36), concrete, [B.x, CEILING, -2]);
  const verticalOuterLength = B.z0 - (A.z - HALF);
  const verticalInnerLength = B.z0 - (A.z + HALF);
  const verticalOuterZ = (B.z0 + A.z - HALF) / 2;
  const verticalInnerZ = (B.z0 + A.z + HALF) / 2;
  addPart(new THREE.BoxGeometry(.18, CEILING - FLOOR, verticalOuterLength), concrete,
    [B.x + HALF, (FLOOR + CEILING) / 2, verticalOuterZ]);
  addCollider(B.x + HALF, verticalOuterZ, .24, verticalOuterLength, wallOpts);
  addPart(new THREE.BoxGeometry(.18, CEILING - FLOOR, verticalInnerLength), concrete,
    [B.x - HALF, (FLOOR + CEILING) / 2, verticalInnerZ]);
  addCollider(B.x - HALF, verticalInnerZ, .24, verticalInnerLength, wallOpts);

  buildStairsA(addPart, concrete, retaining, rail, hazard, sign, wallOpts);
  buildStairsB(addPart, concrete, retaining, rail, hazard, sign, wallOpts);
  buildSecureSewerRoom(addPart, concrete, wet, hazard, wallOpts);
  wireSewerUI();

  // Low-cost pipes and pools create depth without extra dynamic shadows.
  for (let x = 27; x <= 54; x += 4.5) {
    const pipe = addPart(new THREE.CylinderGeometry(.09, .09, 4.1, 8), rust, [x, -1.0, A.z - 1.28]);
    pipe.rotation.z = Math.PI / 2;
  }
  for (let z = -16; z <= 13; z += 5) {
    addPart(new THREE.CylinderGeometry(.08, .08, 3.3, 8), rust, [B.x + 1.27, -1.05, z]).rotation.x = Math.PI / 2;
  }
  const lightCount = S.quality.lowPower ? 3 : 7;
  const horizontalLights = Math.ceil(lightCount * .55), verticalLights = lightCount - horizontalLights;
  const lampMat = std({ color: 0x9ec8b3, emissive: 0x6dba91, emissiveIntensity: 2.4, roughness: .55 });
  for (let i = 0; i < lightCount; i++) {
    const alongVertical = i >= horizontalLights;
    const light = new THREE.PointLight(i % 3 === 0 ? 0x9bb8a8 : 0x6d927e, S.quality.lowPower ? .7 : 1.15, 8, 2);
    if (alongVertical) {
      const verticalIndex = i - horizontalLights;
      const z = verticalLights === 1 ? -2 : -15 + verticalIndex * 26 / (verticalLights - 1);
      light.position.set(B.x, -1.05, z);
      mesh(new THREE.BoxGeometry(.72, .07, .16), lampMat, [light.position.x, CEILING - .1, light.position.z], { cast: false });
    } else {
      const x = horizontalLights === 1 ? 41 : 27 + i * 27 / (horizontalLights - 1);
      light.position.set(x, -1.05, A.z);
      mesh(new THREE.BoxGeometry(.16, .07, .72), lampMat, [light.position.x, CEILING - .1, light.position.z], { cast: false });
    }
    S.scene.add(light);
  }

  S.groundHeightAt = (x, z, currentY = 0) => {
    if (z >= A.z - 1.3 && z <= A.z + 1.3 && x >= A.x0 && x <= A.x1) return FLOOR * ((x - A.x0) / (A.x1 - A.x0));
    if (x >= B.x - 1.3 && x <= B.x + 1.3 && z >= B.z0 && z <= B.z1) return FLOOR * (1 - (z - B.z0) / (B.z1 - B.z0));
    const below = currentY < -.45;
    const horizontal = x >= A.x1 && x <= B.x && z >= A.z - 1.35 && z <= A.z + 1.35;
    const vertical = x >= B.x - 1.35 && x <= B.x + 1.35 && z >= A.z && z <= B.z0;
    const turn = x >= B.x - 1.35 && x <= B.x + 1.35 && z >= A.z - 1.35 && z <= A.z + 1.35;
    const secureRoom = x >= SECURE_ROOM.x - SECURE_ROOM.w / 2 + .2 && x <= SECURE_ROOM.x + SECURE_ROOM.w / 2 - .2 &&
      z >= SECURE_ROOM.z - SECURE_ROOM.d / 2 + .2 && z <= SECURE_ROOM.z + SECURE_ROOM.d / 2 + .2;
    return below && (horizontal || vertical || turn || secureRoom) ? FLOOR : 0;
  };
  S.sewer = { floor: FLOOR, isUnderground: (x, z, y) => y < -.45 && S.groundHeightAt(x, z, y) < -.45 };
}

function buildSecureSewerRoom(addPart, concrete, wet, hazard, wallOpts) {
  const { x, z, w, d, doorW } = SECURE_ROOM, frontZ = z + d / 2;
  const wallH = CEILING - FLOOR, wallY = (FLOOR + CEILING) / 2;
  addPart(new THREE.BoxGeometry(w, .16, d), wet, [x, FLOOR - .08, z]);
  addPart(new THREE.BoxGeometry(w + .7, .16, d + .7), concrete, [x, CEILING, z]);
  addPart(new THREE.BoxGeometry(.18, wallH, d), concrete, [x - w / 2, wallY, z]);
  addPart(new THREE.BoxGeometry(.18, wallH, d), concrete, [x + w / 2, wallY, z]);
  addPart(new THREE.BoxGeometry(w, wallH, .18), concrete, [x, wallY, z - d / 2]);
  addCollider(x - w / 2, z, .24, d, wallOpts); addCollider(x + w / 2, z, .24, d, wallOpts);
  addCollider(x, z - d / 2, w, .24, wallOpts);
  addPart(new THREE.BoxGeometry(doorW, .35, .18), concrete, [x, CEILING - .175, frontZ]);

  const steel = std({ color: 0x1a2523, metalness: .72, roughness: .4, emissive: 0x06100d, emissiveIntensity: .28 });
  const edge = std({ color: 0x65716c, metalness: .82, roughness: .3 });
  secureDoor = new THREE.Group(); secureDoor.position.set(x, 0, frontZ); S.scene.add(secureDoor);
  mesh(new THREE.BoxGeometry(doorW, 2.5, .2), steel, [0, FLOOR + 1.25, 0], { parent: secureDoor, cast: false });
  for (const y of [FLOOR + .45, FLOOR + 1.25, FLOOR + 2.05])
    mesh(new THREE.BoxGeometry(doorW * .78, .08, .23), edge, [0, y, -.01], { parent: secureDoor, cast: false });
  secureDoorCollider = addCollider(x, frontZ, doorW, .36, wallOpts);

  const labelTexture = canvasTex(512, 210, (g, tw, th) => {
    g.fillStyle = '#0c1512'; g.fillRect(0, 0, tw, th); g.strokeStyle = '#6b7872'; g.lineWidth = 10; g.strokeRect(7, 7, tw - 14, th - 14);
    g.fillStyle = '#e4b54d'; g.textAlign = 'center'; g.font = 'bold 45px monospace'; g.fillText('ROOM 06', tw / 2, 82);
    g.fillStyle = '#76847d'; g.font = 'bold 27px monospace'; g.fillText('RESTRICTED', tw / 2, 145);
  });
  const label = mesh(new THREE.PlaneGeometry(.78, .34), new THREE.MeshBasicMaterial({ map: labelTexture, side: THREE.DoubleSide, toneMapped: false }),
    [0, FLOOR + 1.65, .106], { parent: secureDoor, cast: false, receive: false });

  const keypadTexture = canvasTex(320, 420, (g, tw, th) => {
    g.fillStyle = '#0a100e'; g.fillRect(0, 0, tw, th); g.strokeStyle = '#5b6963'; g.lineWidth = 10; g.strokeRect(7, 7, tw - 14, th - 14);
    g.fillStyle = '#58ff9e'; g.font = 'bold 30px monospace'; g.fillText('ACCESS', 34, 58);
    g.fillStyle = '#173428'; g.fillRect(32, 82, tw - 64, 74); g.fillStyle = '#9dffc1'; g.font = 'bold 38px monospace'; g.fillText('••••••', 72, 133);
    g.fillStyle = '#293632';
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) g.fillRect(45 + col * 78, 190 + row * 62, 52, 43);
  });
  const keypad = mesh(new THREE.PlaneGeometry(.48, .68), new THREE.MeshBasicMaterial({ map: keypadTexture, side: THREE.DoubleSide, toneMapped: false }),
    [x - 1.35, FLOOR + 1.4, frontZ + .105], { cast: false, receive: false, name: 'sewer-room-keypad' });

  const applyDoorState = state => {
    const nextUnlocked = !!state?.unlocked, nextOpen = nextUnlocked && !!state?.open;
    secureDoorUnlocked = nextUnlocked;
    if (nextOpen === secureDoorOpen && Math.abs(secureDoor.position.x - (nextOpen ? x - 2.05 : x)) < .02) return;
    secureDoorOpen = nextOpen;
    const run = ++secureDoorRun, start = secureDoor.position.x, target = nextOpen ? x - 2.05 : x;
    if (nextOpen) Object.assign(secureDoorCollider, { minX: 9999, maxX: 10000, minZ: 9999, maxZ: 10000 });
    animate(.62, k => {
      if (run !== secureDoorRun) return;
      secureDoor.position.x = start + (target - start) * (k * k * (3 - 2 * k));
    }, () => {
      if (run !== secureDoorRun || nextOpen) return;
      Object.assign(secureDoorCollider, {
        minX: x - doorW / 2, maxX: x + doorW / 2, minZ: frontZ - .18, maxZ: frontZ + .18,
      });
    });
  };
  const toggleDoor = () => {
    if (!secureDoorUnlocked) return openSewerKeypad();
    const open = !secureDoorOpen; sfx.bunkerDoor(open); applyDoorState({ unlocked: true, open });
    S.multiplayer?.setSewerDoor({ open });
  };
  addInteractable([secureDoor, label], {
    verb: () => secureDoorUnlocked ? (secureDoorOpen ? 'Close' : 'Open') : 'Unlock', name: 'maintenance room 06',
    anchor: V(x, 0, frontZ + .55), range: 1.9, action: toggleDoor,
  });
  addInteractable(keypad, {
    verb: 'Enter code on', name: 'the sewer keypad', anchor: V(x - 1.35, 0, frontZ + .5), range: 1.8, action: openSewerKeypad,
  });

  const releaseTexture = canvasTex(320, 220, (g, tw, th) => {
    g.fillStyle = '#101916'; g.fillRect(0, 0, tw, th); g.strokeStyle = '#64736c'; g.lineWidth = 9; g.strokeRect(7, 7, tw - 14, th - 14);
    g.fillStyle = '#5aff9c'; g.textAlign = 'center'; g.font = 'bold 27px monospace'; g.fillText('EXIT', tw / 2, 55);
    g.fillStyle = '#173e2d'; g.fillRect(76, 84, 168, 80); g.fillStyle = '#aaffc4'; g.font = 'bold 24px monospace'; g.fillText('RELEASE', tw / 2, 133);
  });
  const release = mesh(new THREE.PlaneGeometry(.62, .44), new THREE.MeshBasicMaterial({
    map: releaseTexture, side: THREE.DoubleSide, toneMapped: false,
  }), [x + 1.35, FLOOR + 1.35, frontZ - .105], { cast: false, receive: false, name: 'sewer-inside-release' });
  addInteractable(release, {
    verb: 'Press', name: 'the sewer room exit release', anchor: V(x + 1.35, 0, frontZ - .55), range: 1.8,
    action: () => {
      if (!secureDoorUnlocked) return;
      if (!secureDoorOpen) { sfx.access(true); applyDoorState({ unlocked: true, open: true }); S.multiplayer?.setSewerDoor({ open: true }); }
      else toast('The exit is already open.', 1800);
    },
  });

  const lamp = new THREE.PointLight(0x709486, S.quality.lowPower ? .65 : 1.05, 7, 2); lamp.position.set(x, CEILING - .3, z); S.scene.add(lamp);
  mesh(new THREE.BoxGeometry(1.25, .06, .14), hazard, [x, CEILING - .09, z], { cast: false });
  S.sewerDoor = {
    apply: applyDoorState,
    unlockLocal: () => applyDoorState({ unlocked: true, open: true }),
    get state() { return { unlocked: secureDoorUnlocked, open: secureDoorOpen }; },
  };
}

function wireSewerUI() {
  const overlay = $('sewerKeypadOverlay'), display = $('sewerKeypadDisplay'), state = $('sewerKeypadState');
  const paint = () => { display.textContent = '●'.repeat(sewerCode.length).padEnd(6, '○'); };
  const reset = () => { sewerCode = ''; overlay.classList.remove('denied', 'granted'); state.textContent = 'ENTER SIX-DIGIT PASSCODE'; paint(); };
  const submitDigit = digit => {
    if (sewerCode.length >= 6) return;
    sewerCode += digit; paint(); sfx.key();
    if (sewerCode.length !== 6) return;
    if (sewerCode === SEWER_CODE) {
      overlay.classList.add('granted'); state.textContent = 'ACCESS GRANTED // OPENING ROOM 06'; sfx.access(true);
      S.sewerDoor?.unlockLocal(); S.multiplayer?.setSewerDoor({ code: sewerCode }); setTimeout(closeSewerKeypad, 850);
    } else {
      overlay.classList.add('denied'); state.textContent = 'ACCESS DENIED // INVALID PASSCODE'; sfx.access(false);
      setTimeout(reset, 1100);
    }
  };
  overlay.querySelectorAll('[data-sewer-digit]').forEach(button => button.onclick = () => submitDigit(button.dataset.sewerDigit));
  $('sewerKeypadClear').onclick = () => { reset(); sfx.click(); };
  $('sewerKeypadExit').onclick = closeSewerKeypad;
  addEventListener('keydown', event => {
    if (S.mode !== 'sewer-keypad') return;
    if (/^\d$/.test(event.key)) submitDigit(event.key);
    else if (event.key === 'Backspace') { sewerCode = sewerCode.slice(0, -1); paint(); }
    else if (event.key === 'Escape') closeSewerKeypad();
  });
}

function openSewerKeypad() {
  if (S.player?.state === 'sit') S.player.stand();
  sewerCode = ''; S.mode = 'sewer-keypad';
  $('sewerKeypadOverlay').classList.remove('denied', 'granted'); $('sewerKeypadOverlay').classList.add('open');
  $('sewerKeypadDisplay').textContent = '○○○○○○'; $('sewerKeypadState').textContent = 'ENTER SIX-DIGIT PASSCODE';
}

function closeSewerKeypad() {
  $('sewerKeypadOverlay').classList.remove('open', 'denied', 'granted');
  if (S.mode === 'sewer-keypad') S.mode = 'walk';
}

function buildStairsA(addPart, concrete, retaining, rail, hazard, sign, wallOpts) {
  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const t = (i + .5) / steps, y = FLOOR * t;
    addPart(new THREE.BoxGeometry(.52, .16, 2.6), concrete, [A.x0 + t * (A.x1 - A.x0), y - .08, A.z]);
  }
  for (const z of [A.z - 1.45, A.z + 1.45]) {
    addPart(wedgeGeometry([
      [A.x0 - .15, .12, z], [A.x1 + .12, .12, z],
      [A.x1 + .12, FLOOR - .12, z], [A.x0 - .15, -.12, z],
    ]), retaining, [0, 0, 0]);
    addCollider(21, z, 6.4, .24, { ...wallOpts, maxY: .4 });
  }
  stairRailsA(rail);
  entranceFrame(addPart, concrete, hazard, sign, A.x0 - .15, A.z, 0);
}

function buildStairsB(addPart, concrete, retaining, rail, hazard, sign, wallOpts) {
  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const t = (i + .5) / steps, y = FLOOR * (1 - t);
    addPart(new THREE.BoxGeometry(2.6, .16, .52), concrete, [B.x, y - .08, B.z0 + t * (B.z1 - B.z0)]);
  }
  for (const x of [B.x - 1.45, B.x + 1.45]) {
    addPart(wedgeGeometry([
      [x, .12, B.z0 - .12], [x, FLOOR - .12, B.z0 - .12],
      [x, -.12, B.z1 + .15], [x, .12, B.z1 + .15],
    ]), retaining, [0, 0, 0]);
    addCollider(x, 19, .24, 6.4, { ...wallOpts, maxY: .4 });
  }
  stairRailsB(rail);
  entranceFrame(addPart, concrete, hazard, sign, B.x, B.z1 + .15, Math.PI / 2);
}

function wedgeGeometry(points) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]); geometry.computeVertexNormals(); return geometry;
}

function beamBetween(material, from, to, radius = .035) {
  const direction = to.clone().sub(from), length = direction.length();
  const beam = mesh(new THREE.CylinderGeometry(radius, radius, length, 8), material, from.clone().add(to).multiplyScalar(.5).toArray(), { cast: false });
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); return beam;
}

function stairRailsA(material) {
  for (const z of [A.z - 1.34, A.z + 1.34]) {
    beamBetween(material, new THREE.Vector3(A.x0, .82, z), new THREE.Vector3(A.x1, FLOOR + .82, z), .045);
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, y = FLOOR * t;
      mesh(new THREE.CylinderGeometry(.035, .035, .72, 8), material, [A.x0 + t * 6, y + .36, z], { cast: false });
    }
  }
}

function stairRailsB(material) {
  for (const x of [B.x - 1.34, B.x + 1.34]) {
    beamBetween(material, new THREE.Vector3(x, FLOOR + .82, B.z0), new THREE.Vector3(x, .82, B.z1), .045);
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, y = FLOOR * (1 - t);
      mesh(new THREE.CylinderGeometry(.035, .035, .72, 8), material, [x, y + .36, B.z0 + t * 6], { cast: false });
    }
  }
}

function entranceFrame(addPart, concrete, hazard, sign, x, z, yaw) {
  if (yaw === 0) {
    addPart(new THREE.BoxGeometry(.28, 2.15, .34), concrete, [x, 1.075, z - 1.52]);
    addPart(new THREE.BoxGeometry(.28, 2.15, .34), concrete, [x, 1.075, z + 1.52]);
    addPart(new THREE.BoxGeometry(.3, .28, 3.35), concrete, [x, 2.02, z]);
    addPart(new THREE.BoxGeometry(.18, .12, 2.85), hazard, [x + .14, .08, z]);
    const board = addPart(new THREE.PlaneGeometry(1.7, .43), sign, [x - .16, 1.68, z], { receive: false }); board.rotation.y = -Math.PI / 2;
  } else {
    addPart(new THREE.BoxGeometry(.34, 2.15, .28), concrete, [x - 1.52, 1.075, z]);
    addPart(new THREE.BoxGeometry(.34, 2.15, .28), concrete, [x + 1.52, 1.075, z]);
    addPart(new THREE.BoxGeometry(3.35, .28, .3), concrete, [x, 2.02, z]);
    addPart(new THREE.BoxGeometry(2.85, .12, .18), hazard, [x, .08, z - .14]);
    addPart(new THREE.PlaneGeometry(1.7, .43), sign, [x, 1.68, z + .16], { receive: false });
  }
  const lamp = new THREE.PointLight(0xffb34f, S.quality.lowPower ? 1.25 : 2.1, 7, 2);
  if (yaw === 0) lamp.position.set(x + .5, 1.55, z); else lamp.position.set(x, 1.55, z - .5);
  S.scene.add(lamp);
}
