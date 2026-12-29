import {
  FogExp2,
  Group,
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
import { createCity } from './city';
import { createControls } from './controls';
import { createCrowd } from './crowd';
import { type Actor, createFigureMesh, heroineParts } from './figures';
import { cellAt, isSolid, nearestFloor, stepTo } from './grid';
import { FOG_COLOR, FOG_DENSITY } from './materials';
import { PLANS, type Plan, type PlanId } from './plans';
import { createLabel } from './signs';
import { createSky } from './sky';

export type Game = {
  setPlan: (id: PlanId) => void;
  setOverhead: (isOverhead: boolean) => void;
  dispose: () => void;
};

export const WALK_SPEED = 1.9;
const HURRY_SPEED = 4.6;
const BODY = 0.3;
const BOOM = 4.3;
const SHOULDER = 0.5;
const EYE = 1.62;
const BLOOM = 0.42;
const VIEW_ANGLE = 62;
/** 上から見るときは望遠にして、ビルが道に倒れ込んで見えないようにする */
const OVERHEAD_ANGLE = 14;
/** 左上の操作パネルに街が隠れないよう、中心をずらす */
const OVERHEAD_SHIFT = -14;

type Stage = {
  plan: Plan;
  city: ReturnType<typeof createCity>;
  crowd: ReturnType<typeof createCrowd>;
  heroine: Actor;
  heroineFigure: ReturnType<typeof createFigureMesh>;
  labels: Group;
  places: ReturnType<typeof createLabel>[];
  pin: ReturnType<typeof createLabel>;
};

const createStage = (plan: Plan): Stage => {
  const city = createCity(plan);
  const crowd = createCrowd(plan, city.grid, city.actorMaterial);
  const { x, z, yaw } = plan.start;
  const y = nearestFloor(city.grid, x, z, 0);
  const heroine: Actor = {
    parts: heroineParts(),
    pose: { x, y, z, heading: Math.PI / 2 - yaw, scale: 0.95, phase: 0, stride: 0 }
  };
  const labels = new Group();
  const places = plan.labels.map((place) => {
    const label = createLabel(place.text, 4.2, '#141a30');
    label.sprite.position.set(place.x, 12, place.z);
    labels.add(label.sprite);
    return label;
  });
  const pin = createLabel('現在地', 3.4, '#c4262e');
  labels.add(pin.sprite);
  labels.visible = false;
  return {
    plan,
    city,
    crowd,
    heroine,
    heroineFigure: createFigureMesh([heroine], city.actorMaterial),
    labels,
    places,
    pin
  };
};

export const createGame = (container: HTMLElement, onLockChange: (isLocked: boolean) => void): Game => {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  // 電球の色が白く飛びにくいトーンマッピング
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  container.append(renderer.domElement);

  const scene = new Scene();
  scene.fog = new FogExp2(FOG_COLOR, FOG_DENSITY);
  const sky = createSky();
  scene.add(sky.group);
  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 0.1, 1400);

  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new Vector2(256, 256), BLOOM, 0.5, 0.32);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let stage: Stage | null = null;
  let isOverhead = false;
  let yaw = 0;
  let pitch = 0;
  let boom = BOOM;
  let floorY = 0;

  const controls = createControls(renderer.domElement, () => !isOverhead, onLockChange);

  const clearStage = () => {
    if (!stage) return;
    scene.remove(stage.city.group, stage.crowd.mesh, stage.heroineFigure.mesh, stage.labels);
    for (const label of stage.places) label.dispose();
    stage.pin.dispose();
    stage.city.dispose();
    stage.crowd.dispose();
    stage.heroineFigure.dispose();
    stage = null;
  };

  const applyOverhead = () => {
    if (!stage) return;
    stage.labels.visible = isOverhead;
    sky.group.visible = !isOverhead;
    stage.city.setOverhead(isOverhead);
    bloom.strength = isOverhead ? 0.2 : BLOOM;
    camera.fov = isOverhead ? OVERHEAD_ANGLE : VIEW_ANGLE;
    camera.updateProjectionMatrix();
  };

  const setPlan = (id: PlanId) => {
    const plan = PLANS.find((item) => item.id === id);
    if (!plan || stage?.plan.id === id) return;
    clearStage();
    stage = createStage(plan);
    yaw = plan.start.yaw;
    pitch = 0.08;
    boom = BOOM;
    floorY = stage.heroine.pose.y;
    scene.add(stage.city.group, stage.crowd.mesh, stage.heroineFigure.mesh, stage.labels);
    applyOverhead();
  };

  /** 体の四隅が乗れるなら、移動先の床の高さを返す */
  const floorFor = (x: number, z: number, y: number) => {
    if (!stage) return null;
    const { grid } = stage.city;
    for (const dx of [-BODY, BODY]) {
      for (const dz of [-BODY, BODY]) {
        if (stepTo(grid, x + dx, z + dz, y) === null) return null;
      }
    }
    return stepTo(grid, x, z, y);
  };

  const walk = (current: Stage, delta: number) => {
    const { pose } = current.heroine;
    const input = controls.walk();
    const length = Math.hypot(input.forward, input.right);
    const isMoving = length > 0 && !isOverhead;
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
      pose.phase += delta * speed * (controls.isHurrying() ? 3.2 : 4.6);
    }
    // 階段の段差でカメラが跳ねないよう、高さはなめらかに追う
    pose.y += (floorY - pose.y) * Math.min(1, delta * 9);
    current.heroineFigure.update();
  };

  const target = new Vector3();
  const direction = new Vector3();
  const follow = (current: Stage, delta: number) => {
    const { pose } = current.heroine;
    const { grid } = current.city;
    direction.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
    const headY = pose.y + EYE;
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
    const isOnDeck = grid.deck[cellAt(grid, pose.x, pose.z)] === floorY;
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
    current.heroineFigure.mesh.visible = boom > 0.9;
  };

  const lookDown = (current: Stage) => {
    const { pose } = current.heroine;
    // 街全体（およそ 150m × 100m）が画面に収まる高さ
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const height = Math.max(58 / half, 96 / (half * camera.aspect));
    camera.position.set(OVERHEAD_SHIFT, height, height * 0.1);
    camera.up.set(0, 0, -1);
    camera.lookAt(OVERHEAD_SHIFT, 0, 0);
    current.pin.sprite.position.set(pose.x, pose.y + 8, pose.z);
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
    if (!stage) return;
    const look = controls.takeLook(delta);
    if (!isOverhead) {
      yaw += look.yaw;
      pitch = Math.min(1.15, Math.max(-0.95, pitch + look.pitch));
    }
    walk(stage, delta);
    if (isOverhead) lookDown(stage);
    else follow(stage, delta);
    stage.crowd.update(delta, stage.heroine.pose.x, stage.heroine.pose.z, isOverhead ? undefined : camera.position);
    sky.group.position.copy(camera.position);
    composer.render(delta);
  });

  return {
    setPlan,
    setOverhead: (next) => {
      isOverhead = next;
      if (next && document.pointerLockElement) document.exitPointerLock();
      applyOverhead();
    },
    dispose: () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      clearStage();
      sky.dispose();
      composer.dispose();
      bloom.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
};

/** 決めた順路を普通に歩いたときの距離と時間 */
export const measureLoop = (plan: Plan) => {
  const points = plan.loop.map((name) => plan.nodes[name]);
  const meters = points
    .slice(1)
    .reduce((sum, point, index) => sum + Math.hypot(point.x - points[index].x, point.z - points[index].z), 0);
  return { meters: Math.round(meters / 10) * 10, seconds: Math.round(meters / WALK_SPEED / 10) * 10 };
};
