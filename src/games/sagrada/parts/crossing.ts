// biome-ignore-all lint/suspicious/noApproximativeNumericConstant: 定数に近いだけの、ただの座標
// 交差部の天井。
import { Color, type Matrix4, ShapeUtils, Vector2 } from 'three';
import { MATERIALS } from '../materials';
import { add, cross, DOWN, dot, hash, lerp, mix3, normalize, subtract, TAU, UP } from '../math';
import { basis, createMesh, type Mesh, placed } from '../mesh';
import { addMeshes, meshIn } from '../meshes';
import type { Model } from '../model';
import type { Hole, Meshes } from '../shapes';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { APSE_KITE, bellPoint } from './apse';

export const { hypot, sqrt, cos, sin, tan, acos, atan, atan2, PI, max, min, abs, round, ceil, floor } = Math;

const CROSSING_LIGHT = { at: [0, 62.85, 0], r: 1.97, glass: [0, 0.14, 0] } satisfies Literal;

const RING_LIGHTS = [
  { at: [0, 60.95, 7.41], r: 0.73, glass: [0, 0.62, 0.34] },
  { at: [3.75, 60.95, 6.42], r: 0.72, glass: [0.18, 0.62, 0.3] }
] satisfies Literal;

const ARM_LIGHT = { at: [0, 61.1, 11.25], r: 1.5, glass: [0, 1.1, 0] } satisfies Literal;

const CORNER_LIGHT = { at: [5.45, 60.95, 9.2], r: 0.72, glass: [0, 0.14, 0] } satisfies Literal;

const VAULT_POINTS = {
  collar: [2.72, 60.6, 2.72],
  side: [3.09, 59.47, 4.43],
  heart: [3.25, 58.9, 3.25],
  dent: [3.65, 57.65, 4.19],
  wing: [3.82, 60.45, 5.39],
  root: [4.04, 57.9, 4.7],
  wellTop: [1.75, 60.33, 3.67],
  wellSide: [3.02, 60.5, 5.7],
  cross: [1.52, 59.43, 5.79],
  slimTop: [0.78, 60.01, 4.65],
  slimLow: [0.64, 60.16, 6.26],
  slimSide: [0.56, 59.75, 5.44],
  kiteIn: [0.94, 60.35, 7.26],
  kiteOut: [2.81, 60.3, 6.83],
  tip: [2.2, 57.53, 8.23],
  thinIn: [0.74, 59.71, 8.17],
  thinOut: [0.8, 59.1, 8.87],
  far: [1.87, 58.6, 9.64],
  low: [3.29, 57.85, 9.52],
  notch1: [3.18, 56.13, 9.01],
  notch2: [2.53, 57.08, 9.17],
  notch3: [2.8, 55.85, 8.57],
  fin: [3.4, 59.5, 7.5],
  finLow: [3.4, 57.4, 7.98],
  finBack: [3.6, 57.4, 7.93],
  pit0: [4.58, 58.9, 4.58],
  pit1: [4.5, 59.5, 5.76],
  pit2: [5.9, 59.4, 5.9],
  spur: [5.38, 59.5, 6.45],
  spurIn: [6.12, 58.6, 6.16],
  spurMid: [6.4, 58.1, 6.58],
  deepIn: [4.32, 60.4, 7.08],
  deepSide: [6.26, 59.5, 6.89],
  deepOut: [5.6, 58.6, 8.5],
  deepLow: [3.83, 58.3, 8.31],
  bigIn: [2.33, 59.4, 10.73],
  bigLow: [3.42, 58.75, 9.85],
  bigBack: [4.87, 59, 10.22],
  bigFar: [5.28, 55.96, 12.73]
} satisfies Literal;

const VAULT_KITES = [
  {
    frame: [VAULT_POINTS.wellTop, VAULT_POINTS.side, VAULT_POINTS.wellSide, VAULT_POINTS.cross],
    edge: [
      [1.98, 59.96, 4.1],
      [2.78, 59.8, 4.6],
      [2.72, 59.96, 5.36],
      [1.94, 59.9, 5.36]
    ],
    hole: [2.27, 60.75, 5.03],
    lamp: true
  },
  {
    frame: [VAULT_POINTS.slimTop, VAULT_POINTS.cross, VAULT_POINTS.slimLow, VAULT_POINTS.slimSide],
    edge: [
      [0.85, 59.9, 5],
      [1.24, 59.75, 5.72],
      [0.81, 59.98, 5.93],
      [0.67, 59.85, 5.43]
    ],
    hole: [0.78, 60.45, 5.5]
  },
  {
    frame: [VAULT_POINTS.kiteIn, VAULT_POINTS.cross, VAULT_POINTS.kiteOut, VAULT_POINTS.tip],
    edge: [
      [1.36, 60, 7.2],
      [1.74, 59.85, 6.4],
      [2.43, 59.95, 6.86],
      [2.12, 58.8, 7.72]
    ],
    hole: [1.88, 60.9, 7.03],
    lamp: true
  },
  {
    frame: [VAULT_POINTS.thinIn, VAULT_POINTS.tip, VAULT_POINTS.thinOut],
    edge: [
      [0.92, 59.2, 8.36],
      [1.62, 58.3, 8.42],
      [0.9, 58.8, 8.72]
    ],
    hole: [1.07, 59.5, 8.52],
    lamp: true
  },
  {
    frame: [VAULT_POINTS.deepIn, VAULT_POINTS.deepSide, VAULT_POINTS.deepOut, VAULT_POINTS.deepLow],
    edge: [
      [4.52, 59.9, 7.3],
      [5.7, 59.4, 7.2],
      [5.3, 58.9, 8.2],
      [4.2, 58.7, 8.02]
    ],
    hole: [4.9, 60, 7.78],
    lamp: true
  },
  {
    frame: [VAULT_POINTS.bigIn, VAULT_POINTS.bigLow, VAULT_POINTS.bigBack, VAULT_POINTS.bigFar],
    edge: [
      [3.05, 58.95, 11.02],
      [3.45, 58.65, 10.42],
      [4.56, 58.75, 10.51],
      [4.49, 56.95, 11.64]
    ],
    hole: [4.22, 59.9, 11.09]
  }
] satisfies Literal;

const CROSSING_FANS = {
  a: {
    neck: { at: [11.25, 47.1, 0], r: 1.18 },
    tips: [
      [9.7, 43.9, -2.66],
      [10.5, 43.4, -2.7],
      [11.4, 43.1, -2.7],
      [12.25, 42.7, -2.72],
      [13.05, 41.8, -2.66],
      [13.2, 42.6, -1.9],
      [13.35, 43.2, -1.14],
      [13.42, 43.55, -0.38],
      [13.42, 43.55, 0.38],
      [13.35, 43.2, 1.14],
      [13.2, 42.6, 1.9],
      [13.05, 41.8, 2.66],
      [12.25, 42.7, 2.72],
      [11.4, 43.1, 2.7],
      [10.5, 43.4, 2.7],
      [9.7, 43.9, 2.66]
    ],
    back: [[[9.07, 45.8, -1.7]], [[9.07, 45.8, 1.7]]],
    deep: 0.34
  },
  b: {
    neck: { at: [7.5, 47.1, 3.75], r: 1.18 },
    tips: [
      [10.1, 43.9, 3.2],
      [10.07, 43.2, 4.07],
      [10.06, 42.9, 5],
      [10.02, 42.1, 5.66],
      [9.4, 42.9, 5.8],
      [8.6, 43.1, 5.9],
      [7.8, 43.3, 5.92],
      [7.1, 43.6, 5.8]
    ],
    back: [[[10.02, 44.3, 2.7]], []],
    deep: 0.34
  },
  c: {
    neck: { at: [4.5, 46.5, -8.6], r: 1.16 },
    tips: [
      [6.05, 44.5, -7.6],
      [6.26, 43.9, -7.73],
      [6.38, 43.4, -8.17],
      [6.43, 43.1, -8.66],
      [6.51, 42.7, -9.16],
      [6.03, 43, -9.49],
      [5.6, 43.4, -10.01],
      [5.17, 43.8, -10.49],
      [4.87, 44.2, -10.87]
    ],
    back: [[], [[3.83, 45.8, -10.67]]],
    deep: 0.28
  },
  d: {
    neck: { at: [4.05, 46.3, -13], r: 1.07 },
    tips: [
      [5.17, 44.6, -11.31],
      [5.55, 44.1, -11.77],
      [5.76, 43.8, -12],
      [5.94, 43.4, -12.28],
      [6.15, 43.2, -12.64],
      [5.93, 43, -12.85],
      [5.63, 42.9, -13.19],
      [5.17, 43, -13.66]
    ],
    back: [[[3.83, 45.8, -10.67]], []],
    deep: 0.24
  }
} satisfies Literal;

export const mirrorX = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

const mirrorZ = ([x, y, z]: Vec3): Vec3 => [x, y, -z];

const swapXZ = ([x, y, z]: Vec3): Vec3 => [z, y, x];

export const closedMirror = (points: Vec3[], mirror: (point: Vec3) => Vec3 = mirrorX): Vec3[] => {
  const onAxis = (point: Vec3) => hypot(...subtract(point, mirror(point))) < 1e-6;
  return [
    ...points,
    ...points
      .filter((point) => !onAxis(point))
      .map(mirror)
      .reverse()
  ];
};

const quarter = (which: number, flip = 1) => {
  const way = which % 2 ? -1 : 1;
  return which < 2
    ? basis([0, 0, 0], [flip, 0, 0], [0, 1, 0], [0, 0, way])
    : basis([0, 0, 0], [0, 0, flip], [0, 1, 0], [way, 0, 0]);
};

const EIGHTHS = [0, 1, 2, 3].flatMap((which) => [quarter(which), quarter(which, -1)]);

const ROOM_MIDDLE: Vec3 = [0, 2, 0];

export const facing = (mesh: Mesh, points: Vec3[], point: Vec3 = ROOM_MIDDLE) => {
  for (let i = 1; i < points.length - 1; i++) {
    const points2: Vec3[] = [points[0], points[i], points[i + 1]];
    mesh.flat(points2, subtract(point, points2[0]));
  }
};

const centerOf = (edge: Vec3[]): Vec3 => {
  const point = edge.reduce((point, point2) => add(point, point2), [0, 0, 0]);
  return [point[0] / edge.length, point[1] / edge.length, point[2] / edge.length];
};

const subdivide = (points: Vec3[], longest: number, closed = false): Vec3[] =>
  points.flatMap((point, index): Vec3[] => {
    const point2 = points[(index + 1) % points.length];
    if (index === points.length - 1 && !closed) return [point];
    const length = max(1, ceil(hypot(...subtract(point2, point)) / longest));
    return Array.from({ length }, (_, index) => mix3(point, point2, index / length));
  });

export const hyperboloidUv = (radius: number, line: number, lines: number, scale = 1): Vec2 => {
  const out = ((radius * 48) / lines) * scale;
  return [out, ((line * TAU) / 48 - acos(min(1, 0.8 / out)) * 0.55) * out];
};

export const buildStar = (
  mesh: Mesh,
  { at, r }: Hole,
  points: Vec3[],
  longest: number,
  rings: number,
  lines?: number
): ((angle: number) => { long: number; on: (radius: number, aside: number) => Vec3 }) => {
  const points2 = subdivide(points, longest, true);
  points2.push(points2[0]);
  const area = points2.reduce((sum, point, index) => {
    const point2 = points2[(index + 1) % points2.length];
    return sum + (point[0] - at[0]) * (point2[2] - at[2]) - (point2[0] - at[0]) * (point[2] - at[2]);
  }, 0);
  let before = 0;
  const rim = points2.map((point, index) => {
    const x = point[0] - at[0];
    const z = point[2] - at[2];
    const long = max(hypot(x, z), r + 0.001);
    let turn = atan2(z, x);
    if (index) {
      turn += TAU * round((before - turn) / TAU);
    }
    before = turn;
    return { x: x / long, z: z / long, long, turn, y: point[1] };
  });
  const riseAt = (x: number) => sqrt(max(0, x * x - r * r));
  const spot = rim.reduce(
    (spot, corner) => [spot[0] + (at[1] - corner.y) * riseAt(corner.long), spot[1] + riseAt(corner.long) ** 2],
    [0, 0]
  );
  const slope = spot[0] / spot[1];
  mesh.sheet(
    points2.length - 1,
    rings,
    (around, out) => {
      const { x, z, long, y } = rim[round(around * (points2.length - 1))];
      const radius = r + (long - r) * out ** 1.6;
      const lift = y - at[1] + slope * riseAt(long);
      return [at[0] + x * radius, at[1] - slope * riseAt(radius) + lift * out ** 3, at[2] + z * radius];
    },
    {
      flip: area > 0,
      uClosed: true,
      uv: (around: number, out: number): Vec2 => {
        const { long, turn } = rim[round(around * (points2.length - 1))];
        const radius = r + (long - r) * out ** 1.6;
        return lines ? hyperboloidUv(radius, (turn / TAU) * lines, lines, 0.5) : [radius, turn * radius];
      }
    }
  );
  return (angle) => {
    const { long, y } = rim.reduce((a, b) => (abs(sin((b.turn - angle) / 2)) < abs(sin((a.turn - angle) / 2)) ? b : a));
    return {
      long,
      on: (radius: number, aside = 0): Vec3 => {
        const share = max(0, (radius - r) / (long - r)) ** 0.625;
        const y2 = at[1] - slope * riseAt(radius) + (y - at[1] + slope * riseAt(long)) * share ** 3;
        return [at[0] + cos(angle) * radius - sin(angle) * aside, y2, at[2] + sin(angle) * radius + cos(angle) * aside];
      }
    };
  };
};

const INLAY_COLORS = ['#5a3a1e', '#c9a468'];

const BLIND_COLORS = ['#3b3023', '#35291d', '#40352a', '#382d21', '#443a2f'];

const addSkylight = (
  meshes: Meshes,
  { at, r, glass = [0, 0.14, 0] }: Hole,
  stripes: number,
  turn: number,
  barWidth: number,
  high: boolean,
  material: 'clear' | 'lamp'
) => {
  const sides = high ? 48 : 24;
  const [x, y, z] = add(at, glass);
  const rimPoint = (around: number, y2 = r): Vec3 => [cos(around * TAU) * y2, 0, sin(around * TAU) * y2];
  meshIn(meshes, 'star').sheet(sides, 1, (around, share) => add(mix3(at, [x, y, z], share), rimPoint(around)), {
    uClosed: true,
    uv: (around: number, down: number): Vec2 => [r + down * glass[1], around * TAU * r]
  });
  const mesh = meshIn(meshes, material);
  const angle = atan2(z, x);
  const chord = hypot(x, z) > 2 ? 0.42 : 9;
  const stripes2 = 2 * stripes;
  for (let i = 0; i < sides; i++) {
    const point = rimPoint(i / sides);
    const point2 = rimPoint((i + 1) / sides);
    const tint =
      material === 'lamp' ? BLIND_COLORS[(floor(((i + 0.5) / sides) * stripes2) * 3) % BLIND_COLORS.length] : '#ffffff';
    mesh.color(tint);
    const point3 = ([[0, 0, 0], point, point2] satisfies Literal).map((point) =>
      mesh.corner(add(point, [x, y, z]), DOWN, point[0] / r / 2 + 0.5, point[2] / r / 2 + 0.5)
    );
    mesh.tri(point3[0], point3[1], point3[2]);
  }
  if (material === 'lamp' && chord < 1) {
    const halfAngle = acos(chord);
    const chordPoint = (along: number, outer: number): Vec3 => {
      const angle2 = lerp(-halfAngle, halfAngle, along / 8);
      const radius = outer ? r : (r * chord) / cos(angle2) + r * 0.22 * (1 - (angle2 / halfAngle) ** 2);
      return [x + cos(angle + angle2) * radius, y - 0.012, z + sin(angle + angle2) * radius];
    };
    mesh.color('#6d6553');
    for (let i = 0; i < 8; i++) {
      mesh.flat([chordPoint(i, 0), chordPoint(i + 1, 0), chordPoint(i + 1, 1), chordPoint(i, 1)], DOWN);
    }
  }
  mesh.color('#ffffff');
  for (let i = 0; i < stripes; i++) {
    meshIn(meshes, 'iron').join(
      createMesh().box(-r, r, 0, 0.05, -barWidth / 2, barWidth / 2, 0, ['top', '+x', '-x']),
      placed(x, y - 0.06 - (i % 2) * 0.006, z, turn + (i / stripes) * PI)
    );
  }
};

export const addCap = (meshes: Meshes, { at, r }: Hole, high: boolean, high2 = 0.5) => {
  const length = high ? 32 : 16;
  const radius = r * 1.05;
  const rimPoint = (around: number, high: number): Vec3 =>
    add(at, [cos(around * TAU) * radius, high, sin(around * TAU) * radius]);
  meshIn(meshes, 'bronze').sheet(length, 1, (around, up) => rimPoint(around, up * high2), { uClosed: true });
  meshIn(meshes, 'bronze').flat(
    Array.from({ length }, (_, index) => rimPoint(index / length, high2)),
    DOWN
  );
};

const GLOW_COLORS = ['#ffd070', '#8f6724', '#3a2c18'];

const glowRing = (mesh: Mesh, points: Vec3[], edge: Vec3[], colors: [string, string]) => {
  const count = points.length;
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    const corners = (
      [
        [points[i], colors[0]],
        [points[next], colors[0]],
        [edge[next], colors[1]],
        [edge[i], colors[1]]
      ] satisfies Literal
    ).map(([point, color]) => mesh.color(color).corner(point, DOWN));
    if (
      (edge[i][0] - points[i][0]) * (edge[next][2] - points[i][2]) -
        (edge[i][2] - points[i][2]) * (edge[next][0] - points[i][0]) >
      0
    ) {
      mesh.tri(corners[0], corners[3], corners[2]);
      mesh.tri(corners[0], corners[2], corners[1]);
    } else {
      mesh.tri(corners[0], corners[1], corners[2]);
      mesh.tri(corners[0], corners[2], corners[3]);
    }
  }
};

const addKite = (
  meshes: Meshes,
  { frame, edge, hole, lamp }: { frame: Vec3[]; edge: Vec3[]; hole: Vec3; lamp?: boolean },
  high: boolean
) => {
  const mesh = meshIn(meshes, 'concrete');
  const count = frame.length;
  const point = centerOf(edge);
  const points = edge.map((point2) =>
    add(hole, subtract(point2, point), lamp ? 0.17 / hypot(...subtract(point2, point)) : 0.62)
  );
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    facing(mesh, [frame[i], frame[next], edge[next], edge[i]]);
    if (!lamp) {
      facing(mesh, [edge[i], edge[next], points[next], points[i]], [point[0], point[1] - 3, point[2]]);
    }
  }
  if (lamp) {
    const points2 = points.map((point, index) => mix3(point, edge[index], 0.4));
    glowRing(meshIn(meshes, 'lamp'), points, points2, [GLOW_COLORS[0], GLOW_COLORS[1]]);
    glowRing(meshIn(meshes, 'lamp'), points2, edge, [GLOW_COLORS[1], GLOW_COLORS[2]]);
    meshIn(meshes, 'bulb').ball(add(hole, [0, 1, 0], -0.08), 0.17, 0.13, 0.17, high ? 10 : 6);
    return;
  }
  facing(
    meshIn(meshes, 'dark'),
    points.map((point) => add(point, [0, 1, 0], 0.02))
  );
};

export const ceilingWithHoles = (mesh: Mesh, points: Vec3[], rows: Vec3[][]) => {
  const flat = (points: Vec3[]) => points.map((point) => new Vector2(point[0], point[2]));
  const points2: Vec3[] = [...points, ...rows.flat()];
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat(points), rows.map(flat))) {
    mesh.flat([points2[a], points2[b], points2[c]], DOWN);
  }
};

const limbFlare = (mesh: Mesh, point: Vec3, point2: Vec3, scale: number, points: Vec3[], high: boolean) => {
  const points2 = subdivide(points, high ? 0.25 : 0.7, true);
  points2.push(points2[0]);
  const point3 = normalize(point2);
  const spokes = points2.map((point2): { p: Vec3; from: Vec3 } => {
    const point4 = subtract(point2, point);
    const point5 = normalize(add(point4, point3, -dot(point4, point3)));
    return { p: point2, from: add(point, point5, scale) };
  });
  const point4 = cross(subtract(spokes[0].from, point), subtract(spokes[1].from, point));
  mesh.flat(
    Array.from({ length: 8 }, (_, index) => add(spokes[floor((index / 8) * (spokes.length - 1))].from, point3, 0.3)),
    subtract(point, add(point, point3))
  );
  mesh.sheet(
    points2.length - 1,
    high ? 6 : 3,
    (around, up) => {
      const { p, from } = spokes[round(around * (points2.length - 1))];
      const height = dot(subtract(p, from), point3);
      const point = subtract(subtract(p, from), [point3[0] * height, point3[1] * height, point3[2] * height]);
      return add(add(from, point3, height * up), point, up ** 2.6);
    },
    {
      flip: dot(point4, point3) < 0,
      uClosed: true,
      uv: (around: number, up: number): Vec2 => [around * points2.length * 0.25, up]
    }
  );
};

export const buildFan = (
  concreteMesh: Mesh,
  { neck, tips, back, deep }: { neck: Hole; tips: Vec3[]; back: Vec3[][] | [Vec3[], Vec3[]]; deep: number },
  high: boolean
) => {
  const steps = high ? 10 : 4;
  const { at, r } = neck;
  const polar = (point: Vec3) => ({
    long: hypot(point[0] - at[0], point[2] - at[2]),
    turn: atan2(point[2] - at[2], point[0] - at[0])
  });
  const riseAt = (radius: number) => sqrt(max(0, radius * radius - r * r));
  const towardsNeck = (point: Vec3, deep: number): Vec3 => mix3(point, at, deep / polar(point).long);
  const scallops: Vec3[] = [];
  tips.forEach((tip, index) => {
    const point = tips[index - 1] ?? add(tip, subtract(tip, tips[index + 1]), 1);
    const point2 = tips[index + 1] ?? add(tip, subtract(tip, tips[index - 1]), 1);
    const point3 = towardsNeck(mix3(point, tip, 0.5), deep);
    const point4 = towardsNeck(mix3(tip, point2, 0.5), deep);
    for (let i = 0; i <= steps && !(i === steps && index < tips.length - 1); i++) {
      scallops.push(
        add(mix3(point3, point4, i / steps), subtract(tip, mix3(point3, point4, 0.5)), sin((PI * i) / steps) ** 0.62)
      );
    }
  });
  const way = signedArea(scallops, at) > 0 ? 1 : -1;
  const points: Vec3[] = [...back[0], ...scallops, ...back[1]];
  const neckPoint = (point: Vec3, aside: number): Vec3 => {
    const angle = polar(point).turn + aside * way;
    return [at[0] + cos(angle) * r * 1.002, at[1], at[2] + sin(angle) * r * 1.002];
  };
  const points2: Vec3[] = [neckPoint(points[0], -1), ...points, neckPoint(points[points.length - 1], 1)];
  let before = 0;
  const unwrap = (point: Vec3) => {
    let turn = polar(point).turn;
    turn += TAU * round((before - turn) / TAU);
    before = turn;
    return turn;
  };
  const spokes = [...back[0], ...tips, ...back[1]].map((point) => ({
    turn: unwrap(point),
    steep: (at[1] - point[1]) / riseAt(polar(point).long)
  }));
  before = spokes[0].turn;
  const rim = points2.map((point) => {
    const turn = unwrap(point);
    const next = spokes.findIndex((spoke) => (spoke.turn - turn) * way >= 0);
    const low = spokes[max(0, (next < 0 ? spokes.length : next) - 1)];
    const high = spokes[next < 0 ? spokes.length - 1 : next];
    const share = low === high ? 0 : (turn - low.turn) / (high.turn - low.turn);
    return { turn, long: polar(point).long, steep: lerp(low.steep, high.steep, share) };
  });
  const surface = ({ turn, long, steep }: { turn: number; long: number; steep: number }, out: number): Vec3 => {
    const radius = r + (long - r) * out ** 1.5;
    return [at[0] + cos(turn) * radius, at[1] - steep * riseAt(radius), at[2] + sin(turn) * radius];
  };
  concreteMesh.sheet(
    points2.length - 1,
    high ? 12 : 5,
    (around, out) => surface(rim[round(around * (points2.length - 1))], out),
    { flip: way > 0 }
  );
  const points3 = rim.map((corner) => surface(corner, 1));
  for (let i = 0; i < points3.length - 1; i++) {
    const point = points3[i];
    const point2 = points3[i + 1];
    const point3: Vec3 = [(point2[2] - point[2]) * way, 0, (point[0] - point2[0]) * way];
    if (hypot(...point3) > 1e-4) {
      concreteMesh.flat([point, point2, add(point2, UP, 0.07), add(point, UP, 0.07)], point3);
    }
  }
  concreteMesh.sheet(
    high ? 40 : 20,
    1,
    (around, up) => [at[0] + cos(around * TAU) * r, at[1] + up * 0.2, at[2] + sin(around * TAU) * r],
    { uClosed: true }
  );
};

const signedArea = (scallops: Vec3[], point: Vec3) =>
  scallops.reduce((sum, point2, index) => {
    const point3 = scallops[(index + 1) % scallops.length];
    return sum + (point2[0] - point[0]) * (point3[2] - point[2]) - (point3[0] - point[0]) * (point2[2] - point[2]);
  }, 0);

const VAULT_FACETS = {
  a: [
    [0, 59.62, 5.1],
    [0.2, 59.8, 4.68],
    [0.4, 59.62, 5.1]
  ],
  b: [
    [0, 59.95, 5.89],
    [0.2, 59.6, 5.5],
    [0.42, 59.9, 5.84]
  ],
  c: [
    [0, 59.4, 8.26],
    [0.235, 59.25, 8.62],
    [0.47, 59.45, 8.3],
    [0.7, 59.25, 8.6]
  ],
  d: [
    [0, 59.15, 8.92],
    [0.235, 59.2, 9.12],
    [0.47, 59.15, 8.92],
    [0.68, 59.15, 9.05]
  ]
} satisfies Literal;

export const buildCrossing = (model: Model) => {
  const { high } = model;
  const longest = high ? 0.22 : 0.6;
  const rings = high ? 10 : 4;
  const eighth: Meshes = {};
  const mesh = meshIn(eighth, 'concrete');
  buildStar(
    meshIn(eighth, 'star'),
    RING_LIGHTS[1],
    [
      VAULT_POINTS.cross,
      VAULT_POINTS.wellSide,
      VAULT_POINTS.side,
      VAULT_POINTS.wing,
      VAULT_POINTS.root,
      VAULT_POINTS.pit0,
      VAULT_POINTS.pit1,
      VAULT_POINTS.pit2,
      VAULT_POINTS.spurIn,
      VAULT_POINTS.spur,
      VAULT_POINTS.deepSide,
      VAULT_POINTS.deepIn,
      VAULT_POINTS.deepLow,
      VAULT_POINTS.finBack,
      VAULT_POINTS.fin,
      VAULT_POINTS.tip,
      VAULT_POINTS.kiteOut
    ],
    longest,
    rings
  );
  buildStar(
    meshIn(eighth, 'star'),
    CORNER_LIGHT,
    [
      VAULT_POINTS.deepLow,
      VAULT_POINTS.deepOut,
      VAULT_POINTS.deepSide,
      [7.3, 58.2, 7.3],
      [9, 56.2, 9],
      [6.9, 55.3, 12.9],
      VAULT_POINTS.bigFar,
      VAULT_POINTS.bigBack,
      VAULT_POINTS.bigLow,
      VAULT_POINTS.low
    ],
    longest * 1.5,
    rings
  );
  addSkylight(eighth, RING_LIGHTS[1], 2, -PI / 6, 0.05, high, 'lamp');
  addSkylight(eighth, CORNER_LIGHT, 2, -PI / 6, 0.05, high, 'clear');
  for (const kite of VAULT_KITES) {
    addKite(eighth, kite, high);
  }
  const { a, b, c, d } = VAULT_FACETS;
  facing(mesh, [a[1], a[2], b[1], a[0]]);
  facing(mesh, [a[2], VAULT_POINTS.slimSide, b[2], b[1]]);
  facing(mesh, [c[2], c[3], d[2], c[1]]);
  facing(mesh, [c[1], d[2], d[1], d[0]]);
  facing(mesh, [c[3], VAULT_POINTS.thinOut, d[3], d[2]]);
  facing(mesh, [c[3], VAULT_POINTS.thinIn, VAULT_POINTS.thinOut]);
  facing(mesh, [VAULT_POINTS.collar, VAULT_POINTS.side, VAULT_POINTS.dent, VAULT_POINTS.heart]);
  facing(mesh, [VAULT_POINTS.side, VAULT_POINTS.wing, VAULT_POINTS.root]);
  facing(mesh, [VAULT_POINTS.far, VAULT_POINTS.notch2, VAULT_POINTS.notch1, VAULT_POINTS.low]);
  facing(mesh, [VAULT_POINTS.far, VAULT_POINTS.tip, VAULT_POINTS.notch3, VAULT_POINTS.notch2]);
  facing(mesh, [VAULT_POINTS.fin, VAULT_POINTS.tip, VAULT_POINTS.finLow]);
  facing(mesh, [VAULT_POINTS.fin, VAULT_POINTS.finLow, VAULT_POINTS.finBack]);
  facing(mesh, [VAULT_POINTS.spur, VAULT_POINTS.spurIn, VAULT_POINTS.spurMid]);
  facing(mesh, [VAULT_POINTS.spur, VAULT_POINTS.spurMid, VAULT_POINTS.deepSide]);
  limbFlare(
    meshIn(eighth, 'branch'),
    [3.66, 55.4, 8.25],
    [-0.434, 1, 0.248],
    0.56,
    [
      VAULT_POINTS.low,
      VAULT_POINTS.notch1,
      VAULT_POINTS.notch2,
      VAULT_POINTS.notch3,
      VAULT_POINTS.tip,
      VAULT_POINTS.finLow,
      VAULT_POINTS.finBack,
      VAULT_POINTS.deepLow,
      [4.5, 57.9, 8.7],
      [4.2, 57.8, 9.3]
    ],
    high
  );
  addMeshes(model, eighth, EIGHTHS);
  const corner: Meshes = {};
  const points: Vec3[] = [
    VAULT_POINTS.heart,
    VAULT_POINTS.dent,
    VAULT_POINTS.side,
    VAULT_POINTS.root,
    VAULT_POINTS.pit0
  ];
  limbFlare(meshIn(corner, 'branch'), [4.72, 56, 4.72], [-0.276, 1, -0.276], 0.56, closedMirror(points, swapXZ), high);
  limbFlare(
    meshIn(corner, 'branch'),
    [6.95, 56.6, 6.95],
    [0.03, 1, 0.03],
    0.5,
    closedMirror(
      [VAULT_POINTS.pit2, VAULT_POINTS.spurIn, VAULT_POINTS.spurMid, VAULT_POINTS.deepSide, [7.3, 58.2, 7.3]],
      swapXZ
    ),
    high
  );
  addKite(
    corner,
    {
      frame: [VAULT_POINTS.pit0, VAULT_POINTS.pit1, VAULT_POINTS.pit2, swapXZ(VAULT_POINTS.pit1)],
      edge: [
        [4.9, 59, 4.9],
        [4.88, 59.35, 5.5],
        [5.55, 59.3, 5.55],
        [5.5, 59.35, 4.88]
      ],
      hole: [5.25, 60, 5.25]
    },
    high
  );
  addMeshes(model, corner, [quarter(0), quarter(0, -1), quarter(1), quarter(1, -1)]);
  const middle: Meshes = {};
  const points2: Vec3[] = [
    ...a,
    VAULT_POINTS.slimSide,
    VAULT_POINTS.slimTop,
    VAULT_POINTS.cross,
    VAULT_POINTS.wellTop,
    VAULT_POINTS.side,
    VAULT_POINTS.collar
  ];
  const points3 = closedMirror(closedMirror(closedMirror(points2, swapXZ).slice(0), mirrorZ), mirrorX);
  const ray = buildStar(meshIn(middle, 'star'), CROSSING_LIGHT, points3, longest, high ? 16 : 6, 84);
  const mesh2 = meshIn(middle, 'lamp');
  for (let i = 0; i < 84; i++) {
    const angle = ((i + 0.5 + (i % 2 ? -0.09 : 0.09)) / 84) * TAU;
    const { long, on } = ray(angle);
    const share = max(0, 1 - abs(sin(2 * angle)) * 1.05) * (0.55 + 0.45 * hash(i, 3));
    const from = lerp(3.9, 3.2, share);
    const to = min(4.45 + 0.4 * hash(i, 7), long - 0.15);
    const parts = high ? 3 : 1;
    if (share < 0.12 || to < from + 0.3) continue;
    const colors = [0, 0.35, 0.8, 1].map((share2) =>
      new Color(INLAY_COLORS[0]).lerp(new Color(INLAY_COLORS[1]), share2 * share)
    );
    const inlayCorner = (part: number, side: number) => {
      const color = colors[round((part / parts) * 3)];
      mesh2.color([color.r, color.g, color.b]);
      return mesh2.corner(
        add(on(lerp(from, to, part / parts), side * lerp(0.012, 0.055, part / parts)), DOWN, 0.02),
        DOWN
      );
    };
    for (let j = 0; j < parts; j++) {
      const a = inlayCorner(j, -1);
      const b = inlayCorner(j + 1, -1);
      const c = inlayCorner(j + 1, 1);
      const d2 = inlayCorner(j, 1);
      mesh2.tri(a, b, c);
      mesh2.tri(a, c, d2);
    }
  }
  mesh2.color('#ffffff');
  addSkylight(middle, CROSSING_LIGHT, 4, 0, 0.07, high, 'lamp');
  addMeshes(model, middle);
  const meshes: Meshes = {};
  buildStar(
    meshIn(meshes, 'star'),
    RING_LIGHTS[0],
    closedMirror([
      ...b,
      VAULT_POINTS.slimSide,
      VAULT_POINTS.slimLow,
      VAULT_POINTS.cross,
      VAULT_POINTS.kiteIn,
      VAULT_POINTS.tip,
      VAULT_POINTS.thinIn,
      ...[...c].reverse()
    ]),
    longest,
    rings
  );
  facing(meshIn(meshes, 'concrete'), [a[0], b[1], b[0], mirrorX(b[1])]);
  facing(meshIn(meshes, 'concrete'), [c[0], c[1], d[0], mirrorX(c[1])]);
  addSkylight(meshes, RING_LIGHTS[0], 2, 0, 0.05, high, 'lamp');
  addMeshes(model, meshes, [quarter(0), quarter(1), quarter(2), quarter(3)]);
  const points4: Vec3[] = [
    ...d,
    VAULT_POINTS.thinOut,
    VAULT_POINTS.tip,
    VAULT_POINTS.far,
    VAULT_POINTS.low,
    VAULT_POINTS.bigLow,
    VAULT_POINTS.bigIn,
    VAULT_POINTS.bigFar
  ];
  const arm: Meshes = {};
  const points5: Vec3[] = [
    [1.94, 56.3, 14.1],
    [0, 57.4, 13]
  ];
  buildStar(meshIn(arm, 'star'), ARM_LIGHT, closedMirror([...points4, [3.4, 55.2, 14.6], ...points5]), longest, rings);
  addSkylight(arm, ARM_LIGHT, 4, 0, 0.06, high, 'clear');
  const point: Vec3 = [0, 55.8, 13.3];
  for (const side of [1, -1]) {
    facing(meshIn(arm, 'concrete'), [points5[1], [points5[0][0] * side, points5[0][1], points5[0][2]], point]);
    facing(meshIn(arm, 'concrete'), [
      point,
      [points5[0][0] * side, points5[0][1], points5[0][2]],
      [1.3 * side, 54.4, 15.3],
      [0, 54.4, 15.3]
    ]);
  }
  addMeshes(model, arm, [quarter(0), quarter(2), quarter(3)]);
  const openArm: Meshes = {};
  buildStar(
    meshIn(openArm, 'star'),
    ARM_LIGHT,
    closedMirror([...points4, [2.48, 57.6, 12.5], [2.94, 57, 14.9], [0, 59.9, 13.17]]),
    longest,
    rings
  );
  addSkylight(openArm, ARM_LIGHT, 4, 0, 0.06, high, 'lamp');
  addMeshes(model, openArm, [quarter(1)]);
  buildCrossingWalls(model);
  buildApseArch(model);
  buildCrossingAisles(model);
};

const buildCrossingWalls = (model: Model) => {
  const skirt = (points: Vec3[], y: number, both = false) => {
    const mesh = createMesh();
    for (let i = 0; i < points.length - 1; i++) {
      const point = points[i];
      const point2 = points[i + 1];
      const points2: Vec3[] = [point, point2, [point2[0], y, point2[2]], [point[0], y, point[2]]];
      facing(mesh, points2, [0, 50, 0]);
      if (both) {
        const point3 = normalize([point2[2] - point[2], 0, point[0] - point2[0]]);
        const scale = dot(point3, point) > 0 ? 0.03 : -0.03;
        facing(
          mesh,
          points2.map((point) => add(point, point3, scale)),
          add(centerOf(points2), point3, scale * 100)
        );
      }
    }
    return mesh;
  };
  const points: Vec3[] = [
    [9, 56.2, 9],
    [6.9, 55.3, 12.9]
  ];
  const point: Vec3 = [1.3, 54.4, 15.3];
  model.many(
    MATERIALS.concrete,
    skirt([...points, VAULT_POINTS.bigFar, [3.4, 55.2, 14.6], [1.94, 56.3, 14.1], point, [0, 54.4, 15.3]], 45.4),
    [0, 2, 3].flatMap((which) => [quarter(which), quarter(which, -1)])
  );
  const concreteMesh = skirt([...points, mirrorZ(APSE_ARCH.outer), mirrorZ(APSE_ARCH.bay)], 43.2, true);
  facing(
    concreteMesh,
    [
      [7.5, 43.3, 15.1],
      [10, 43.3, 15.1],
      [10, 29.2, 15.1],
      [7.5, 29.2, 15.1]
    ],
    [0, 35, 0]
  );
  model.many(MATERIALS.concrete, concreteMesh, [quarter(1), quarter(1, -1)]);
  const concreteMesh2 = createMesh();
  const table: Vec4[] = [
    [1.3, 44.45, 43.45, 43.75],
    [1.7, 43.9, 43.2, 43.5],
    [2.1, 43.3, 42.95, 43.3],
    [2.45, 42.95, 42.6, 43.1],
    [2.8, 42.8, 42.3, 42.9],
    [3.2, 42.85, 42.25, 42.6]
  ];
  for (let i = 0; i < table.length - 1; i++) {
    const before = table[i];
    const after = table[i + 1];
    for (const [column, z, z2] of [
      [1, 12.7, 13.1],
      [2, 13.1, 13.55]
    ]) {
      facing(concreteMesh2, [
        [before[0], before[column], z],
        [after[0], after[column], z],
        [after[0], after[column + 1], z2],
        [before[0], before[column + 1], z2]
      ]);
    }
  }
  facing(concreteMesh2, [
    [7.25, 41.9, 13.1],
    [8.7, 41.9, 13.1],
    [8.7, 41.9, 14.05],
    [7.25, 41.9, 14.05]
  ]);
  facing(
    concreteMesh2,
    [
      [7.25, 41.9, 14.05],
      [8.7, 41.9, 14.05],
      [8.4, 41.55, 14.05],
      [8, 40.95, 14.05],
      [7.6, 40.15, 14.05],
      [7.25, 40.1, 14.05]
    ],
    [8, 41, 10]
  );
  model.many(
    MATERIALS.concrete,
    concreteMesh2,
    [0, 2, 3].flatMap((which) => [quarter(which), quarter(which, -1)])
  );
  const concreteMesh3 = createMesh();
  facing(concreteMesh3, [
    [-9.2, 63.5, -13],
    [9.2, 63.5, -13],
    [9.2, 63.5, 13],
    [-9.2, 63.5, 13]
  ]);
  model.add(MATERIALS.concrete, concreteMesh3);
};

const APSE_ARCH = {
  knee: [
    [3.9, 41.9, -13.4],
    [4, 43.1, -13.42],
    [3.97, 44.4, -13.5]
  ],
  ends: [
    [3.89, 55.4, -13.78],
    [3.08, 55.2, -15.75]
  ],
  star: [2.48, 57.6, -12.5],
  between: [5.15, 56.3, -14.1],
  notch: [4.6, 56.6, -15],
  inner: [4.5, 58.2, -16.6],
  behind: [3.2, 59.3, -16.6],
  outer: [7.8, 55.2, -14.4],
  bay: [7.5, 56.6, -15.1],
  crown: [5.79, 57.86, -15.67],
  side: [
    [5.23, 59.6, -16.09],
    [5.32, 60.2, -17.12],
    [5.23, 59.9, -17.85],
    [5.63, 60.2, -18.46],
    [6.01, 59.6, -19.42],
    [6.2, 59.6, -19.85],
    [6.05, 60.2, -20.84]
  ],
  hole: { at: [6.5, 58.5, -14.55], r: 0.6 }
} satisfies Literal;

const buildApseArch = (model: Model) => {
  const { high } = model;
  const meshes: Meshes = {};
  const mesh = meshIn(meshes, 'branch');
  const { knee, ends, star, between, notch, inner, behind, outer, bay, crown, hole } = APSE_ARCH;
  const sides = high ? 10 : 6;
  mesh.tube(knee, [0.36, 0.56, 0.5], 8);
  for (const [index, point] of ends.entries()) {
    mesh.tube(
      [knee[1], mix3(knee[2], point, 0.12), point, mix3(knee[2], point, 1.04)],
      index ? [0.36, 0.38, 0.37, 0.4] : [0.42, 0.42, 0.4, 0.44],
      sides
    );
  }
  limbFlare(
    mesh,
    ends[0],
    subtract(ends[0], knee[2]),
    0.4,
    [star, mirrorZ(VAULT_POINTS.bigFar), between, APSE_KITE.side],
    high
  );
  limbFlare(
    mesh,
    ends[1],
    subtract(ends[1], knee[2]),
    0.37,
    [[2.8, 57.6, -15.1], APSE_KITE.side, notch, inner, behind],
    high
  );
  const mesh2 = meshIn(meshes, 'concrete');
  buildStar(
    mesh2,
    hole,
    [mirrorZ(VAULT_POINTS.bigFar), [6.9, 55.3, -12.9], outer, bay, crown, notch, between],
    high ? 0.3 : 1,
    high ? 7 : 3
  );
  addCap(meshes, hole, high);
  facing(mesh2, [between, notch, APSE_KITE.side]);
  facing(mesh2, [[7.58, 50.5, -15.07], bay, crown]);
  ceilingWithHoles(mesh2, [crown, APSE_ARCH.side[0], behind, inner, notch], []);
  const points = APSE_ARCH.side.map((_, index) =>
    bellPoint(lerp(2.75, 1.95, index / (APSE_ARCH.side.length - 1)), 65.5, -0.1)
  );
  facing(mesh2, [APSE_ARCH.side[0], points[0], behind], [2, 45, -20]);
  for (let i = 1; i < points.length; i++) {
    facing(mesh2, [APSE_ARCH.side[i - 1], APSE_ARCH.side[i], points[i], points[i - 1]], [2, 45, -20]);
  }
  addMeshes(model, meshes, [placed(0, 0, 0), placed(0, 0, 0, 0, [-1, 1, 1])]);
};

const AISLE_LIGHT = { at: [11.25, 44.85, 3.9], r: 0.6 } satisfies Literal;

const AISLE_LIGHT_RIM: Vec3[] = [
  [10.54, 42.4, 5.85],
  [11.59, 43.7, 4.88],
  [11.95, 41.85, 5.76],
  [11.86, 43.6, 4.44],
  [13.1, 41.9, 4.46],
  [12.5, 43.05, 3.7],
  [13.1, 41.9, 3.02],
  [11.86, 43.8, 3.22],
  [11.97, 43.3, 2.72],
  [11.6, 43.9, 3],
  [11.35, 43.35, 2.7],
  [11, 43.9, 3],
  [10.75, 43.4, 2.72],
  [10.68, 43.85, 3.1],
  [10.2, 43.4, 2.8],
  [10.5, 43.85, 3.35],
  [10.18, 43.4, 3.55],
  [10.48, 43.9, 3.85],
  [10.2, 43.35, 4.05],
  [10.52, 43.8, 4.3],
  [10.33, 43.3, 4.6],
  [10.78, 43.6, 4.8]
];

const CROSS_LIGHT = { at: [7.5, 45, 7.5], r: 0.66 } satisfies Literal;

const CROSS_LIGHT_RIM: Vec3[] = [
  [6.6, 44.3, 6.6],
  [7.2, 43.85, 5.85],
  [7.7, 44, 6.2],
  [8.5, 43.3, 5.95],
  [8.6, 43.5, 6.3],
  [10.35, 42.5, 5.98],
  [9.4, 43, 6.35],
  [11.2, 41.9, 6.24],
  [9.5, 43, 6.9],
  [11.2, 41.9, 8.2],
  [9.1, 43.1, 7.9],
  [10, 42.2, 9.4],
  [8.9, 43.2, 8.9]
];

const REAR_LIGHT = { at: [6.05, 44.85, -14.8], r: 0.45 } satisfies Literal;

const CEILING_INNER: Vec3[] = [
  [9.8, 45.1, 2.3],
  [11.4, 44.02, 2.3],
  [12.9, 42.95, 2.2],
  [13.25, 42.1, 2.9],
  [13.22, 41.8, 5.78],
  [13.22, 41.8, 9.3]
];

const CEILING_OUTER: Vec3[] = [
  [6.35, 44.7, 6.35],
  [7.4, 44.5, 5.55],
  [8.6, 43.92, 5.6],
  [9.7, 43.08, 5.4],
  [9.75, 43.98, 4.2],
  [9.7, 44.62, 3]
];

const CEILING_REAR: Vec3[] = [
  [9.95, 42.7, -10.2],
  [9.95, 42.7, -14.3],
  [8.4, 42.8, -14.7],
  [7.5, 43, -15.1],
  [6.75, 43.3, -15.75],
  [5.2, 43.4, -16.1],
  [4.75, 43.5, -14.4],
  [5.35, 44.1, -13.4],
  [5.55, 44.7, -12.7],
  [5.3, 44.5, -11.7],
  [4.85, 45, -11.15],
  [5, 44.3, -10.4],
  [5.8, 45, -9.2],
  [6.05, 44.5, -8.2],
  [5.85, 44.9, -7.5]
];

const REAR_RIM: Vec3[] = [
  [6.4, 43.95, -7.4],
  [6.75, 43.9, -8.1],
  [6.55, 43.2, -9.1],
  [6.95, 43.4, -8.9],
  [6.4, 42.4, -10.6],
  [7.1, 43, -9.6],
  [6.9, 41.9, -11.4],
  [7.5, 43, -9.5],
  [8.2, 41.9, -11.2],
  [7.95, 43.1, -9.1],
  [9.3, 42.2, -10]
];

const buildCrossingAisles = (model: Model) => {
  const { high } = model;
  const straight = (x: number, z: number) => basis([0, 0, 0], [x, 0, 0], [0, 1, 0], [0, 0, z]);
  const swapped = (x: number, z: number) => basis([0, 0, 0], [0, 0, z], [0, 1, 0], [x, 0, 0]);
  const placesOf = {
    a: [straight(1, 1), straight(-1, 1), swapped(1, 1)],
    b: [straight(1, 1), straight(1, -1), straight(-1, 1), straight(-1, -1), swapped(1, 1), swapped(-1, 1)],
    c: [straight(1, 1), straight(-1, 1)],
    d: [straight(1, 1), straight(-1, 1)]
  };
  for (const [fan, places] of [
    [CROSSING_FANS.a, placesOf.a],
    [CROSSING_FANS.b, placesOf.b],
    [CROSSING_FANS.c, placesOf.c],
    [CROSSING_FANS.d, placesOf.d]
  ] satisfies Literal) {
    const concreteMesh = createMesh();
    buildFan(concreteMesh, fan, high);
    model.many(MATERIALS.concrete, concreteMesh, places);
  }
  const strip = (levels: number[], table: number[][], places: Matrix4[]) => {
    const concreteMesh = createMesh();
    concreteMesh.sheet(
      table.length - 1,
      levels.length - 1,
      (along, across) => {
        const [x, ...rest] = table[round(along * (table.length - 1))];
        const level = round(across * (levels.length - 1));
        return [x, rest[level], levels[level]];
      },
      { flip: false }
    );
    model.many(MATERIALS.concrete, concreteMesh, places);
  };
  strip(
    [9.2, 9.65, 9.95],
    [
      [9.7, 42.75, 43, 43],
      [10.2, 42.4, 42.8, 43.2],
      [10.8, 42.25, 43.4, 43.95],
      [11.4, 42.2, 43.3, 43.8],
      [12, 42.1, 42.9, 43.4],
      [12.6, 42.05, 43.05, 43.6],
      [13.3, 42.3, 43.5, 43.9]
    ],
    [straight(1, 1), straight(-1, 1), swapped(1, 1), swapped(-1, 1)]
  );
  strip(
    [9.2, 9.7, 9.95, 10.3],
    [
      [10.2, 42.4, 42.6, 42.8, 43.75],
      [10.8, 42.65, 42.7, 44, 44.6],
      [11.4, 42.45, 42.5, 43.9, 44.65],
      [12, 42.25, 42.85, 43.4, 44],
      [12.6, 42.15, 43.2, 43.65, 43.8],
      [13.3, 42, 43.6, 43.9, 44.4]
    ],
    [straight(1, -1), straight(-1, -1)]
  );
  const longest = high ? 0.2 : 0.8;
  const rings = high ? 9 : 4;
  const lightWell = (meshes: Meshes, light: Hole, points: Vec3[]) => {
    buildStar(meshIn(meshes, 'star'), light, points, longest, rings);
    addCap(meshes, light, high);
  };
  const points = closedMirror(CROSS_LIGHT_RIM, swapXZ);
  const near: Meshes = {};
  lightWell(near, AISLE_LIGHT, AISLE_LIGHT_RIM);
  lightWell(near, { ...AISLE_LIGHT, at: swapXZ(AISLE_LIGHT.at) }, AISLE_LIGHT_RIM.map(swapXZ));
  lightWell(near, CROSS_LIGHT, points);
  ceilingWithHoles(
    meshIn(near, 'concrete'),
    closedMirror([...CEILING_OUTER, ...CEILING_INNER, [9.7, 42.9, 9.7]], swapXZ),
    [AISLE_LIGHT_RIM, AISLE_LIGHT_RIM.map(swapXZ), points]
  );
  addMeshes(model, near, [straight(1, 1), straight(-1, 1)]);
  const far: Meshes = {};
  const points2 = Array.from({ length: 20 }, (_, index): Vec3 => {
    const angle = (index / 20) * TAU;
    const size = index % 2 ? 1 : [2, 1.5, 2.1, 1.7][(index / 2) % 4];
    return [
      REAR_LIGHT.at[0] + cos(angle) * size * 0.48,
      REAR_LIGHT.at[1] - 0.9 * sqrt(size * size * 0.7 - REAR_LIGHT.r ** 2),
      REAR_LIGHT.at[2] + sin(angle) * size * (sin(angle) < 0 ? 0.4 : 1)
    ];
  });
  lightWell(far, { ...AISLE_LIGHT, at: mirrorZ(AISLE_LIGHT.at) }, AISLE_LIGHT_RIM.map(mirrorZ));
  const points3: Vec3[] = [...CROSS_LIGHT_RIM.map(mirrorZ), ...[...REAR_RIM].reverse()];
  lightWell(far, { ...CROSS_LIGHT, at: mirrorZ(CROSS_LIGHT.at) }, points3);
  lightWell(far, REAR_LIGHT, points2);
  ceilingWithHoles(
    meshIn(far, 'concrete'),
    [...CEILING_INNER.map(mirrorZ), ...CEILING_REAR, ...CEILING_OUTER.map(mirrorZ)],
    [AISLE_LIGHT_RIM.map(mirrorZ), points3, points2]
  );
  addMeshes(model, far, [straight(1, 1), straight(-1, 1)]);
};
