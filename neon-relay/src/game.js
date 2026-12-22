import * as T from 'three';
import { createEmitter, createPatrol, createPulse, createScene, stylePatrol } from './scene.js';

const eyeHeight = 1.65;
const bodyRadius = 0.32;
const range = 20;
const aim = new T.Vector3();
const movement = new T.Vector3();
const impact = new T.Vector3();
const origin = new T.Vector3();
const ray = new T.Ray();
const hitPoint = new T.Vector3();
const targetSize = new T.Vector3(2.16, 1.16, 0.98);

export async function loadLevel() {
  const url = `${import.meta.env.BASE_URL}sector-01.json`;
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`关卡配置无法加载（HTTP ${response.status}）。`);
  const level = await response.json();
  const { spawn, bounds, patrols, obstacles, objective, failure, health, magazine } = level ?? {};
  const positive = (n) => Number.isFinite(n) && n > 0;
  const inside = (x, z) => Number.isFinite(x) && Number.isFinite(z) &&
    x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;
  if (!bounds || ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ].every(Number.isFinite) ||
      !Array.isArray(spawn) || spawn.length !== 2 || !inside(...spawn) ||
      !positive(health) || !positive(magazine) || !Number.isInteger(magazine) ||
      objective?.type !== 'disableAllPatrols' || objective.count !== 3 ||
      failure?.type !== 'healthDepleted' || failure.threshold !== 0 ||
      !Array.isArray(patrols) || patrols.length !== objective.count ||
      !patrols.every((p) => p && positive(p.sweep) && inside(p.x - p.sweep, p.z) && inside(p.x + p.sweep, p.z)) ||
      !Array.isArray(obstacles) || !obstacles.every((o) => o && inside(o.x, o.z) &&
        [o.width, o.depth, o.height].every(positive))) {
    throw new Error('关卡配置无效。');
  }
  return level;
}

function obstruction(solids, max) {
  for (const solid of solids) {
    if (ray.intersectBox(solid, hitPoint)) max = Math.min(max, ray.origin.distanceTo(hitPoint));
  }
  return max;
}

export function createGame(viewport, level, onContextLost) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!context) throw new Error('无法启动 WebGL 2。请使用支持 WebGL 2 的桌面浏览器，并开启硬件加速。');
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = createScene(level);
  const camera = new T.PerspectiveCamera(67, 1, 0.06, 110);
  camera.rotation.order = 'YXZ';
  camera.position.set(level.spawn[0], eyeHeight, level.spawn[1]);
  scene.add(camera);
  const { emitter, coil } = createEmitter(camera);
  const pulse = createPulse(scene, 0x68fff4);
  const enemyPulse = createPulse(scene, 0xff478f);
  const solids = level.obstacles.map(({ x, z, width, depth, height }) => new T.Box3(
    new T.Vector3(x - width / 2, 0, z - depth / 2),
    new T.Vector3(x + width / 2, height, z + depth / 2),
  ));
  const patrols = level.patrols.map((spec, i) => ({
    ...spec, ...createPatrol(scene), index: i, armor: 2, cooldown: 2 + i * 0.57,
    flash: 0, box: new T.Box3(),
  }));
  const controls = new Set();
  const state = {
    health: level.health, maxHealth: level.health, ammo: level.magazine, magazine: level.magazine,
    down: 0, total: level.objective.count, reload: 0, hit: 0, hurt: 0, result: null,
  };
  let time = 0;
  let cooldown = 0;
  let trigger = false;

  function resize() {
    camera.aspect = viewport.clientWidth / viewport.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(viewport.clientWidth, viewport.clientHeight, false);
  }

  function patrolPosition(p) {
    const phase = time * (1.3 + p.index * 0.10) + p.index * 0.9;
    p.root.position.set(p.x + Math.sin(phase) * p.sweep, 1.62 + Math.cos(phase * 2) * 0.16, p.z);
    p.box.setFromCenterAndSize(p.root.position, targetSize);
  }

  function walkable(x, z) {
    const b = level.bounds;
    return x >= b.minX + bodyRadius && x <= b.maxX - bodyRadius &&
      z >= b.minZ + bodyRadius && z <= b.maxZ - bodyRadius &&
      !solids.some(({ min, max }) => x > min.x - bodyRadius && x < max.x + bodyRadius &&
        z > min.z - bodyRadius && z < max.z + bodyRadius);
  }

  function walk(dt) {
    const sideways = Number(controls.has('KeyD')) - Number(controls.has('KeyA'));
    const forward = Number(controls.has('KeyW')) - Number(controls.has('KeyS'));
    const yaw = camera.rotation.y;
    movement.set(sideways * Math.cos(yaw) - forward * Math.sin(yaw), 0,
      -sideways * Math.sin(yaw) - forward * Math.cos(yaw)).normalize().multiplyScalar(5.5 * dt);
    const p = camera.position;
    if (walkable(p.x + movement.x, p.z)) p.x += movement.x;
    if (walkable(p.x, p.z + movement.z)) p.z += movement.z;
    emitter.position.y = -0.30 + (movement.lengthSq() > 0 ? Math.sin(time * 16) * 0.013 : 0);
  }

  function reload() {
    if (state.ammo < level.magazine && state.reload === 0) state.reload = 0.85;
  }

  function fire() {
    if (state.reload > 0 || cooldown > 0 || state.result) return;
    if (state.ammo === 0) {
      reload();
      return;
    }
    state.ammo--;
    cooldown = 0.23;
    camera.getWorldDirection(aim);
    ray.set(camera.position, aim);
    let distance = obstruction(solids, range);
    let target;
    for (const patrol of patrols) {
      if (!patrol.armor || !ray.intersectBox(patrol.box, hitPoint)) continue;
      const d = ray.origin.distanceTo(hitPoint);
      if (d >= distance) continue;
      distance = d;
      target = patrol;
    }
    if (target) {
      target.armor--;
      target.flash = 0.16;
      state.hit = 0.16;
      if (target.armor === 0) {
        target.root.visible = false;
        if (++state.down === state.total) state.result = 'win';
      }
    }
    camera.localToWorld(origin.set(0.34, -0.27, -1.02));
    ray.at(distance, impact);
    pulse.fire(origin, impact);
    if (state.ammo === 0) reload();
  }

  function update(dt) {
    time += dt;
    cooldown = Math.max(0, cooldown - dt);
    state.hit = Math.max(0, state.hit - dt);
    state.hurt = Math.max(0, state.hurt - dt);
    if (state.reload > 0 && (state.reload = Math.max(0, state.reload - dt)) === 0) {
      state.ammo = state.magazine;
    }
    walk(dt);
    for (const p of patrols) if (p.armor) patrolPosition(p);
    if (trigger) fire();
    if (!state.result) {
      for (const p of patrols) {
        if (!p.armor) continue;
        aim.subVectors(camera.position, p.root.position);
        const distance = aim.length();
        ray.set(p.root.position, aim.normalize());
        const seesPlayer = distance < 13.5 && obstruction(solids, distance) === distance;
        p.cooldown = seesPlayer ? p.cooldown - dt : Math.max(0.65, p.cooldown);
        if (p.cooldown <= 0) {
          p.cooldown = 2.15;
          enemyPulse.fire(p.root.position, camera.position);
          state.hurt = 0.32;
          state.health = Math.max(level.failure.threshold, state.health - 17);
          if (state.health === level.failure.threshold) {
            state.result = 'dead';
            break;
          }
        }
        stylePatrol(p, (p.flash = Math.max(0, p.flash - dt)) > 0, seesPlayer && p.cooldown < 0.6);
      }
    }
    pulse.update(dt);
    enemyPulse.update(dt);
    coil.visible = state.reload === 0 || Math.sin(time * 36) > 0;
    emitter.position.z = -0.62 + Math.max(0, cooldown - 0.12) * 0.45;
  }

  // Keep the initial pulse geometry hidden until the first shot.
  pulse.update(0);
  enemyPulse.update(0);
  patrols.forEach(patrolPosition);
  canvas.addEventListener('webglcontextlost', onContextLost);
  viewport.append(canvas);
  const render = () => renderer.render(scene, camera);
  const game = {
    state, canvas, render, resize, controls,
    look(dx, dy) {
      camera.rotation.y -= dx * 0.0023;
      camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - dy * 0.0023, -1.45, 1.45);
    },
    setTrigger(held) {
      trigger = held;
      if (held) fire();
    },
    clearInput() {
      controls.clear();
      trigger = false;
    },
    reload, update,
    dispose() {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.remove();
      pulse.dispose();
      enemyPulse.dispose();
      for (const child of scene.children) if (child.isInstancedMesh) child.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  try {
    resize();
    renderer.compile(scene, camera);
    render();
  } catch (error) {
    game.dispose();
    throw error;
  }
  return game;
}
