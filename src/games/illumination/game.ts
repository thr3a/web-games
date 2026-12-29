import {
  HalfFloatType,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createControls } from './controls';
import { createFigureMesh, heroineParts, type Pose } from './figures';
import { cellAt, isSolid, nearestFloor, stepTo } from './grid';
import { createSky } from './sky';
import type { Stage } from './stage';

export type Game = {
  /** 別の場所へ移る。いまの場所は片付ける */
  enter: (createStage: () => Stage) => void;
  setOverview: (isOverview: boolean) => void;
  dispose: () => void;
};

const WALK_SPEED = 4.6;
const HURRY_SPEED = 9.5;
const BODY = 0.3;
const BOOM = 4.3;
const SHOULDER = 0.5;
const EYE = 1.62;
/** 空中回廊では、手すり越しに広場の床まで見下ろせるようカメラを上げる */
const DECK_LIFT = 1.3;
/** 電球のにじみは材質側で描くので、画面全体のブルームは空を染めない程度に抑える */
const BLOOM = 0.16;
const VIEW_ANGLE = 62;
/** 全景で中心の周りを回る速さ（ラジアン毎秒） */
const ORBIT_SPEED = 0.06;

export const createGame = (
  container: HTMLElement,
  onLockChange: (isLocked: boolean) => void,
  createStage: () => Stage
): Game => {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  // 電球の色が白く飛びにくいトーンマッピング
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  container.append(renderer.domElement);

  const scene = new Scene();
  const sky = createSky();
  scene.add(sky.group);
  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 0.1, 1400);

  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new Vector2(256, 256), BLOOM, 0, 1);
  // 大きなぼかしほど弱め、にじみを光のまわりに留める
  bloom.compositeMaterial.uniforms.bloomFactors.value = [1, 0.7, 0.35, 0.1, 0];
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let stage = createStage();
  let floorY = 0;
  let yaw = 0;
  let pitch = 0;
  let boom = BOOM;
  let lift = 0;
  let isOverview = false;
  let orbit = 0;
  const pose: Pose = { x: 0, y: 0, z: 0, heading: 0, scale: 0.95, phase: 0, stride: 0 };
  const createHeroine = () => createFigureMesh([{ parts: heroineParts(), pose }], stage.actorMaterial);
  let heroine = createHeroine();

  const arrive = () => {
    const { start, grid } = stage;
    floorY = nearestFloor(grid, start.x, start.z, 0);
    Object.assign(pose, { x: start.x, y: floorY, z: start.z, heading: Math.PI / 2 - start.yaw, phase: 0, stride: 0 });
    yaw = start.yaw;
    pitch = 0.12;
    boom = BOOM;
    lift = 0;
    orbit = start.yaw + Math.PI;
    scene.add(stage.group);
    // 主人公が映り込みに写らないよう、置く前に撮る
    stage.prepare(renderer, scene);
    scene.add(heroine.mesh);
  };
  const leave = () => {
    scene.remove(stage.group, heroine.mesh);
    heroine.dispose();
    stage.dispose();
  };
  arrive();

  const controls = createControls(renderer.domElement, onLockChange);

  /** 体の四隅が乗れるなら、移動先の床の高さを返す */
  const floorFor = (x: number, z: number, y: number) => {
    for (const dx of [-BODY, BODY]) {
      for (const dz of [-BODY, BODY]) {
        if (stepTo(stage.grid, x + dx, z + dz, y) === null) return null;
      }
    }
    return stepTo(stage.grid, x, z, y);
  };

  const walk = (delta: number) => {
    const input = controls.walk();
    const length = Math.hypot(input.forward, input.right);
    const isMoving = length > 0;
    pose.stride += ((isMoving ? 1 : 0) - pose.stride) * Math.min(1, delta * 10);
    if (isMoving) {
      const speed = controls.isHurrying() ? HURRY_SPEED : WALK_SPEED;
      const forward = input.forward / length;
      const right = input.right / length;
      const dx = (Math.cos(yaw) * forward - Math.sin(yaw) * right) * speed * delta;
      const dz = (Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed * delta;
      // 壁に斜めに当たったら、壁沿いに滑らせる
      const floorX = floorFor(pose.x + dx, pose.z, floorY);
      if (floorX !== null) {
        pose.x += dx;
        floorY = floorX;
      }
      const floorZ = floorFor(pose.x, pose.z + dz, floorY);
      if (floorZ !== null) {
        pose.z += dz;
        floorY = floorZ;
      }
      const goal = Math.atan2(dx, dz);
      const difference = Math.atan2(Math.sin(goal - pose.heading), Math.cos(goal - pose.heading));
      pose.heading += difference * Math.min(1, delta * 10);
      pose.phase += delta * speed * (controls.isHurrying() ? 2 : 3.2);
    }
    // 階段の段差でカメラが跳ねないよう、高さはなめらかに追う
    pose.y += (floorY - pose.y) * Math.min(1, delta * 16);
    heroine.update();
  };

  const target = new Vector3();
  const direction = new Vector3();
  const follow = (delta: number) => {
    const { grid } = stage;
    direction.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
    const isOnDeck = grid.deck[cellAt(grid, pose.x, pose.z)] === floorY;
    lift += ((isOnDeck ? DECK_LIFT : 0) - lift) * Math.min(1, delta * 2.5);
    const headY = pose.y + EYE + lift;
    // 右肩越しに見る。壁際では肩の分を詰める
    let shoulder = 0;
    while (
      shoulder < SHOULDER &&
      !isSolid(grid, pose.x - Math.sin(yaw) * (shoulder + 0.25), headY, pose.z + Math.cos(yaw) * (shoulder + 0.25))
    ) {
      shoulder += 0.05;
    }
    target.set(pose.x - Math.sin(yaw) * shoulder, headY + 0.1, pose.z + Math.cos(yaw) * shoulder);

    // 歩道橋の上では、カメラを手すりの外へ出さない
    let clear = 0;
    while (clear < BOOM) {
      const next = clear + 0.1;
      const y = target.y - direction.y * next;
      // 見上げたときは地面で止めず、低い位置まで下げて引き続き後ろに置く
      const lifted = Math.max(y, pose.y + 0.4);
      const x = target.x - direction.x * next;
      const z = target.z - direction.z * next;
      if (isSolid(grid, x, lifted, z)) break;
      if (isOnDeck && floorY - nearestFloor(grid, x, z, floorY) > 2) break;
      clear = next;
    }
    boom = clear < boom ? clear : boom + (clear - boom) * Math.min(1, delta * 4);
    camera.position.copy(target).addScaledVector(direction, -boom);
    camera.position.y = Math.max(camera.position.y, pose.y + 0.4);
    camera.up.set(0, 1, 0);
    camera.lookAt(camera.position.x + direction.x, camera.position.y + direction.y, camera.position.z + direction.z);
    heroine.mesh.visible = boom > 0.9;
  };

  /** 全体の形を確かめるため、中心の周りをゆっくり回る */
  const circle = (delta: number, { y, distance, eye }: NonNullable<Stage['overview']>) => {
    orbit += delta * ORBIT_SPEED;
    camera.position.set(Math.cos(orbit) * distance, eye, Math.sin(orbit) * distance);
    camera.lookAt(0, y, 0);
    heroine.mesh.visible = true;
  };

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  let last = performance.now();
  renderer.setAnimationLoop((now: number) => {
    const delta = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const look = controls.takeLook(delta);
    if (isOverview && stage.overview) {
      orbit += look.yaw;
      circle(delta, stage.overview);
    } else {
      yaw += look.yaw;
      pitch = Math.min(1.15, Math.max(-0.95, pitch + look.pitch));
      walk(delta);
      follow(delta);
    }
    stage.update(delta, pose.x, pose.z, camera.position, floorY);
    sky.group.position.copy(camera.position);
    stage.beforeRender(renderer, scene, camera);
    composer.render(delta);
  });

  return {
    enter: (createNext) => {
      leave();
      stage = createNext();
      heroine = createHeroine();
      arrive();
    },
    setOverview: (next) => {
      isOverview = next;
    },
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      leave();
      sky.dispose();
      composer.dispose();
      bloom.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
};
