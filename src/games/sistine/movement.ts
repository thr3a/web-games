// 歩行と視点の計算。目の高さは固定で、歩いても上下に揺れない。
import { COLLIDERS, type Collider } from './chapel';
import { HALF_LENGTH, HALF_WIDTH } from './dims';

export type Walker = {
  x: number;
  z: number;
  // 0 で祭壇（-z）を向き、増えると左を向く
  yaw: number;
  pitch: number;
  velocityX: number;
  velocityZ: number;
  turnYaw: number;
  turnPitch: number;
};

export type WalkInput = {
  forward: number;
  right: number;
  // 矢印キーによる視点移動（左と上が正）
  lookYaw: number;
  lookPitch: number;
};

export const WALK = {
  speed: 3.6,
  // 速度が目標に近づく速さ（1 秒あたり）
  response: 9,
  turnSpeed: 1.5,
  turnResponse: 12,
  maxPitch: (89 * Math.PI) / 180,
  radius: 0.3,
  // 1 回の移動で進める距離の上限。薄い仕切りのすり抜けを防ぐ。
  maxStep: 0.1
} as const;

export const createWalker = (): Walker => ({
  x: 0,
  z: 5.4,
  yaw: 0,
  pitch: 0.17,
  velocityX: 0,
  velocityZ: 0,
  turnYaw: 0,
  turnPitch: 0
});

// 動作確認用: ?pose=x,z,yaw,pitch で始まりの位置と向きを指定する
export const applyPose = (walker: Walker, search: string) => {
  const values = new URLSearchParams(search).get('pose')?.split(',').map(Number);
  if (values?.length !== 4 || !values.every(Number.isFinite)) return;
  const [x, z, yaw, pitch] = values;
  Object.assign(walker, { x, z, yaw, pitch });
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const turn = (walker: Walker, yaw: number, pitch: number) => {
  walker.yaw += yaw;
  walker.pitch = clamp(walker.pitch + pitch, -WALK.maxPitch, WALK.maxPitch);
};

// ドラッグでの見回し。つかんだ所がマウスに付いてくるよう、画面の高さと画角（ラジアン）から角度に直す。
export const dragLook = (walker: Walker, dx: number, dy: number, height: number, fieldOfView: number) => {
  const perPixel = (2 * Math.tan(fieldOfView / 2)) / height;
  // 真上に近いほど、同じ移動量でも大きく回す必要がある
  turn(walker, (dx * perPixel) / Math.max(0.25, Math.cos(walker.pitch)), dy * perPixel);
};

export const isBlocked = (x: number, z: number, colliders: Collider[] = COLLIDERS) => {
  if (Math.abs(x) > HALF_WIDTH - WALK.radius || Math.abs(z) > HALF_LENGTH - WALK.radius) return true;
  return colliders.some((box) => {
    const dx = x - clamp(x, box.minX, box.maxX);
    const dz = z - clamp(z, box.minZ, box.maxZ);
    return dx * dx + dz * dz < WALK.radius * WALK.radius;
  });
};

export const stepWalker = (walker: Walker, input: WalkInput, dt: number) => {
  const turnBlend = 1 - Math.exp(-WALK.turnResponse * dt);
  walker.turnYaw += (input.lookYaw * WALK.turnSpeed - walker.turnYaw) * turnBlend;
  walker.turnPitch += (input.lookPitch * WALK.turnSpeed - walker.turnPitch) * turnBlend;
  turn(walker, walker.turnYaw * dt, walker.turnPitch * dt);

  // 斜め移動でも速さが変わらないようにする
  const length = Math.max(1, Math.hypot(input.forward, input.right));
  const speed = WALK.speed / length;
  const sin = Math.sin(walker.yaw);
  const cos = Math.cos(walker.yaw);
  const targetX = (-sin * input.forward + cos * input.right) * speed;
  const targetZ = (-cos * input.forward - sin * input.right) * speed;
  const blend = 1 - Math.exp(-WALK.response * dt);
  walker.velocityX += (targetX - walker.velocityX) * blend;
  walker.velocityZ += (targetZ - walker.velocityZ) * blend;

  const moveX = walker.velocityX * dt;
  const moveZ = walker.velocityZ * dt;
  const steps = Math.max(1, Math.ceil(Math.hypot(moveX, moveZ) / WALK.maxStep));
  for (let i = 0; i < steps; i++) {
    // 片方ずつ動かし、ぶつかっても壁に沿って進めるようにする
    if (isBlocked(walker.x + moveX / steps, walker.z)) walker.velocityX = 0;
    else walker.x += moveX / steps;
    if (isBlocked(walker.x, walker.z + moveZ / steps)) walker.velocityZ = 0;
    else walker.z += moveZ / steps;
  }
};
