import * as THREE from 'three';
import { CAMERA, followTarget } from './camera';
import { buildCar } from './cars';
import { type CarId, CARS } from './upgrades';
import type { CarState } from './physics';
import { buildScenery, lampSpots } from './scenery';
import { asphaltTexture, checkerTexture, groundTexture } from './textures';
import type { Point, Track } from './track';
import type { Theme } from './tracks';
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

/** A flat, upward-facing strip following the track between two sideways offsets. */
function ribbon(
  track: Track,
  from: number,
  to: number,
  a: number,
  b: number,
  height: number,
  material: THREE.Material,
  color?: (s: number) => THREE.Color,
): THREE.Mesh {
  const low = Math.min(a, b);
  const high = Math.max(a, b);
  const steps = Math.ceil((to - from) / 1.5);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < steps; i++) {
    const s0 = from + ((to - from) * i) / steps;
    const s1 = from + ((to - from) * (i + 1)) / steps;
    const quad = [
      [s0, low, 0],
      [s0, high, 1],
      [s1, low, 0],
      [s1, low, 0],
      [s0, high, 1],
      [s1, high, 1],
    ];
    const c = color?.(s0);
    for (const [s, offset, u] of quad) {
      positions.push(...beside(track, s, offset, height).toArray());
      normals.push(0, 1, 0);
      uvs.push(u, s / 12);
      if (c) colors.push(c.r, c.g, c.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (color) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

const ZONE_COLOURS: Record<Colour, THREE.Color> = {
  dark: new THREE.Color(0x06702f),
  red: new THREE.Color(0xe8352a),
  yellow: new THREE.Color(0xffc81a),
  green: new THREE.Color(0x1fd163),
};

/** The road, its curbs, the start line and the timing strips. */
function addRoad(scene: THREE.Scene, track: Track, night: boolean) {
  const half = track.halfWidth;
  const painted = new THREE.MeshLambertMaterial({ vertexColors: true });
  // The timing strips must be as easy to read after dark.
  const signal = night ? new THREE.MeshBasicMaterial({ vertexColors: true }) : painted;
  const road = new THREE.MeshLambertMaterial({ map: asphaltTexture() });
  const checker = new THREE.MeshLambertMaterial({ map: checkerTexture() });

  scene.add(ribbon(track, 0, track.length, -half, half, 0.04, road));
  scene.add(ribbon(track, 0, 3, -half, half, 0.08, checker));

  // Curbs stay neutral: red, yellow and green are reserved for the timing strips.
  const grey = new THREE.Color(0x8b9099);
  const white = new THREE.Color(0xf2f2f2);
  const stripes = (s: number) => (Math.floor(s / 3) % 2 ? grey : white);
  for (const corner of track.corners) {
    const end = corner.start + corner.length;
    for (const side of [-1, 1]) {
      scene.add(
        ribbon(track, corner.start, end, side * half, side * (half + 1.4), 0.06, painted, stripes),
      );
    }
    // Strips mark where to press before the corner, and where to let go.
    for (const zone of [pressZone(corner), releaseZone(corner)]) {
      for (const { from, to, colour } of stretches(zone)) {
        // A sharp corner has no green for most cars.
        if (to <= from) continue;
        for (const side of [-1, 1]) {
          scene.add(
            ribbon(
              track,
              corner.start + from,
              corner.start + to,
              side * half,
              side * (half + 1.6),
              // Just above the curbs, so a zone replaces them where the two meet.
              // Dark green lies on top of the green.
              colour === 'dark' ? 0.11 : 0.1,
              signal,
              () => ZONE_COLOURS[colour],
            ),
          );
        }
      }
    }
  }
}

const DAY = {
  ground: '#c3a574',
  grain: ['#bd9f6e', '#c9ab7b', '#b9a267'],
  sky: 0xfff6e8,
  bounce: 0x8a7350,
  fill: 1.7,
  sun: 0xfff0d8,
  shine: 1.7,
};

const NIGHT: typeof DAY = {
  ground: '#3a4260',
  grain: ['#353c58', '#40486a', '#343f55'],
  sky: 0x9fb2ff,
  bounce: 0x2a2440,
  fill: 1.25,
  sun: 0xb9c8ff,
  shine: 1.1,
};

/** Sun or moon with shadows; the shadowed patch is moved along with the view. */
function addLight(scene: THREE.Scene, look: typeof DAY) {
  scene.add(new THREE.HemisphereLight(look.sky, look.bounce, look.fill));
  const sun = new THREE.DirectionalLight(look.sun, look.shine);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const reach = 70;
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    far: 250,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  return (at: Point) => {
    sun.position.set(at.x - 35, 60, at.y + 20);
    sun.target.position.set(at.x, 0, at.y);
  };
}

/** Pools of lamp light on the ground. */
function addGlow(scene: THREE.Scene, track: Track) {
  const spots = lampSpots(track);
  const pools = new THREE.InstancedMesh(
    new THREE.CircleGeometry(4.5, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xffc966,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    spots.length,
  );
  const at = new THREE.Object3D();
  spots.forEach((spot, i) => {
    // Below the timing strips, so that their colours stay true.
    at.position.set(spot.lightX, 0.095, spot.lightZ);
    at.updateMatrix();
    pools.setMatrixAt(i, at.matrix);
  });
  pools.frustumCulled = false;
  scene.add(pools);
}

const CITY: typeof DAY = {
  ground: '#a7a49d',
  grain: ['#a09d96', '#aeaba4', '#9b9891'],
  sky: 0xf2f6ff,
  bounce: 0x77736c,
  fill: 1.7,
  sun: 0xfff2dc,
  shine: 1.6,
};

const SKID_COUNT = 900;
const PUFF_COUNT = 70;
const PUFF_LIFE = 0.6;

export function createScene(
  container: HTMLElement,
  track: Track,
  car: CarId,
  theme: Theme = 'day',
) {
  const night = theme === 'night';
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const look = { day: DAY, night: NIGHT, city: CITY }[theme];
  scene.background = new THREE.Color(look.ground);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  const moveLight = addLight(scene, look);

  const map = groundTexture(look.ground, look.grain);
  map.repeat.set(60, 60);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200),
    new THREE.MeshLambertMaterial({ map }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(80, 0, 70);
  ground.receiveShadow = true;
  scene.add(ground);

  addRoad(scene, track, night);
  scene.add(buildScenery(track, theme));
  if (night) addGlow(scene, track);

  const model = buildCar(CARS[car].paint, CARS[car].body);
  scene.add(model.car);
  if (night) {
    // Headlights: a soft cone on the road ahead, carried by the car.
    const beam = new THREE.Mesh(
      new THREE.CircleGeometry(9, 16, -0.35, 0.7).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xfff2c4,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    beam.position.set(1.7, 0.16, 0);
    model.car.add(beam);
  }

  // Skid marks: a ring buffer of small dark squares under the rear wheels.
  const skids = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.6, 0.32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x151519, transparent: true, opacity: 0.5 }),
    SKID_COUNT,
  );
  skids.frustumCulled = false;
  skids.count = 0;
  scene.add(skids);
  let skidTotal = 0;
  const mark = new THREE.Object3D();

  // Tyre smoke: little white blocks that rise and shrink.
  const smoke = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ color: 0xf4f1ea, transparent: true, opacity: 0.8 }),
    PUFF_COUNT,
  );
  smoke.frustumCulled = false;
  scene.add(smoke);
  const puffs = Array.from({ length: PUFF_COUNT }, () => ({ at: new THREE.Vector3(), life: 0 }));
  let puffTotal = 0;
  const puff = new THREE.Object3D();

  function drawSmoke(dt: number) {
    puffs.forEach((p, i) => {
      p.life = Math.max(0, p.life - dt);
      p.at.y += dt * 2;
      puff.position.copy(p.at);
      puff.scale.setScalar((p.life / PUFF_LIFE) * 0.9);
      puff.updateMatrix();
      smoke.setMatrixAt(i, puff.matrix);
    });
    smoke.instanceMatrix.needsUpdate = true;
  }

  const start = track.sample(0);
  let target: Point = { x: start.x, y: start.y };

  const pitch = THREE.MathUtils.degToRad(CAMERA.pitch);
  const yaw = THREE.MathUtils.degToRad(CAMERA.yaw);
  /** From the point looked at to the camera. The direction never changes. */
  const back = new THREE.Vector3(
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  ).multiplyScalar(250);

  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    renderer.setSize(w, h);
    const aspect = w / h;
    const height = Math.max(CAMERA.viewHeight, CAMERA.minViewWidth / aspect);
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.right = (height * aspect) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    reset() {
      skidTotal = skids.count = 0;
      for (const p of puffs) p.life = 0;
      target = { x: start.x, y: start.y };
    },

    /** Where a point beside the track is on screen, as shares of its width and height. */
    project(s: number, offset: number) {
      const point = beside(track, s, offset, 0.1).project(camera);
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
    },

    render(state: CarState, dt: number) {
      const here = track.sample(state.distance);
      const position = beside(track, state.distance, state.offset, 0);
      const heading = here.heading + state.slip;
      model.car.position.copy(position);
      model.car.rotation.y = -heading;

      for (const light of model.brakeLights) {
        light.material.color.set(state.braking ? 0xff3b30 : 0x7a1414);
      }
      model.flame.visible = state.boost > 0;
      if (dt > 0) model.flame.scale.x = 0.7 + Math.random() * 0.6;

      // A paused frame (dt 0) must not pile up new marks or smoke.
      if (dt > 0 && (state.drift || state.spin || state.braking) && state.speed > 8) {
        for (const side of [-0.85, 0.85]) {
          mark.position.set(
            position.x - Math.cos(heading) * 0.95 - Math.sin(heading) * side,
            0.14,
            position.z - Math.sin(heading) * 0.95 + Math.cos(heading) * side,
          );
          mark.rotation.y = -here.heading;
          mark.updateMatrix();
          skids.setMatrixAt(skidTotal % SKID_COUNT, mark.matrix);
          skidTotal++;
          if ((state.drift || state.spin) && Math.random() < dt * 25) {
            const next = puffs[puffTotal++ % PUFF_COUNT];
            next.at.copy(mark.position).setY(0.4);
            next.life = PUFF_LIFE;
          }
        }
        skids.count = Math.min(skidTotal, SKID_COUNT);
        skids.instanceMatrix.needsUpdate = true;
      }
      drawSmoke(dt);

      target = followTarget(target, { x: position.x, y: position.z }, here.heading, state.speed, dt);
      const aim = new THREE.Vector3(target.x, 0, target.y);
      camera.position.copy(aim).add(back);
      camera.lookAt(aim);
      moveLight(target);

      renderer.render(scene, camera);
    },

    dispose() {
      window.removeEventListener('resize', resize);
      renderer.dispose();
      // Every visit to a track makes a new WebGL context, and browsers only allow a few.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
