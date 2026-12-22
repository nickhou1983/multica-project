import * as T from 'three';

const metal = new T.MeshStandardMaterial({ color: 0x263244, metalness: 0.55, roughness: 0.6 });
const dark = new T.MeshStandardMaterial({ color: 0x151a25, roughness: 0.75 });
const concrete = new T.MeshStandardMaterial({ color: 0x3b4054, roughness: 0.94 });
const cyan = new T.MeshBasicMaterial({ color: 0x52ffe3 });
const pink = new T.MeshBasicMaterial({ color: 0xff438e });
const amber = new T.MeshBasicMaterial({ color: 0xffad48 });
const dimPink = new T.MeshBasicMaterial({ color: 0x951d65 });
const dimCyan = new T.MeshBasicMaterial({ color: 0x196779 });
const stripes = new T.MeshStandardMaterial({ color: 0x716245, roughness: 0.9 });
const unitBox = new T.BoxGeometry();
const engine = new T.CylinderGeometry(0.24, 0.33, 0.22, 8);

function box(parent, material, x, y, z, w, h, d) {
  const mesh = new T.Mesh(unitBox, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}

function light(parent, color, intensity, distance, x, y, z) {
  const lamp = new T.PointLight(color, intensity, distance);
  lamp.position.set(x, y, z);
  parent.add(lamp);
}

function barricade(scene, { x, z, width, height, depth }) {
  box(scene, metal, x, height / 2, z, width, height, depth);
  for (const n of [-0.36, 0.36]) {
    box(scene, concrete, x + width * n, height / 2, z, 0.18, height + 0.05, depth + 0.08);
  }
  box(scene, amber, x, height - 0.28, z + depth / 2 + 0.02, width * 0.55, 0.065, 0.03);
  box(scene, dark, x, height / 2, z + depth / 2 + 0.025, width * 0.5, height * 0.36, 0.04);
}

export function createScene(level) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x17142c);
  scene.fog = new T.FogExp2(0x17142c, 0.022);
  scene.add(new T.HemisphereLight(0xb7d4ff, 0x372345, 2.15));
  const moonlight = new T.DirectionalLight(0x8dbaff, 1.8);
  moonlight.position.set(-5, 16, -12);
  scene.add(moonlight);
  box(scene, dark, 0, -0.29, -11, 19, 0.55, 48);
  box(scene, metal, 0, -0.035, -10, 5, 0.06, 47);
  for (let z = 12; z > -33; z -= 2) {
    for (const x of [-2.5, 2.5]) box(scene, stripes, x, 0.002, z, 0.07, 0.014, 0.8);
  }
  for (const side of [-1, 1]) {
    box(scene, concrete, side * 8.6, 1.8, -9.5, 1.2, 3.6, 46);
    box(scene, side < 0 ? cyan : pink, side * 7.98, 0.29, -9.5, 0.06, 0.06, 44);
    for (let i = 0; i < 9; i++) {
      const z = 13 - i * 5.7;
      const x = side * (11.4 + (i % 3) * 0.7);
      const h = 8 + ((i * 13 + side + 1) % 17);
      box(scene, i % 2 ? metal : dark, x, h / 2, z, 5.8, h, 5.45);
      box(scene, concrete, x - side * 2.95, 4.2, z, 0.15, 0.28, 5.6);
      for (let row = 1; row < h - 1; row += 1.7) {
        for (let col = -2; col <= 2; col++) {
          if ((Math.round(row * 10) + col + i) % 4 === 0) continue;
          box(scene, side < 0 ? dimCyan : dimPink, x - side * 2.96, row, z + col * 0.82, 0.06, 0.22, 0.48);
        }
      }
      if (i % 2 === 0) {
        box(scene, metal, side * 7.85, 2.1, z, 0.22, 4.3, 0.24);
        box(scene, side < 0 ? cyan : pink, side * 7.35, 3.9, z, 1.2, 0.12, 0.24);
      }
    }
  }
  for (const z of [-8, -20, -32]) {
    for (const x of [-6.9, 6.9]) box(scene, metal, x, 2.6, z, 0.55, 5.2, 0.65);
    box(scene, metal, 0, 5.1, z, 14.4, 0.75, 0.9);
    box(scene, z === -32 ? amber : cyan, 0, 4.84, z + 0.48, 5, 0.1, 0.055);
    for (let x = -6; x <= 6; x += 2) box(scene, dark, x, 5.22, z + 0.47, 0.52, 0.36, 0.07);
  }
  box(scene, concrete, 0, 4.9, -33.2, 17.5, 9.8, 1.2);
  box(scene, metal, 0, 2.3, -32.55, 5.5, 4.6, 0.14);
  box(scene, concrete, 0, 1.8, 13.6, 17.5, 3.6, 1.2);
  level.obstacles.forEach((obstacle) => barricade(scene, obstacle));
  const batches = new Map();
  for (const child of scene.children) {
    if (!child.isMesh) continue;
    if (!batches.has(child.material)) batches.set(child.material, []);
    batches.get(child.material).push(child);
  }
  for (const [material, meshes] of batches) {
    const instances = new T.InstancedMesh(unitBox, material, meshes.length);
    meshes.forEach((mesh, i) => {
      mesh.updateMatrix();
      instances.setMatrixAt(i, mesh.matrix);
    });
    scene.remove(...meshes);
    scene.add(instances);
  }
  return scene;
}

export function createPatrol(scene) {
  const root = new T.Group();
  const housing = box(root, metal, 0, 0, 0, 1.45, 0.85, 0.77);
  box(root, dark, 0, 0.13, 0.41, 1.17, 0.38, 0.12);
  const eye = box(root, pink, 0, 0.13, 0.49, 0.65, 0.12, 0.055);
  box(root, metal, 0, 0.47, 0, 0.88, 0.16, 0.65);
  for (const x of [-0.92, 0.92]) {
    const pod = new T.Mesh(engine, concrete);
    pod.position.set(x, -0.29, 0);
    root.add(pod);
    box(root, amber, x, -0.43, 0, 0.3, 0.07, 0.3);
  }
  scene.add(root);
  return { root, housing, eye };
}

export function stylePatrol(patrol, flash, charge) {
  patrol.housing.material = flash ? cyan : metal;
  patrol.eye.material = charge ? amber : pink;
}

export function createEmitter(camera) {
  const emitter = new T.Group();
  emitter.position.set(0.34, -0.30, -0.62);
  light(camera, 0x13d7ff, 32, 13, -3.2, 1.8, -4.5);
  light(camera, 0xf026ad, 32, 13, 3.2, 1.8, -4.5);
  box(emitter, dark, 0, 0, 0, 0.23, 0.23, 0.56);
  box(emitter, metal, 0, 0.06, -0.18, 0.19, 0.145, 0.44);
  const coil = box(emitter, cyan, 0, 0.137, -0.16, 0.085, 0.034, 0.30);
  box(emitter, cyan, 0, 0.02, -0.41, 0.075, 0.085, 0.027);
  camera.add(emitter);
  return { emitter, coil };
}

export function createPulse(scene, color) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(6), 3);
  geometry.setAttribute('position', positions);
  const material = new T.LineBasicMaterial({ color, transparent: true });
  const line = new T.Line(geometry, material);
  line.frustumCulled = false;
  scene.add(line);
  let time = 0;
  return {
    fire(from, to) {
      positions.setXYZ(0, from.x, from.y, from.z);
      positions.setXYZ(1, to.x, to.y, to.z);
      positions.needsUpdate = true;
      time = 0.13;
    },
    update(dt) {
      time = Math.max(0, time - dt);
      line.visible = time > 0;
      material.opacity = time / 0.13;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
