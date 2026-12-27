// 磔刑像。

import { createBodyFrame } from '../bodyFrame';
import { type Clay, createClay, type Lump } from '../clay';
import { add, cross, normalize, smoothstep, subtract } from '../math';
import type { Mesh } from '../mesh';
import { abs, cos, hypot, max, min, sin, sqrt, valueNoise } from '../noise';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';

const SIDES: Vec2 = [-1, 1];

const JOINTS = {
  shoulder: [
    [-0.17, 7.795, 0.1],
    [0.17, 7.795, 0.1]
  ],
  elbow: [
    [-0.36, 7.98, 0.08],
    [0.36, 7.98, 0.08]
  ],
  wrist: [
    [-0.53, 8.165, 0.045],
    [0.53, 8.165, 0.045]
  ],
  hip: [
    [-0.082, 7.195, 0.12],
    [0.082, 7.195, 0.12]
  ],
  knee: [
    [-0.045, 6.93, 0.47],
    [0.045, 6.94, 0.475]
  ],
  ankle: [
    [-0.032, 6.76, 0.068],
    [0.018, 6.75, 0.096]
  ]
} satisfies Literal;

const modelTorso = (clay: Clay) => {
  clay.egg([0, 7.59, 0.135], [0.156, 0.2, 0.125], 0.03, [1, 0, 0], [0, 1, -0.2]);
  clay.egg([0, 7.72, 0.105], [0.15, 0.115, 0.09], 0.04);
  clay.limb([0, 7.52, 0.12], [0, 7.25, 0.115], 0.095, 0.1, 0.07, [[1, 0, 0], 1.36]);
  clay.egg([0, 7.215, 0.11], [0.15, 0.095, 0.1], 0.05);
  for (const side of SIDES) {
    const [x, y, z] = JOINTS.shoulder[side < 0 ? 0 : 1];
    clay.egg([side * 0.072, 7.665, 0.215], [0.072, 0.055, 0.024], 0.04, [1, side * 0.35, -side * 0.4], [0, 1, -0.35]);
    clay.limb([side * 0.1, 7.665, 0.185], [x + side * 0.035, y + 0.005, z + 0.008], 0.036, 0.034, 0.05);
    clay.limb([side * 0.122, 7.52, 0.09], [x + side * 0.01, y - 0.02, z - 0.02], 0.034, 0.046, 0.06);
    clay.limb([side * 0.03, 7.84, 0.08], [x - side * 0.02, y + 0.03, z - 0.012], 0.05, 0.043, 0.05);
    clay.limb([side * 0.018, 7.765, 0.195], [side * 0.125, 7.825, 0.155], 0.011, 0.011, 0.02);
    clay.egg([side * 0.07, 7.505, 0.2], [0.07, 0.065, 0.066], 0.04);
    clay.rope(
      [
        [side * 0.012, 7.59, 0.262, 0.006],
        [side * 0.045, 7.525, 0.266, 0.014],
        [side * 0.094, 7.46, 0.23, 0.016],
        [side * 0.13, 7.42, 0.15, 0.012]
      ],
      0.024
    );
    for (let i = 0; i < 6; i++) {
      const y2 = 7.66 - i * 0.036 + valueNoise(i * 2.3, side * 5, 1) * 0.004;
      const halfWidth = 0.147 - max(0, i - 3) * 0.004;
      const radius = 0.0065 + 0.002 * valueNoise(i * 3.1, side * 2, 6);
      clay.rope(
        [
          [side * halfWidth, y2 + 0.03, 0.07, 0.004],
          [side * (halfWidth + 0.006), y2 + 0.012, 0.135, radius * 0.8],
          [side * (halfWidth * 0.9 + 0.002), y2 - 0.012, 0.205, radius * 1.2],
          [side * 0.066, y2 - 0.014, 0.252, 0.003]
        ],
        0.01
      );
    }
    clay.egg([side * 0.066, 7.17, 0.085], [0.076, 0.09, 0.078], 0.045);
    for (const y of [7.42, 7.365]) {
      clay.egg([side * 0.032, y, 0.204], [0.032, 0.027, 0.014], 0.022);
    }
  }
  clay.egg([0, 7.465, 0.28], [0.052, 0.062, 0.044], 0.035, undefined, undefined, true);
  clay.limb([0, 7.72, 0.236], [0, 7.6, 0.268], 0.007, 0.006, 0.02, undefined, true);
  clay.egg([0, 7.33, 0.228], [0.007, 0.01, 0.012], 0.01, undefined, undefined, true);
  clay.egg([0, 7.785, 0.2], [0.014, 0.014, 0.014], 0.016, undefined, undefined, true);
};

const modelArm = (clay: Clay, which: number) => {
  const point = JOINTS.shoulder[which];
  const point2 = JOINTS.elbow[which];
  const point3 = JOINTS.wrist[which];
  const side = which ? 1 : -1;
  const upper = createBodyFrame(point, subtract(point2, point), [0, -0.2, 1]);
  const lower = createBodyFrame(point2, subtract(point3, point2), [0, -0.1, 1]);
  const y = hypot(...subtract(point2, point)) * 100;
  const y2 = hypot(...subtract(point3, point2)) * 100;
  upper.limb(clay, [0, 0, 0], [0, y, 0], 4.5, 3.3, 3);
  upper.egg(clay, [side * 1.2, 1, 0.2], [4.4, 7.5, 4.2], 2.5);
  upper.egg(clay, [side * 0.4, y * 0.52, 1.5], [2.7, 8, 2.4], 1.6);
  upper.egg(clay, [-side * 1.7, y * 0.45, -0.8], [2.6, 8.5, 2.7], 1.8);
  upper.egg(clay, [-side * 0.6, y, -0.9], [2.6, 2.6, 2.4], 1.6);
  lower.limb(clay, [0, 0, 0], [0, y2, 0], 3, 2, 1.8);
  lower.egg(clay, [side * 1.1, 6, 0.5], [2.3, 7.4, 2.2], 1.6);
  lower.egg(clay, [-side * 1, 6.5, 0], [2.2, 7.6, 2.3], 1.6);
  lower.limb(clay, [-0.4, y2 * 0.55, 1.6], [-0.3, y2, 1.5], 0.45, 0.4, 0.7);
  lower.limb(clay, [0.6, y2 * 0.55, 1.6], [0.5, y2, 1.45], 0.4, 0.35, 0.7);
};

const modelHand = (clay: Clay, which: number) => {
  const side = which ? 1 : -1;
  const hand = createBodyFrame(JOINTS.wrist[which], [side * 0.16, 1, -0.06], [0, 0.06, 1], 0.0098);
  hand.limb(clay, [-side * 0.4, -1.4, 0], [0, 2, -0.4], 2.1, 2.1, 1.5);
  hand.egg(clay, [side * 0.1, 5, -1], [4, 5, 1.8], 1.2);
  hand.egg(clay, [-side * 2.4, 3.6, 0.2], [1.6, 3.5, 1.5], 1);
  hand.egg(clay, [side * 2.7, 4.2, 0], [1.4, 3.8, 1.4], 1);
  hand.rope(
    clay,
    [
      [-side * 2.9, 2.8, 0.3, 1.3],
      [-side * 4.4, 5.4, 1.4, 1.02],
      [-side * 3.7, 7.6, 3.1, 0.95],
      [-side * 2, 8.6, 4.1, 0.72]
    ],
    0.8
  );
  for (let i = 0; i < 4; i++) {
    const x = -side * (3 - i * 1.98);
    const length = [4.4, 4.8, 4.5, 3.5][i];
    const radius = [0.95, 1, 0.95, 0.82][i];
    let up = 9.4 - abs(i - 1.2) * 0.4;
    let forward = -0.8;
    let angle = 0.22 + i * 0.24 + valueNoise(i * 2.7, side * 3, 5) * 0.12;
    const chain: Vec4[] = [
      [x * 0.85, up - 2.6, -0.9, radius],
      [x, up, forward, radius * 1.08]
    ];
    for (const [joint, share] of [1, 0.66, 0.52].entries()) {
      up += cos(angle) * length * share;
      forward += sin(angle) * length * share;
      chain.push([x * (1 + (joint + 1) * 0.04), up, forward, radius * (0.96 - joint * 0.09)]);
      angle += [0.7, 0.55, 0.3][joint] * (0.7 + i * 0.28);
    }
    for (let j = 1; j < chain.length; j++) {
      const before = chain[j - 1];
      const after = chain[j];
      hand.limb(
        clay,
        [before[0], before[1], before[2]],
        [after[0], after[1], after[2]],
        before[3],
        after[3] * 0.95,
        0.4
      );
    }
  }
};

const THIGH = normalize(subtract(JOINTS.knee[0], JOINTS.hip[0]));

const modelLegs = (clay: Clay) => {
  for (const which of [0, 1]) {
    const point = JOINTS.hip[which];
    const point2 = JOINTS.knee[which];
    const point3 = JOINTS.ankle[which];
    const side = which ? -1 : 1;
    const thigh = createBodyFrame(point, subtract(point, point2), [0, 0.8, 0.6]);
    const shin = createBodyFrame(point2, subtract(point2, point3), [0, 0.6, 0.8]);
    const thighLength = hypot(...subtract(point, point2)) * 100;
    const shinLength = hypot(...subtract(point2, point3)) * 100;
    thigh.limb(clay, [0, 1, 0], [0, -thighLength, 0], 7.4, 4.4, 3);
    thigh.egg(clay, [0, -thighLength * 0.42, 2], [4.5, 14.5, 4.2], 3);
    thigh.egg(clay, [-side * 2.4, -thighLength * 0.45, 0.6], [4, 14, 4.4], 2.6);
    thigh.egg(clay, [side * 1.8, -thighLength * 0.25, -1], [4.4, 12, 5.2], 3);
    thigh.egg(clay, [0, -thighLength * 0.42, -3.2], [5, 15, 4.6], 3);
    thigh.egg(clay, [0, -thighLength + 0.8, 2.5], [2.8, 3.2, 1.8], 2);
    shin.egg(clay, [0, -1.4, -0.2], [4, 4.8, 4.1], 2.4);
    shin.limb(clay, [0, -3, 3.1], [0, -7, 2.5], 1.1, 1.2, 1.6);
    shin.limb(clay, [0, 0, 0], [0, -shinLength, 0], 3.5, 2.6, 2);
    shin.limb(clay, [side * 0.3, -6, 2], [side * 0.5, -shinLength * 0.86, 0.9], 1.8, 1.4, 2.2);
    shin.egg(clay, [-side * 1.5, -11, -2.2], [3, 9.5, 3.2], 1.8);
    shin.egg(clay, [side * 1.7, -12, -2], [3, 9.4, 3.4], 1.8);
    shin.limb(clay, [0, -shinLength * 0.62, -2.4], [0, -shinLength - 1.5, -2.8], 1.25, 1.1, 1.4);
    shin.egg(clay, [side * 2.4, -shinLength + 0.3, 0], [1.1, 1.4, 1.3], 0.8);
    shin.egg(clay, [-side * 2.3, -shinLength - 0.7, -0.5], [1.1, 1.4, 1.2], 0.8);
  }
  for (const which of [0, 1]) {
    const side = which ? -1 : 1;
    const foot = createBodyFrame(JOINTS.ankle[which], which ? [0.13, 1, 0.1] : [-0.12, 1, 0.08], [0, -0.1, 1]);
    foot.egg(clay, [0, 0.4, -4], [2.7, 4.2, 3.1], 2.2);
    foot.limb(clay, [0, 1, -0.6], [side * 0.3, -11, -4.2], 2.9, 2, 2.6);
    foot.egg(clay, [side * 0.3, -8.5, -4.4], [3.4, 8, 2.8], 2.4);
    foot.egg(clay, [side * 0.5, -14, -5.4], [4.4, 3.4, 2], 1.6);
    for (let i = 0; i < 4; i++) {
      foot.limb(clay, [side * (0.9 - i * 0.5), -4.5, 0.4], [side * (2.8 - i * 1.75), -13.6, -3.4], 0.32, 0.36, 0.7);
    }
    for (const [x0, y0, x1, y1, radius] of [
      [3.4, -15.5, 3.4, -20.4, 1.35],
      [1.4, -16.4, 1.3, -21, 0.98],
      [0, -16.3, -0.3, -20.5, 0.92],
      [-1.5, -15.6, -1.8, -19.3, 0.88],
      [-2.8, -14.6, -3.1, -17.7, 0.84]
    ]) {
      foot.rope(
        clay,
        [
          [side * x0, y0, -4.8, radius * 0.95],
          [side * ((x0 + x1) / 2), (y0 + y1) / 2, -4, radius],
          [side * x1, y1, -5, radius * 0.92]
        ],
        0.45
      );
    }
  }
};

const modelLoincloth = (clay: Clay) => {
  const cloth = createClay();
  cloth.egg([0, 7.215, 0.11], [0.15, 0.095, 0.1], 0.05);
  for (const which of [0, 1]) {
    const side = which ? 1 : -1;
    cloth.egg([side * 0.066, 7.17, 0.085], [0.076, 0.09, 0.078], 0.045);
    cloth.limb(add(JOINTS.hip[which], THIGH, -0.01), add(JOINTS.hip[which], THIGH, 0.2), 0.073, 0.066, 0.05);
  }
  cloth.egg([0, 7.185, 0.215], [0.09, 0.065, 0.075], 0.05, [1, 0, 0], [0, THIGH[2], -THIGH[1]]);
  const clothDistance = blend(cloth.lumps);
  clay.lumps.push({
    far: (x: number, y: number, z: number) => {
      const rough = sqrt(x * x + (y - 7.17) ** 2 + (z - 0.15) ** 2) - 0.27;
      if (rough > 0.05) return rough;
      const along = (y - 7.195) * THIGH[1] + (z - 0.12) * THIGH[2];
      const hem = along - 0.175 + 0.85 * max(0, abs(x) - 0.012);
      const belt = smoothstep(7.2, 7.3, y);
      const folds = 9e-4 * sin((abs(x) * 1.6 + y * 1.2 - z * 0.5) * 80 + 2.5 * valueNoise(x * 11, y * 11, z * 11));
      return max(clothDistance(x, y, z) - 0.004 + 0.012 * belt + folds * (1 - belt), hem * 0.8);
    },
    k: 0.004,
    cut: false
  });
};

const modelHead = (clay: Clay) => {
  const head = createBodyFrame([0.004, 7.915, 0.128], [0.04, 0.8, -0.6], [-0.1, 0.6, 0.8], 0.0106);
  clay.limb([0, 7.75, 0.11], head.at(0, -5, -2), 0.062, 0.056, 0.04);
  for (const side of SIDES) {
    clay.limb(head.at(side * 5, -5.5, -2.5), [side * 0.018, 7.765, 0.19], 0.015, 0.012, 0.022);
  }
  clay.limb(head.at(0, -8, 2.5), [0, 7.775, 0.165], 0.018, 0.015, 0.022);
  head.egg(clay, [0, 2.4, -1.4], [7.2, 8.2, 9], 1);
  head.egg(clay, [0, -1.5, 1.6], [6, 9.6, 6.9], 2);
  head.egg(clay, [0, -8, 4.3], [4.6, 3.9, 4.2], 1.6);
  head.egg(clay, [0, -10.4, 6], [2.6, 1.8, 2.4], 1.4);
  for (const side of SIDES) {
    head.egg(clay, [side * 3.1, 0.3, 8.5], [2.2, 1.35, 1.5], 1, true);
    head.egg(clay, [side * 3.1, 0.2, 7], [1.45, 1.1, 1.2], 0.3);
    head.rope(
      clay,
      [
        [side * 0.8, 1.6, 8.4, 0.5],
        [side * 2.4, 2.1, 8.3, 0.6],
        [side * 4.2, 1.8, 7.4, 0.6],
        [side * 5.6, 0.6, 5.6, 0.5]
      ],
      1.2
    );
    head.rope(
      clay,
      [
        [side * 1.7, -0.1, 7.7, 0.18],
        [side * 3.1, -0.45, 8.35, 0.22],
        [side * 4.6, -0.1, 7.4, 0.18]
      ],
      0.25
    );
    head.egg(clay, [side * 3.9, -2.9, 6.6], [2.2, 1.8, 1.9], 2);
    head.egg(clay, [side * 4.7, -5.8, 6.4], [1.3, 2, 1.1], 1.6, true);
    head.egg(clay, [side * 1, -4, 8.7], [0.6, 0.65, 0.9], 0.5);
    head.rope(
      clay,
      [
        [side * 6.6, -3, 0.2, 0.55],
        [side * 7.2, -1.2, -0.9, 0.5],
        [side * 7.4, 1, -1.2, 0.5],
        [side * 7.1, 2, 0.1, 0.45],
        [side * 6.6, 0.6, 1, 0.4]
      ],
      0.5
    );
  }
  head.limb(clay, [0, 1.2, 8.1], [0, -3.3, 10.2], 0.65, 0.68, 0.8);
  head.egg(clay, [0, -3.8, 10.1], [0.95, 0.78, 0.85], 0.6);
  head.egg(clay, [0, -6.6, 7.7], [2.5, 1.9, 1.4], 0.9);
  head.rope(
    clay,
    [
      [-1.9, -7, 8, 0.22],
      [0, -6.35, 9.15, 0.42],
      [1.9, -7, 8, 0.22]
    ],
    0.3
  );
  head.rope(
    clay,
    [
      [-1.7, -7.3, 8, 0.22],
      [0, -7.75, 8.9, 0.48],
      [1.7, -7.3, 8, 0.22]
    ],
    0.3
  );
  head.limb(clay, [-1.8, -7.05, 8.9], [1.8, -7.05, 8.9], 0.14, 0.14, 0.12, true);
  for (let i = 0; i < 9; i++) {
    const up = -0.42 + i * 0.33;
    const count = [7, 9, 10, 10, 10, 9, 8, 7, 5][i];
    for (let j = 0; j < count; j++) {
      const angle = ((j + 0.5) / count - 0.5) * (i < 2 ? 2.7 : 2.9) + valueNoise(i, j, 1) * 0.1;
      const tilt = up + valueNoise(j, i, 4) * 0.12;
      const point: Vec3 = [sin(angle), cos(angle) * sin(tilt + 0.75), cos(angle) * cos(tilt + 0.75)];
      const point2: Vec3 = [point[0] * 7.3, 2.4 + point[1] * 8.3, -1.4 + point[2] * 9.1];
      if (point[2] > 0.42 && point2[1] < 6.4) continue;
      const angle2 = valueNoise(j * 1.7, i * 2.1, 9) * 3;
      const point3 = normalize(cross(point, [0.2, sin(angle2), cos(angle2)]));
      const point4 = cross(point, point3);
      const curl = (angle: number, radius: number, lift: number, thick: number): Vec4 => [
        point2[0] + (point3[0] * cos(angle) + point4[0] * sin(angle)) * radius + point[0] * lift,
        point2[1] + (point3[1] * cos(angle) + point4[1] * sin(angle)) * radius + point[1] * lift,
        point2[2] + (point3[2] * cos(angle) + point4[2] * sin(angle)) * radius + point[2] * lift,
        thick
      ];
      head.rope(
        clay,
        [curl(0, 1.5, -0.1, 0.72), curl(1.7, 1.25, 0.45, 0.78), curl(3.4, 1.1, 0.5, 0.7), curl(5, 0.7, 0.35, 0.5)],
        0.35
      );
    }
  }
};

const blend =
  (lumps: Lump[]) =>
  (x: number, y: number, z: number): number => {
    let near = 9;
    for (const { far, k, cut } of lumps) {
      const distance = far(x, y, z);
      if (cut) {
        const overlap = max(0, k - abs(near + distance)) / k;
        near = max(near, -distance) + overlap * overlap * k * 0.25;
      } else {
        const overlap = max(0, k - abs(near - distance)) / k;
        near = min(near, distance) - overlap * overlap * k * 0.25;
      }
    }
    if (abs(near) < 0.02) {
      near += 0.0011 * valueNoise(x * 31, y * 31, z * 31) + 6e-4 * valueNoise(x * 83, y * 83, z * 83);
    }
    return near;
  };

export const meshClay = (
  skinMesh: Mesh,
  lumps: Lump[],
  point: Vec3,
  point2: Vec3,
  cell: number,
  place: (point: Vec3) => Vec3,
  keep: (point: Vec3) => boolean
) => {
  const [nx, ny, nz] = [0, 1, 2].map((index) => Math.ceil((point2[index] - point[index]) / cell / 16) * 16);
  const strideX = nx + 1;
  const strideY = ny + 1;
  const at = (x: number, y: number, z: number) => x + strideX * (y + strideY * z);
  const field = new Float32Array(strideX * strideY * (nz + 1)).fill(1);
  const corners = new Int32Array(field.length).fill(-1);
  const tiny = min(0.002, cell * 0.3);
  const visit = (x0: number, y0: number, z0: number, size: number, lumps2: Lump[]) => {
    const reach = (cell * size * sqrt(3)) / 2;
    const centerX = point[0] + (x0 + size / 2) * cell;
    const centerY = point[1] + (y0 + size / 2) * cell;
    const centerZ = point[2] + (z0 + size / 2) * cell;
    const closeLumps = lumps2.filter((lump) => lump.far(centerX, centerY, centerZ) < reach * 1.2 + lump.k);
    if (!closeLumps.some((lump) => !lump.cut)) return;
    if (size > 4) {
      const part = size / 4;
      for (let i = 0; i < 64; i++) {
        visit(x0 + (i & 3) * part, y0 + ((i >> 2) & 3) * part, z0 + (i >> 4) * part, part, closeLumps);
      }
      return;
    }
    const fieldAt = blend(closeLumps);
    const middle = fieldAt(centerX, centerY, centerZ);
    if (!(abs(middle) > reach * 1.5 + 0.01)) {
      for (let i = z0; i <= z0 + size; i++) {
        for (let j = y0; j <= y0 + size; j++) {
          for (let k = x0; k <= x0 + size; k++) {
            const slot = at(k, j, i);
            if (field[slot] === 1) {
              field[slot] = fieldAt(point[0] + k * cell, point[1] + j * cell, point[2] + i * cell);
            }
          }
        }
      }
      for (let i = z0; i < z0 + size; i++) {
        for (let j = y0; j < y0 + size; j++) {
          for (let k = x0; k < x0 + size; k++) {
            placeCorner(k, j, i, fieldAt);
          }
        }
      }
    }
  };
  const cube = new Float32Array(8);
  const placeCorner = (x0: number, y0: number, z0: number, fieldAt: (x: number, y: number, z: number) => number) => {
    let inside = 0;
    for (let i = 0; i < 8; i++) {
      cube[i] = field[at(x0 + (i & 1), y0 + ((i >> 1) & 1), z0 + (i >> 2))];
      if (cube[i] < 0) {
        inside++;
      }
    }
    if (!inside || inside === 8) return;
    let x = 0;
    let y = 0;
    let z = 0;
    let crossings = 0;
    for (let i = 0; i < 8; i++) {
      for (let axis = 1; axis < 8; axis *= 2) {
        if (i & axis || cube[i] < 0 === cube[i | axis] < 0) continue;
        const share = cube[i] / (cube[i] - cube[i | axis]);
        x += (i & 1) + (axis === 1 ? share : 0);
        y += ((i >> 1) & 1) + (axis === 2 ? share : 0);
        z += (i >> 2) + (axis === 4 ? share : 0);
        crossings++;
      }
    }
    x = point[0] + (x0 + x / crossings) * cell;
    y = point[1] + (y0 + y / crossings) * cell;
    z = point[2] + (z0 + z / crossings) * cell;
    if (!keep([x, y, z])) return;
    const point2: Vec3 = [0, 0, 0];
    for (let i = 0; i < 8; i++) {
      point2[0] += i & 1 ? cube[i] : -cube[i];
      point2[1] += i & 2 ? cube[i] : -cube[i];
      point2[2] += i & 4 ? cube[i] : -cube[i];
    }
    const point3 = normalize(point2);
    const push = -max(-cell * 0.5, min(cell * 0.5, fieldAt(x, y, z) / max(0.5, hypot(...point2) / (4 * cell))));
    x += point3[0] * push;
    y += point3[1] * push;
    z += point3[2] * push;
    const d0 = fieldAt(x + tiny, y - tiny, z - tiny);
    const d1 = fieldAt(x - tiny, y - tiny, z + tiny);
    const d2 = fieldAt(x - tiny, y + tiny, z - tiny);
    const d3 = fieldAt(x + tiny, y + tiny, z + tiny);
    const point4 = normalize([d0 - d1 - d2 + d3, -d0 - d1 + d2 + d3, -d0 + d1 - d2 + d3]);
    corners[at(x0, y0, z0)] = skinMesh.corner(place([x, y, z]), point4, x, y);
  };
  for (let z4 = 0; z4 < nz; z4 += 16) {
    for (let y4 = 0; y4 < ny; y4 += 16) {
      for (let x4 = 0; x4 < nx; x4 += 16) {
        visit(x4, y4, z4, 16, lumps);
      }
    }
  }
  const addQuad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    const cornerA = corners[a];
    const cornerB = corners[b];
    const cornerC = corners[c];
    const cornerD = corners[d];
    if (!(min(cornerA, cornerB, cornerC, cornerD) < 0)) {
      if (flip) {
        skinMesh.tri(cornerA, cornerC, cornerB);
        skinMesh.tri(cornerA, cornerD, cornerC);
      } else {
        skinMesh.tri(cornerA, cornerB, cornerC);
        skinMesh.tri(cornerA, cornerC, cornerD);
      }
    }
  };
  for (let i = 1; i < nz; i++) {
    for (let j = 1; j < ny; j++) {
      for (let k = 1; k < nx; k++) {
        if (corners[at(k, j, i)] < 0) continue;
        const inside = field[at(k, j, i)] < 0;
        if (inside !== field[at(k + 1, j, i)] < 0) {
          addQuad(at(k, j - 1, i - 1), at(k, j, i - 1), at(k, j, i), at(k, j - 1, i), !inside);
        }
        if (inside !== field[at(k, j + 1, i)] < 0) {
          addQuad(at(k - 1, j, i - 1), at(k - 1, j, i), at(k, j, i), at(k, j, i - 1), !inside);
        }
        if (inside !== field[at(k, j, i + 1)] < 0) {
          addQuad(at(k - 1, j - 1, i), at(k, j - 1, i), at(k, j, i), at(k - 1, j, i), !inside);
        }
      }
    }
  }
};

export const buildCrucifiedFigure = (skinMesh: Mesh, depth: number, high: boolean) => {
  const clay = createClay();
  modelTorso(clay);
  modelArm(clay, 0);
  modelArm(clay, 1);
  modelLegs(clay);
  modelHand(clay, 0);
  modelHand(clay, 1);
  modelLoincloth(clay);
  modelHead(clay);
  const place = (point: Vec3): Vec3 => [point[0], point[1], point[2] + depth];
  const details = [
    { box: [-0.12, 0.12, 7.8, 8.07], cell: 0.0072 },
    { box: [-0.66, -0.5, 8.13, 8.42], cell: 0.0085 },
    { box: [0.5, 0.66, 8.13, 8.42], cell: 0.0085 },
    { box: [-0.1, 0.1, 6.48, 6.76], cell: 0.0095 }
  ] satisfies Literal;
  const within = (point: Vec3, [x0, x1, y0, y1]: Vec4, margin: number) =>
    point[0] > x0 - margin && point[0] < x1 + margin && point[1] > y0 - margin && point[1] < y1 + margin;
  const coarse = high ? 1 : 1.97;
  meshClay(skinMesh, clay.lumps, [-0.56, 6.6, -0.02], [0.56, 8.22, 0.58], 0.0179 * coarse, place, (point) =>
    details.every(({ box }) => !within(point, box, 0))
  );
  for (const { box, cell } of details) {
    meshClay(
      skinMesh,
      clay.lumps,
      [box[0] - 0.03, box[2] - 0.03, -0.02],
      [box[1] + 0.03, box[3] + 0.03, 0.32],
      cell * coarse,
      place,
      (point) => within(point, box, 0.018 * coarse)
    );
  }
};
