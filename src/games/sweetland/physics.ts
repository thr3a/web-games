import type RAPIER from '@dimforge/rapier3d-compat';
import type { Collider, ColliderDesc, RigidBody, World } from '@dimforge/rapier3d-compat';
import type { Params } from './params';

// three.js にも依存しない、物理と状態機械だけのモジュール（Node でも動かせる）。
// 座標: 柱の中心が原点、y が上。自分の席はプレイヤーから見て +z 側にあり、プレイヤーは -z を向いて覗き込む。
// 旋回角（yaw）は +z から +x（プレイヤーから見て右）へ回る向きを正とする。1 単位 = 1cm。

type Rapier = typeof RAPIER;

const DEG = Math.PI / 180;

export const LAYOUT = {
  columnRadius: 18,
  columnHeight: 100,
  poolRadius: 50,
  poolWallHeight: 10,
  poolWallThickness: 2,
  // プールの外側の受け皿。外に向かって少し上がっていて、落ちた飴はプールへ転がり戻る。
  apronOuterRadius: 64,
  apronInnerHeight: 10,
  apronOuterHeight: 15,
  apronSegments: 72,
  domeHeight: 46,
  // 獲得口: 自分の席の正面、プール外壁より外の扇形
  chuteHalfAngle: (17.5 * Math.PI) / 180,
  // 下段（固定）。奥側は柱の中まで伸びていて、上段の下に潜る。
  lowerHalfWidth: 14,
  lowerTop: 18,
  lowerThickness: 2,
  lowerFront: 54,
  // 上段（プッシャー）。下段の上を前後に滑る。
  upperHalfWidth: 12,
  upperTop: 24,
  upperLength: 32,
  upperCenterZ: 15,
  // 柱の前のブロック。上段はこの下に潜り込み、乗っている飴はここで止められて前へずれていく。
  blockFront: 18.6,
  blockBack: 6,
  blockTop: 44,
  blockHalfWidth: 13.5,
  // プールの寄せ板（固定）。回る床に乗った飴を板に沿って滑らせ、ショベルが沈む半径の帯へ寄せる。
  // ここに飴がせき止められて、溜まりもできる。[半径, 角度(度)] の始点と終点。
  guides: [
    { from: [51, -82], to: [35, -52] },
    { from: [17, 104], to: [35, 130] }
  ],
  guideHeight: 7,
  guideThickness: 1.2
} as const;

export const guideSegment = (guide: (typeof LAYOUT.guides)[number]) => {
  const [r0, a0] = guide.from;
  const [r1, a1] = guide.to;
  const x0 = r0 * Math.sin(a0 * DEG);
  const z0 = r0 * Math.cos(a0 * DEG);
  const x1 = r1 * Math.sin(a1 * DEG);
  const z1 = r1 * Math.cos(a1 * DEG);
  return {
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    length: Math.hypot(x1 - x0, z1 - z0),
    yaw: Math.atan2(x1 - x0, z1 - z0)
  };
};

export type ShovelPhase = 'idle' | 'descend' | 'dwell' | 'rise' | 'return' | 'hold' | 'drop';

export type ShovelPose = {
  yaw: number;
  armAngle: number;
  tilt: number;
  // 本体の板とちりとりの向き（絶対角）。アームが旋回しても回らず、席の棚に対して決まった向きを保つ。
  panYaw: number;
  // 蝶番（ちりとりの付け根）の位置
  hinge: { x: number; y: number; z: number };
  // アームの先端（本体の板の上端）
  tip: { r: number; y: number };
};

export type Candy = { id: number; body: RigidBody; color: number };

export type Zone = 'pool' | 'upper' | 'lower' | 'shovel' | 'other';
export type ZoneCounts = Record<Zone, number>;

export type SimEvent = { type: 'collect'; color: number } | { type: 'scooped'; count: number } | { type: 'opened' };

export type Sim = {
  readonly candies: Candy[];
  step: (h: number) => void;
  press: () => void;
  time: () => number;
  phase: () => ShovelPhase;
  pose: () => ShovelPose;
  poolAngle: () => number;
  pusherOffset: () => number;
  openRemain: () => number;
  sessionCount: () => number;
  // 自動投下までの残り秒数（保持中のみ意味がある）
  autoDropRemain: () => number;
  zoneCounts: () => ZoneCounts;
  // 盤面の外へ出て戻した数（取りこぼしの検出用）
  rescued: () => number;
  collected: () => number;
  initialCount: () => number;
  drainEvents: () => SimEvent[];
  applyLiveParams: () => void;
  dispose: () => void;
};

export const CANDY_COLORS = [
  0xff4d6d, 0xff9f1c, 0xffd23f, 0x7bd389, 0x3bb4f2, 0x9b5de5, 0xf15bb5, 0x00c2a8, 0xff6f3c, 0xe63946, 0x8ac926, 0x4361ee
];

const smooth = (s: number) => s * s * (3 - 2 * s);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// 最下点のアーム角は「降りる深さ」から逆算する
const bottomArmAngle = (p: Params) => {
  const sin = (p.bottomHeight + p.bodyLength - p.armPivotHeight) / p.armLength;
  return Math.asin(Math.min(1, Math.max(-1, sin)));
};

// seatYaw は席の向き（自分の席は 0）。ちりとりの向きは席の棚を基準にする。
export const armToPose = (p: Params, yaw: number, armAngle: number, tilt: number, seatYaw = 0): ShovelPose => {
  const tipR = p.armPivotRadius + p.armLength * Math.cos(armAngle);
  const tipY = p.armPivotHeight + p.armLength * Math.sin(armAngle);
  const hingeY = tipY - p.bodyLength;
  return {
    yaw,
    armAngle,
    tilt,
    panYaw: seatYaw + p.dustpanYaw * DEG,
    hinge: { x: tipR * Math.sin(yaw), y: hingeY, z: tipR * Math.cos(yaw) },
    tip: { r: tipR, y: tipY }
  };
};

// 状態と経過時間からショベルの姿勢を決める。
// ちりとりはアームが旋回しても回らず、棚の側へ張り出したままになる。柱の周りを回る途中で、張り出した先が
// 柱や柱の前のブロックに食い込まないように、回るのは「上げた角度」（柱から一番離れて、棚の飴より高い位置）のときだけにする。
// 降りるとき: 傾きを戻す → 外へ出る → 回る → 沈む。戻るとき: 回る → 柱側へ寄る。
export const shovelPose = (p: Params, phase: ShovelPhase, t: number, tiltFrom: number, tiltNow: number): ShovelPose => {
  const wait = p.armAngleWait * DEG;
  const bottom = bottomArmAngle(p);
  const lift = p.armAngleLift * DEG;
  const yawWait = p.yawWait * DEG;
  const yawBottom = p.yawBottom * DEG;
  // s の a〜b の区間を 0〜1 になめらかに写す
  const span = (s: number, a: number, b: number) => smooth(clamp01((s - a) / (b - a)));
  if (phase === 'descend') {
    const s = clamp01(t / p.descendSec);
    const tilt = lerp(tiltFrom, 0, span(s, 0, 0.3));
    const arm = lerp(wait, lift, span(s, 0.1, 0.4)) + (bottom - lift) * span(s, 0.65, 1);
    return armToPose(p, lerp(yawWait, yawBottom, span(s, 0.3, 0.8)), arm, tilt);
  }
  if (phase === 'dwell') return armToPose(p, yawBottom, bottom, 0);
  if (phase === 'rise') {
    const s = clamp01(t / p.riseSec);
    return armToPose(p, yawBottom, lerp(bottom, lift, smooth(s)), 0);
  }
  if (phase === 'return') {
    const s = clamp01(t / p.returnSec);
    return armToPose(p, lerp(yawBottom, yawWait, span(s, 0, 0.6)), lerp(lift, wait, span(s, 0.45, 1)), 0);
  }
  if (phase === 'hold') return armToPose(p, yawWait, wait, 0);
  if (phase === 'drop') {
    const s = clamp01(t / p.dropTiltSec);
    return armToPose(p, yawWait, wait, lerp(0, p.dropTilt * DEG, smooth(s)));
  }
  return armToPose(p, yawWait, wait, tiltNow);
};

const yawQuat = (yaw: number) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });

// yaw（y 軸まわり）のあとに、ちりとりの蝶番（ローカル x 軸）まわりに tilt 回す
const yawTiltQuat = (yaw: number, tilt: number) => {
  const sy = Math.sin(yaw / 2);
  const cy = Math.cos(yaw / 2);
  const sx = Math.sin(tilt / 2);
  const cx = Math.cos(tilt / 2);
  // q = qy * qx
  return { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx };
};

// 局所座標の点を yaw と tilt で回して world へ（ちりとりの中にあるかの判定用に逆変換も用意する）
const toDustpanLocal = (pose: ShovelPose, x: number, y: number, z: number) => {
  const yaw = pose.panYaw;
  const dx = x - pose.hinge.x;
  const dy = y - pose.hinge.y;
  const dz = z - pose.hinge.z;
  // y 軸まわりに -yaw
  const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  // x 軸まわりに -tilt
  const c = Math.cos(pose.tilt);
  const s = Math.sin(pose.tilt);
  return { x: lx, y: dy * c + lz * s, z: -dy * s + lz * c };
};

// 乱数は盤面の再現性のためにシード付きにする
export const createRandom = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
};

const gaussian = (rand: () => number) => {
  const u = Math.max(1e-9, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
};

export const createSim = (R: Rapier, params: Params, seed = 1): Sim => {
  const L = LAYOUT;
  const rand = createRandom(seed);
  const world: World = new R.World({ x: 0, y: -params.gravity, z: 0 });
  // cm 単位なら本来 100 だが、許容誤差が広がって接触が増え、極端に重くなる。
  world.lengthUnit = params.lengthUnit;

  const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
  const staticColliders: Collider[] = [];
  const addStatic = (desc: ColliderDesc, body: RigidBody = fixed) => {
    const collider = world.createCollider(desc, body);
    staticColliders.push(collider);
    return collider;
  };

  // 柱
  addStatic(R.ColliderDesc.cylinder(L.columnHeight / 2, L.columnRadius).setTranslation(0, L.columnHeight / 2 - 4, 0));
  // 柱の前のブロック（上段がこの下に潜る）
  const blockDepth = L.blockFront - L.blockBack;
  const blockBottom = L.upperTop + 0.3;
  const blockCollider = addStatic(
    R.ColliderDesc.cuboid(L.blockHalfWidth, (L.blockTop - blockBottom) / 2, blockDepth / 2).setTranslation(
      0,
      (L.blockTop + blockBottom) / 2,
      L.blockBack + blockDepth / 2
    )
  );
  // 下段
  const lowerDepth = L.lowerFront;
  const lowerCollider = addStatic(
    R.ColliderDesc.cuboid(L.lowerHalfWidth, L.lowerThickness / 2, lowerDepth / 2).setTranslation(
      0,
      L.lowerTop - L.lowerThickness / 2,
      lowerDepth / 2
    )
  );
  // プールの外壁（固定。回る床との速度差で飴が寄る）
  const wallSegments = 48;
  for (let i = 0; i < wallSegments; i++) {
    const a = ((i + 0.5) / wallSegments) * Math.PI * 2;
    const r = L.poolRadius + L.poolWallThickness / 2;
    const half = (Math.PI * r) / wallSegments + 0.2;
    addStatic(
      R.ColliderDesc.cuboid(half, L.poolWallHeight / 2 + 1, L.poolWallThickness / 2)
        .setTranslation(r * Math.sin(a), L.poolWallHeight / 2 - 1, r * Math.cos(a))
        .setRotation(yawQuat(a))
    );
  }
  // 受け皿（獲得口の扇形は抜いて、そこは開閉するふたにする）
  const lid = world.createRigidBody(R.RigidBodyDesc.fixed());
  const apronColliders: Collider[] = [];
  const apronSlice = (a0: number, a1: number) => {
    const pts: number[] = [];
    for (const a of [a0, a1]) {
      for (const [r, h] of [
        [L.poolRadius, L.apronInnerHeight],
        [L.apronOuterRadius + 2, L.apronOuterHeight + 0.7]
      ]) {
        pts.push(r * Math.sin(a), h, r * Math.cos(a));
        pts.push(r * Math.sin(a), h - 2, r * Math.cos(a));
      }
    }
    return R.ColliderDesc.convexHull(new Float32Array(pts));
  };
  for (let i = 0; i < L.apronSegments; i++) {
    const a0 = (i / L.apronSegments) * Math.PI * 2 - Math.PI;
    const a1 = ((i + 1) / L.apronSegments) * Math.PI * 2 - Math.PI;
    const center = (a0 + a1) / 2;
    const desc = apronSlice(a0, a1);
    if (!desc) continue;
    apronColliders.push(addStatic(desc, Math.abs(center) < L.chuteHalfAngle ? lid : fixed));
  }
  // 寄せ板
  if (params.guideCount > 0) {
    for (const guide of L.guides.slice(0, params.guideCount)) {
      const seg = guideSegment(guide);
      addStatic(
        R.ColliderDesc.cuboid(L.guideThickness / 2, L.guideHeight / 2, seg.length / 2)
          .setTranslation(seg.x, L.guideHeight / 2, seg.z)
          .setRotation(yawQuat(seg.yaw))
      );
    }
  }
  // ドームの壁
  const domeSegments = 40;
  for (let i = 0; i < domeSegments; i++) {
    const a = ((i + 0.5) / domeSegments) * Math.PI * 2;
    const r = L.apronOuterRadius + 1;
    const half = (Math.PI * r) / domeSegments + 0.3;
    addStatic(
      R.ColliderDesc.cuboid(half, L.domeHeight / 2, 1)
        .setTranslation(r * Math.sin(a), L.apronInnerHeight + L.domeHeight / 2, r * Math.cos(a))
        .setRotation(yawQuat(a))
    );
  }

  // 回る床
  const pool = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -2, 0));
  // 円柱より箱の方が接触判定が軽い。外へはみ出る角は受け皿の下に隠れる。
  const poolCollider = world.createCollider(
    R.ColliderDesc.cuboid(L.apronOuterRadius + 4, 2, L.apronOuterRadius + 4),
    pool
  );

  // 上段（プッシャー）
  const upperThickness = L.upperTop - L.lowerTop - 0.08;
  const upper = world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, L.upperTop - upperThickness / 2, L.upperCenterZ)
  );
  const upperCollider = world.createCollider(
    R.ColliderDesc.cuboid(L.upperHalfWidth, upperThickness / 2, L.upperLength / 2),
    upper
  );

  // ショベル: 本体の板と、蝶番で傾くちりとりは別のボディにする
  const shovelBody = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  const dustpan = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  const shovelColliders: Collider[] = [];
  const W = params.dustpanWidth / 2;
  const D = params.dustpanDepth;
  const plate = 0.9;
  // 本体の板は蝶番の後ろ側（柱側）に立つ
  shovelColliders.push(
    world.createCollider(
      R.ColliderDesc.cuboid(W, params.bodyLength / 2, plate / 2).setTranslation(0, params.bodyLength / 2, -plate / 2),
      shovelBody
    )
  );
  // ちりとりの底板
  shovelColliders.push(
    world.createCollider(R.ColliderDesc.cuboid(W, plate / 2, D / 2).setTranslation(0, -plate / 2, D / 2), dustpan)
  );
  // 左右の三角の側板（奥が高く、手前に向かって低くなる）
  if (params.sideHeight > 0) {
    for (const side of [-1, 1]) {
      const x0 = side * W;
      const x1 = side * (W - plate);
      const pts = new Float32Array([
        x0,
        -plate,
        0,
        x0,
        params.sideHeight,
        0,
        x0,
        -plate,
        D,
        x1,
        -plate,
        0,
        x1,
        params.sideHeight,
        0,
        x1,
        -plate,
        D
      ]);
      const desc = R.ColliderDesc.convexHull(pts);
      if (desc) shovelColliders.push(world.createCollider(desc, dustpan));
    }
  }

  // 飴
  const candies: Candy[] = [];
  let nextId = 0;
  const candyColliderDescs = () => {
    const r = params.candyRadius;
    const descs: ColliderDesc[] = [R.ColliderDesc.ball(r)];
    const half = params.earLength / 2;
    for (const side of [-1, 1]) {
      descs.push(R.ColliderDesc.cuboid(half, 0.15, params.earWidth / 2).setTranslation(side * (r * 0.8 + half), 0, 0));
    }
    return descs;
  };
  const randomUpright = () => {
    // 寝た姿勢を中心に、向きはばらばら、傾きは少しだけ
    const yaw = rand() * Math.PI * 2;
    const roll = (rand() - 0.5) * 0.6;
    const cy = Math.cos(yaw / 2);
    const sy = Math.sin(yaw / 2);
    const cr = Math.cos(roll / 2);
    const sr = Math.sin(roll / 2);
    return { x: sy * sr, y: sy * cr, z: cy * sr, w: cy * cr };
  };
  const spawnCandy = (x: number, y: number, z: number, color?: number) => {
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setRotation(randomUpright())
        .setLinearDamping(params.candyLinearDamping)
        .setAngularDamping(params.candyAngularDamping)
        .setCcdEnabled(true)
    );
    for (const desc of candyColliderDescs()) {
      world.createCollider(
        desc.setDensity(params.candyDensity).setFriction(params.candyFriction).setRestitution(params.candyRestitution),
        body
      );
    }
    const candy = {
      id: nextId++,
      body,
      color: color ?? CANDY_COLORS[Math.floor(rand() * CANDY_COLORS.length)]
    };
    candies.push(candy);
    return candy;
  };

  // 重ならないように、近くに既にあれば 1 段上に積む
  const placed: { x: number; y: number; z: number }[] = [];
  const spacing = params.candyRadius * 2 + 0.3;
  const reach = params.candyRadius * 1.6 + params.earLength;
  const stackY = (x: number, baseY: number, z: number) => {
    let y = baseY;
    for (let guard = 0; guard < 40; guard++) {
      const hit = placed.some((p) => Math.abs(p.y - y) < spacing && Math.hypot(p.x - x, p.z - z) < reach);
      if (!hit) break;
      y += spacing;
    }
    placed.push({ x, y, z });
    return y;
  };

  const poolInner = L.columnRadius + params.candyRadius + 1;
  const poolOuter = L.poolRadius - params.candyRadius - 1;
  const randomPoolPoint = () => {
    // 面積が一様になるように半径をとる
    const r = Math.sqrt(lerp(poolInner * poolInner, poolOuter * poolOuter, rand()));
    const a = rand() * Math.PI * 2;
    return { x: r * Math.sin(a), z: r * Math.cos(a) };
  };
  const clumps = Array.from({ length: params.poolClumps }, () => {
    const r = lerp(poolInner + 4, poolOuter - 2, rand());
    const a = rand() * Math.PI * 2;
    return { r, a };
  });
  for (let i = 0; i < params.poolCount; i++) {
    let point = randomPoolPoint();
    if (clumps.length > 0 && rand() < params.clumpRatio) {
      const clump = clumps[Math.floor(rand() * clumps.length)];
      const r = Math.min(poolOuter, Math.max(poolInner, clump.r + gaussian(rand) * params.clumpRadius * 0.5));
      // 溜まりは流れの向きに細長くする
      const a = clump.a + (gaussian(rand) * params.clumpRadius * 1.2) / clump.r;
      point = { x: r * Math.sin(a), z: r * Math.cos(a) };
    }
    spawnCandy(point.x, stackY(point.x, params.candyRadius + 0.2, point.z), point.z);
  }
  const upperBack = L.blockFront + params.candyRadius + 0.5;
  const upperFront = L.upperCenterZ + L.upperLength / 2 - params.pusherStroke / 2 - params.candyRadius;
  for (let i = 0; i < params.upperCount; i++) {
    const x = (rand() * 2 - 1) * (L.upperHalfWidth - 2.5);
    const z = lerp(upperBack, Math.max(upperBack, upperFront), rand());
    spawnCandy(x, stackY(x, L.upperTop + params.candyRadius + 0.2, z), z);
  }
  const lowerBack = L.upperCenterZ + L.upperLength / 2 + params.pusherStroke / 2 + params.candyRadius;
  for (let i = 0; i < params.lowerCount; i++) {
    const x = (rand() * 2 - 1) * (L.lowerHalfWidth - 2.5);
    // 縁に近いほど少なく、ただし縁ぎりぎりにも少しある
    const z = lerp(lowerBack, L.lowerFront - params.candyRadius * 0.6, rand() ** 0.8);
    spawnCandy(x, stackY(x, L.lowerTop + params.candyRadius + 0.2, z), z);
  }
  const initialCount = candies.length;

  // 状態
  let time = 0;
  let poolAngle = 0;
  let pusherPhase = 0;
  let phase: ShovelPhase = 'idle';
  let phaseTime = 0;
  let tiltFrom = params.dropTilt * DEG;
  let currentPose = shovelPose(params, 'idle', 0, tiltFrom, tiltFrom);
  let openRemain = 0;
  let sessionCount = 0;
  let collected = 0;
  let rescued = 0;
  let events: SimEvent[] = [];

  const pusherZ = () => L.upperCenterZ + (params.pusherStroke / 2) * Math.sin(pusherPhase);

  const placeShovel = (pose: ShovelPose, immediate: boolean) => {
    const bodyRot = yawQuat(pose.panYaw);
    const panRot = yawTiltQuat(pose.panYaw, pose.tilt);
    if (immediate) {
      shovelBody.setTranslation(pose.hinge, true);
      shovelBody.setRotation(bodyRot, true);
      dustpan.setTranslation(pose.hinge, true);
      dustpan.setRotation(panRot, true);
      return;
    }
    shovelBody.setNextKinematicTranslation(pose.hinge);
    shovelBody.setNextKinematicRotation(bodyRot);
    dustpan.setNextKinematicTranslation(pose.hinge);
    dustpan.setNextKinematicRotation(panRot);
  };
  placeShovel(currentPose, true);

  const applyLiveParams = () => {
    world.gravity = { x: 0, y: -params.gravity, z: 0 };
    world.numSolverIterations = params.solverIterations;
    poolCollider.setFriction(params.poolFriction);
    upperCollider.setFriction(params.shelfFriction);
    lowerCollider.setFriction(params.shelfFriction);
    blockCollider.setFriction(params.shelfFriction);
    // 受け皿とふたは滑りやすくして、落ちた飴がプールへ転がり戻るようにする
    for (const c of apronColliders) c.setFriction(params.apronFriction);
    for (const c of shovelColliders) c.setFriction(params.shovelFriction);
    for (const candy of candies) {
      candy.body.setLinearDamping(params.candyLinearDamping);
      candy.body.setAngularDamping(params.candyAngularDamping);
      for (let i = 0; i < candy.body.numColliders(); i++) {
        const c = candy.body.collider(i);
        c.setFriction(params.candyFriction);
        c.setRestitution(params.candyRestitution);
      }
    }
  };
  applyLiveParams();

  const setPhase = (next: ShovelPhase) => {
    phase = next;
    phaseTime = 0;
  };

  const phaseLength = (p: ShovelPhase) => {
    if (p === 'descend') return params.descendSec;
    if (p === 'dwell') return params.dwellSec;
    if (p === 'rise') return params.riseSec;
    if (p === 'return') return params.returnSec;
    if (p === 'drop') return params.dropTiltSec;
    return Number.POSITIVE_INFINITY;
  };

  const inDustpan = (x: number, y: number, z: number) => {
    const local = toDustpanLocal(currentPose, x, y, z);
    return (
      Math.abs(local.x) < params.dustpanWidth / 2 + 0.5 &&
      local.z > -0.5 &&
      local.z < params.dustpanDepth + 1 &&
      local.y > -0.5 &&
      local.y < Math.max(params.sideHeight, 3) + 6
    );
  };

  const countInDustpan = () => {
    let count = 0;
    for (const candy of candies) {
      const t = candy.body.translation();
      if (inDustpan(t.x, t.y, t.z)) count++;
    }
    return count;
  };

  const advancePhase = () => {
    if (phase === 'descend') return setPhase('dwell');
    if (phase === 'dwell') return setPhase('rise');
    if (phase === 'rise') return setPhase('return');
    if (phase === 'return') {
      events.push({ type: 'scooped', count: countInDustpan() });
      return setPhase('hold');
    }
    if (phase === 'drop') {
      tiltFrom = params.dropTilt * DEG;
      return setPhase('idle');
    }
  };

  const press = () => {
    if (phase === 'idle') {
      if (openRemain <= 0) {
        returnCandiesOnLid();
        openRemain = params.openSec;
        sessionCount = 0;
        events.push({ type: 'opened' });
      }
      tiltFrom = currentPose.tilt;
      setPhase('descend');
      return;
    }
    if (phase === 'hold') setPhase('drop');
  };

  const removeCandy = (index: number) => {
    const [candy] = candies.splice(index, 1);
    world.removeRigidBody(candy.body);
  };

  const respawnInPool = (candy: Candy) => {
    const point = randomPoolPoint();
    candy.body.setTranslation({ x: point.x, y: 14, z: point.z }, true);
    candy.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    candy.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  };

  const inChuteSector = (x: number, z: number) =>
    Math.hypot(x, z) > L.poolRadius + 0.5 && Math.abs(Math.atan2(x, z)) < L.chuteHalfAngle;

  // 閉じている間にふたの上に残った飴は、開いた瞬間に穴へ落ちて獲得になってしまうので、先にプールへ戻す
  const returnCandiesOnLid = () => {
    for (const candy of candies) {
      const t = candy.body.translation();
      // 下段の縁に乗っている飴は対象外（下段の底より低いものだけ）
      if (inChuteSector(t.x, t.z) && t.y < L.lowerTop - L.lowerThickness) respawnInPool(candy);
    }
  };

  const checkCandies = () => {
    for (let i = candies.length - 1; i >= 0; i--) {
      const candy = candies[i];
      const t = candy.body.translation();
      const r = Math.hypot(t.x, t.z);
      if (inChuteSector(t.x, t.z) && t.y < 4) {
        if (openRemain > 0) {
          removeCandy(i);
          collected++;
          sessionCount++;
          events.push({ type: 'collect', color: candy.color });
          continue;
        }
        // 閉じているのに入ってしまった（ふたが閉じる瞬間など）。プールへ戻す。
        respawnInPool(candy);
        continue;
      }
      // 盤面の外に出た飴の安全網。獲得には数えない。
      if (t.y < -15 || r > L.apronOuterRadius + 6 || t.y > 200 || !Number.isFinite(t.x)) {
        rescued++;
        respawnInPool(candy);
      }
    }
  };

  const step = (h: number) => {
    world.timestep = h;
    time += h;
    phaseTime += h;
    if (phaseTime >= phaseLength(phase)) advancePhase();
    if (phase === 'hold' && phaseTime >= params.autoDropSec) setPhase('drop');
    if (openRemain > 0) openRemain = Math.max(0, openRemain - h);
    const lidClosed = openRemain <= 0;
    if (lid.isEnabled() !== lidClosed) lid.setEnabled(lidClosed);

    poolAngle += params.poolSpeed * DEG * h;
    pool.setNextKinematicRotation(yawQuat(poolAngle));
    pusherPhase += ((Math.PI * 2) / params.pusherPeriod) * h;
    upper.setNextKinematicTranslation({ x: 0, y: L.upperTop - upperThickness / 2, z: pusherZ() });

    currentPose = shovelPose(params, phase, phaseTime, tiltFrom, currentPose.tilt);
    placeShovel(currentPose, false);

    world.step();
    checkCandies();
  };

  const zoneCounts = (): ZoneCounts => {
    const counts: ZoneCounts = { pool: 0, upper: 0, lower: 0, shovel: 0, other: 0 };
    const upperFrontNow = pusherZ() + L.upperLength / 2;
    for (const candy of candies) {
      const t = candy.body.translation();
      const r = Math.hypot(t.x, t.z);
      if (inDustpan(t.x, t.y, t.z)) counts.shovel++;
      else if (t.y < L.poolWallHeight && r < L.poolRadius) counts.pool++;
      else if (
        t.y > L.upperTop &&
        t.y < L.upperTop + 8 &&
        Math.abs(t.x) < L.upperHalfWidth + 1 &&
        t.z < upperFrontNow + 1
      )
        counts.upper++;
      else if (
        t.y > L.lowerTop &&
        t.y < L.lowerTop + 8 &&
        Math.abs(t.x) < L.lowerHalfWidth + 1 &&
        t.z < L.lowerFront + 2
      )
        counts.lower++;
      else counts.other++;
    }
    return counts;
  };

  return {
    candies,
    step,
    press,
    time: () => time,
    phase: () => phase,
    pose: () => currentPose,
    poolAngle: () => poolAngle,
    pusherOffset: () => pusherZ() - L.upperCenterZ,
    openRemain: () => openRemain,
    sessionCount: () => sessionCount,
    autoDropRemain: () => (phase === 'hold' ? Math.max(0, params.autoDropSec - phaseTime) : 0),
    zoneCounts,
    rescued: () => rescued,
    collected: () => collected,
    initialCount: () => initialCount,
    drainEvents: () => {
      const out = events;
      events = [];
      return out;
    },
    applyLiveParams,
    dispose: () => world.free()
  };
};
