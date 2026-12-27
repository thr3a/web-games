// ヴォールトの曲面と継ぎ目。

import { add, cross, DOWN, dot, lerp, mix3, normalize, subtract, TAU, UP } from '../math';
import { type Mesh, ring } from '../mesh';
import { BAY, VAULT_HEIGHTS } from '../plan';
import type { FoldedSeamPlan, Seam, VaultEye, ZigzagSeamPlan } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';

export const { hypot, abs, cos, sin, sqrt, atan2, max, min, round, PI } = Math;

export const HALF_BAY = BAY / 2;

export const HIGH_EYES = {
  c: { at: [0, 0], r: 0.78, top: 45, fall: 0.6, rays: 10 },
  m: { at: [0, HALF_BAY], r: 0.95, top: 45.15, fall: 0.71, rays: 12 },
  s: { at: [3.94, HALF_BAY], r: 0.85, top: 44.95, fall: 1.1, rays: 10 },
  t: { at: [6.29, HALF_BAY], r: 0.62, top: 45.1, fall: 0.75, rays: 7 }
} satisfies Literal;

const FALL_BY_ANGLE = {
  ab: [
    [0, 0.21],
    [45, 0.44],
    [90, 0.44],
    [110, 0.28]
  ],
  ac: [
    [0, 0.13],
    [37, 0.245],
    [90, 0.28]
  ],
  bb: [
    [0, 0.23],
    [45, 0.31],
    [90, 0.33],
    [112, 0.3],
    [140, 0.36],
    [165, 0.25],
    [180, 0.235]
  ],
  bc: [
    [0, 0.17],
    [45, 0.28],
    [90, 0.25],
    [112, 0.22],
    [145, 0.29],
    [180, 0.19]
  ],
  cb: [
    [90, 0.195],
    [138, 0.25],
    [165, 0.225],
    [180, 0.25]
  ],
  cc: [
    [90, 0.18],
    [143, 0.23],
    [180, 0.17]
  ],
  wall: [
    [0, 0.28],
    [60, 0.3],
    [110, 0.3],
    [180, 0.22]
  ]
} satisfies Literal;

export const AISLE_EYES = {
  ab: { at: [7.54, HALF_BAY], r: 0.46, top: VAULT_HEIGHTS.aisle, fall: 0.44, rays: 0, to: FALL_BY_ANGLE.ab },
  ac: { at: [7.54, 0], r: 0.28, top: VAULT_HEIGHTS.aisle, fall: 0.22, rays: 0, to: FALL_BY_ANGLE.ac },
  bb: { at: [11.29, HALF_BAY], r: 0.55, top: VAULT_HEIGHTS.aisle, fall: 0.3, rays: 7, to: FALL_BY_ANGLE.bb },
  bc: { at: [11.29, 0], r: 0.41, top: VAULT_HEIGHTS.aisle, fall: 0.25, rays: 9, to: FALL_BY_ANGLE.bc },
  cb: { at: [15.05, HALF_BAY], r: 0.4, top: VAULT_HEIGHTS.aisle, fall: 0.23, rays: 9, to: FALL_BY_ANGLE.cb },
  cc: { at: [15.05, 0], r: 0.28, top: VAULT_HEIGHTS.aisle, fall: 0.2, rays: 0, to: FALL_BY_ANGLE.cc },
  wall: { at: [8.31, HALF_BAY], r: 0.37, top: VAULT_HEIGHTS.aisle, fall: 0.29, rays: 9, to: FALL_BY_ANGLE.wall }
} satisfies Literal;

const fallAt = (eye: VaultEye, part: number, z: number): Vec2 => {
  const { to, fall = 0 } = eye;
  if (!to) return [fall, 0];
  const angle = atan2(z - eye.at[1], part - eye.at[0]);
  const degrees = (abs(angle) / PI) * 180;
  const next = to.findIndex(([degrees2]) => degrees2 >= degrees);
  if (next <= 0) return [to[next ? to.length - 1 : 0][1], 0];
  const [fromAngle, fromFall] = to[next - 1];
  const [toAngle, toFall] = to[next];
  const angle2 = ((degrees - fromAngle) / (toAngle - fromAngle)) * PI;
  return [
    lerp(fromFall, toFall, (1 - cos(angle2)) / 2),
    (((toFall - fromFall) * sin(angle2)) / 2) * (180 / (toAngle - fromAngle)) * (angle < 0 ? -1 : 1)
  ];
};

export const heightUnder = (eye: VaultEye, part: number, z: number) =>
  eye.top - fallAt(eye, part, z)[0] * sqrt(max(0, (hypot(part - eye.at[0], z - eye.at[1]) / eye.r) ** 2 - 1));

export const onVault = (eye: VaultEye, x: number, z: number): Vec3 => [x, heightUnder(eye, x, z), z];

export const NAVE_POINTS = {
  a1: onVault(HIGH_EYES.c, 0.77, 0.985),
  a2: onVault(HIGH_EYES.m, 0.79, 2.47),
  a3: [3.13, 42.37, 1.6],
  b2: onVault(HIGH_EYES.s, 3.22, 3.02),
  b4: onVault(HIGH_EYES.m, 1.95, 2.98),
  d1: [4.6, 42.12, 1.71],
  d2: onVault(HIGH_EYES.s, 4.71, 3.09),
  d3: onVault(HIGH_EYES.t, 5.32, 3.14),
  e1: [2.66, 42.84, 1.15],
  e2: [3.79, 41.96, 1.3],
  n1: [2.93, 42.72, 0.77],
  n2: [4.02, 41.92, 0.75],
  n3: [3.14, 42.6, 0.39],
  n4: [4.38, 41.8, 0.26],
  n5: [6.1, 40.3, 0],
  f: [3.65, 43.23, 2.15],
  g: [3.96, 43.85, 2.54],
  i: [5.53, 43.4, 2.43],
  j: [5.45, 42.23, 1.67],
  q: [5.4, 41.45, 0.85],
  k: [5.97, 42.42, 1.88],
  k2: [6.64, 42.04, 1.18],
  t1: [6.37, 40, 0],
  t2: [6.88, 40.2, 0.27],
  o: [6.92, 44.5, HALF_BAY],
  ca: [6.9, 42.95, 2.51],
  cc: [6.63, 41.3, 2.12],
  be: [6.8, 40.43, 1.04]
} satisfies Literal;

export const isTriangle = (point: Vec3, point2: Vec3, point3: Vec3) =>
  hypot(...cross(subtract(point2, point), subtract(point3, point))) > 1e-6;

export const vaultSkin = (
  mesh: Mesh,
  eye: VaultEye,
  points: Vec3[],
  point: Vec3,
  { step, rings }: { step: number; rings: number },
  // 端の法線で 0 にそろえる軸。隣の面とのつなぎ目を滑らかに見せる
  creases: (number | undefined)[] = [],
  axes: Vec3 = [0, 2, 1]
) => {
  const [axisU, axisV, axisW] = axes;
  const values = points.map((point) => atan2(point[axisV] - eye.at[1], point[axisU] - eye.at[0]));
  for (let i = 1; i < values.length; i++) {
    for (; values[i] - values[i - 1] > PI; ) {
      values[i] -= TAU;
    }
    for (; values[i] - values[i - 1] < -PI; ) {
      values[i] += TAU;
    }
  }
  const winding = Math.sign(values[values.length - 1] - values[0]);
  const handed = (axisV - axisU + 3) % 3 === 1 ? -winding : winding;
  for (let i = 1; i < values.length; i++) {
    if ((values[i] - values[i - 1]) * winding < 0) {
      values[i] = values[i - 1];
    }
  }
  const border: { p: Vec3; w: number }[] = [];
  points.forEach((point, index) => {
    if (!index) {
      border.push({ p: point, w: values[0] });
      return;
    }
    const point2 = points[index - 1];
    const pieces = max(1, round(hypot(...subtract(point, point2)) / step));
    for (let i = 1; i <= pieces; i++) {
      border.push({ p: mix3(point2, point, i / pieces), w: lerp(values[index - 1], values[index], i / pieces) });
    }
  });
  const last = border.length - 1;
  const values2 = border.map(({ p }) => hypot(p[axisU] - eye.at[0], p[axisV] - eye.at[1]));
  const nearest = max(eye.r * 1.02, min(...values2) * 0.94);
  const skinPoint = (index: number, index2: number): Vec3 => {
    const { p, w } = border[index];
    const inner = eye.rim?.(w) ?? eye.r;
    const share = 0.86 * (index2 / (rings - 1)) ** 1.6;
    const point: Vec3 = [0, 0, 0];
    if (index2 === rings) return p;
    if (eye.fall) {
      const radius = lerp(inner, nearest, (index2 / (rings - 1)) ** 1.6);
      point[axisU] = eye.at[0] + cos(w) * radius;
      point[axisV] = eye.at[1] + sin(w) * radius;
      point[axisW] = heightUnder(eye, point[axisU], point[axisV]);
      return point;
    }
    const riseAt = (radius: number) => sqrt(max(0, (radius / (inner * 0.97)) ** 2 - 1));
    const innerRise = riseAt(inner);
    const u2 = lerp(eye.at[0] + cos(w) * inner, p[axisU], share);
    const v2 = lerp(eye.at[1] + sin(w) * inner, p[axisV], share);
    const span = riseAt(values2[index]) - innerRise;
    const lift = span < 0.05 ? share : (riseAt(hypot(u2 - eye.at[0], v2 - eye.at[1])) - innerRise) / span;
    point[axisU] = u2;
    point[axisV] = v2;
    point[axisW] = lerp(eye.top, p[axisW], min(1, max(0, lift)));
    return point;
  };
  const rows = Array.from({ length: last + 1 }, (_, index) =>
    Array.from({ length: rings + 1 }, (_, index2) => skinPoint(index, index2))
  );
  const rows2 = rows.map((points, index) =>
    points.map((point, index2): Vec3 | null => {
      let point2 = cross(
        subtract(rows[min(last, index + 1)][index2], rows[max(0, index - 1)][index2]),
        subtract(points[min(rings, index2 + 1)], points[max(0, index2 - 1)])
      );
      if (eye.fall) {
        const du = point[axisU] - eye.at[0];
        const dv = point[axisV] - eye.at[1];
        const distance = hypot(du, dv);
        const ratio = distance / eye.r;
        const [fall, turnFall] = fallAt(eye, point[axisU], point[axisV]);
        const radial = -fall / (eye.r ** 2 * sqrt(max(0.02, ratio * ratio - 1)));
        const aroundSlope = (-turnFall * sqrt(max(0, ratio * ratio - 1))) / distance ** 2;
        const point3: Vec3 = [0, 0, 0];
        point3[axisU] = du * radial - dv * aroundSlope;
        point3[axisV] = dv * radial + du * aroundSlope;
        point3[axisW] = -1;
        point2 = handed > 0 ? subtract([0, 0, 0], point3) : point3;
      }
      point2 = normalize(point2);
      for (const [end, axis] of [
        [0, creases[0]],
        [last, creases[1]]
      ]) {
        if (end !== index || axis === undefined || !hypot(...point2)) continue;
        const [x, y, z] = point2;
        return normalize([axis === 0 ? 0 : x, axis === 1 ? 0 : y, axis === 2 ? 0 : z]);
      }
      return hypot(...point2) ? point2 : null;
    })
  );
  let agree = 0;
  for (const points of rows2) {
    for (const point2 of points) {
      if (point2) {
        agree += dot(point2, point);
      }
    }
  }
  const flip = agree < 0 ? -1 : 1;
  const corners = rows.map((points, index) =>
    points.map((point2, index2) => {
      const point3 = rows2[index][index2] ?? normalize([point[0] * flip, point[1] * flip, point[2] * flip]);
      const distance = hypot(point2[axisU] - eye.at[0], point2[axisV] - eye.at[1]);
      return mesh.corner(
        point2,
        [point3[0] * flip, point3[1] * flip, point3[2] * flip],
        distance,
        border[index].w * distance
      );
    })
  );
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < rings; j++) {
      const outline: Vec2[] = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1]
      ];
      for (const point of [
        [0, 1, 2],
        [0, 2, 3]
      ]) {
        const [spot, spot2, spot3] = point.map((corner) => outline[corner]);
        if (!isTriangle(rows[spot[0]][spot[1]], rows[spot2[0]][spot2[1]], rows[spot3[0]][spot3[1]])) continue;
        const [a, b2, c2] = [spot, spot2, spot3].map(([index, ring2]) => corners[index][ring2]);
        if (flip > 0) {
          mesh.tri(a, b2, c2);
        } else {
          mesh.tri(a, c2, b2);
        }
      }
    }
  }
};

export const addFacets = (plain: Mesh, point: Vec3, ...rows: Vec3[][]) => {
  for (const points of rows) {
    for (let i = 1; i < points.length - 1; i++) {
      if (isTriangle(points[0], points[i], points[i + 1])) {
        plain.flat([points[0], points[i], points[i + 1]], point);
      }
    }
  }
};

export const addLampHood = (
  plain: Mesh,
  mesh: Mesh,
  point: Vec3,
  point2: Vec3,
  point3: Vec3,
  point4: Vec3,
  high: boolean,
  scale = 0.55,
  meshes?: Mesh[],
  meshes2?: Mesh[]
) => {
  const inside = (share: number, point: Vec3, raiseMain: number): Vec3 =>
    add(mix3(point2, point4, share), subtract(point, point2), raiseMain * (1 - share));
  const [raiseMain, shareMain] = meshes2 ? [0.62, 0.5] : [0.7, 0.6];
  const points: Vec3[] = [
    inside(0.17, point, raiseMain),
    inside(shareMain, point, 0),
    inside(0.17, point3, raiseMain),
    inside(0.02, point, 0)
  ];
  const point5 = add(inside(0.2, point, 0), UP, scale);
  addFacets(
    plain,
    DOWN,
    [point, point2, points[3]],
    [point, points[3], points[0]],
    [point, points[0], point4],
    [points[0], points[1], point4],
    [point3, point2, points[3]],
    [point3, points[3], points[2]],
    [point3, points[2], point4],
    [points[2], points[1], point4]
  );
  points.forEach((point2, index) => {
    const point3 = points[(index + 1) % 4];
    const point4 = add(subtract(inside(0.25, point, 0), mix3(point2, point3, 0.5)), DOWN);
    if (!meshes) {
      (meshes2?.[(index + 1) % 2] ?? plain).flat([point2, point3, point5], point4);
      return;
    }
    if (index > 1) {
      meshes[0].flat(
        [point2, point3, point5],
        point4,
        [point2, point3, point5].map(() => HOOD_GLOW[0])
      );
      return;
    }
    const [point6, point7] = index ? [point3, point2] : [point2, point3];
    const point8 = mix3(point6, point7, 0.3);
    const point9 = mix3(point5, point7, 0.42);
    meshes[0].flat(
      [point6, point8, point9, point5],
      point4,
      [point6, point8, point9, point5].map(() => HOOD_GLOW[1])
    );
    meshes[1].flat([point8, point7, point9], point4);
  });
  const point6 = add(point5, UP, -0.3);
  const radius = 0.09;
  mesh.flat(
    ring(0, 0, radius, radius, high ? 10 : 6).map(([x, z]): Vec3 => [point6[0] + x, point6[1], point6[2] + z]),
    DOWN
  );
};

export const foldedSeam = (plain: Mesh, seam: FoldedSeamPlan, high: boolean): Seam => {
  const unit = seam.long / 1.93;
  const [nearEye, awayEye] = seam.sides;
  const [nearOut, foldNear, foldFar, awayOut] = seam.over;
  const reach = 0.78;
  const [hangFull, hangHalf] = seam.hang ?? [0.14, 0.08];
  const sagAt = (along: number) => {
    const cosine = cos((along / unit) * TAU);
    return 0.07 + (cosine > 0 ? hangFull : hangHalf) * cosine * cosine;
  };
  const foldPoint = (along: number): Vec3 => {
    const across = lerp(foldNear, foldFar, (1 - cos((along / unit) * TAU)) / 2);
    const point = seam.at(along, across, nearEye);
    const point2 = seam.at(along, across, awayEye);
    return [point[0], min(point[1], point2[1]) - sagAt(along), point[2]];
  };
  const near: Vec3[] = [];
  const away: Vec3[] = [];
  const steps = high ? 4 : 2;
  const values = [0, 0.5, 1, 1.5, seam.long / unit];
  values.forEach((until, index) => {
    const points = Array.from({ length: steps + 1 }, (_, index2) =>
      foldPoint(unit * lerp(values[index - 1] ?? 0, until, index2 / steps))
    );
    if (!index) {
      near.push(seam.at(0, nearOut, nearEye));
      away.push(foldPoint(0));
      return;
    }
    const point = seam.at(unit * (index < 3 ? (index === 1 ? 0 : 1) : index === 3 ? 1 : 2) * reach, nearOut, nearEye);
    const point2 = seam.at(unit * (index < 3 ? 0.5 : 1.5) * reach, awayOut, awayEye);
    if (index === 4) {
      for (let i = 1; i <= steps; i++) {
        plain.flat([point2, points[i - 1], points[i]], DOWN);
      }
      near.push(...points.slice(1));
      away.push(point2, points[steps]);
      return;
    }
    for (let i = 1; i <= steps; i++) {
      plain.flat([point, points[i - 1], points[i]], DOWN);
      plain.flat([point2, points[i - 1], points[i]], DOWN);
    }
    if (index === 1) {
      near.push(points[steps]);
      away.push(point2);
    }
    if (index === 2) {
      near.push(point);
      away.push(points[steps]);
    }
    if (index === 3) {
      near.push(points[steps]);
    }
  });
  return { near, away };
};

export const lastOf = (seam: Seam): Vec3 => seam.near[seam.near.length - 1];

export const zigzagSeam = (plain: Mesh, shade: Mesh, seam: ZigzagSeamPlan, high: boolean): Seam => {
  const [nearEye, awayEye] = seam.sides;
  const middleAt = (along: number, across: number): Vec3 => {
    const point = seam.at(along, across, nearEye);
    const point2 = seam.at(along, across, awayEye);
    return [point[0], (point[1] + point2[1]) / 2, point[2]];
  };
  const waveAt = (along: number) => lerp(seam.seam[0], seam.seam[1], (1 - cos((along / seam.every) * TAU)) / 2);
  const wavePoint = (along: number): Vec3 => middleAt(along, waveAt(along));
  const pitHalf = seam.every * 0.235;
  const tilt = Math.sign(seam.at(0, seam.seam[0], nearEye)[1] - seam.at(0, seam.seam[1], nearEye)[1]);
  const sides: Vec3[][] = [[], []];
  const steps = high ? 3 : 1;
  const stops = Array.from(
    { length: Math.ceil((seam.long / seam.every) * 2) + 1 },
    (_, index) => (index * seam.every) / 2
  );
  stops.forEach((stop, index) => {
    const phase = index % 2;
    const pit = seam.pits[phase];
    const until = min(seam.long, stop + seam.every / 2);
    if (stop > seam.long - 1e-6) return;
    const hasPit = pit !== undefined && stop + pitHalf < seam.long;
    const start = hasPit ? stop + pitHalf : stop;
    if (hasPit) {
      const pitSide = pit > seam.seam[phase] === (seam.seam[1] > seam.seam[0] ? tilt > 0 : tilt < 0) ? 1 : 0;
      const point = middleAt(stop, pit);
      const point2 = wavePoint(stop);
      const point3 = add(mix3(point2, point, 0.2), UP, 0.14);
      for (const way of stop ? [-1, 1] : [1]) {
        const point4 = wavePoint(stop + pitHalf * way);
        addFacets(shade, DOWN, [point4, point, point3]);
        addFacets(plain, DOWN, [point2, point4, point3]);
      }
      sides[pitSide].push(point, wavePoint(start));
      sides[1 - pitSide].push(point2, wavePoint(start));
    } else {
      for (const points of sides) {
        points.push(wavePoint(stop));
      }
    }
    const nextPit =
      index + 1 < stops.length && stops[index + 1] < seam.long - 1e-6 && seam.pits[1 - phase] !== undefined;
    const end = nextPit && stops[index + 1] + pitHalf < seam.long ? until - pitHalf : until;
    for (let i = 1; i <= steps; i++) {
      const point = wavePoint(lerp(start, end, i / steps));
      for (const points of sides) {
        if (i < steps || nextPit || until === seam.long) {
          points.push(point);
        }
      }
    }
  });
  const [near, away] = sides.map((points) =>
    points.filter((point, index) => !index || hypot(...subtract(point, points[index - 1])) > 1e-5)
  );
  return { near, away };
};

const EYE_GLOW: Vec2 = [0.5338, 3.9762];

const HOOD_GLOW: Vec2[] = [
  [3.0362, 3.3988],
  [0.6763, 3.9688]
];

export const addEyeShaft = (meshes: { wall: Mesh; dark: Mesh; lit?: Mesh }, eye: VaultEye, high: boolean) => {
  const length = high ? 24 : 12;
  const [x, z] = eye.at;
  const circle = (radius: number, y: number): Vec3[] =>
    Array.from(
      { length },
      (_, index): Vec3 => [x + cos((index / length) * TAU) * radius, y, z + sin((index / length) * TAU) * radius]
    );
  const depth = eye.r * 0.95;
  const radius = (eye.r * 1.006) / cos(PI / length);
  const points = circle(radius, eye.top);
  const points2 = circle(radius * 1.025, eye.top + depth);
  points.forEach((point, index) => {
    const next = (index + 1) % length;
    const quad = [point, points[next], points2[next], points2[index]].map((point, index2) =>
      meshes.wall.corner(
        point,
        normalize([x - point[0], 0, z - point[2]]),
        hypot(point[0] - x, point[2] - z),
        ((index2 === 1 || index2 === 2 ? index + 1 : index) / length) * TAU * eye.r
      )
    );
    meshes.wall.tri(quad[0], quad[1], quad[2]);
    meshes.wall.tri(quad[0], quad[2], quad[3]);
  });
  if (meshes.lit) {
    meshes.lit.flat(
      points2,
      DOWN,
      points2.map(() => EYE_GLOW)
    );
  } else {
    meshes.dark.flat(points2, DOWN);
  }
};

export const reversed = (points: Vec3[]): Vec3[] => [...points].reverse();
