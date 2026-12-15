import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { S } from './core.js';
import { audioFX } from './audio.js';
import { $, V } from './util.js';

const HOME = { minX: -13.5, maxX: 13.5, minZ: -13.5, maxZ: 13.5 };
const CABINS = [
  { minX: -26.6, maxX: -19.4, minZ: -36.9, maxZ: -31.1 },
  { minX: 34.6, maxX: 41.4, minZ: -50.75, maxZ: -45.25 },
  { minX: -35.25, maxX: -28.75, minZ: 32.3, maxZ: 37.7 },
  { minX: 83, maxX: 93, minZ: -30, maxZ: -22 },
];
const inside = (bounds, x, z) => x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;
const insideCabin = (x, z) => CABINS.some(cabin => inside(cabin, x, z));

function createVultoModel() {
  const root = new THREE.Group(); root.name = 'VultoNPC';
  const actions = new Map();
  let mixer = null, currentAction = null, currentName = '';
  let detectTime = 0, reachTime = 0, wasHunting = false;

  function play(name, fade = .12) {
    const next = actions.get(name);
    if (!next || currentName === name) return;
    const previous = currentAction;
    currentName = name; currentAction = next;
    previous?.fadeOut(fade);
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
    if (previous) next.fadeIn(fade);
    next.play();
  }

  new GLTFLoader().load('./assets/Vulto.glb', gltf => {
    const model = gltf.scene;
    model.name = 'VultoModel';
    model.scale.setScalar(.86);
    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      object.frustumCulled = true;
    });
    root.add(model);
    mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) actions.set(clip.name, mixer.clipAction(clip));
    for (const name of ['Detect', 'Reach']) {
      const action = actions.get(name);
      if (!action) continue;
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    play('Idle', 0);
    root.userData.loaded = true;
  }, undefined, error => {
    root.userData.loadError = error;
    console.error('Could not load Vulto.glb', error);
  });

  function update(dt, state) {
    if (!mixer) return;
    const hunting = !!state.hunting;
    if (hunting && !wasHunting && reachTime <= 0) {
      detectTime = actions.get('Detect')?.getClip().duration || 1.5;
    } else if (!hunting) {
      detectTime = 0;
    }

    let animation;
    if (reachTime > 0) animation = 'Reach';
    else if (hunting && detectTime > 0) animation = 'Detect';
    else if (hunting) animation = 'Run';
    else animation = state.moving ? 'Walk' : 'Idle';
    play(animation);
    mixer.update(dt);

    reachTime = Math.max(0, reachTime - dt);
    detectTime = Math.max(0, detectTime - dt);
    wasHunting = hunting;
  }

  function reach() {
    reachTime = actions.get('Reach')?.getClip().duration || 1;
    detectTime = 0;
    play('Reach');
  }

  return { root, update, reach, get animation() { return currentName; } };
}

export function initNPC() {
  const avatar = createVultoModel();
  avatar.root.visible = false; S.scene.add(avatar.root);
  const target = V(62, 0, -8);
  const state = { target, yaw: Math.PI, targetYaw: Math.PI, moving: false, mode: 'hidden', revision: -1, ready: false };
  const gameOver = $('gameOver'), respawn = $('respawnBtn');

  function apply(data = {}) {
    if (!Number.isFinite(data.x) || !Number.isFinite(data.z)) return;
    target.set(data.x, Number(data.y) || 0, data.z);
    state.targetYaw = Number(data.yaw) || 0;
    state.moving = !!data.moving; state.mode = data.state || 'stalking';
    state.aggression = Number(data.aggression) || 1; state.beamCount = Number(data.beamCount) || 0;
    const revision = Number(data.revision) || 0;
    if (!state.ready || revision !== state.revision) {
      avatar.root.position.copy(target); state.yaw = state.targetYaw;
    }
    state.ready = true; state.revision = revision;
    avatar.root.visible = !data.hidden;
  }

  function onGameOver(message) {
    avatar.reach();
    if (message.playerId !== S.netId) return;
    S.mode = 'gameover';
    returnToLodge();
    gameOver?.classList.add('open');
    requestAnimationFrame(() => respawn?.focus());
  }

  function onRoar() {
    const player = S.player;
    if (!player || !state.ready || !avatar.root.visible) return;
    const indoors = player.pos.y < -.45 || inside(HOME, player.pos.x, player.pos.z) || insideCabin(player.pos.x, player.pos.z);
    const distance = Math.hypot(player.pos.x - avatar.root.position.x, player.pos.z - avatar.root.position.z);
    audioFX.playSlenderRoar(distance, indoors);
  }

  function returnToLodge() {
    S.player?.stand?.();
    if (S.player) {
      S.player.pos.set(0, 0, 5); S.player.groundY = 0; S.player.vy = 0;
      S.player.walkTarget = null; S.player.onArrive = null; S.player.state = 'walk';
    }
    // Clear the server-side death timer and publish the safe lodge position now,
    // so other players never see the caught avatar standing beside Vulto.
    S.multiplayer?.respawnNPC();
  }

  respawn?.addEventListener('click', () => {
    gameOver?.classList.remove('open'); S.mode = 'walk';
  });

  S.onFrame((dt, t) => {
    if (state.ready) {
      avatar.root.position.lerp(target, 1 - Math.exp(-dt * 7));
      state.yaw += Math.atan2(Math.sin(state.targetYaw - state.yaw), Math.cos(state.targetYaw - state.yaw)) * (1 - Math.exp(-dt * 8));
      avatar.root.rotation.y = state.yaw;
      avatar.update(dt, { moving: state.moving, hunting: state.mode === 'hunting', t });
    }
    const player = S.player;
    const indoors = !player || player.pos.y < -.45 ||
      inside(HOME, player.pos.x, player.pos.z) || insideCabin(player.pos.x, player.pos.z);
    const distance = player ? Math.hypot(player.pos.x - avatar.root.position.x, player.pos.z - avatar.root.position.z) : 99;
    audioFX.updateSlenderFootsteps(distance, !indoors && avatar.root.visible && state.moving);
    audioFX.updateSlenderRoar(distance, indoors);
  });

  S.npc = { apply, onGameOver, onRoar, avatar, state };
  return S.npc;
}
