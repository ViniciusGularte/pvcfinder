// Hidden bunker room, synchronized doors, physical keypads and puzzle clues.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { S } from './core.js';
import { ROOM, SURFACE_AREA } from './config.js';
import { $, V, rnd, animate, addCollider, addRotCollider, canvasTex, mesh, std, toast } from './util.js';
import { addInteractable } from './interact.js';
import { sfx } from './audio.js';

const BX = -8, ENTRANCE_Z = ROOM.d / 2, BW = 5.6, BD = 8;
const SURFACE_DOOR_Z = ENTRANCE_Z + 3.35, SURFACE_DOOR_W = 1.58, SURFACE_DOOR_H = 2.55;
const FOREST_CABINS = {
  west: { id: 'west', x: -23, z: -34, w: 7.2, d: 5.8, h: 3.05, doorW: 1.5 },
  east: { id: 'east', x: 38, z: -48, w: 6.8, d: 5.5, h: 2.95, doorW: 1.45 },
  north: { id: 'north', x: -32, z: 35, w: 6.5, d: 5.4, h: 3, doorW: 1.45 },
};
const REMOTE_BUNKER = { x: 88, z: -26, w: 10, d: 8, h: 3.45, doorW: 1.7 };
const REMOTE_BUNKER_CODE = '671289';
let door, doorCollider, doorRun = 0, bunkerDoorOpen = false, bunkerDoorUnlocked = false;
let keypadCode = '', terminalCode = '';
let surfaceDoor, surfaceDoorCollider, surfaceDoorOpen = false, surfaceDoorBusy = false;
let remoteBunkerDoor, remoteBunkerCollider, remoteBunkerOpen = false, remoteBunkerUnlocked = false, remoteBunkerDoorRun = 0;

export function buildBunker() {
  const steel = std({ color: 0x3b4946, metalness: .46, roughness: .42, emissive: 0x07130f, emissiveIntensity: .32 });
  const darkSteel = std({ color: 0x202b28, metalness: .55, roughness: .36, emissive: 0x06100d, emissiveIntensity: .28 });
  const floorMat = std({ map: bunkerFloorTexture(), color: 0x6f7770, metalness: .45, roughness: .62 });
  // Keep the bunker shell away from the lobby wall plane; sharing z=ENTRANCE_Z made its edges flicker through the plaster.
  const shellInset = .32, shellDepth = BD - shellInset, shellZ = ENTRANCE_Z + shellInset + shellDepth / 2;

  const floor = mesh(new THREE.PlaneGeometry(BW, BD), floorMat, [BX, .012, ENTRANCE_Z + BD / 2], { cast: false });
  floor.rotation.x = -Math.PI / 2; floor.userData.walkable = true;
  mesh(new THREE.BoxGeometry(BW, .16, shellDepth), darkSteel, [BX, ROOM.h - .08, shellZ], { cast: false });
  const left = mesh(new THREE.BoxGeometry(.18, ROOM.h, shellDepth), steel, [BX - BW / 2, ROOM.h / 2, shellZ]);
  // Right wall is split around the operable surface exit and its viewing slot.
  const rightX = BX + BW / 2, shellStart = ENTRANCE_Z + shellInset, shellEnd = ENTRANCE_Z + BD;
  const openingStart = SURFACE_DOOR_Z - SURFACE_DOOR_W / 2, openingEnd = SURFACE_DOOR_Z + SURFACE_DOOR_W / 2;
  const before = openingStart - shellStart, after = shellEnd - openingEnd;
  const rightParts = [
    mesh(new THREE.BoxGeometry(.18, ROOM.h, before), steel, [rightX, ROOM.h / 2, shellStart + before / 2]),
    mesh(new THREE.BoxGeometry(.18, ROOM.h, after), steel, [rightX, ROOM.h / 2, openingEnd + after / 2]),
    mesh(new THREE.BoxGeometry(.18, ROOM.h - SURFACE_DOOR_H, SURFACE_DOOR_W), steel,
      [rightX, SURFACE_DOOR_H + (ROOM.h - SURFACE_DOOR_H) / 2, SURFACE_DOOR_Z]),
  ];
  addCollider(rightX, shellStart + before / 2, .28, before);
  addCollider(rightX, openingEnd + after / 2, .28, after);
  const far = mesh(new THREE.BoxGeometry(BW, ROOM.h, .18), steel, [BX, ROOM.h / 2, ENTRANCE_Z + BD]);
  addCollider(BX - BW / 2, shellZ, .28, shellDepth);
  addCollider(BX, ENTRANCE_Z + BD, BW, .28);
  S.camBlockers.push(left, ...rightParts, far);

  // The pieces around the opening stop players walking through the solid wall.
  // Sit behind the lobby wall instead of almost coplanar with it.
  mesh(new THREE.BoxGeometry(1.55, ROOM.h, .16), steel, [BX - 2.025, ROOM.h / 2, ENTRANCE_Z + .14], { cast: false });
  mesh(new THREE.BoxGeometry(1.55, ROOM.h, .16), steel, [BX + 2.025, ROOM.h / 2, ENTRANCE_Z + .14], { cast: false });
  addCollider(BX - 2.025, ENTRANCE_Z, 1.55, .28); addCollider(BX + 2.025, ENTRANCE_Z, 1.55, .28);

  const frame = std({ color: 0x465252, metalness: .82, roughness: .24 });
  mesh(new THREE.BoxGeometry(2.72, .18, .28), frame, [BX, 2.98, ENTRANCE_Z - .07]);
  mesh(new THREE.BoxGeometry(.18, 3.0, .28), frame, [BX - 1.34, 1.5, ENTRANCE_Z - .07]);
  mesh(new THREE.BoxGeometry(.18, 3.0, .28), frame, [BX + 1.34, 1.5, ENTRANCE_Z - .07]);

  const doorMat = std({ map: bunkerDoorTexture(), color: 0xffffff, metalness: .7, roughness: .32, emissive: 0x14251e, emissiveIntensity: .18 });
  // The slab is recessed behind the frame so their front faces never overlap while the camera moves.
  door = mesh(new RoundedBoxGeometry(2.42, 2.76, .18, 2, .035), doorMat, [BX, 1.4, ENTRANCE_Z - .02]);
  doorCollider = addCollider(BX, ENTRANCE_Z - .02, 2.48, .34);

  buildBloodClue();
  buildKeypad(steel);
  buildVaultExitPanel(steel);
  buildRelayBriefing(steel, darkSteel);
  buildSurfaceExit(steel, darkSteel);
  buildAbandonedExterior();

  const greenLight = new THREE.PointLight(0x45ff9a, 4.2, 9, 1.7); greenLight.position.set(BX, 2.5, ENTRANCE_Z + 5.8); S.scene.add(greenLight);
  const fillLight = new THREE.PointLight(0xc7e0d5, 3.2, 10, 1.8); fillLight.position.set(BX, 3.0, ENTRANCE_Z + 2.6); S.scene.add(fillLight);
  for (const x of [BX - 2.35, BX + 2.35]) {
    const strip = mesh(new THREE.BoxGeometry(.07, .05, BD - .7), new THREE.MeshBasicMaterial({ color: 0x3eff91 }), [x, 3.72, ENTRANCE_Z + BD / 2], { cast: false });
    strip.material.toneMapped = false;
  }

  wireBunkerUI();
  S.bunker = {
    apply: applyBunkerDoorState,
    openDoor,
    get state() { return { unlocked: bunkerDoorUnlocked, open: bunkerDoorOpen }; },
  };
}

function buildBloodClue() {
  const texture = canvasTex(768, 420, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2 - 10); g.rotate(-.055);
    g.font = '600 190px Caveat, cursive'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 11; g.strokeStyle = 'rgba(35,2,4,.72)'; g.strokeText('00 _ 0', 5, 8);
    g.fillStyle = 'rgba(105,8,15,.94)'; g.fillText('00 _ 0', 0, 0);
    g.lineWidth = 3; g.strokeStyle = 'rgba(184,28,35,.38)'; g.strokeText('00 _ 0', -2, -3);
    g.restore();

    const drops = [[170,270,13,92],[286,250,9,58],[475,270,12,105],[595,247,8,64]];
    for (const [x, y, radius, length] of drops) {
      const gradient = g.createLinearGradient(x, y, x, y + length);
      gradient.addColorStop(0, 'rgba(104,7,13,.88)'); gradient.addColorStop(1, 'rgba(52,2,6,.18)');
      g.fillStyle = gradient; g.beginPath(); g.moveTo(x - radius, y); g.quadraticCurveTo(x, y + length, x + radius * .25, y + length);
      g.quadraticCurveTo(x + radius, y + 15, x + radius, y); g.closePath(); g.fill();
    }
    for (const [x, y, r] of [[92,130,10],[126,320,7],[650,112,8],[692,286,12],[535,348,5],[232,92,6]]) {
      g.fillStyle = `rgba(91,5,11,${.45 + r / 30})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
  texture.magFilter = THREE.LinearFilter;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .035, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const writing = mesh(new THREE.PlaneGeometry(1.42, .78), material, [BX - 2.02, 1.48, ENTRANCE_Z - .02], { cast: false, receive: false, name: 'blood-passcode-clue' });
  writing.rotation.y = Math.PI; writing.rotation.z = -.035; writing.renderOrder = 3;
}

function buildSurfaceExit(steel, darkSteel) {
  const x = BX + BW / 2;
  surfaceDoor = new THREE.Group();
  surfaceDoor.position.set(x - .035, 0, SURFACE_DOOR_Z); S.scene.add(surfaceDoor);
  const metal = std({ color: 0x293331, metalness: .72, roughness: .48, emissive: 0x07100e, emissiveIntensity: .2 });
  const edge = std({ color: 0x53605c, metalness: .82, roughness: .3 });
  const windowW = .92, windowH = .46, windowY = 1.61, sideW = (SURFACE_DOOR_W - windowW) / 2;

  mesh(new RoundedBoxGeometry(.15, 1.34, SURFACE_DOOR_W, 2, .025), metal, [0, .67, 0], { parent: surfaceDoor });
  mesh(new RoundedBoxGeometry(.15, .56, SURFACE_DOOR_W, 2, .025), metal, [0, 2.27, 0], { parent: surfaceDoor });
  for (const z of [-(windowW + sideW) / 2, (windowW + sideW) / 2])
    mesh(new THREE.BoxGeometry(.15, windowH, sideW), metal, [0, windowY, z], { parent: surfaceDoor });
  for (const y of [windowY - windowH / 2 - .055, windowY + windowH / 2 + .055])
    mesh(new THREE.BoxGeometry(.18, .11, SURFACE_DOOR_W), edge, [-.015, y, 0], { parent: surfaceDoor });

  const glass = mesh(new THREE.PlaneGeometry(windowW, windowH), new THREE.MeshStandardMaterial({
    color: 0x8aa49d, metalness: .05, roughness: .28, transparent: true, opacity: .2, side: THREE.DoubleSide,
  }), [-.082, windowY, 0], { parent: surfaceDoor, cast: false, receive: false });
  glass.rotation.y = Math.PI / 2;
  for (const z of [-.3, 0, .3]) mesh(new THREE.BoxGeometry(.025, windowH, .018), edge, [-.095, windowY, z], { parent: surfaceDoor, cast: false });
  for (const y of [windowY - .15, windowY, windowY + .15]) mesh(new THREE.BoxGeometry(.025, .018, windowW), edge, [-.095, y, 0], { parent: surfaceDoor, cast: false });

  const signTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#111715'; g.fillRect(0, 0, w, h); g.strokeStyle = '#75827c'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#d8b449'; g.textAlign = 'center'; g.font = 'bold 48px monospace'; g.fillText('SURFACE ACCESS', w / 2, 67);
    g.fillStyle = '#819088'; g.font = 'bold 27px monospace'; g.fillText('SECTOR C // MANUAL EXIT', w / 2, 115);
  });
  const sign = mesh(new THREE.PlaneGeometry(.92, .29), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide, toneMapped: false }),
    [-.086, .91, 0], { parent: surfaceDoor, cast: false });
  sign.rotation.y = Math.PI / 2;
  const handle = mesh(new THREE.CylinderGeometry(.045, .045, .22, 10), darkSteel, [-.15, 1.18, -.55], { parent: surfaceDoor });
  handle.rotation.z = Math.PI / 2;

  // Heavy frame around the operable surface exit.
  for (const z of [-SURFACE_DOOR_W / 2 - .11, SURFACE_DOOR_W / 2 + .11])
    mesh(new THREE.BoxGeometry(.28, SURFACE_DOOR_H + .25, .16), steel, [x, (SURFACE_DOOR_H + .25) / 2, SURFACE_DOOR_Z + z]);
  mesh(new THREE.BoxGeometry(.28, .18, SURFACE_DOOR_W + .38), steel, [x, SURFACE_DOOR_H + .09, SURFACE_DOOR_Z]);
  surfaceDoorCollider = addCollider(x, SURFACE_DOOR_Z, .42, SURFACE_DOOR_W + .08);
  S.camBlockers.push(...surfaceDoor.children.filter(child => child.isMesh));
  addInteractable([surfaceDoor, glass, sign], {
    verb: () => surfaceDoorOpen ? 'Close' : 'Open', name: 'the surface exit', anchor: V(x - .12, 0, SURFACE_DOOR_Z), range: 1.85,
    action: toggleSurfaceDoor,
  });
}

function toggleSurfaceDoor() {
  if (surfaceDoorBusy || !surfaceDoor) return;
  surfaceDoorBusy = true;
  const opening = !surfaceDoorOpen, start = surfaceDoor.rotation.y, target = opening ? Math.PI / 2 : 0;
  const hingeX = BX + BW / 2 - .035, hingeZ = SURFACE_DOOR_Z - SURFACE_DOOR_W / 2;
  if (opening) {
    Object.assign(surfaceDoorCollider, { minX: 9999, maxX: 10000, minZ: 9999, maxZ: 10000 });
    sfx.bunkerDoor(true);
  } else sfx.bunkerDoor(false);
  animate(.62, k => {
    const eased = k * k * (3 - 2 * k), angle = start + (target - start) * eased;
    surfaceDoor.rotation.y = angle;
    surfaceDoor.position.x = hingeX + Math.sin(angle) * SURFACE_DOOR_W / 2;
    surfaceDoor.position.z = hingeZ + Math.cos(angle) * SURFACE_DOOR_W / 2;
  }, () => {
    surfaceDoorOpen = opening; surfaceDoorBusy = false;
    if (!opening) {
      const player = S.player?.pos;
      if (player && Math.abs(player.x - (BX + BW / 2)) < .7 && Math.abs(player.z - SURFACE_DOOR_Z) < 1) player.x += player.x < BX + BW / 2 ? -.8 : .8;
      Object.assign(surfaceDoorCollider, {
        minX: BX + BW / 2 - .21, maxX: BX + BW / 2 + .21,
        minZ: SURFACE_DOOR_Z - SURFACE_DOOR_W / 2 - .04, maxZ: SURFACE_DOOR_Z + SURFACE_DOOR_W / 2 + .04,
      });
    }
  });
}

function buildAbandonedExterior() {
  const x0 = BX + BW / 2;
  const outdoor = object => { object.traverse(child => { child.userData.outdoor = true; }); return object; };
  const omesh = (geometry, material, position, options = {}) => outdoor(mesh(geometry, material, position, { cast: false, ...options }));
  const concrete = std({ color: 0x4b4e49, roughness: 1 });
  const oldConcrete = std({ color: 0x333936, roughness: 1 });
  const rust = std({ color: 0x563a2c, metalness: .55, roughness: .85 });
  const black = new THREE.MeshBasicMaterial({ color: 0x000202, fog: true, side: THREE.DoubleSide });

  const areaW = SURFACE_AREA.maxX - SURFACE_AREA.minX + 2, areaD = SURFACE_AREA.maxZ - SURFACE_AREA.minZ + 2;
  const ground = omesh(new THREE.PlaneGeometry(areaW, areaD), std({ color: 0x202923, roughness: 1 }),
    [(SURFACE_AREA.minX + SURFACE_AREA.maxX) / 2, -.035, (SURFACE_AREA.minZ + SURFACE_AREA.maxZ) / 2], { cast: false });
  ground.rotation.x = -Math.PI / 2;
  const path = omesh(new THREE.PlaneGeometry(60, 3.4), oldConcrete, [x0 + 29.5, -.018, SURFACE_DOOR_Z + 1.5], { cast: false });
  path.rotation.x = -Math.PI / 2;

  // Repeating concrete frames form a maintenance tunnel directly beyond the viewing slot.
  const tunnelX = x0 + 40, tunnelZ = SURFACE_DOOR_Z + 2;
  omesh(new THREE.BoxGeometry(7.4, .12, 3.35), oldConcrete, [tunnelX + 3.2, .02, tunnelZ]);
  for (let i = 0; i < 5; i++) {
    const x = tunnelX + i * 1.55;
    for (const z of [tunnelZ - 1.55, tunnelZ + 1.55])
      omesh(new THREE.BoxGeometry(.34, 2.85, .32), concrete, [x, 1.425, z]);
    omesh(new THREE.BoxGeometry(.34, .32, 3.42), concrete, [x, 2.7, tunnelZ]);
  }
  for (const z of [tunnelZ - 1.55, tunnelZ + 1.55]) addCollider(tunnelX + 3.1, z, 6.7, .42);
  addCollider(tunnelX + 6.35, tunnelZ, .42, 3.35);
  const tunnelEnd = omesh(new THREE.PlaneGeometry(3.05, 2.65), black, [tunnelX + 6.35, 1.36, tunnelZ], { cast: false });
  tunnelEnd.rotation.y = Math.PI / 2;

  // Rusted fence and barrels sit deeper in the construction yard, leaving the house perimeter clear.
  const yardFenceZ = SURFACE_DOOR_Z + 10.2;
  for (let i = 0; i < 11; i++) omesh(new THREE.BoxGeometry(.09, 1.7, .09), rust,
    [x0 + 2 + i * 1.35, .85, yardFenceZ]);
  for (const y of [.45, 1.25]) omesh(new THREE.BoxGeometry(14.2, .06, .08), rust,
    [x0 + 8.75, y, yardFenceZ]);
  addCollider(x0 + 8.75, yardFenceZ, 14.35, .28);
  for (const [x, z, tilt] of [[x0 + 10, SURFACE_DOOR_Z + 8.3, .05], [x0 + 14, SURFACE_DOOR_Z + 10.8, -.12], [x0 + 17, SURFACE_DOOR_Z + 7.5, .18]]) {
    const barrel = omesh(new THREE.CylinderGeometry(.3, .3, .82, 12), rust, [x, .41, z]); barrel.rotation.z = tilt;
    addCollider(x, z, .65, .65);
  }

  const rubbleCount = S.quality.lowPower ? 18 : 34, rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.42, 0), concrete, rubbleCount);
  const dummy = new THREE.Object3D();
  let rubblePlaced = 0;
  for (let attempts = 0; rubblePlaced < rubbleCount && attempts < 500; attempts++) {
    const scale = rnd(.25, .8), rx = x0 + rnd(1.4, 56), rz = rnd(SURFACE_AREA.minZ + .7, SURFACE_AREA.maxZ - .7);
    const inHouseClearance = rx > -18 && rx < 20 && rz > -18 && rz < 22;
    const inMainRoutes = (rx < 56 && rz > 12 && rz < 20) || (rx > 5 && rx < 75 && rz > 29 && rz < 40) ||
      (rx > 15 && rx < 61 && rz > -23 && rz < -17) || (rx > 55 && rx < 61 && rz > -23 && rz < 25) ||
      (rx > 4 && rx < 45 && rz > -53 && rz < -36);
    const inCabin = Object.values(FOREST_CABINS).some(cabin =>
      Math.abs(rx - cabin.x) < cabin.w / 2 + 1.2 && Math.abs(rz - cabin.z) < cabin.d / 2 + 1.2);
    if (inHouseClearance || inMainRoutes || inCabin || Math.hypot(rx - SURFACE_AREA.centerX, rz - SURFACE_AREA.centerZ) > SURFACE_AREA.radius - 10) continue;
    dummy.position.set(rx, scale * .14, rz); addCollider(rx, rz, scale * .8, scale * .8);
    dummy.rotation.set(rnd(0, .7), rnd(0, 6.28), rnd(0, .5)); dummy.scale.set(scale, scale * .65, scale * 1.2); dummy.updateMatrix(); rubble.setMatrixAt(rubblePlaced++, dummy.matrix);
  }
  rubble.count = rubblePlaced;
  rubble.instanceMatrix.needsUpdate = true; rubble.computeBoundingSphere(); rubble.userData.outdoor = true; rubble.receiveShadow = true; S.scene.add(rubble);

  // Bare trunks disappear into the fog and frame the construction without dense geometry.
  const deadTrees = [
    [x0 + 24, 8.2, 1.2], [x0 + 31, 13.5, 1.5], [x0 + 38, -1.8, 1.1], [x0 + 45, 17.5, 1.4],
    [x0 + 51, -2.15, 1.8], [x0 + 58, 20.5, 1.3], [x0 + 66, -1.4, 1.7], [x0 + 72, 15.6, 1.5],
  ];
  const treeMat = std({ color: 0x252b27, roughness: 1 });
  deadTrees.forEach(([x, dz, scale], index) => {
    const trunk = omesh(new THREE.CylinderGeometry(.12, .22, 4.4, 6), treeMat, [x, 2.2 * scale, SURFACE_DOOR_Z + dz]); trunk.scale.y = scale;
    addCollider(x, SURFACE_DOOR_Z + dz, .48, .48);
    for (const side of [-1, 1]) {
      const branch = omesh(new THREE.CylinderGeometry(.045, .08, 1.5, 5), treeMat, [x + side * .38, (3 + index % 2 * .35) * scale, SURFACE_DOOR_Z + dz]);
      branch.rotation.z = side * .8;
    }
  });

  // A failing work lamp provides the only warm cue outside.
  omesh(new THREE.CylinderGeometry(.045, .06, 2.8, 7), rust, [x0 + 2.5, 1.4, SURFACE_DOOR_Z - .7]);
  addCollider(x0 + 2.5, SURFACE_DOOR_Z - .7, .3, .3);
  omesh(new THREE.BoxGeometry(.32, .22, .24), new THREE.MeshBasicMaterial({ color: 0xd2a059, fog: true }),
    [x0 + 2.5, 2.75, SURFACE_DOOR_Z - .7], { cast: false });
  const workLight = new THREE.PointLight(0xdca35e, 2.2, 9, 2); workLight.position.set(x0 + 2.35, 2.5, SURFACE_DOOR_Z - .7); S.scene.add(workLight);
  S.onFrame((_dt, t) => { workLight.intensity = 1.65 + Math.sin(t * 7.7) * .22 + Math.sin(t * 19.3) * .12; });

  buildBackwoods(omesh, outdoor);
  buildRemoteConcreteBunker(omesh, outdoor);
  buildDistantDistrict(omesh, outdoor, oldConcrete, rust);
  buildMountainBarrier();
}

function buildBackwoods(omesh, outdoor) {
  const { west: CABIN, east: EAST_CABIN, north: NORTH_CABIN } = FOREST_CABINS;
  const dirt = std({ color: 0x604a32, roughness: 1 });
  const placeTrail = (x0, z0, x1, z1, width) => {
    const dx = x1 - x0, dz = z1 - z0, length = Math.hypot(dx, dz);
    const trail = omesh(new THREE.BoxGeometry(width, .035, length), dirt, [(x0 + x1) / 2, .008, (z0 + z1) / 2], { cast: false });
    trail.rotation.y = Math.atan2(dx, dz); trail.receiveShadow = true;
  };
  // A branching dirt route keeps the dense forest navigable and joins both cabins.
  const trails = [
    [-1, -14, -10, -22, 2.9],
    [-10, -22, CABIN.x, CABIN.z + CABIN.d / 2 + 1.1, 2.65],
    [-10, -22, 8, -39, 2.25],
    [8, -39, 22, -45, 2.15],
    [22, -45, EAST_CABIN.x, EAST_CABIN.z + EAST_CABIN.d / 2 + 1.1, 2.45],
    [8, -39, -5, -52, 1.85],
    [-10, -22, -28, -8, 2.35],
    [-28, -8, -38, 13, 2.2],
    [-38, 13, NORTH_CABIN.x, NORTH_CABIN.z + NORTH_CABIN.d / 2 + 1.1, 2.5],
    [NORTH_CABIN.x, NORTH_CABIN.z + NORTH_CABIN.d / 2 + 1.1, -15, 23, 2.05],
  ];
  trails.forEach(args => placeTrail(...args));

  const anchorTrees = [
    [-17, -18, 1.15, 0], [-23, -19, 1.4, 1], [-31, -18, 1.05, 0], [-38, -22, 1.55, 0],
    [-44, -29, 1.25, 1], [-41, -39, 1.6, 0], [-35, -45, 1.25, 1], [-27, -47, 1.45, 0],
    [-18, -44, 1.1, 1], [-11, -47, 1.5, 0], [-3, -45, 1.2, 1], [7, -48, 1.55, 0],
    [15, -43, 1.15, 1], [18, -34, 1.5, 0], [13, -27, 1.05, 1], [6, -22, 1.35, 0],
    [-34, -31, 1.0, 1], [-35, -36, 1.2, 0], [-30, -40, .95, 1], [-15, -34, 1.1, 0],
    [-12, -29, .9, 1], [1, -31, 1.25, 0], [5, -37, 1.0, 1], [-7, -39, 1.2, 0],
  ].map(([x, z, s, type]) => ({ x, z, s, type }));
  const distanceToSegment = (x, z, segment) => {
    const [x0, z0, x1, z1, width] = segment, dx = x1 - x0, dz = z1 - z0;
    const t = THREE.MathUtils.clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t)) - width / 2;
  };
  const nearCabin = (x, z, cabin) =>
    Math.abs(x - cabin.x) < cabin.w / 2 + 2.1 && Math.abs(z - cabin.z) < cabin.d / 2 + 2.1;
  const generatedTrees = [];
  const wantedTrees = S.quality.lowPower ? 58 : 104;
  for (let row = 0; row < 10 && generatedTrees.length < wantedTrees; row++) {
    for (let col = 0; col < 21 && generatedTrees.length < wantedTrees; col++) {
      const seed = row * 31 + col * 17;
      const x = -48 + col * 4.85 + Math.sin(seed * 1.73) * 1.45;
      const z = -59 + row * 4.75 + Math.cos(seed * 1.19) * 1.25;
      if (Math.hypot(x - SURFACE_AREA.centerX, z - SURFACE_AREA.centerZ) > SURFACE_AREA.radius - 7) continue;
      if (trails.some(segment => distanceToSegment(x, z, segment) < 1.65)) continue;
      if (Object.values(FOREST_CABINS).some(cabin => nearCabin(x, z, cabin))) continue;
      if (x > 15 && x < 26 && z > -24 && z < -16) continue; // first sewer entrance
      if (S.quality.lowPower && (row + col) % 3 === 0) continue;
      generatedTrees.push({
        x, z,
        s: .88 + ((seed * 13) % 46) / 100,
        type: (row * 3 + col) % 5 === 0 ? 1 : 0,
      });
    }
  }
  const northTrees = [];
  const wantedNorthTrees = S.quality.lowPower ? 34 : 62;
  for (let row = 0; row < 14 && northTrees.length < wantedNorthTrees; row++) {
    for (let col = 0; col < 14 && northTrees.length < wantedNorthTrees; col++) {
      const seed = 700 + row * 37 + col * 23;
      const x = -49 + col * 4.45 + Math.sin(seed * 1.31) * 1.25;
      const z = -7 + row * 4.65 + Math.cos(seed * 1.67) * 1.2;
      const nearHouse = x > -18 && x < 18 && z > -18 && z < 25;
      const inCityRoad = x > 4 && x < 95 && z > 28 && z < 41;
      if (nearHouse || inCityRoad || Math.hypot(x - SURFACE_AREA.centerX, z - SURFACE_AREA.centerZ) > SURFACE_AREA.radius - 7) continue;
      if (trails.some(segment => distanceToSegment(x, z, segment) < 1.65)) continue;
      if (Object.values(FOREST_CABINS).some(cabin => nearCabin(x, z, cabin))) continue;
      if (S.quality.lowPower && (row + col) % 3 === 0) continue;
      northTrees.push({ x, z, s: .86 + ((seed * 11) % 52) / 100, type: (row + col * 2) % 6 === 0 ? 1 : 0 });
    }
  }
  const trees = anchorTrees.concat(generatedTrees, northTrees);
  const pineTrees = trees.filter(tree => tree.type === 0), broadTrees = trees.filter(tree => tree.type === 1);
  const trunkMat = std({ color: 0x49301f, roughness: 1 });
  const pineMat = std({ color: 0x213d2a, roughness: 1 });
  const leafMat = std({ color: 0x34552e, roughness: 1 });
  const dummy = new THREE.Object3D();
  const batch = (geometry, material, items, place) => {
    const object = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach((item, index) => { place(dummy, item); dummy.updateMatrix(); object.setMatrixAt(index, dummy.matrix); });
    object.instanceMatrix.needsUpdate = true; object.castShadow = false; object.receiveShadow = true; object.computeBoundingSphere();
    S.scene.add(object); outdoor(object); return object;
  };
  batch(new THREE.CylinderGeometry(.17, .25, 1.6, 6), trunkMat, trees, (d, tree) => {
    d.position.set(tree.x, .8 * tree.s, tree.z); d.rotation.set(0, 0, 0); d.scale.setScalar(tree.s);
  });
  batch(new THREE.ConeGeometry(1.35, 2.5, 7), pineMat, pineTrees, (d, tree) => {
    d.position.set(tree.x, 2.25 * tree.s, tree.z); d.rotation.set(0, tree.x * .13, 0); d.scale.set(tree.s, tree.s, tree.s);
  });
  batch(new THREE.ConeGeometry(1.02, 1.85, 7), pineMat, pineTrees, (d, tree) => {
    d.position.set(tree.x, 3.28 * tree.s, tree.z); d.rotation.set(0, tree.z * .11, 0); d.scale.set(tree.s, tree.s, tree.s);
  });
  batch(new THREE.IcosahedronGeometry(1.25, 1), leafMat, broadTrees, (d, tree) => {
    d.position.set(tree.x, 2.45 * tree.s, tree.z); d.rotation.set(0, tree.z * .11, 0); d.scale.set(1.1 * tree.s, .9 * tree.s, tree.s);
  });
  trees.forEach(tree => addCollider(tree.x, tree.z, .55 * tree.s, .55 * tree.s));

  const undergrowth = [
    [-14, -20, .7], [-20, -22, .55], [-28, -21, .8], [-37, -27, .65], [-38, -35, .9],
    [-32, -43, .6], [-22, -45, .75], [-14, -41, .9], [-5, -42, .65], [4, -44, .8],
    [12, -39, .7], [14, -31, .9], [9, -25, .6], [1, -24, .75], [-8, -27, .55],
    [-31, -27, .65], [-30, -34, .5], [-16, -39, .7], [-9, -35, .6], [7, -34, .8],
  ].map(([x, z, s]) => ({ x, z, s }));
  for (let i = 0; i < (S.quality.lowPower ? 18 : 34); i++) {
    const x = -47 + (i * 17 % 54), z = -3 + (i * 29 % 58), s = .48 + (i % 6) * .08;
    if (trails.some(segment => distanceToSegment(x, z, segment) < 1.1)) continue;
    if (Object.values(FOREST_CABINS).some(cabin => nearCabin(x, z, cabin))) continue;
    undergrowth.push({ x, z, s });
  }
  batch(new THREE.DodecahedronGeometry(.7, 0), std({ color: 0x426437, roughness: 1 }), undergrowth, (d, bush) => {
    d.position.set(bush.x, .38 * bush.s, bush.z); d.rotation.set(0, bush.x + bush.z, 0); d.scale.set(1.3 * bush.s, .7 * bush.s, bush.s);
  });

  buildForestCabin(CABIN, omesh, outdoor);
  buildForestCabin(EAST_CABIN, omesh, outdoor);
  buildForestCabin(NORTH_CABIN, omesh, outdoor);
}

function buildForestCabin(cabin, omesh, outdoor) {
  const { id = 'west', x, z, w, d, h, doorW } = cabin, wallT = .28, frontZ = z + d / 2;
  const plankTexture = canvasTex(256, 256, (g, tw, th) => {
    g.fillStyle = '#5b3824'; g.fillRect(0, 0, tw, th);
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      g.fillStyle = row % 2 ? '#68412a' : '#5e3925'; g.fillRect(0, y + 2, tw, 28);
      g.strokeStyle = '#291a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.lineTo(tw, y); g.stroke();
      g.strokeStyle = 'rgba(255,190,120,.13)'; g.lineWidth = 1;
      for (let line = 0; line < 3; line++) { g.beginPath(); g.moveTo(0, y + 8 + line * 6); g.bezierCurveTo(60, y + 4 + line * 6, 170, y + 13 + line * 5, tw, y + 7 + line * 6); g.stroke(); }
      const knotX = 28 + (row * 67) % 190; g.strokeStyle = '#3b2419'; g.beginPath(); g.ellipse(knotX, y + 16, 8, 4, 0, 0, Math.PI * 2); g.stroke();
    }
  }, [2, 2]);
  const timber = std({ map: plankTexture, color: 0xffffff, roughness: .95 });
  const darkTimber = std({ color: 0x2b1b15, roughness: 1 });
  const floorMat = std({ color: 0x4a3023, roughness: .86 });
  const roofMat = std({ color: 0x211b19, roughness: 1 });
  const walls = [];
  const cabinMesh = (geometry, material, position, options = {}) => {
    const object = omesh(geometry, material, position, options); walls.push(object); return object;
  };
  const floor = omesh(new THREE.BoxGeometry(w - .3, .1, d - .3), floorMat, [x, .035, z], { cast: false });
  floor.userData.walkable = true;
  cabinMesh(new THREE.BoxGeometry(w, h, wallT), timber, [x, h / 2, z - d / 2]);
  cabinMesh(new THREE.BoxGeometry(wallT, h, d), timber, [x - w / 2, h / 2, z]);
  cabinMesh(new THREE.BoxGeometry(wallT, h, d), timber, [x + w / 2, h / 2, z]);
  const frontPart = (w - doorW) / 2;
  cabinMesh(new THREE.BoxGeometry(frontPart, h, wallT), timber, [x - doorW / 2 - frontPart / 2, h / 2, frontZ]);
  cabinMesh(new THREE.BoxGeometry(frontPart, h, wallT), timber, [x + doorW / 2 + frontPart / 2, h / 2, frontZ]);
  cabinMesh(new THREE.BoxGeometry(doorW, .65, wallT), timber, [x, h - .325, frontZ]);
  addCollider(x, z - d / 2, w, wallT + .12);
  addCollider(x - w / 2, z, wallT + .12, d);
  addCollider(x + w / 2, z, wallT + .12, d);
  addCollider(x - doorW / 2 - frontPart / 2, frontZ, frontPart, wallT + .12);
  addCollider(x + doorW / 2 + frontPart / 2, frontZ, frontPart, wallT + .12);

  const rise = 1.28, run = w / 2 + .42, slope = Math.hypot(run, rise);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w / 2, 0); gableShape.lineTo(0, rise); gableShape.lineTo(w / 2, 0); gableShape.closePath();
  const gableMat = std({ map: plankTexture, color: 0xffffff, roughness: .95, side: THREE.DoubleSide });
  for (const faceZ of [z - d / 2, z + d / 2]) cabinMesh(new THREE.ShapeGeometry(gableShape), gableMat, [x, h, faceZ]);
  for (const side of [-1, 1]) {
    const roof = cabinMesh(new THREE.BoxGeometry(slope, .2, d + .8), roofMat,
      [x + side * run / 2, h + rise / 2, z]);
    roof.rotation.z = side * -Math.atan2(rise, run);
  }
  S.camBlockers.push(...walls);

  // Heavy corner posts and doorway trim break up the silhouette and sell the log-built structure.
  for (const cornerX of [x - w / 2, x + w / 2]) for (const cornerZ of [z - d / 2, z + d / 2])
    omesh(new THREE.BoxGeometry(.24, h + .18, .24), darkTimber, [cornerX, (h + .18) / 2, cornerZ]);
  for (const trimX of [x - doorW / 2 - .1, x + doorW / 2 + .1])
    omesh(new THREE.BoxGeometry(.18, 2.55, .36), darkTimber, [trimX, 1.275, frontZ + .03]);
  omesh(new THREE.BoxGeometry(doorW + .38, .2, .36), darkTimber, [x, 2.48, frontZ + .03]);

  // Door swings inward and moves its collision out of the doorway while open.
  const hinge = new THREE.Group(); hinge.position.set(x - doorW / 2, 0, frontZ - .02); S.scene.add(hinge);
  const door = omesh(new THREE.BoxGeometry(doorW, 2.35, .16), darkTimber, [doorW / 2, 1.175, 0], { parent: hinge });
  const brace = omesh(new THREE.BoxGeometry(doorW * .78, .12, .18), timber, [doorW / 2, 1.25, -.01], { parent: hinge });
  brace.rotation.z = -.45;
  const knob = omesh(new THREE.SphereGeometry(.065, 10, 8), std({ color: 0xa7864f, metalness: .7, roughness: .3 }), [doorW - .16, 1.15, .1], { parent: hinge });
  outdoor(hinge);
  const doorCollider = addCollider(x, frontZ, doorW, .38);
  let open = false, targetOpen = false, doorRun = 0;
  const setDoorState = (nextOpen, sound = false) => {
    nextOpen = !!nextOpen;
    if (nextOpen === targetOpen && open === nextOpen) return;
    targetOpen = nextOpen; const run = ++doorRun, start = hinge.rotation.y, target = nextOpen ? Math.PI / 2 : 0;
    if (nextOpen) Object.assign(doorCollider, { minX: 9999, maxX: 10000, minZ: 9999, maxZ: 10000 });
    if (sound) sfx.door();
    animate(.55, k => {
      if (run !== doorRun) return;
      const eased = k * k * (3 - 2 * k); hinge.rotation.y = start + (target - start) * eased;
    }, () => {
      if (run !== doorRun) return;
      open = nextOpen;
      if (!open) Object.assign(doorCollider, { minX: x - doorW / 2, maxX: x + doorW / 2, minZ: frontZ - .19, maxZ: frontZ + .19 });
    });
  };
  const toggleDoor = () => {
    const nextOpen = !targetOpen;
    setDoorState(nextOpen, true);
    S.multiplayer?.setCabinDoor(id, nextOpen);
  };
  const controller = { apply: nextOpen => setDoorState(nextOpen, false), get open() { return targetOpen; } };
  if (!S.cabinDoors) S.cabinDoors = new Map();
  S.cabinDoors.set(id, controller);
  if (id === 'west') S.cabinDoor = controller; // compatibility with older server snapshots
  addInteractable([door, brace, knob], { verb: () => targetOpen ? 'Close' : 'Open', name: `the ${id} forest cabin door`, anchor: V(x, 0, frontZ + .3), range: 2.1, action: toggleDoor });

  // Warm interior and porch lights make the cabin readable through dense fog.
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffc56c, fog: true });
  omesh(new THREE.CylinderGeometry(.035, .035, .55, 7), darkTimber, [x, h - .28, z], { cast: false });
  omesh(new THREE.SphereGeometry(.12, 12, 8), bulbMat, [x, h - .58, z], { cast: false });
  const interiorLight = new THREE.PointLight(0xffa94f, 4.8, 10, 1.7); interiorLight.position.set(x, 2.15, z); S.scene.add(interiorLight);
  const windowGlow = omesh(new THREE.PlaneGeometry(1.25, .9), new THREE.MeshBasicMaterial({ color: 0xd58c42, fog: true }),
    [x + w / 2 + .015, 1.55, z - .45], { cast: false });
  windowGlow.rotation.y = Math.PI / 2;
  for (const dy of [-.52, .52]) omesh(new THREE.BoxGeometry(.12, .12, 1.45), darkTimber,
    [x + w / 2 + .04, 1.55 + dy, z - .45]);
  for (const dz of [-.72, .72]) omesh(new THREE.BoxGeometry(.12, 1.16, .12), darkTimber,
    [x + w / 2 + .04, 1.55, z - .45 + dz]);
  omesh(new THREE.BoxGeometry(.2, .28, .16), darkTimber, [x + 1.7, 2.35, frontZ + .12], { cast: false });
  omesh(new THREE.SphereGeometry(.09, 10, 8), bulbMat, [x + 1.7, 2.27, frontZ + .23], { cast: false });
  const porchLight = new THREE.PointLight(0xffb45c, 2.8, 8, 1.8); porchLight.position.set(x + 1.7, 2.2, frontZ + .45); S.scene.add(porchLight);

  // Sparse furniture gives the interior scale without blocking the entrance.
  omesh(new THREE.BoxGeometry(2.35, .38, 1.05), darkTimber, [x - 1.55, .28, z - 1.55]);
  omesh(new THREE.BoxGeometry(2.15, .16, .88), std({ color: 0x736650, roughness: 1 }), [x - 1.55, .54, z - 1.55]);
  addCollider(x - 1.55, z - 1.55, 2.35, 1.05);
  omesh(new THREE.BoxGeometry(1.05, .12, .8), timber, [x + 1.8, .78, z - 1.25]);
  for (const [dx, dz] of [[1.42, -1.5], [2.18, -1.5], [1.42, -1], [2.18, -1]])
    omesh(new THREE.BoxGeometry(.1, .72, .1), darkTimber, [x + dx, .4, z + dz]);
  addCollider(x + 1.8, z - 1.25, 1.15, .9);

  const clues = { west: '67____', north: '__12__', east: '____89' };
  const clue = clues[id];
  const noteTexture = canvasTex(512, 300, (g, tw, th) => {
    g.fillStyle = '#d7c9a6'; g.fillRect(0, 0, tw, th);
    g.strokeStyle = '#8f7b5b'; g.lineWidth = 8; g.strokeRect(10, 10, tw - 20, th - 20);
    g.fillStyle = '#38291d'; g.font = 'bold 34px monospace'; g.fillText('DOOR SEQUENCE', 44, 68);
    g.font = 'bold 76px monospace'; g.textAlign = 'center'; g.fillText(clue, tw / 2, 178);
    g.fillStyle = '#705a3e'; g.font = '24px monospace'; g.fillText(`FRAGMENT ${id.toUpperCase()}`, tw / 2, 239);
  });
  const note = omesh(new THREE.PlaneGeometry(.72, .42), new THREE.MeshBasicMaterial({
    map: noteTexture, side: THREE.DoubleSide, toneMapped: false,
  }), [x + 1.8, .852, z - 1.25], { cast: false, receive: false, name: `${id}-cabin-code-fragment` });
  note.rotation.x = -Math.PI / 2;
  addInteractable(note, {
    verb: 'Read', name: 'the torn code fragment', anchor: V(x + 1.8, 0, z - 1.25), range: 1.9,
    action: () => { sfx.click(); toast(`Code fragment: ${clue}`, 4200); },
  });
}

function buildRemoteConcreteBunker(omesh, outdoor) {
  const { x, z, w, d, h, doorW } = REMOTE_BUNKER;
  const wallT = .38, frontZ = z + d / 2;
  const concrete = std({ color: 0x555b57, roughness: .96, metalness: .04, side: THREE.DoubleSide });
  const stained = std({ color: 0x363d3a, roughness: 1, side: THREE.DoubleSide });
  const steel = std({ color: 0x1b2625, roughness: .42, metalness: .7, emissive: 0x06100e, emissiveIntensity: .25, side: THREE.DoubleSide });
  const trim = std({ color: 0x68736e, roughness: .34, metalness: .78, side: THREE.DoubleSide });
  const walls = [];
  const solid = (geometry, material, position, options = {}) => {
    const object = omesh(geometry, material, position, options); walls.push(object); return object;
  };

  const approachX = 75, approachZ = -20.8, pathLength = Math.hypot(x - approachX, frontZ - approachZ);
  const approach = omesh(new THREE.BoxGeometry(3.2, .045, pathLength), stained,
    [(x + approachX) / 2, -.004, (frontZ + approachZ) / 2], { cast: false });
  approach.rotation.y = Math.atan2(x - approachX, frontZ - approachZ);
  const apron = omesh(new THREE.BoxGeometry(w + 4, .06, d + 6), stained, [x, -.002, z + 1], { cast: false });
  apron.userData.walkable = true;
  const floor = omesh(new THREE.BoxGeometry(w - .35, .12, d - .35), stained, [x, .035, z], { cast: false });
  floor.userData.walkable = true;
  solid(new THREE.BoxGeometry(w, h, wallT), concrete, [x, h / 2, z - d / 2]);
  solid(new THREE.BoxGeometry(wallT, h, d), concrete, [x - w / 2, h / 2, z]);
  solid(new THREE.BoxGeometry(wallT, h, d), concrete, [x + w / 2, h / 2, z]);
  const frontPart = (w - doorW) / 2;
  solid(new THREE.BoxGeometry(frontPart, h, wallT), concrete, [x - doorW / 2 - frontPart / 2, h / 2, frontZ]);
  solid(new THREE.BoxGeometry(frontPart, h, wallT), concrete, [x + doorW / 2 + frontPart / 2, h / 2, frontZ]);
  solid(new THREE.BoxGeometry(doorW, .72, wallT), concrete, [x, h - .36, frontZ]);
  solid(new THREE.BoxGeometry(w + .8, .4, d + .8), stained, [x, h + .2, z]);
  addCollider(x, z - d / 2, w, wallT + .12);
  addCollider(x - w / 2, z, wallT + .12, d);
  addCollider(x + w / 2, z, wallT + .12, d);
  addCollider(x - doorW / 2 - frontPart / 2, frontZ, frontPart, wallT + .12);
  addCollider(x + doorW / 2 + frontPart / 2, frontZ, frontPart, wallT + .12);
  S.camBlockers.push(...walls);

  // Recessed entrance, warning lintel and two concrete fins give the small house a bunker silhouette.
  for (const side of [-1, 1]) {
    solid(new THREE.BoxGeometry(.48, 3.05, 1.15), stained, [x + side * (doorW / 2 + .24), 1.525, frontZ + .38]);
    addCollider(x + side * (doorW / 2 + .24), frontZ + .38, .48, 1.15);
  }
  solid(new THREE.BoxGeometry(doorW + 1, .42, 1.15), stained, [x, 2.84, frontZ + .38]);
  const signTexture = canvasTex(768, 180, (g, tw, th) => {
    g.fillStyle = '#111816'; g.fillRect(0, 0, tw, th); g.strokeStyle = '#67746d'; g.lineWidth = 10; g.strokeRect(8, 8, tw - 16, th - 16);
    g.fillStyle = '#d4bd72'; g.textAlign = 'center'; g.font = 'bold 54px monospace'; g.fillText('RELAY SHELTER 06', tw / 2, 75);
    g.fillStyle = '#78867e'; g.font = 'bold 30px monospace'; g.fillText('REMOTE AUTHORIZATION REQUIRED', tw / 2, 132);
  });
  const sign = omesh(new THREE.PlaneGeometry(2.8, .65), new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false }),
    [x, 3.02, frontZ + .966], { cast: false, receive: false });

  const hinge = new THREE.Group(); hinge.position.set(x - doorW / 2, 0, frontZ + .02); S.scene.add(hinge); outdoor(hinge);
  remoteBunkerDoor = omesh(new RoundedBoxGeometry(doorW, 2.55, .2, 2, .025), steel, [doorW / 2, 1.275, 0], { parent: hinge });
  for (const y of [.48, 1.28, 2.08]) omesh(new THREE.BoxGeometry(doorW * .8, .09, .23), trim, [doorW / 2, y, .02], { parent: hinge });
  const doorMark = omesh(new THREE.PlaneGeometry(.72, .32), new THREE.MeshBasicMaterial({
    map: canvasTex(512, 220, (g, tw, th) => {
      g.fillStyle = '#192220'; g.fillRect(0, 0, tw, th); g.fillStyle = '#8ef5b5'; g.textAlign = 'center';
      g.font = 'bold 53px monospace'; g.fillText('NODE 06', tw / 2, 88); g.fillStyle = '#61756b'; g.font = 'bold 27px monospace'; g.fillText('LOCKED', tw / 2, 153);
    }), toneMapped: false,
  }), [doorW / 2, 1.67, .106], { parent: hinge, cast: false, receive: false });
  remoteBunkerCollider = addCollider(x, frontZ, doorW, .42);

  const keypadTexture = canvasTex(320, 420, (g, tw, th) => {
    g.fillStyle = '#0a100e'; g.fillRect(0, 0, tw, th); g.strokeStyle = '#5b6963'; g.lineWidth = 10; g.strokeRect(7, 7, tw - 14, th - 14);
    g.fillStyle = '#58ff9e'; g.font = 'bold 28px monospace'; g.fillText('RELAY 06', 30, 58);
    g.fillStyle = '#173428'; g.fillRect(32, 82, tw - 64, 74); g.fillStyle = '#9dffc1'; g.font = 'bold 38px monospace'; g.fillText('••••••', 72, 133);
    g.fillStyle = '#293632';
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) g.fillRect(45 + col * 78, 190 + row * 62, 52, 43);
  });
  const keypad = omesh(new THREE.PlaneGeometry(.48, .68), new THREE.MeshBasicMaterial({
    map: keypadTexture, side: THREE.DoubleSide, toneMapped: false,
  }), [x - 1.62, 1.42, frontZ + .966], { cast: false, receive: false, name: 'relay-shelter-keypad' });

  const applyDoorState = state => {
    const nextUnlocked = !!state?.unlocked, nextOpen = nextUnlocked && !!state?.open;
    const changed = nextOpen !== remoteBunkerOpen;
    remoteBunkerUnlocked = nextUnlocked;
    if (nextOpen === remoteBunkerOpen && Math.abs(hinge.rotation.y - (nextOpen ? -Math.PI / 2 : 0)) < .01) return;
    remoteBunkerOpen = nextOpen;
    const run = ++remoteBunkerDoorRun, start = hinge.rotation.y, target = nextOpen ? -Math.PI / 2 : 0;
    if (changed) sfx.bunkerDoor(nextOpen);
    if (nextOpen) Object.assign(remoteBunkerCollider, { minX: 9999, maxX: 10000, minZ: 9999, maxZ: 10000 });
    animate(.7, k => {
      if (run !== remoteBunkerDoorRun) return;
      const eased = k * k * (3 - 2 * k); hinge.rotation.y = start + (target - start) * eased;
    }, () => {
      if (run !== remoteBunkerDoorRun) return;
      if (!nextOpen) {
        const player = S.player?.pos;
        if (player && Math.abs(player.x - x) < doorW / 2 + .35 && Math.abs(player.z - frontZ) < .55)
          player.z = player.z >= frontZ ? frontZ + .65 : frontZ - .65;
        Object.assign(remoteBunkerCollider, {
          minX: x - doorW / 2, maxX: x + doorW / 2, minZ: frontZ - .21, maxZ: frontZ + .21,
        });
      }
    });
  };
  const toggleDoor = () => {
    if (!remoteBunkerUnlocked) return openTerminal();
    S.multiplayer?.setRemoteBunker({ open: !remoteBunkerOpen });
  };
  addInteractable([remoteBunkerDoor, doorMark, sign], {
    verb: () => remoteBunkerUnlocked ? (remoteBunkerOpen ? 'Close' : 'Open') : 'Unlock', name: 'the relay shelter door',
    anchor: V(x, 0, frontZ + .65), range: 2.2, action: toggleDoor,
  });
  addInteractable(keypad, {
    verb: () => remoteBunkerUnlocked ? (remoteBunkerOpen ? 'Close with' : 'Open with') : 'Enter code on',
    name: 'the relay shelter keypad', anchor: V(x - 1.62, 0, frontZ + .72), range: 1.9, action: toggleDoor,
  });

  // The room contains only the next breadcrumb in the puzzle chain.
  const clueTexture = canvasTex(640, 420, (g, tw, th) => {
    g.fillStyle = '#d4c5a1'; g.fillRect(0, 0, tw, th);
    g.strokeStyle = '#756445'; g.lineWidth = 10; g.strokeRect(13, 13, tw - 26, th - 26);
    g.fillStyle = '#392b20'; g.textAlign = 'center'; g.font = 'bold 52px monospace'; g.fillText('NERCHIUS', tw / 2, 128);
    g.font = 'bold 96px monospace'; g.fillText('558826', tw / 2, 265);
    g.fillStyle = '#755c3f'; g.font = '25px monospace'; g.fillText('PVC OS // RESTRICTED NODE', tw / 2, 340);
  });
  const clue = omesh(new THREE.PlaneGeometry(1.35, .9), new THREE.MeshBasicMaterial({
    map: clueTexture, side: THREE.DoubleSide, toneMapped: false,
  }), [x, 1.58, z - d / 2 + .205], { cast: false, receive: false, name: 'nerchius-password-note' });
  addInteractable(clue, {
    verb: 'Read', name: 'the Nerchius note', anchor: V(x, 0, z - d / 2 + .7), range: 2,
    action: () => { sfx.click(); toast('NERCHIUS // 558826', 4400); },
  });

  const releaseTexture = canvasTex(320, 220, (g, tw, th) => {
    g.fillStyle = '#101916'; g.fillRect(0, 0, tw, th); g.strokeStyle = '#64736c'; g.lineWidth = 9; g.strokeRect(7, 7, tw - 14, th - 14);
    g.fillStyle = '#5aff9c'; g.textAlign = 'center'; g.font = 'bold 27px monospace'; g.fillText('DOOR CONTROL', tw / 2, 55);
    g.fillStyle = '#173e2d'; g.fillRect(58, 84, 204, 80); g.fillStyle = '#aaffc4'; g.font = 'bold 23px monospace'; g.fillText('OPEN / CLOSE', tw / 2, 133);
  });
  const release = omesh(new THREE.PlaneGeometry(.62, .44), new THREE.MeshBasicMaterial({
    map: releaseTexture, side: THREE.DoubleSide, toneMapped: false,
  }), [x + 1.42, 1.35, frontZ - .205], { cast: false, receive: false, name: 'relay-exit-release' });
  addInteractable(release, {
    verb: () => remoteBunkerOpen ? 'Close with' : 'Open with', name: 'the inside door control',
    anchor: V(x + 1.42, 0, frontZ - .65), range: 1.8, action: toggleDoor,
  });

  // Detailed remains stay against the side walls, leaving the central route to the clue and exit clear.
  buildSkeletonRemains(x - 2.65, z - 1.1, .25, .96, 0);
  buildSkeletonRemains(x + 2.65, z - .75, -1.05, .9, 1);
  buildSkeletonRemains(x - 2.35, z + 2.0, 2.3, .76, 2);
  const ceilingLight = new THREE.PointLight(0x8fffc0, 3.8, 9, 1.8); ceilingLight.position.set(x, 2.85, z); S.scene.add(ceilingLight);
  const lamp = omesh(new THREE.BoxGeometry(1.7, .06, .18), new THREE.MeshBasicMaterial({ color: 0x8fffc0, fog: true }),
    [x, 3.18, z], { cast: false, receive: false });

  S.remoteBunker = {
    apply: applyDoorState,
    get state() { return { unlocked: remoteBunkerUnlocked, open: remoteBunkerOpen }; },
  };
}

function buildSkeletonRemains(x, z, yaw, scale = 1, pose = 0) {
  const bones = std({ color: pose === 1 ? 0xa9a58f : 0xbab39a, roughness: .94 });
  const darkBone = std({ color: 0x4c4a40, roughness: 1 });
  const remains = new THREE.Group(); remains.position.set(x, .08, z); remains.rotation.y = yaw; remains.scale.setScalar(scale); S.scene.add(remains);
  const boneSpecs = [];
  const bone = (length, radius, px, pz, rotation = 0) => boneSpecs.push({ length, radius, px, pz, rotation });

  // Skull, jaw, sockets, nasal cavity and individual teeth remain readable under a flashlight.
  const skull = mesh(new THREE.SphereGeometry(.24, 12, 9), bones, [0, .18, .96], { parent: remains, cast: false }); skull.scale.set(1, .88, .92);
  const jaw = mesh(new THREE.BoxGeometry(.31, .09, .2), bones, [0, .075, 1.01], { parent: remains, cast: false }); jaw.rotation.y = pose === 2 ? .13 : -.04;
  const eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(.034, 6, 5), darkBone, 2), eyeDummy = new THREE.Object3D();
  [-.082, .082].forEach((eyeX, index) => { eyeDummy.position.set(eyeX, .2, 1.18); eyeDummy.scale.set(1.12, 1, .32); eyeDummy.updateMatrix(); eyes.setMatrixAt(index, eyeDummy.matrix); });
  eyes.instanceMatrix.needsUpdate = true; eyes.castShadow = false; remains.add(eyes);
  const nose = mesh(new THREE.ConeGeometry(.035, .07, 3), darkBone, [0, .145, 1.185], { parent: remains, cast: false }); nose.rotation.x = Math.PI / 2;
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .035, .025), bones, 6), toothDummy = new THREE.Object3D();
  for (let i = 0; i < 6; i++) { toothDummy.position.set(-.09 + i * .036, .105, 1.117); toothDummy.updateMatrix(); teeth.setMatrixAt(i, toothDummy.matrix); }
  teeth.instanceMatrix.needsUpdate = true; teeth.castShadow = false; remains.add(teeth);

  // Instanced ribs and vertebrae add anatomical structure without multiplying draw calls.
  const ribs = new THREE.InstancedMesh(new THREE.TorusGeometry(.23, .018, 5, 14), bones, 5), ribDummy = new THREE.Object3D();
  for (let i = 0; i < 5; i++) {
    ribDummy.position.set(0, .105, .58 - i * .125); ribDummy.rotation.set(Math.PI / 2, 0, 0);
    ribDummy.scale.set(1.22 - i * .075, .72, 1); ribDummy.updateMatrix(); ribs.setMatrixAt(i, ribDummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true; ribs.castShadow = false; remains.add(ribs);
  const joints = [
    [0, .7], [0, .57], [0, .44], [0, .31], [0, .18], [0, .05], [0, -.08],
    [-.35, .6], [.35, .6], [-.66, .22], [.66, .22], [-.88, -.14], [.88, -.14],
    [-.18, -.34], [.18, -.34], [-.24, -1.02], [.24, -1.02], [-.28, -1.72], [.28, -1.72],
  ];
  const jointBatch = new THREE.InstancedMesh(new THREE.SphereGeometry(.052, 7, 5), bones, joints.length), jointDummy = new THREE.Object3D();
  joints.forEach(([jx, jz], index) => { jointDummy.position.set(jx, .08, jz); jointDummy.scale.setScalar(index < 7 ? .65 : 1); jointDummy.updateMatrix(); jointBatch.setMatrixAt(index, jointDummy.matrix); });
  jointBatch.instanceMatrix.needsUpdate = true; jointBatch.castShadow = false; remains.add(jointBatch);
  const pelvis = mesh(new THREE.TorusGeometry(.2, .045, 6, 12), bones, [0, .09, -.28], { parent: remains, cast: false });
  pelvis.rotation.x = Math.PI / 2; pelvis.scale.set(1.35, .75, 1);

  // Clavicles, arms, legs, fingers and feet use one shared instanced bone mesh.
  bone(.72, .035, 0, .62, 0); bone(.78, .036, 0, .28, Math.PI / 2);
  const armBend = pose === 1 ? .22 : pose === 2 ? -.18 : 0;
  bone(.72, .045, -.5, .42, -2.18 + armBend); bone(.66, .038, -.77, .04, -1.02 - armBend);
  bone(.72, .045, .5, .42, -.96 - armBend); bone(.66, .038, .77, .04, -2.12 + armBend);
  bone(.78, .06, -.2, -.68, -1.64 + armBend * .35); bone(.76, .047, -.27, -1.38, -1.48 - armBend * .2);
  bone(.78, .06, .2, -.68, -1.5 - armBend * .35); bone(.76, .047, .27, -1.38, -1.66 + armBend * .2);
  for (const side of [-1, 1]) {
    const wristX = side * .9;
    for (let finger = -1; finger <= 1; finger++) bone(.2 + Math.abs(finger) * .025, .012, wristX + finger * .025, -.22, -1.5 + side * .32 + finger * .1);
    for (let toe = -1; toe <= 1; toe++) bone(.24 - Math.abs(toe) * .025, .018, side * (.3 + toe * .025), -1.82, -.12 + toe * .12);
  }
  const boneBatch = new THREE.InstancedMesh(new THREE.CylinderGeometry(.82, 1, 1, 7), bones, boneSpecs.length);
  const boneDummy = new THREE.Object3D(), up = V(0, 1, 0), direction = V();
  boneSpecs.forEach((spec, index) => {
    direction.set(Math.cos(spec.rotation), 0, Math.sin(spec.rotation));
    boneDummy.position.set(spec.px, .06, spec.pz); boneDummy.quaternion.setFromUnitVectors(up, direction);
    boneDummy.scale.set(spec.radius, spec.length, spec.radius); boneDummy.updateMatrix(); boneBatch.setMatrixAt(index, boneDummy.matrix);
  });
  boneBatch.instanceMatrix.needsUpdate = true; boneBatch.castShadow = false; remains.add(boneBatch);
}

function buildDistantDistrict(omesh, outdoor, concrete, rust) {
  const roadZ = 34.5, roadMat = std({ color: 0x171b1a, roughness: 1 });
  const road = omesh(new THREE.PlaneGeometry(88, 8.5), roadMat, [50, -.012, roadZ], { cast: false }); road.rotation.x = -Math.PI / 2;
  for (const z of [roadZ - 4.35, roadZ + 4.35]) omesh(new THREE.BoxGeometry(88, .16, .36), concrete, [50, .08, z]);
  const laneMat = std({ color: 0x8c805d, roughness: 1 });
  for (let x = 9; x < 94; x += 6) omesh(new THREE.BoxGeometry(2.8, .025, .13), laneMat, [x, .018, roadZ]);
  const crossRoad = omesh(new THREE.PlaneGeometry(8.5, 34), roadMat, [77, -.01, 51], { cast: false }); crossRoad.rotation.x = -Math.PI / 2;
  for (let z = 40; z < 66; z += 6) omesh(new THREE.BoxGeometry(.13, .025, 2.8), laneMat, [77, .018, z]);

  const buildings = [
    { x: 27, z: 41, w: 7.5, d: 5.2, h: 10.5, c: 0x252b2e },
    { x: 39, z: 40, w: 8.5, d: 6.2, h: 15.5, c: 0x20272a },
    { x: 52, z: 40.5, w: 10, d: 6, h: 20, c: 0x1b2327 },
    { x: 65, z: 40, w: 8.5, d: 6.5, h: 16, c: 0x22272b },
    { x: 69, z: 27.5, w: 5.5, d: 6, h: 12, c: 0x272b2c },
    { x: 17, z: 24.5, w: 7, d: 6.2, h: 9.5, c: 0x293034 },
    { x: 34, z: 24, w: 8.5, d: 6.5, h: 13, c: 0x222a2d },
    { x: 51, z: 23.5, w: 9, d: 6.5, h: 11, c: 0x252c2e },
    { x: 18, z: 50, w: 8, d: 7, h: 17, c: 0x20272b },
    { x: 35, z: 51, w: 10, d: 7.5, h: 22, c: 0x1b2226 },
    { x: 56, z: 51, w: 11, d: 7, h: 18, c: 0x20262a },
    { x: 86, z: 49, w: 7, d: 8, h: 14, c: 0x242a2d },
  ];
  const visibleBuildings = S.quality.lowPower ? buildings.slice(0, 8) : buildings;
  const windows = [];
  for (const building of visibleBuildings) {
    const mat = std({ color: building.c, roughness: .95 });
    omesh(new THREE.BoxGeometry(building.w, building.h, building.d), mat, [building.x, building.h / 2, building.z]);
    addCollider(building.x, building.z, building.w, building.d);
    const rows = Math.max(2, Math.floor(building.h / 2.1));
    for (let row = 0; row < rows; row++) for (let col = -1; col <= 1; col++) {
      if ((row + col + Math.round(building.x)) % 4 === 0) continue;
      windows.push([building.x + col * building.w * .22, 1.3 + row * 1.85, building.z - building.d / 2 - .012]);
    }
  }
  const windowBatch = new THREE.InstancedMesh(new THREE.PlaneGeometry(.65, .42),
    new THREE.MeshBasicMaterial({ color: 0x8a8565, transparent: true, opacity: .35, fog: true }), windows.length);
  const windowDummy = new THREE.Object3D();
  windows.forEach((position, index) => { windowDummy.position.set(...position); windowDummy.updateMatrix(); windowBatch.setMatrixAt(index, windowDummy.matrix); });
  windowBatch.instanceMatrix.needsUpdate = true; windowBatch.computeBoundingSphere(); windowBatch.userData.outdoor = true; S.scene.add(windowBatch);

  const wheelMat = std({ color: 0x090b0b, roughness: 1 });
  const cityCar = (x, z, yaw, color) => {
    const car = new THREE.Group(); car.position.set(x, 0, z); car.rotation.y = yaw; S.scene.add(car);
    const paint = std({ color, metalness: .18, roughness: .78 });
    mesh(new THREE.BoxGeometry(1.9, .5, 4), paint, [0, .55, 0], { parent: car, cast: false });
    mesh(new THREE.BoxGeometry(1.62, .62, 1.75), paint, [0, 1.05, -.12], { parent: car, cast: false });
    for (const side of [-1, 1]) for (const axle of [-1.25, 1.25]) {
      const wheel = mesh(new THREE.CylinderGeometry(.32, .32, .18, 8), wheelMat, [side * .98, .34, axle], { parent: car, cast: false });
      wheel.rotation.z = Math.PI / 2;
    }
    outdoor(car);
    addRotCollider(x, z, 2.1, 4.2, yaw);
  };
  const cars = [
    [16, 32.4, Math.PI / 2, 0x475b58], [30, 36.5, Math.PI / 2, 0x6b4037],
    [49, 32.3, Math.PI / 2, 0x3e4d62], [63, 36.6, Math.PI / 2, 0x655d42],
    [84, 32.5, Math.PI / 2, 0x4e3d48], [74.8, 47, 0, 0x3f5450],
    [79.2, 58, 0, 0x62463b], [74.8, 64, 0, 0x394554],
  ];
  cars.slice(0, S.quality.lowPower ? 5 : cars.length).forEach(args => cityCar(...args));

  for (let x = 12; x <= 93; x += 9) {
    omesh(new THREE.CylinderGeometry(.045, .065, 3.8, 7), rust, [x, 1.9, roadZ - 3.55]);
    omesh(new THREE.BoxGeometry(.3, .2, .22), new THREE.MeshBasicMaterial({ color: 0x776d53, fog: true }), [x, 3.72, roadZ - 3.55], { cast: false });
    addCollider(x, roadZ - 3.55, .3, .3);
  }
}

function buildMountainBarrier() {
  const material = std({ color: 0x151c1a, roughness: 1 });
  const ridgeMaterial = std({ color: 0x202724, roughness: 1 });
  const buildRing = (count, radius, minBase, maxBase, minHeight, maxHeight, mat, phase = 0) => {
    const geometry = new THREE.ConeGeometry(1, 1, 7);
    const batch = new THREE.InstancedMesh(geometry, mat, count), dummy = new THREE.Object3D();
    batch.userData.outdoor = true; batch.receiveShadow = true;
    for (let i = 0; i < count; i++) {
      const angle = phase + i / count * Math.PI * 2 + rnd(-.035, .035);
      const base = rnd(minBase, maxBase), height = rnd(minHeight, maxHeight), r = radius + rnd(-2.2, 2.2);
      const x = SURFACE_AREA.centerX + Math.cos(angle) * r, z = SURFACE_AREA.centerZ + Math.sin(angle) * r;
      dummy.position.set(x, height / 2 - .15, z); dummy.rotation.set(0, rnd(0, Math.PI * 2), 0); dummy.scale.set(base, height, base); dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
      addCollider(x, z, base * 1.25, base * 1.25);
    }
    batch.instanceMatrix.needsUpdate = true; batch.computeBoundingSphere(); S.scene.add(batch); S.camBlockers.push(batch);
  };
  buildRing(S.quality.lowPower ? 38 : 52, SURFACE_AREA.radius + 3, 8.5, 12.5, 22, 36, material);
  buildRing(S.quality.lowPower ? 28 : 38, SURFACE_AREA.radius + 14, 12, 17, 30, 48, ridgeMaterial, Math.PI / 38);
}

function bunkerFloorTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#202827'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#53605c'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2;
    for (let y = 20; y < h; y += 28) { g.beginPath(); g.moveTo(8, y); g.lineTo(w - 8, y); g.stroke(); }
    for (let x = 18; x < w; x += 36) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, h - 8); g.stroke(); }
  }, [2, 3]);
}

function bunkerDoorTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#1b2524'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#53605c'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36);
    g.strokeStyle = '#0b1111'; g.lineWidth = 6; g.strokeRect(45, 45, w - 90, h - 90);
    g.fillStyle = '#93a39d'; g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.fillText('PVC // B-07', w / 2, 100);
    g.fillStyle = '#ffca43'; g.font = 'bold 20px monospace'; g.fillText('AUTHORIZED PERSONNEL', w / 2, 137);
    g.save(); g.beginPath(); g.rect(48, h - 116, w - 96, 55); g.clip();
    g.fillStyle = '#e6b72f'; g.fillRect(0, h - 116, w, 55); g.strokeStyle = '#151515'; g.lineWidth = 28;
    for (let x = -80; x < w + 80; x += 66) { g.beginPath(); g.moveTo(x, h - 55); g.lineTo(x + 75, h - 130); g.stroke(); }
    g.restore();
    for (const x of [72, w - 72]) for (const y of [72, h - 72]) { g.fillStyle = '#82908a'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  });
}

function buildKeypad(steel) {
  const panel = new THREE.Group(); panel.position.set(BX + 1.68, 1.42, ENTRANCE_Z - .15); S.scene.add(panel);
  mesh(new RoundedBoxGeometry(.48, .78, .13, 2, .025), steel, [0, 0, 0], { parent: panel });
  const faceTex = canvasTex(256, 384, g => {
    g.fillStyle = '#0a100e'; g.fillRect(0, 0, 256, 384); g.strokeStyle = '#52625c'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 368);
    g.fillStyle = '#5aff9c'; g.font = 'bold 24px monospace'; g.fillText('ACCESS', 72, 53);
    g.fillStyle = '#183328'; g.fillRect(28, 78, 200, 54); g.fillStyle = '#8dffb8'; g.font = 'bold 34px monospace'; g.fillText('••••', 74, 117);
    g.font = 'bold 42px monospace'; g.textAlign = 'center';
    for (let i = 0; i < 12; i++) { const x = 62 + i % 3 * 66, y = 185 + Math.floor(i / 3) * 56; g.fillStyle = '#1b2925'; g.fillRect(x - 23, y - 33, 46, 42); g.fillStyle = '#d7e5df'; g.fillText(i < 9 ? String(i + 1) : i === 10 ? '0' : '·', x, y); }
  });
  const face = mesh(new THREE.PlaneGeometry(.4, .68), new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false, side: THREE.DoubleSide }), [0, 0, -.071], { parent: panel, cast: false });
  face.rotation.y = Math.PI;
  const led = mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff334f }), [.16, .32, -.085], { parent: panel, cast: false });
  addInteractable([panel, face], {
    verb: () => bunkerDoorUnlocked ? (bunkerDoorOpen ? 'Close with' : 'Open with') : 'Enter code on',
    name: 'the bunker keypad', anchor: V(BX + 1.68, 0, ENTRANCE_Z - .5), range: 1.7,
    action: () => bunkerDoorUnlocked ? toggleBunkerDoor() : openKeypad(),
  });
  S.bunkerLed = led;
}

function buildVaultExitPanel(steel) {
  const texture = canvasTex(320, 220, (g, w, h) => {
    g.fillStyle = '#101816'; g.fillRect(0, 0, w, h); g.strokeStyle = '#66736f'; g.lineWidth = 9; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = '#65ffa5'; g.textAlign = 'center'; g.font = 'bold 27px monospace'; g.fillText('DOOR CONTROL', w / 2, 55);
    g.fillStyle = '#183d2e'; g.fillRect(58, 84, 204, 80); g.fillStyle = '#b5ffcd'; g.font = 'bold 23px monospace'; g.fillText('OPEN / CLOSE', w / 2, 133);
  });
  const backing = mesh(new RoundedBoxGeometry(.72, .5, .1, 2, .02), steel, [BX - 1.72, 1.35, ENTRANCE_Z + .22]);
  const face = mesh(new THREE.PlaneGeometry(.62, .42), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }),
    [BX - 1.72, 1.35, ENTRANCE_Z + .166], { cast: false, receive: false, name: 'vault-inside-release' });
  addInteractable([backing, face], {
    verb: () => bunkerDoorOpen ? 'Close with' : 'Open with', name: 'the inside door control',
    anchor: V(BX - 1.72, 0, ENTRANCE_Z + .65), range: 1.8, action: toggleBunkerDoor,
  });
}

function buildRelayBriefing(steel, darkSteel) {
  const z = ENTRANCE_Z + BD - .7;
  mesh(new THREE.BoxGeometry(3.5, .12, 1.1), steel, [BX, .84, z]);
  for (const x of [BX - 1.55, BX + 1.55]) mesh(new THREE.BoxGeometry(.12, .84, .9), darkSteel, [x, .42, z]);
  mesh(new THREE.BoxGeometry(.8, .95, .75), darkSteel, [BX + 1.25, 1.35, z + .05]);
  mesh(new RoundedBoxGeometry(1.7, 1.05, .09, 2, .025), darkSteel, [BX, 1.65, z - .05]);
  const briefingTexture = canvasTex(768, 432, (g, w, h) => {
    g.fillStyle = '#020907'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(64,255,146,.12)'; g.lineWidth = 1;
    for (let y = 0; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#48ff98'; g.font = 'bold 28px monospace'; g.fillText('RELAY SHELTER 06', 28, 52);
    g.fillStyle = '#6fbc91'; g.font = '17px monospace';
    ['DOOR CONTROL MOVED ONSITE', '', '> LOCATE THREE FOREST CABINS', '> RECOVER THE CODE FRAGMENTS', '> ENTER THE SEQUENCE AT RELAY 06'].forEach((line, i) => g.fillText(line, 30, 105 + i * 52));
  });
  const screen = mesh(new THREE.PlaneGeometry(1.55, .87), new THREE.MeshBasicMaterial({
    map: briefingTexture, toneMapped: false, side: THREE.DoubleSide,
  }), [BX, 1.65, z - .105], { cast: false, receive: false, name: 'relay-briefing-screen' });
  screen.rotation.y = Math.PI;
  const keyboard = mesh(new THREE.BoxGeometry(1.25, .05, .42), darkSteel, [BX, .94, z - .28]); keyboard.rotation.x = -.08;
  addCollider(BX, z, 3.6, 1.15);
  addInteractable([screen, keyboard], {
    verb: 'Read', name: 'the relay briefing', anchor: V(BX, 0, z - .6), range: 1.8,
    action: () => { sfx.click(); toast('Relay 06 uses an onsite keypad. Find the three cabin code fragments.', 4800); },
  });
}

function wireBunkerUI() {
  const keypad = $('keypadOverlay'), display = $('keypadDisplay');
  const paint = () => { display.textContent = keypadCode.padEnd(4, '•'); };
  keypad.querySelectorAll('[data-digit]').forEach(button => button.onclick = () => pushDigit(button.dataset.digit));
  $('keypadClear').onclick = () => { keypadCode = ''; keypad.classList.remove('denied', 'granted'); paint(); sfx.click(); };
  $('keypadClose').onclick = closeKeypad;
  function pushDigit(digit) {
    if (keypadCode.length >= 4) return; keypadCode += digit; paint(); sfx.key();
    if (keypadCode.length !== 4) return;
    if (keypadCode === '0070') {
      keypad.classList.add('granted'); S.bunkerLed?.material.color.setHex(0x46ff92); sfx.access(true);
      S.multiplayer?.setBunkerDoor({ code: keypadCode }); setTimeout(closeKeypad, 650);
    } else {
      keypad.classList.add('denied'); sfx.access(false);
      setTimeout(() => { keypadCode = ''; keypad.classList.remove('denied'); paint(); }, 700);
    }
  }
  addEventListener('keydown', event => {
    if (S.mode === 'keypad') {
      if (/^\d$/.test(event.key)) pushDigit(event.key);
      else if (event.key === 'Backspace') { keypadCode = keypadCode.slice(0, -1); paint(); }
      else if (event.key === 'Escape') closeKeypad();
    } else if (S.mode === 'terminal') {
      if (/^\d$/.test(event.key)) pushTerminalDigit(event.key);
      else if (event.key === 'Backspace') { terminalCode = terminalCode.slice(0, -1); paintTerminal(); }
      else if (event.key === 'Escape') closeTerminal();
    }
  });

  $('terminalExit').onclick = closeTerminal;
  $('terminalClear').onclick = () => { terminalCode = ''; $('terminalOverlay').classList.remove('denied'); $('terminalState').textContent = 'ENTER SIX-DIGIT PASSCODE'; paintTerminal(); sfx.click(); };
  const terminalOverlay = $('terminalOverlay'), terminalDisplay = $('terminalDisplay');
  const paintTerminal = () => { terminalDisplay.textContent = '●'.repeat(terminalCode.length).padEnd(6, '○'); };
  terminalOverlay.querySelectorAll('[data-terminal-digit]').forEach(button => button.onclick = () => pushTerminalDigit(button.dataset.terminalDigit));
  function pushTerminalDigit(digit) {
    if (terminalCode.length >= 6) return;
    terminalCode += digit; paintTerminal(); sfx.key();
    if (terminalCode.length !== 6) return;
    if (terminalCode === REMOTE_BUNKER_CODE) {
      terminalOverlay.classList.add('granted'); $('terminalState').textContent = 'ACCESS GRANTED // OPENING RELAY 06'; sfx.access(true);
      S.multiplayer?.setRemoteBunker({ code: terminalCode });
      setTimeout(closeTerminal, 900); return;
    }
    terminalOverlay.classList.add('denied'); $('terminalState').textContent = 'ACCESS DENIED // INVALID PASSCODE'; sfx.access(false);
    setTimeout(() => { terminalCode = ''; terminalOverlay.classList.remove('denied'); $('terminalState').textContent = 'ENTER SIX-DIGIT PASSCODE'; paintTerminal(); }, 1200);
  }
}

function openKeypad() {
  if (S.player.state === 'sit') S.player.stand();
  keypadCode = ''; S.mode = 'keypad'; $('keypadOverlay').classList.add('open'); $('keypadDisplay').textContent = '••••';
}
function closeKeypad() { $('keypadOverlay').classList.remove('open', 'denied', 'granted'); if (S.mode === 'keypad') S.mode = 'walk'; }
function openTerminal() {
  if (S.player.state === 'sit') S.player.stand();
  terminalCode = ''; S.mode = 'terminal'; $('terminalOverlay').classList.remove('denied', 'granted');
  $('terminalOverlay').classList.add('open'); $('terminalDisplay').textContent = '○○○○○○'; $('terminalState').textContent = 'ENTER SIX-DIGIT PASSCODE';
}
function closeTerminal() { $('terminalOverlay').classList.remove('open', 'denied', 'granted'); if (S.mode === 'terminal') S.mode = 'walk'; }

function toggleBunkerDoor() {
  if (!bunkerDoorUnlocked) return openKeypad();
  S.multiplayer?.setBunkerDoor({ open: !bunkerDoorOpen });
}

function openDoor() {
  applyBunkerDoorState({ unlocked: true, open: true });
}

function applyBunkerDoorState(state) {
  const nextUnlocked = !!state?.unlocked, nextOpen = nextUnlocked && !!state?.open;
  const changed = nextOpen !== bunkerDoorOpen;
  bunkerDoorUnlocked = nextUnlocked;
  S.bunkerLed?.material.color.setHex(nextUnlocked ? 0x46ff92 : 0xff334f);
  if (!door || (nextOpen === bunkerDoorOpen && Math.abs(door.position.x - (nextOpen ? BX - 2.62 : BX)) < .02)) return;
  bunkerDoorOpen = nextOpen;
  const run = ++doorRun, start = door.position.x, target = nextOpen ? BX - 2.62 : BX;
  if (changed) sfx.bunkerDoor(nextOpen);
  if (nextOpen) Object.assign(doorCollider, { minX: 9999, maxX: 10000, minZ: 9999, maxZ: 10000 });
  animate(nextOpen ? .48 : .5, k => {
    if (run !== doorRun) return;
    const eased = nextOpen ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k);
    door.position.x = start + (target - start) * eased;
  }, () => {
    if (run !== doorRun || nextOpen) return;
    const player = S.player?.pos;
    if (player && Math.abs(player.x - BX) < 1.35 && Math.abs(player.z - ENTRANCE_Z) < .5)
      player.z = player.z >= ENTRANCE_Z ? ENTRANCE_Z + .55 : ENTRANCE_Z - .55;
    Object.assign(doorCollider, {
      minX: BX - 1.24, maxX: BX + 1.24, minZ: ENTRANCE_Z - .19, maxZ: ENTRANCE_Z + .15,
    });
  });
}
