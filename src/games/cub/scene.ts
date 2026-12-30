import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBody } from './body';
import { COVER_Z, HEADLIGHT, KITTY_CENTER } from './dims';
import { createEngine, createStand } from './engine';
import { createFront } from './front';
import { createHandle } from './handle';
import { createPacer, type Loading } from './load';
import { createMaterials } from './materials';
import { createRear } from './rear';
import { type Ride, stepRide, viewRide } from './ride';
import { createSeat } from './seat';
import { BACKDROP, createStage, createStudioLight } from './studio';
import { createWheels } from './wheels';

// 角度は度。azimuth は右真横が 0、正面が 90。elevation は見下ろす角度。
type View = { target: [number, number, number]; azimuth: number; elevation: number; distance: number };
const CENTER: [number, number, number] = [-0.02, 0.56, 0];
export const VIEWS = {
  diagonal: { target: CENTER, azimuth: 42, elevation: 13, distance: 3.7 },
  front: { target: CENTER, azimuth: 90, elevation: 6, distance: 3.6 },
  right: { target: CENTER, azimuth: 0, elevation: 4, distance: 3.7 },
  left: { target: CENTER, azimuth: 180, elevation: 4, distance: 3.7 },
  back: { target: CENTER, azimuth: 270, elevation: 9, distance: 3.6 },
  kitty: { target: [KITTY_CENTER.x, KITTY_CENTER.y, COVER_Z], azimuth: 12, elevation: 9, distance: 0.62 },
  emblem: { target: [0.36, 0.79, 0], azimuth: 78, elevation: 8, distance: 0.85 },
  meter: { target: [0.235, 1.01, 0], azimuth: 270, elevation: 52, distance: 0.72 }
} satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;

export type CubController = {
  moveTo: (view: ViewName) => void;
  setLight: (on: boolean) => void;
  setBlinker: (on: boolean) => void;
  setRunning: (on: boolean) => void;
  destroy: () => void;
};

const MOVE_TIME = 1.1;
const BLINK_TIME = 0.72;
const radians = THREE.MathUtils.degToRad;

const createGlow = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D 描画を使えません');
  const shade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  shade.addColorStop(0, 'rgba(255,255,255,1)');
  shade.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  shade.addColorStop(0.6, 'rgba(255,255,255,0.1)');
  shade.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = shade;
  context.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  return (color: string, size: number, x: number, y: number, z: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false }));
    sprite.scale.setScalar(size);
    sprite.position.set(x, y, z);
    sprite.visible = false;
    return sprite;
  };
};

const disposeTree = (root: THREE.Object3D) => {
  root.traverse((object) => {
    if (object instanceof THREE.DirectionalLight) object.dispose();
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
    object.geometry.dispose();
    const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
      material.dispose();
    }
  });
};

const collectTextures = (root: THREE.Object3D) => {
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
    const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    }
  });
  return textures;
};

// 後から作ったものほど先に片付ける
const runAll = (cleanups: (() => void)[]) => {
  for (const cleanup of cleanups.toReversed()) cleanup();
};

const buildCub = async (parent: HTMLElement, loading: Loading, cleanups: (() => void)[]): Promise<CubController> => {
  const pace = createPacer(loading);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // 動くのはカメラだけなので、影は最初の 1 回だけ描く
  // 例外として、スタンドとスポークが動く間は stepDrive で描き直す
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  parent.append(renderer.domElement);
  cleanups.push(() => {
    renderer.dispose();
    renderer.domElement.remove();
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BACKDROP);
  const studio = createStudioLight(renderer);
  scene.environment = studio.texture;
  scene.environmentIntensity = 0.85;
  cleanups.push(() => {
    disposeTree(scene);
    studio.dispose();
  });

  const wheelsRest = pace('車輪を組み立てています', 8);
  await wheelsRest(0);
  const materials = createMaterials();
  const glow = createGlow();
  const headGlow = glow('#6b6250', 0.34, HEADLIGHT.x + 0.05, HEADLIGHT.y, 0);
  // 白い光は背景に重ねると濁るので、足し合わせて明るくする
  headGlow.material.blending = THREE.AdditiveBlending;
  const tailGlow = glow('#ff2a20', 0.26, -0.972, 0.617, 0);
  const blinkGlows = [1, -1].flatMap((side) => [
    glow('#ff9a2a', 0.2, 0.37, 0.9655, side * 0.142),
    glow('#ff9a2a', 0.2, -0.93, 0.577, side * 0.118)
  ]);
  const stage = createStage();
  const wheels = createWheels(materials);
  const stand = createStand(materials);
  scene.add(stage.object, wheels.object, stand.object, headGlow, tailGlow, ...blinkGlows);
  await wheelsRest(1);
  scene.add(await createBody(materials, pace('車体を組み立てています', 40)));
  scene.add(await createFront(materials, pace('前まわりを組み立てています', 25)));
  scene.add(createSeat(materials));
  await pace('シートを組み立てています', 3)(1);
  scene.add(await createHandle(materials, pace('ハンドルを組み立てています', 7)));
  scene.add(createRear(materials), createEngine(materials));
  await pace('エンジンを組み立てています', 3)(1);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 40);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 0.5;
  controls.minPolarAngle = 0.05;
  controls.maxPolarAngle = Math.PI / 2 - 0.01;

  const toSpherical = ({ azimuth, elevation, distance }: View) =>
    new THREE.Spherical(distance, Math.PI / 2 - radians(elevation), radians(azimuth));
  // 縦長の窓では、横幅に収まるまで引く
  // スマホの幅では車体を大きく見せたいので、左右が少しはみ出すところで止める
  const fitScale = () => Math.max(1, (parent.clientWidth <= 700 ? 0.9 : 1.5) / camera.aspect);
  const fitted = (distance: number) => distance * fitScale();
  const place = (target: THREE.Vector3, spherical: THREE.Spherical) => {
    controls.target.copy(target);
    camera.position.setFromSpherical(spherical).add(target);
    camera.lookAt(target);
  };

  type Move = {
    time: number;
    from: { target: THREE.Vector3; spherical: THREE.Spherical };
    to: { target: THREE.Vector3; spherical: THREE.Spherical };
  };
  let move: Move | null = null;
  const moveTo = (name: ViewName) => {
    const view: View = VIEWS[name];
    const target = new THREE.Vector3(...view.target);
    const spherical = toSpherical(view);
    spherical.radius = fitted(spherical.radius);
    const goal = new THREE.Vector3().setFromSpherical(spherical).add(target);
    const isThere = camera.position.distanceTo(goal) < 0.01 && controls.target.distanceTo(target) < 0.01;
    // 動きを減らす設定の人には、途中を見せずに切り替える。すでにその視点にいるときも、移動の時間を取らない
    if (isThere || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cancelMove();
      place(target, spherical);
      return;
    }
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    // 車体を突き抜けないよう、近い方へ回り込む
    const turn = THREE.MathUtils.euclideanModulo(spherical.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    spherical.theta = from.theta + turn;
    move = { time: 0, from: { target: controls.target.clone(), spherical: from }, to: { target, spherical } };
    controls.enabled = false;
  };
  const cancelMove = () => {
    move = null;
    controls.enabled = true;
  };
  // OrbitControls より先に受け取り、触った瞬間から手で動かせるようにする
  renderer.domElement.addEventListener('pointerdown', cancelMove, { capture: true });
  renderer.domElement.addEventListener('wheel', cancelMove, { capture: true, passive: true });

  const stepMove = (delta: number) => {
    if (!move) return;
    move.time = Math.min(1, move.time + delta / MOVE_TIME);
    const t = move.time * move.time * (3 - 2 * move.time);
    const { from, to } = move;
    const spherical = new THREE.Spherical(
      // 近寄った視点どうしの移動では、途中で少し離れて車体を避ける
      THREE.MathUtils.lerp(from.spherical.radius, to.spherical.radius, t) +
        Math.sin(t * Math.PI) * Math.max(0, 2.2 - Math.max(from.spherical.radius, to.spherical.radius)),
      THREE.MathUtils.lerp(from.spherical.phi, to.spherical.phi, t),
      THREE.MathUtils.lerp(from.spherical.theta, to.spherical.theta, t)
    );
    place(from.target.clone().lerp(to.target, t), spherical);
    if (move.time === 1) cancelMove();
  };

  let scale = 1;
  const resize = () => {
    const { clientWidth, clientHeight } = parent;
    if (clientWidth === 0 || clientHeight === 0) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight);
    // 画面の回転で縦横比が変わっても、車体の見える範囲を保つ
    const ratio = fitScale() / scale;
    scale = fitScale();
    camera.position.sub(controls.target).multiplyScalar(ratio).add(controls.target);
    if (move) {
      move.from.spherical.radius *= ratio;
      move.to.spherical.radius *= ratio;
    }
    // 引いた分だけ上限も広げないと、縦長の画面では車体が左右で切れる
    controls.maxDistance = fitted(6);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(parent);
  cleanups.push(() => {
    observer.disconnect();
    controls.dispose();
  });
  const start = toSpherical(VIEWS.diagonal);
  start.radius = fitted(start.radius);
  place(new THREE.Vector3(...CENTER), start);

  let blinker = false;
  let blinkTime = 0;
  const showBlinker = (on: boolean) => {
    materials.amber.emissiveIntensity = on ? 2.6 : 0;
    for (const sprite of blinkGlows) sprite.visible = on;
  };

  const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let running = false;
  // 実際に走らせているか。視点の移動中に来た発進・停止の指示は、移動が終わってから反映する
  let isDriving = false;
  let ride: Ride = { stand: 0, pace: 0 };
  let lastBlur = 0;
  const stepDrive = (delta: number) => {
    if (!move) isDriving = running;
    if (!isDriving && ride.stand === 0 && ride.pace === 0) return;
    const calm = calmMotion.matches;
    const { stand: lastStand } = ride;
    ride = stepRide(ride, isDriving, delta, calm);
    const view = viewRide(ride, calm);
    stand.fold(view.stand);
    stage.groundStand(1 - view.stand);
    wheels.turn(view.turn * delta);
    wheels.blur(view.blur);
    stage.road.show(view.road);
    stage.road.flow(view.speed * delta);
    // ぼけきった後は影の形が変わらないので、描き直さない
    const spokesMove = view.turn > 0 && view.blur < 1;
    if (spokesMove || ride.stand !== lastStand || view.blur !== lastBlur) renderer.shadowMap.needsUpdate = true;
    lastBlur = view.blur;
  };

  // 最初の 1 枚は、材質の準備と画像の転送で長く固まる。先に少しずつ済ませておく。
  const finish = pace('仕上げています', 14);
  await finish(0);
  for (const [i, object] of scene.children.entries()) {
    await renderer.compileAsync(object, camera, scene);
    loading.signal.throwIfAborted();
    await finish((0.5 * i) / scene.children.length);
  }
  const textures = [...collectTextures(scene)];
  for (const [i, texture] of textures.entries()) {
    renderer.initTexture(texture);
    await finish(0.5 + (0.5 * i) / textures.length);
  }
  renderer.render(scene, camera);
  loading.onProgress({ percent: 100, label: '組み立てが終わりました' });

  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const delta = Math.min(timer.getDelta(), 0.1);
    stepMove(delta);
    stepDrive(delta);
    if (blinker) {
      blinkTime += delta;
      showBlinker(blinkTime % BLINK_TIME < BLINK_TIME / 2);
    }
    if (!move) controls.update();
    renderer.render(scene, camera);
  });

  return {
    moveTo,
    setLight: (on) => {
      materials.led.emissiveIntensity = on ? 2.4 : 0;
      materials.tail.emissiveIntensity = on ? 1.6 : 0;
      headGlow.visible = on;
      tailGlow.visible = on;
    },
    setBlinker: (on) => {
      blinker = on;
      blinkTime = 0;
      showBlinker(on);
    },
    setRunning: (on) => {
      running = on;
    },
    destroy: () => {
      renderer.setAnimationLoop(null);
      timer.dispose();
      runAll(cleanups);
    }
  };
};

/** 途中で画面を離れたら loading.signal で中断する。そのときは作りかけを片付けてから例外を投げる */
export const createCub = async (parent: HTMLElement, loading: Loading) => {
  const cleanups: (() => void)[] = [];
  try {
    return await buildCub(parent, loading, cleanups);
  } catch (error) {
    runAll(cleanups);
    throw error;
  }
};
