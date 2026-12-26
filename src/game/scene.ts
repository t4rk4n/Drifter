import * as THREE from 'three';
import type { CarState } from './physics';
import { asphaltTexture, checkerTexture, grassTexture } from './textures';
import type { Track } from './track';
import { type Colour, pressZone, releaseZone, stretches } from './zones';

/** World position of a point `offset` metres beside the track centre. */
function beside(track: Track, s: number, offset: number, height: number): THREE.Vector3 {
  const p = track.sample(s);
  return new THREE.Vector3(
    p.x - Math.sin(p.heading) * offset,
    height,
    p.y + Math.cos(p.heading) * offset,
  );
}

/** A strip following the track between two sideways offsets. */
function ribbon(
  track: Track,
  from: number,
  to: number,
  inner: number,
  outer: number,
  height: number,
  color?: (s: number) => THREE.Color,
): THREE.BufferGeometry {
  const steps = Math.ceil((to - from) / 1.5);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < steps; i++) {
    const s0 = from + ((to - from) * i) / steps;
    const s1 = from + ((to - from) * (i + 1)) / steps;
    const quad = [
      [s0, inner, 0],
      [s1, inner, 0],
      [s0, outer, 1],
      [s1, inner, 0],
      [s1, outer, 1],
      [s0, outer, 1],
    ];
    const c = color?.(s0);
    for (const [s, offset, u] of quad) {
      positions.push(...beside(track, s, offset, height).toArray());
      uvs.push(u, s / 12);
      if (c) colors.push(c.r, c.g, c.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (color) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function box(w: number, h: number, d: number, color: number, x: number, y: number, z = 0) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.set(x, y, z);
  return mesh;
}

/** The car model points along +x. */
function buildCar() {
  const car = new THREE.Group();
  car.add(box(4.2, 0.8, 2.2, 0xe8432e, 0, 0.8));
  car.add(box(2, 0.7, 1.9, 0x1f2a38, -0.4, 1.5));
  car.add(box(1.5, 0.15, 1.95, 0xe8432e, -0.5, 1.9));
  car.add(box(0.5, 0.15, 2.3, 0x222222, -2, 1.55));
  for (const x of [-1.35, 1.35]) {
    for (const z of [-1.15, 1.15]) car.add(box(1, 0.9, 0.45, 0x151515, x, 0.45, z));
  }
  for (const z of [-0.65, 0.65]) car.add(box(0.1, 0.25, 0.5, 0xfff3b0, 2.11, 0.9, z));
  const brakeLights = [-0.65, 0.65].map((z) => box(0.1, 0.25, 0.5, 0x661111, -2.11, 0.9, z));
  car.add(...brakeLights);
  const flame = box(1.6, 0.35, 1, 0x49c8ff, -3, 0.7);
  car.add(flame);
  return { car, brakeLights, flame };
}

function addScenery(scene: THREE.Scene, track: Track) {
  const centre = Array.from({ length: Math.ceil(track.length / 4) }, (_, i) => track.sample(i * 4));
  const trunk = new THREE.CylinderGeometry(0.4, 0.5, 2, 6);
  const crown = new THREE.ConeGeometry(2.4, 5, 7);
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5232 });
  const leaves = new THREE.MeshLambertMaterial({ color: 0x2f7a3d });

  // Fixed pseudo-random positions so the level looks the same every time.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  for (let placed = 0, tries = 0; placed < 140 && tries < 3000; tries++) {
    const x = -60 + random() * 280;
    const z = -60 + random() * 260;
    if (centre.some((p) => Math.hypot(p.x - x, p.y - z) < track.halfWidth + 9)) continue;
    const t = new THREE.Mesh(trunk, wood);
    t.position.set(x, 1, z);
    const c = new THREE.Mesh(crown, leaves);
    c.position.set(x, 4.2, z);
    scene.add(t, c);
    placed++;
  }
}

const ZONE_COLOURS: Record<Colour, THREE.Color> = {
  red: new THREE.Color(0xe0261c),
  yellow: new THREE.Color(0xffc400),
  green: new THREE.Color(0x12d65a),
};

/** Strips along both road edges: where to press before each corner, and where to let go. */
function addZoneStrips(scene: THREE.Scene, track: Track) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const half = track.halfWidth;

  for (const corner of track.corners) {
    for (const zone of [pressZone(), releaseZone(corner)]) {
      for (const { from, to, colour } of stretches(zone)) {
        for (const side of [-1, 1]) {
          const geometry = ribbon(
            track,
            corner.start + from,
            corner.start + to,
            side * half,
            side * (half + 1.6),
            // Just above the curbs, so a zone replaces them where the two meet.
            0.11,
            () => ZONE_COLOURS[colour],
          );
          scene.add(new THREE.Mesh(geometry, material));
        }
      }
    }
  }
}

const SKID_COUNT = 600;

export function createScene(container: HTMLElement, track: Track) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4f5);
  scene.fog = new THREE.Fog(0x9fd4f5, 90, 260);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 500);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x50683c, 1.8));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(40, 80, 20);
  scene.add(sun);

  const grass = grassTexture();
  grass.repeat.set(120, 120);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200),
    new THREE.MeshLambertMaterial({ map: grass }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(80, 0, 55);
  scene.add(ground);

  const half = track.halfWidth;
  // Road surfaces are flat, so they need no lighting.
  const flat = (params: THREE.MeshBasicMaterialParameters) =>
    new THREE.MeshBasicMaterial({ ...params, side: THREE.DoubleSide });

  scene.add(
    new THREE.Mesh(
      ribbon(track, 0, track.length, -half, half, 0.05),
      flat({ map: asphaltTexture() }),
    ),
  );

  // Curbs stay neutral: red, yellow and green are reserved for the timing strips.
  const grey = new THREE.Color(0x8b9099);
  const white = new THREE.Color(0xf2f2f2);
  const curbs = flat({ vertexColors: true });
  const stripes = (s: number) => (Math.floor(s / 3) % 2 ? grey : white);
  for (const corner of track.corners) {
    const end = corner.start + corner.length;
    for (const side of [-1, 1]) {
      scene.add(
        new THREE.Mesh(
          ribbon(track, corner.start, end, side * half, side * (half + 1.4), 0.08, stripes),
          curbs,
        ),
      );
    }
  }

  scene.add(
    new THREE.Mesh(ribbon(track, 0, 3, -half, half, 0.1), flat({ map: checkerTexture() })),
  );

  addScenery(scene, track);
  addZoneStrips(scene, track);

  const model = buildCar();
  scene.add(model.car);

  // Skid marks: a ring buffer of small dark squares under the rear wheels.
  const skids = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.9, 0.5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.55 }),
    SKID_COUNT,
  );
  skids.frustumCulled = false;
  skids.count = 0;
  scene.add(skids);
  let skidTotal = 0;
  const mark = new THREE.Object3D();

  let cameraHeading = track.sample(0).heading;

  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    reset() {
      skidTotal = skids.count = 0;
      cameraHeading = track.sample(0).heading;
    },

    render(state: CarState, dt: number) {
      const here = track.sample(state.distance);
      const position = beside(track, state.distance, state.offset, 0);
      const heading = here.heading + state.slip;
      model.car.position.copy(position);
      model.car.rotation.y = -heading;

      for (const light of model.brakeLights) {
        light.material.color.set(state.braking ? 0xff2a2a : 0x661111);
      }
      model.flame.visible = state.boost > 0;
      if (dt > 0) model.flame.scale.x = 0.7 + Math.random() * 0.6;

      // A paused frame (dt 0) must not pile up new marks.
      if (dt > 0 && (state.drift || state.spin || state.braking) && state.speed > 8) {
        for (const side of [-1.1, 1.1]) {
          mark.position.set(
            position.x - Math.cos(heading) * 1.4 - Math.sin(heading) * side,
            0.12,
            position.z - Math.sin(heading) * 1.4 + Math.cos(heading) * side,
          );
          mark.rotation.y = -here.heading;
          mark.updateMatrix();
          skids.setMatrixAt(skidTotal % SKID_COUNT, mark.matrix);
          skidTotal++;
        }
        skids.count = Math.min(skidTotal, SKID_COUNT);
        skids.instanceMatrix.needsUpdate = true;
      }

      // The camera follows the road rather than the nose, so drifts are visible.
      const turn = Math.atan2(
        Math.sin(here.heading - cameraHeading),
        Math.cos(here.heading - cameraHeading),
      );
      cameraHeading += turn * (1 - Math.exp(-4 * dt));
      const forward = new THREE.Vector3(Math.cos(cameraHeading), 0, Math.sin(cameraHeading));
      camera.position.copy(position).addScaledVector(forward, -15);
      camera.position.y = 10;
      camera.lookAt(position.clone().addScaledVector(forward, 10));
      const fov = 60 + Math.max(0, state.speed - 30) * 0.7;
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
    },

    dispose() {
      window.removeEventListener('resize', resize);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
