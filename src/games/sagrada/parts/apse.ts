// 後陣の壁と、金色の釣り鐘形の天井。
import { Color, type Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { add, cross, DOWN, hash, lerp, mix3, normalize, subtract, TAU, UP } from '../math';
import { archOutline, basis, createMesh, type Mesh, placed, ring } from '../mesh';
import { addMeshes, meshIn } from '../meshes';
import type { Model } from '../model';
import type { LimbTip, Meshes, WindowOpening } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import {
  abs,
  addCap,
  atan,
  atan2,
  buildFan,
  buildStar,
  ceilingWithHoles,
  closedMirror,
  cos,
  facing,
  floor,
  hyperboloidUv,
  hypot,
  max,
  min,
  mirrorX,
  PI,
  round,
  sin,
  sqrt,
  tan
} from './crossing';
import { LIMB_TIPS } from './treePlan';

const APSE = { z: -23.68, r: 8.76, step: TAU / 14 };

const APSE_BELL = { eye: [0, 76.2, -23.39], r: 1.88, wide: 0.352, lean: 0.043 };

export const APSE_KITE = {
  low: [0, 59.9, -13.17],
  side: [2.94, 57, -14.9],
  top: [0, 69.08, -19.52]
} satisfies Literal;

const APSE_ARCHES: Vec2[] = [
  [0, 57.25],
  [22.7, 58],
  [46.2, 58.2],
  [70.2, 59.6],
  [98.9, 61],
  [134, 60.2]
];

const APSE_FEET: Vec2[] = [
  [11.8, 59.85],
  [35, 60.98],
  [59, 62.45],
  [84.2, 64.05],
  [113.6, 65.04]
];

export const bellPoint = (turn: number, y: number, inset = 0): Vec3 => {
  const drop = APSE_BELL.eye[1] - y;
  const radius = sqrt(APSE_BELL.r ** 2 + (APSE_BELL.wide * drop) ** 2) - inset;
  return [sin(turn) * radius, y, APSE_BELL.eye[2] + APSE_BELL.lean * drop - cos(turn) * radius];
};

// 釣り鐘形の天井の下端。end があれば、縁をその点まで引き寄せる
type BellEdge = { turn: number; y: number; end?: Vec3 };

const buildApseBell = (model: Model) => {
  const { high } = model;
  const meshes: Meshes = {};
  const degree = PI / 180;
  const archWidth = 4.2 * degree;
  const steps = high ? 10 : 5;
  const edge: BellEdge[] = [];
  APSE_ARCHES.forEach(([z, x], index) => {
    const spot = APSE_FEET[index - 1];
    const spot2 = APSE_FEET[index];
    if (spot) {
      edge.push({ turn: (spot[0] + 2.6) * degree, y: spot[1] - 1 });
    }
    for (let i = index ? -1 : 0; i < 2; i++) {
      for (let j = i || index ? 0 : steps / 2; j <= steps; j++) {
        if (j === 0 && i > -1 && (i || index)) continue;
        const share = j / steps;
        edge.push({
          turn: z * degree + (i - 0.5 + share) * archWidth,
          y: x + (i ? 0.12 : 0) - 1.12 * max(0, 1 - abs(2 * share - 1) ** 1.7) ** 0.8
        });
      }
    }
    if (spot2) {
      edge.push({ turn: (spot2[0] - 2.6) * degree, y: spot2[1] - 1 });
      edge.push({ turn: spot2[0] * degree, y: spot2[1] });
    }
  });
  const sideSteps = high ? 14 : 6;
  for (let i = 0; i <= sideSteps; i++) {
    const end = mix3(APSE_KITE.side, APSE_KITE.top, i / sideSteps);
    const middleZ = APSE_BELL.eye[2] + APSE_BELL.lean * (APSE_BELL.eye[1] - end[1]);
    edge.push({ turn: PI - atan2(end[0], end[2] - middleZ), y: end[1], end });
  }
  const outline: BellEdge[] = [
    ...edge,
    ...edge
      .slice(1, -1)
      .reverse()
      .map((corner) => ({ turn: TAU - corner.turn, y: corner.y, end: corner.end && mirrorX(corner.end) })),
    { turn: TAU, y: edge[0].y }
  ];
  const starMesh = createMesh();
  starMesh.sheet(
    outline.length - 1,
    high ? 22 : 9,
    (around, share) => {
      const { turn, y, end } = outline[round(around * (outline.length - 1))];
      const point = bellPoint(turn, lerp(APSE_BELL.eye[1], y, share));
      return end ? add(point, subtract(end, bellPoint(turn, y)), share ** 3) : point;
    },
    {
      flip: true,
      uClosed: true,
      uv: (around: number, down: number): Vec2 => {
        const { turn, y } = outline[round(around * (outline.length - 1))];
        const drop = (APSE_BELL.eye[1] - y) * down;
        const angle = min(turn, TAU - turn) - atan((APSE_BELL.wide * drop) / APSE_BELL.r);
        return hyperboloidUv(hypot(APSE_BELL.r, APSE_BELL.wide * drop), (angle / TAU) * 84 + 0.34, 84);
      }
    }
  );
  model.add(MATERIALS.star, starMesh);
  const length = high ? 42 : 21;
  const points = Array.from({ length }, (_, index) =>
    add(bellPoint((index / length) * TAU, APSE_BELL.eye[1], -0.07), UP, 0.015)
  );
  const lampMesh = createMesh();
  lampMesh.color('#6f7a68').flat(
    points,
    DOWN,
    points.map(
      (point): Vec2 => [point[0] / APSE_BELL.r / 2 + 0.5, (point[2] - APSE_BELL.eye[2]) / APSE_BELL.r / 2 + 0.5]
    )
  );
  model.add(MATERIALS.lamp, lampMesh);
  const barPoint = (index: number, radius: number): Vec3 => {
    const angle = ((index + 0.5) / 7) * TAU;
    return [sin(angle) * radius, APSE_BELL.eye[1] - 0.05, APSE_BELL.eye[2] - cos(angle) * radius];
  };
  for (let i = 0; i < 7; i++) {
    meshIn(meshes, 'iron').rod(barPoint(i, 0.72), barPoint(i, APSE_BELL.r), 0.035, 0.035, high ? 5 : 3);
    meshIn(meshes, 'iron').rod(barPoint(i, 0.72), barPoint(i + 1, 0.72), 0.035, 0.035, high ? 5 : 3);
  }
  const { low, side, top } = APSE_KITE;
  const kitePoint = (share: number, share2: number): Vec3 =>
    mix3(mix3(low, side, share), mix3(mirrorX(side), top, share), share2);
  const steps2 = high ? 12 : 6;
  meshIn(meshes, 'concrete').sheet(steps2, steps2, kitePoint, { flip: true });
  for (const share of [0.33, 0.73]) {
    for (const crossed of [false, true]) {
      meshIn(meshes, 'gold').sheet(
        steps2,
        1,
        (along, across) => {
          const share2 = share + (across - 0.5) * 0.012;
          return add(crossed ? kitePoint(share2, along) : kitePoint(along, share2), [0, -0.012, 0]);
        },
        { flip: !crossed }
      );
    }
  }
  const lampMesh2 = createMesh();
  const panePoint = (turn: number, y: number): Vec3 => bellPoint(turn, y, 0.015);
  for (const { foot, top, under, over, count, wide, tint } of APSE_LIGHT_ROWS) {
    for (let i = 0; i < count; i++) {
      const middle = (i - (count - 1) / 2) * wide * degree;
      const half = wide * 0.29 * degree;
      lampMesh2
        .color(tint)
        .flat([panePoint(middle - half, foot), panePoint(middle + half, foot), panePoint(middle, under)], [0, -0.2, 1]);
      lampMesh2.flat(
        [panePoint(middle - half, top), panePoint(middle + half, top), panePoint(middle, over)],
        [0, -0.2, 1]
      );
      meshIn(meshes, 'gold').flat(
        [
          panePoint(middle - half, foot),
          panePoint(middle + half, foot),
          panePoint(middle + half, top),
          panePoint(middle - half, top)
        ],
        [0, -0.2, 1]
      );
    }
  }
  const bulbs = high ? 72 : 36;
  for (let i = 0; i < bulbs; i++) {
    const angle = (i / bulbs) * TAU;
    const point = bellPoint(20 * degree * sin(angle), 63.95 - 2.5 * cos(angle), 0.12);
    lampMesh2.color('#f0c070').flat(
      [0, 1, 2, 3].map((corner) => add(point, [0.024 * cos((corner * PI) / 2), 0.024 * sin((corner * PI) / 2), 0])),
      [0, -0.2, 1]
    );
  }
  model.add(MATERIALS.lamp, lampMesh2);
  for (const [degrees, y] of APSE_FEET) {
    for (const side of [1, -1]) {
      for (const shift of [-2.2, 0.1]) {
        meshIn(meshes, 'dark').flat(
          [
            [shift, 0],
            [shift + 0.42, 0.35],
            [shift, 0.75],
            [shift - 0.42, 0.35]
          ].map(([degrees2, lift]) => bellPoint((degrees + degrees2) * degree * side, y + lift, 0.02)),
          DOWN
        );
      }
    }
  }
  addMeshes(model, meshes);
};

const APSE_LIGHT_ROWS = [
  { foot: 61.4, top: 61.8, under: 60.2, over: 62.6, count: 8, wide: 5, tint: '#eda600' },
  { foot: 63.15, top: 63.45, under: 62.2, over: 64.1, count: 7, wide: 4.95, tint: '#dd9400' },
  { foot: 64.6, top: 64.8, under: 63.75, over: 65.35, count: 6, wide: 4.8, tint: '#b97400' },
  { foot: 65.75, top: 65.9, under: 65.05, over: 66.4, count: 5, wide: 4.7, tint: '#935800' },
  { foot: 66.75, top: 66.88, under: 66.15, over: 67.25, count: 4, wide: 4.6, tint: '#784600' }
];

const APSE_BAY = {
  hole: { at: [0, 30.3, 11.37], r: 0.6 },
  small: { at: [0, 29.7, 13.2], r: 0.43 },
  wall: 14.95,
  foot: 18.25,
  top: 29.2,
  arch: [
    [2.15, 14.05],
    [2.06, 15.3],
    [1.85, 17.2],
    [1.45, 18.9],
    [0.85, 19.9],
    [0, 20.6]
  ],
  room: {
    middle: 16.6,
    rise: 19.7,
    line: [
      [2.65, 18.3, 15.71],
      [2.67, 18.3, 17.74],
      [1.12, 18.3, 19.3]
    ]
  },
  ring: { y: 20.4, r: 1, hole: 0.62 }
} satisfies Literal;

const APSE_WINDOWS = {
  recess: [
    [0, 33.2, 8.06],
    [0.28, 32.65, 8.28],
    [0.5, 32.1, 8.47],
    [0.62, 31.4, 8.62],
    [0.66, 30.4, 8.75]
  ],
  niche: [
    [1.26, 33.5, 8.12],
    [0.95, 33.3, 8.14],
    [0.93, 32.65, 8.3],
    [0.95, 32.1, 8.48],
    [0.97, 31.4, 8.63],
    [1, 30.4, 8.75]
  ],
  foot: { y: 34.1, r: 8.19, lean: 0.207 },
  pane: { x: 0.93, next: 2.8, foot: 34.22, top: 37.86, wide: 0.96 },
  small: { y: 37.05, rx: 0.31, ry: 0.6, half: 0.42 }
} satisfies Literal;

const buildApseWindows = (meshes: Meshes, windows: WindowOpening[], kind: 'a' | 'b', high: boolean) => {
  const mesh = meshIn(meshes, 'gallery');
  const { recess, niche, foot, pane, small } = APSE_WINDOWS;
  const halfTan = tan(APSE.step / 2);
  const fullTan = tan(APSE.step);
  const cosine = cos(APSE.step);
  const sine = sin(APSE.step);
  const edgePoint = (y: number, z: number): Vec3 => [halfTan * z, y, z];
  const wallDepth = (y: number) => foot.r + foot.lean * (y - foot.y);
  const onFace = ([x, y, z]: Vec3, side: number): Vec3 => {
    if (kind === 'a') return [x * side, y, z];
    const along = fullTan * z - (x * (fullTan - halfTan)) / halfTan;
    return [side * (z * sine - along * cosine), y, along * sine + z * cosine];
  };
  const mirroredFacet = (points: Vec3[], mesh2: Mesh = mesh, point: Vec3 = [0, 30, 0]) => {
    for (const side of [1, -1]) {
      facing(
        mesh2,
        points.map((point) => onFace(point, side)),
        onFace(point, side)
      );
    }
  };
  const behind = ([x, y, z]: Vec3): Vec3 => [x, y, z + 0.35];
  const addReveal = (recess: Vec3[], point: Vec3) => {
    for (let i = 1; i < recess.length; i++) {
      mirroredFacet([recess[i - 1], recess[i], behind(recess[i]), behind(recess[i - 1])], mesh, point);
    }
  };
  addReveal(recess, [0, 25, 5]);
  addReveal([edgePoint(33.3, 8.14), ...niche], [1.3, 25, 5]);
  mirroredFacet([edgePoint(33.3, 8.14), behind(edgePoint(33.3, 8.14)), edgePoint(33.3, 8.49)], mesh, [1.3, 25, 5]);
  mirroredFacet(([...recess, [0, 30.4, 8.75]] satisfies Literal).map(behind), meshIn(meshes, 'bronze'));
  mirroredFacet([...niche.map(behind), edgePoint(30.4, 9.1), edgePoint(33.3, 8.49)], meshIn(meshes, 'bronze'));
  const point: Vec3 = [0.85, 33.47, 8.1];
  mirroredFacet([recess[0], point, niche[1], niche[2], recess[1]]);
  for (let i = 1; i < 4; i++) {
    mirroredFacet([recess[i], niche[i + 1], niche[i + 2], recess[i + 1]]);
  }
  mirroredFacet([point, edgePoint(33.6, 8.12), edgePoint(33.3, 8.14), niche[0], niche[1]]);
  mirroredFacet([[0, 33.95, 8.14], edgePoint(33.82, 8.14), edgePoint(33.6, 8.12), point, recess[0]]);
  mirroredFacet([[0, 33.98, 8.05], edgePoint(33.84, 8.05), edgePoint(33.82, 8.14), [0, 33.95, 8.14]]);
  mirroredFacet(
    [[0, foot.y, foot.r], edgePoint(foot.y, foot.r), edgePoint(33.84, 8.05), [0, 33.98, 8.05]],
    mesh,
    [0, 34, 0]
  );
  const yAxis = normalize([0, 1, foot.lean]);
  const upWall = (y: number) => (y - foot.y) / yAxis[1];
  const steps = high ? 16 : 8;
  const topDepth = wallDepth(38);
  const lancetAt = (x: number): Vec2[] => archOutline(x, upWall(pane.foot), upWall(pane.top), pane.wide, steps);
  const addPane = (outline: Vec2[], outlines: Vec2[][], matrix: Matrix4, row: 'far' | 'lancet' | 'small') => {
    mesh.board(outline, outlines, 0.07, matrix, { edge: false, smooth: true });
    for (const outline of outlines) {
      windows.push({
        row,
        outline,
        at: matrix.clone().multiply(placed(0, 0, -0.07)),
        bars: row === 'small' ? [[], [0.5]] : [[], [0.34, 0.67]]
      });
    }
  };
  if (kind === 'a') {
    const xAxis: Vec3 = [-1, 0, 0];
    addPane(
      [
        [-halfTan * foot.r, 0],
        [halfTan * foot.r, 0],
        [halfTan * topDepth, upWall(38)],
        [-halfTan * topDepth, upWall(38)]
      ],
      [lancetAt(-0.93), lancetAt(pane.x)],
      basis([0, foot.y, foot.r], xAxis, yAxis, normalize(cross(xAxis, yAxis))),
      'lancet'
    );
    const point: Vec3 = [0, 36.28, wallDepth(36.28) - 0.13];
    const point2: Vec3 = [0.3, 36.28, wallDepth(36.28) - 0.01];
    const point3: Vec3 = [0, 37.45, wallDepth(37.45) - 0.01];
    mirroredFacet([[0, 34.1, wallDepth(34.1) - 0.05], [0.17, 34.1, wallDepth(34.1) - 0.01], point2, point]);
    mirroredFacet([point, point2, point3]);
    return;
  }
  const reach = small.half / cosine;
  for (const side of [1, -1]) {
    const xAxis: Vec3 = [-cosine, 0, sine * side];
    const yAxis = normalize([sine * side * foot.lean, 1, cosine * foot.lean]);
    const jamb = (depth: number) => fullTan * depth - reach;
    addPane(
      [
        [halfTan * foot.r * side, 0],
        [jamb(foot.r) * side, 0],
        [jamb(topDepth) * side, upWall(38)],
        [halfTan * topDepth * side, upWall(38)]
      ],
      [lancetAt(pane.next * side)],
      basis([foot.r * sine * side, foot.y, foot.r * cosine], xAxis, yAxis, normalize(cross(xAxis, yAxis))),
      side > 0 ? 'far' : 'lancet'
    );
  }
  const smallDepth = (y: number) => wallDepth(y) / cosine - small.half * fullTan;
  const origin: Vec3 = [0, 33.9, smallDepth(33.9)];
  const xAxis: Vec3 = [-1, 0, 0];
  const yAxis2 = normalize([0, 1, foot.lean / cosine]);
  const upSmall = (y: number) => (y - origin[1]) / yAxis2[1];
  addPane(
    [
      [-0.42, 0],
      [small.half, 0],
      [small.half, upSmall(38)],
      [-0.42, upSmall(38)]
    ],
    [ring(0, upSmall(small.y), small.rx, small.ry, high ? 24 : 12)],
    basis(origin, xAxis, yAxis2, normalize(cross(xAxis, yAxis2))),
    'small'
  );
  mesh.flat(
    [
      [-0.42, 33.9, origin[2]],
      [small.half, 33.9, origin[2]],
      [0, 33.9, 9.1]
    ],
    DOWN
  );
};

const APSE_OVAL = {
  low: [0, 39.93, 8.72],
  top: [0, 44.21, 9],
  half: 0.955,
  tongue: [0, 39.3, 8.42],
  fold: [0.67, 39.19, 8.36],
  wing: [1, 38.92, 8.52],
  shoulder: [1.15, 43.27, 8.45],
  brow: [0.52, 44.33, 8.99],
  tip: [0.12, 44.75, 8.49],
  teeth: [
    [1.02, 43.75, 8.24],
    [0.83, 44.01, 7.91],
    [0.61, 44.11, 7.64],
    [0.355, 44.3, 7.42],
    [0, 44.22, 7.13]
  ]
} satisfies Literal;

const buildOvalFoot = (mesh: Mesh, edgePoint: (y: number, z: number) => Vec3) => {
  const mirroredFacet = (points: Vec3[]) => {
    facing(mesh, points, [0, 30, 0]);
    facing(mesh, points.map(mirrorX), [0, 30, 0]);
  };
  const { tongue, fold, wing } = APSE_OVAL;
  const point: Vec3 = [0, 37.91, 8.08];
  const point2: Vec3 = [0, 38.2, 8.1];
  const point3: Vec3 = [0.26, 37.66, 8.66];
  const point4: Vec3 = [0, 37.47, 8.62];
  const point5: Vec3 = [0.81, 37.86, 8.53];
  const point6: Vec3 = [1, 38.2, 8.56];
  const point7: Vec3 = [1.12, 38.12, 8.82];
  const { foot } = APSE_WINDOWS;
  const footPoint = (x: number, y = 37.98): Vec3 => [x, y, foot.r + foot.lean * (y - foot.y) + 0.02];
  mirroredFacet([point, point3, point4]);
  mirroredFacet([point4, point3, footPoint(0.26, 37.62), footPoint(0, 37.45)]);
  mirroredFacet([point3, point5, footPoint(0.81, 37.94), footPoint(0.26, 37.62)]);
  mirroredFacet([point5, point7, footPoint(1.12), footPoint(0.81, 37.94)]);
  mirroredFacet([point7, edgePoint(38.4, 8.7), edgePoint(38, 9), footPoint(1.12)]);
  mirroredFacet([point, point3, point5]);
  mirroredFacet([point, point5, point6]);
  mirroredFacet([point, point6, point2]);
  mirroredFacet([point5, point7, point6]);
  mirroredFacet([point6, point7, edgePoint(38.4, 8.7), edgePoint(39.1, 8.48), wing]);
  mirroredFacet([point2, point6, wing]);
  mirroredFacet([point2, wing, fold]);
  mirroredFacet([point2, fold, tongue]);
};

const buildOval = (
  meshes: Meshes,
  windows: WindowOpening[],
  edgePoint: (y: number, z: number) => Vec3,
  high: boolean
) => {
  const mesh = meshIn(meshes, 'gallery');
  const { low, top, half, tongue, fold, wing, shoulder, brow } = APSE_OVAL;
  const origin = mix3(low, top, 0.5);
  const halfHeight = hypot(...subtract(top, low)) / 2;
  const yAxis = normalize(subtract(top, low));
  const points: Vec3[] = [
    tongue,
    fold,
    wing,
    edgePoint(39.1, 8.48),
    edgePoint(43.2, 8.4),
    shoulder,
    brow,
    [0, 44.4, 9.01]
  ];
  const values = points.map((point, index) => {
    if (index === 0) {
      return -PI / 2;
    }
    return index === points.length - 1 ? PI / 2 : atan2((point[1] - origin[1]) / halfHeight, point[0] / half);
  });
  const ellipse = (angle: number): Vec3 => add(add(origin, [cos(angle) * half, 0, 0]), yAxis, sin(angle) * halfHeight);
  const rim: Vec2[] = [];
  for (let i = 1; i < points.length; i++) {
    const steps = max(1, round((values[i] - values[i - 1]) / (high ? 0.13 : 0.3)));
    const angleAt = (share: number) => lerp(values[i - 1], values[i], share);
    for (const flip of [false, true]) {
      mesh.sheet(
        steps,
        high ? 4 : 1,
        (share, share2) => {
          const point = ellipse(angleAt(share));
          const point2 = mix3(points[i - 1], points[i], share);
          const point3 = add(
            mix3(point, point2, share2),
            [0, 0, 1],
            high ? 0.35 * (point[2] - point2[2]) * share2 * (1 - share2) : 0
          );
          return flip ? mirrorX(point3) : point3;
        },
        { flip }
      );
    }
    for (let j = 0; j < steps; j++) {
      rim.push([cos(angleAt(j / steps)) * half, sin(angleAt(j / steps)) * halfHeight]);
    }
  }
  const outline: Vec2[] = [
    ...rim,
    [0, halfHeight],
    ...rim
      .slice(1)
      .reverse()
      .map(([x, y]): Vec2 => [-x, y])
  ];
  windows.push({
    row: 'oval',
    outline,
    at: basis(origin, [-1, 0, 0], yAxis, normalize(cross([-1, 0, 0], yAxis))),
    bars: [
      [0.3, 0.7],
      [0.22, 0.5, 0.78]
    ]
  });
};

const buildUpperBay = (kind: 'a' | 'b', high: boolean): { s: Meshes; windows: WindowOpening[] } => {
  const meshes: Meshes = {};
  const windows: WindowOpening[] = [];
  const mesh = meshIn(meshes, 'gallery');
  const mesh2 = meshIn(meshes, 'concrete');
  const point: Vec3 = [0, 12, 2];
  const halfTan = tan(APSE.step / 2);
  const edgePoint = (y: number, z: number): Vec3 => [halfTan * z, y, z];
  const mirroredFacet = (points: Vec3[], mesh3 = mesh) => {
    facing(mesh3, points, point);
    facing(mesh3, points.map(mirrorX), point);
  };
  const wallFace = (y: number, z: number, yAxis: Vec3 = UP) =>
    basis([0, y, z], [-1, 0, 0], yAxis, normalize(cross([-1, 0, 0], yAxis)));
  buildCanopyLip(mesh2, high);
  const edge = halfTan * 8.35;
  const pierPoint = (y: number, z: number, x = edge): Vec3 => [x, y, z + (edge - x) * 0.1];
  mirroredFacet([
    pierPoint(38, 8.35),
    pierPoint(38, 8.35, edge - 0.55),
    pierPoint(51, 8.35, edge - 0.55),
    pierPoint(51, 8.35)
  ]);
  mirroredFacet([
    pierPoint(51, 8.35),
    pierPoint(51, 8.35, edge - 0.55),
    pierPoint(57.6, 7.5, edge - 0.55),
    pierPoint(57.6, 7.5)
  ]);
  mirroredFacet([
    pierPoint(38, 8.35, edge - 0.55),
    [edge - 0.55, 38, 9.5],
    [edge - 0.55, 51, 9.4],
    pierPoint(51, 8.35, edge - 0.55)
  ]);
  mirroredFacet([
    pierPoint(51, 8.35, edge - 0.55),
    [edge - 0.55, 51, 9.4],
    [edge - 0.55, 57.6, 8.6],
    pierPoint(57.6, 7.5, edge - 0.55)
  ]);
  mirroredFacet([pierPoint(38, 8.35), pierPoint(38, 8.35, edge - 0.55), [edge - 0.55, 38, 9], edgePoint(38, 9)]);
  buildApseWindows(meshes, windows, kind, high);
  const point2: Vec3 = kind === 'a' ? [0, 44.85, 8.03] : [0, 44.8, 8];
  if (kind === 'a') {
    buildOvalFoot(mesh, edgePoint);
    buildOval(meshes, windows, edgePoint, high);
    const { shoulder, brow, tip } = APSE_OVAL;
    const teeth = APSE_OVAL.teeth;
    buildFan(
      mesh2,
      {
        neck: { at: point2, r: 0.24 },
        tips: [...teeth, ...teeth.slice(0, -1).reverse().map(mirrorX)],
        back: [
          [tip, shoulder],
          [mirrorX(shoulder), mirrorX(tip)]
        ],
        deep: 0.12
      },
      high
    );
    mirroredFacet([shoulder, brow, tip]);
    mirroredFacet([[0, brow[1], brow[2]], brow, tip, [0, tip[1], tip[2]]]);
    mirroredFacet([[0, tip[1], tip[2]], tip, [0.2, point2[1], point2[2] + 0.13], [0, point2[1], point2[2] + 0.24]]);
    mirroredFacet([edgePoint(43.2, 8.4), edgePoint(44, 8.45), [1.05, 44, 8.45], shoulder]);
    mirroredFacet([shoulder, [1.05, 44, 8.45], [0.5, 44, 8.45]]);
    addVisor(mesh, 45, 46.05, point);
    const point3: Vec3 = [0.62, 48, 8.4];
    const point4: Vec3 = [0, 53, 8.5];
    const point5: Vec3 = [0.7, 57.9, 8.25];
    mirroredFacet([[0, 44, 8.45], edgePoint(44, 8.45), edgePoint(48, 8.4), [0, 48, 8.4]]);
    mirroredFacet([point3, edgePoint(48, 8.4), edgePoint(52.4, 8.35)]);
    mirroredFacet([point3, edgePoint(52.4, 8.35), point4]);
    mirroredFacet([edgePoint(52.4, 8.35), edgePoint(57.6, 8.1), point5, point4]);
    mirroredFacet([point4, point5, [0, 57.6, 8.15]]);
    mirroredFacet([point3, point4, [0, 51.5, 8.95], [0.45, 48, 8.95]]);
    mesh.board(
      [
        [-0.45, 48],
        [0.45, 48],
        [0, 51.5]
      ],
      [],
      0,
      wallFace(0, 8.95)
    );
    for (const outline of [
      [
        [-0.4, 48.1],
        [0.4, 48.1],
        [0.29, 48.55],
        [-0.29, 48.55]
      ],
      [
        [-0.26, 48.72],
        [0.26, 48.72],
        [0, 49.8]
      ]
    ] satisfies Literal) {
      windows.push({ row: 'point', outline, at: wallFace(0, 8.94), bars: [[], []] });
    }
  } else {
    const points = Array.from({ length: 18 }, (_, index): Vec3 => {
      const angle = (index / 18) * TAU;
      const radius = index % 2 ? 0.55 : index % 4 ? 0.95 : 1.12;
      return [cos(angle) * radius, 44.8 - radius * 0.75, 8 + sin(angle) * radius * 0.9];
    });
    const points2: Vec3[] = [
      [0, 38.4, 8.7],
      [0.7, 38.9, 8.55],
      [1.15, 38.6, 8.7],
      [1.7, 39.2, 8.6],
      [2.1, 39.2, 8.6]
    ];
    mirroredFacet([[0, 38, 9], edgePoint(38, 9), edgePoint(43.6, 9.2), [0, 43.6, 9.2]]);
    const railPoint = (x: number): Vec3 => [x, 37.96, 10.1 - 0.4816 * max(0.42, x)];
    for (let i = 1; i < points2.length; i++) {
      mirroredFacet([points2[i - 1], points2[i], railPoint(points2[i][0]), railPoint(points2[i - 1][0])]);
    }
    buildStar(meshIn(meshes, 'star'), { at: point2, r: 0.24 }, points, high ? 0.2 : 0.5, high ? 5 : 3);
    ceilingWithHoles(
      mesh,
      closedMirror([
        [0, 44.6, 6.95],
        [1.05, 44.5, 6.98],
        [1.62, 43.9, 7.4],
        [1.9, 43.6, 8.2],
        [1.9, 43.4, 9.1],
        [0, 43.6, 9.12]
      ]),
      [points]
    );
    mesh.sheet(high ? 16 : 8, high ? 8 : 4, (share, share2) => {
      const x = lerp(-1.9, 1.9, share);
      const part = min(3, floor(abs(x) / 0.6001));
      const y2 = lerp(points2[part][1], points2[part + 1][1], abs(x) / 0.6 - part);
      return [x, lerp(43.5, y2, share2), 9.1 - 0.75 * share2 ** 2 + 0.25 * sin(share2 * PI)];
    });
    addVisor(mesh, 45.8, 46.8, point);
    const point3 = normalize([0, 1, -0.255]);
    const matrix = wallFace(50.5, 8.62, point3);
    const outlines: Vec2[][] = [
      [
        [-0.5, 5.45],
        [0, 5.45],
        [-0.3, 7.15]
      ],
      [
        [-0.47, 5.12],
        [0.14, 5.12],
        [-0.05, 3.1]
      ],
      [
        [0.13, 1.85],
        [0.86, 1.8],
        [0.38, 4.25]
      ],
      [
        [-0.9, 1.8],
        [-0.2, 1.85],
        [-0.42, 4.25]
      ]
    ];
    mirroredFacet([[0, 43.6, 8.9], edgePoint(43.6, 8.9), edgePoint(50.5, 8.62), [0, 50.5, 8.62]]);
    mesh.board(
      [
        [-1.9, 0],
        [1.9, 0],
        [1.75, 7.6],
        [0.5, 8.3],
        [-0.5, 8.3],
        [-1.75, 7.6]
      ],
      outlines,
      0.16,
      matrix,
      { edge: false }
    );
    for (const outline of outlines) {
      windows.push({ row: 'four', outline, at: matrix.clone().multiply(placed(0, 0, -0.16)), bars: [[], []] });
    }
  }
  addStarLamp(meshes, point2, 0.24, high);
  for (const side of [1, -1]) {
    facing(
      meshIn(meshes, 'gallery'),
      [
        [1.55 * side, 46, 8.2],
        [0.95 * side, 48.4, 8.3],
        [1.3 * side, 52.6, 8.24],
        [1.7 * side, 49.5, 8.2]
      ],
      point
    );
  }
  const cap = { at: [0, 59.7, 7.05], r: 0.26 } satisfies Literal;
  const points: Vec3[] =
    kind === 'a'
      ? [[0, 57.6, 8.15], [0.7, 57.9, 8.25], edgePoint(57.6, 8.1)]
      : [
          [0, 58.5, 6.56],
          [0.5, 58.5, 6.56],
          [1.75, 57.85, 6.74]
        ];
  buildStar(
    mesh,
    cap,
    closedMirror([...points, [1.72, 58.4, 6.5], [1.5, 59.6, 6.1], [0.6, 60.2, 5.95], [0, 59.9, 5.7]]),
    high ? 0.3 : 1,
    high ? 5 : 3
  );
  addCap(meshes, cap, high, 0.2);
  for (const windowValue of windows) {
    addWindowBars(meshIn(meshes, 'iron'), windowValue);
  }
  return { s: meshes, windows };
};

const buildCanopyLip = (mesh: Mesh, high: boolean) => {
  const columns = high ? 60 : 24;
  const rows = 7;
  const half = 1.155;
  const pinch = (y: number) => 1 - 0.22 * max(0, 1 - abs(y - 30.01) / 1.1);
  const lowerEdge = (x: number) => {
    const lobe = x / 0.42;
    const swell = abs(lobe) > 2 ? 0.45 : 1;
    return lerp(28.82 - 0.32 * x * x, 29.05, swell * sin(PI * abs(lobe - round(lobe))) ** 1.2);
  };
  const upperEdge = (x: number) => 31.02 + 0.51 * min(abs(x), 0.96) ** 2 - 2.4 * max(0, abs(x) - 0.96);
  const surface = (x: number, y: number, back = 0): Vec3 => {
    const share = (y - 28.5) / 2.52;
    return [x * pinch(y), y, 7.36 + 0.29 * (1 - min(1, share)) ** 2 - lerp(0.09, 0.45, share) * x * x + back];
  };
  for (const depth of [0, 0.14]) {
    mesh.sheet(
      columns,
      rows,
      (share, up) => {
        const x = lerp(-half, half, share);
        return surface(x, up === 0 ? lowerEdge(x) : up === 1 ? upperEdge(x) : 29.05 + 0.32 * (up * rows - 1), depth);
      },
      { flip: !depth }
    );
  }
  for (const edge of [upperEdge, lowerEdge]) {
    mesh.sheet(
      columns,
      1,
      (share, back) => {
        const x = lerp(-half, half, share);
        return surface(x, edge(x), back * 0.14);
      },
      { flip: edge === lowerEdge }
    );
  }
};

const buildLowerBay = (high: boolean, arched: boolean): { s: Meshes; windows: WindowOpening[] } => {
  const meshes: Meshes = {};
  const halfTan = tan(APSE.step / 2);
  const mesh = meshIn(meshes, 'gallery');
  const { hole, wall, foot, top } = APSE_BAY;
  const edgePoint = (top: number, wall: number): Vec3 => [halfTan * wall, top, wall];
  const points = closedMirror(
    (
      [
        [0, -0.45, 0.93],
        [0.5, -0.6, 0.8],
        [1.75, -2, 2.4],
        [0.98, -0.72, 0.62],
        [2, -1.3, 0],
        [0.98, -0.72, -0.62],
        [1.6, -2, -2.4],
        [0.42, -0.72, -1.05],
        [0, -1.3, -2]
      ] satisfies Literal
    ).map((point) => add(hole.at, point))
  );
  const small = APSE_BAY.small;
  const points2 = closedMirror(
    (
      [
        [0, -0.5, -0.75],
        [0.35, -0.35, -0.55],
        [0.72, -0.75, -0.3],
        [0.62, -0.4, -0.05],
        [1.3, -1.1, 0.25],
        [0.6, -0.4, 0.35],
        [0.85, -1, 0.95],
        [0.25, -0.35, 0.6],
        [0, -0.8, 1.2]
      ] satisfies Literal
    ).map((point) => add(small.at, point))
  );
  const point: Vec3 = [0, 29.55, 8.45];
  const points3 = Array.from({ length: 10 }, (_, index): Vec3 => {
    const angle = (index / 10) * TAU;
    return add(point, [cos(angle) * 0.32, 0, sin(angle) * 0.32]);
  });
  buildStar(meshIn(meshes, 'star'), hole, points, high ? 0.25 : 1, high ? 6 : 3);
  addCap(meshes, hole, high);
  buildStar(meshIn(meshes, 'concrete'), small, points2, high ? 0.25 : 1, high ? 5 : 2);
  addCap(meshes, small, high, 0.3);
  ceilingWithHoles(
    mesh,
    closedMirror([
      [0, 29.2, 7.67],
      edgePoint(29.4, 7.67),
      edgePoint(28.7, 9.3),
      edgePoint(29.5, 11.4),
      edgePoint(28.6, 13.4),
      edgePoint(top, wall),
      [0, top - 0.4, wall]
    ]),
    [points, points2, points3]
  );
  addStarLamp(meshes, point, 0.32, high);
  addCap(meshes, { at: point, r: 0.34 }, high, 0.35);
  const halfWidth = halfTan * wall;
  const outlines: Vec2[][] = [ring(0, 27.9, 0.74, 0.74, high ? 28 : 14), ring(0, 25.7, 0.43, 0.43, high ? 20 : 10)];
  const wallFace = (wall: number) => basis([0, 0, wall], [-1, 0, 0], UP, [0, 0, -1]);
  const outline: Vec2[] = [
    [halfWidth, top],
    [0, top - 0.4],
    [-halfWidth, top]
  ];
  if (arched) {
    const outline2 = APSE_BAY.arch.flatMap(([x, x2], index, outline): Vec2[] => {
      const length = high ? 3 : 1;
      const spot = outline[index + 1];
      return spot
        ? Array.from(
            { length },
            (_, index): Vec2 => [lerp(x, spot[0], index / length), lerp(x2, spot[1], index / length)]
          )
        : [[x, x2]];
    });
    const outline3: Vec2[] = [
      ...outline2,
      ...outline2
        .slice(0, -1)
        .reverse()
        .map(([x, y]): Vec2 => [-x, y])
    ];
    meshIn(meshes, 'concrete').board(
      [[-halfWidth, outline3[0][1]], ...[...outline3].reverse(), [halfWidth, outline3[0][1]], ...outline],
      outlines,
      0.35,
      wallFace(wall),
      { edge: true, smooth: true }
    );
    buildApseRoom(meshes, high);
  } else {
    meshIn(meshes, 'concrete').board(
      [[-halfWidth, foot], [halfWidth, foot], ...outline],
      outlines,
      0.35,
      wallFace(wall),
      { edge: false, smooth: true }
    );
  }
  const windows = outlines.map(
    (outline, index): WindowOpening => ({
      row: index ? 'low' : 'round',
      outline,
      at: wallFace(wall + 0.35),
      bars: index ? [[0.5], []] : [[0.33, 0.67], [0.5]]
    })
  );
  for (const windowValue of windows) {
    addWindowBars(meshIn(meshes, 'iron'), windowValue);
  }
  return { s: meshes, windows };
};

const buildApseRoom = (meshes: Meshes, high: boolean) => {
  const mesh = meshIn(meshes, 'ashlar');
  const { room, ring } = APSE_BAY;
  const side = ring.r * tan(PI / 8);
  const point: Vec3 = [0, 10, room.middle];
  const octagon = (x: number, y: number): Vec3[] => {
    const x2 = side * (x / ring.r);
    return [
      [x2, y, room.middle - x],
      [x, y, room.middle - x2],
      [x, y, room.middle + x2],
      [x2, y, room.middle + x]
    ];
  };
  const points = octagon(ring.r, ring.y);
  const points2 = octagon(0.8, ring.y + 0.02);
  const points3 = octagon(ring.hole, ring.y + 0.22);
  const [point2, point3, point4] = room.line;
  const steps = high ? 8 : 4;
  const archPoint = (share: number, z = point2[2]): Vec3 => [
    sin(share * (PI / 2)) * 2.35,
    17 + 2.85 * cos(share * (PI / 2)),
    z
  ];
  const points4 = Array.from({ length: steps + 1 }, (_, index) => archPoint(index / steps));
  const springPoint = (point: Vec3, point2: Vec3): Vec3 => {
    const point3 = mix3(point, point2, 0.5);
    return [point3[0], room.rise, point3[2]];
  };
  const points5: Vec3[] = [springPoint(point2, point3), springPoint(point3, point4)];
  for (const mirror of [(point: Vec3) => point, mirrorX]) {
    const facet = (...points: Vec3[]) => facing(mesh, points.map(mirror), point);
    for (let i = 0; i < steps; i++) {
      facet(points4[i], points4[i + 1], points[0]);
    }
    facet(points4[steps], point2, points[0]);
    facet(point2, points[1], points[0]);
    facet(point2, points5[0], points[1]);
    facet(points5[0], points[2], points[1]);
    facet(points5[0], point3, points[2]);
    facet(point3, points5[1], points[2]);
    facet(points5[1], points[3], points[2]);
    facet(points5[1], point4, points[3]);
    facet(point2, point3, points5[0]);
    facet(point3, point4, points5[1]);
    const point5: Vec3 = [0, room.rise, point4[2]];
    facet(point4, point5, [0, ring.y, room.middle + ring.r], points[3]);
    facet(point4, [0, point4[1], point4[2]], point5);
    const points6 = APSE_BAY.arch.map(([x, y]): Vec3 => [x, y, APSE_BAY.wall + 0.35]).reverse();
    const points7 = points6.map((_, index) => archPoint(index / (points6.length - 1), point2[2] - 0.3));
    for (let i = 1; i < points6.length; i++) {
      facet(points6[i - 1], points6[i], points7[i], points7[i - 1]);
    }
    for (let i = 0; i < steps; i++) {
      facet(add(points4[i], [0, 0, -0.3]), add(points4[i + 1], [0, 0, -0.3]), points4[i + 1], points4[i]);
    }
    for (let i = 0; i < 3; i++) {
      facet(points[i], points[i + 1], points2[i + 1], points2[i]);
      facet(points2[i], points2[i + 1], points3[i + 1], points3[i]);
    }
    for (const corner of [0, 3]) {
      const toMiddle = (points: Vec3[]): Vec3 => [0, points[corner][1], points[corner][2]];
      facet(points[corner], toMiddle(points), toMiddle(points2), points2[corner]);
      facet(points2[corner], toMiddle(points2), toMiddle(points3), points3[corner]);
    }
    for (const [point, point5] of [
      [point2, points[1]],
      [point3, points[2]],
      [point4, points[3]]
    ]) {
      mesh.tube([point, add(mix3(point, point5, 0.5), UP, 0.1), point5].map(mirror), 0.11, high ? 6 : 4);
    }
  }
  meshIn(meshes, 'dark').flat(
    closedMirror(points3).map((point) => add(point, UP, 0.001)),
    DOWN
  );
};

const addStarLamp = (meshes: Meshes, point: Vec3, radius: number, high: boolean) => {
  for (let i = 0; i < 8; i++) {
    const angle = ((i - 0.4) / 8) * TAU;
    const angle2 = ((i + 0.4) / 8) * TAU;
    const angle3 = (angle + angle2) / 2;
    meshIn(meshes, 'gold').flat(
      [
        add(point, [0, 0.06, 0]),
        add(point, [cos(angle) * radius * 0.75, 0.03, sin(angle) * radius * 0.75]),
        add(point, [cos(angle3) * radius * 1.02, 0, sin(angle3) * radius * 1.02]),
        add(point, [cos(angle2) * radius * 0.75, 0.03, sin(angle2) * radius * 0.75])
      ],
      DOWN
    );
  }
  meshIn(meshes, 'bulb').ball(add(point, [0, 0.03, 0]), radius * 0.42, radius * 0.3, radius * 0.42, high ? 10 : 6);
  meshIn(meshes, 'dark').flat(
    Array.from({ length: 12 }, (_, index) =>
      add(point, [cos((index / 12) * TAU) * radius, 0.1, sin((index / 12) * TAU) * radius])
    ),
    DOWN
  );
};

const addVisor = (mesh: Mesh, y: number, y2: number, point: Vec3) => {
  for (const side of [1, -1]) {
    facing(
      mesh,
      [
        [0, y, 7.42],
        [0.62 * side, y + 0.42, 7.22],
        [0.76 * side, y2, 6.92],
        [0, y2 + 0.08, 6.86]
      ],
      point
    );
  }
  for (const side of [1, -1]) {
    facing(
      mesh,
      [
        [0, y, 7.42],
        [0.62 * side, y + 0.42, 7.22],
        [0.76 * side, y2, 6.92],
        [1.2 * side, y2 - 0.5, 7.5],
        [1.2 * side, y - 0.9, 8.2],
        [0, y - 0.9, 8.2]
      ],
      point
    );
  }
};

const clipOutline = (outline: Vec2[], index: number, from: number, to: number): Vec2[] => {
  let outline2: Vec2[] = [...outline];
  for (const [limit, way] of [
    [from, 1],
    [to, -1]
  ]) {
    const inside = (spot: Vec2) => (spot[index] - limit) * way >= 0;
    outline2 = outline2.flatMap((spot, index2): Vec2[] => {
      const spot2 = outline2[(index2 + 1) % outline2.length];
      const share = (limit - spot[index]) / (spot2[index] - spot[index]);
      const spot3: Vec2 = [lerp(spot[0], spot2[0], share), lerp(spot[1], spot2[1], share)];
      return [...(inside(spot) ? [spot] : []), ...(inside(spot) !== inside(spot2) ? [spot3] : [])];
    });
  }
  return outline2;
};

const extentOf = (outline: Vec2[]) => {
  const xs = outline.map((spot) => spot[0]);
  const ys = outline.map((spot) => spot[1]);
  const x = min(...xs);
  const y = min(...ys);
  return { x, y, wide: max(...xs) - x, tall: max(...ys) - y };
};

const WARM_GLASS = {
  deep: ['#f6a636', '#ffca46', '#ffe380'],
  pale: ['#ffe16c', '#fff3b8', '#ffe78c', '#fff6ce']
};

const APSE_GLASS: Record<string, Record<number, string[]>> = {
  lancet: {
    0: WARM_GLASS.deep,
    1: WARM_GLASS.deep,
    2: ['#ffe99a', '#e4ecff', '#d2e2ff'],
    [-2]: ['#ffcf48', '#ffe984', '#fff0b4'],
    3: ['#4aa8f0', '#7cd0f4', '#b4e4f4'],
    [-3]: ['#dccf4c', '#ece784', '#f4f0b4'],
    4: ['#1f5ce0', '#3c8cf0', '#9cc8fa'],
    [-4]: ['#e4e154', '#f2e8a4', '#f6fdca'],
    5: ['#6ca8f0', '#c4dcf8', '#e8f0fa'],
    [-5]: ['#efe39a', '#f4efc8', '#f4f2e4']
  },
  far: {
    1: ['#ffd66c', '#e8eed0', '#dce8f8'],
    [-1]: ['#fcb834', '#ffdd5c', '#fff0a0'],
    3: ['#2468e8', '#3c9af4', '#7cd0f4'],
    [-3]: ['#e8c040', '#d4de68', '#eef0a4'],
    5: ['#7cb0f0', '#cfe2f8', '#eaf1fa'],
    [-5]: ['#f0e6a8', '#f4f0d0', '#f4f2e6']
  },
  small: {
    1: ['#f8b034', '#ffdc6e'],
    [-1]: ['#f8b034', '#ffdc6e'],
    3: ['#2c78ec', '#6cc4f4'],
    [-3]: ['#e0b040', '#dce070'],
    5: ['#5c9cf0', '#a8d0f8'],
    [-5]: ['#e8d070', '#f0ecb0']
  },
  oval: {
    0: ['#ffc53e', '#ffec86', '#fff3b8', '#ffe78c'],
    2: ['#f6e8a4', '#fff4c4', '#e2e6ff', '#ffe9ac'],
    [-2]: ['#f8aa34', '#ffd982', '#fff4be', '#ffe78a'],
    4: ['#1c48dc', '#2c80f0', '#4cc0f8', '#2c68ec'],
    [-4]: ['#e6dc64', '#f4ee9e', '#f8eece', '#ecd880']
  },
  point: { 0: ['#fff0a0'], 2: ['#f4f2d8'], [-2]: ['#ffec98'], 4: ['#6cb4f4'], [-4]: ['#e8eca0'] },
  four: {
    1: ['#dfeb84', '#f0fad0'],
    [-1]: ['#ece880', '#f8fad4'],
    3: ['#0c30dc', '#2464f0', '#a8d8ec'],
    [-3]: ['#f0a43c', '#f2eca0', '#f8f4cc'],
    5: ['#5a98ee', '#cfe2f8'],
    [-5]: ['#efe4a0', '#f6f3dc']
  },
  round: {
    0: WARM_GLASS.pale,
    1: ['#ffd868', '#f2f2a8', '#fff4c0'],
    [-1]: ['#ff9c30', '#ffd050', '#ffee9c'],
    2: ['#58c070', '#a4dc6c', '#f0eca0'],
    [-2]: ['#f06a24', '#ffa838', '#ffd860'],
    3: ['#2ca8a0', '#50c8b0', '#a8e08c'],
    [-3]: ['#e04420', '#f08430', '#ffc048'],
    4: ['#2058e0', '#3890f0', '#68ccf0'],
    [-4]: ['#d83420', '#f06828', '#ffa83c']
  },
  low: {
    0: ['#fcb340', '#ffe680', '#fff3b8'],
    1: ['#f0b840', '#f4ec90'],
    [-1]: ['#f07020', '#ffc040'],
    2: ['#38b070', '#c0e070'],
    [-2]: ['#e04818', '#ff9c34'],
    3: ['#2090b8', '#58ccb0'],
    [-3]: ['#cc2c18', '#f07c2c'],
    4: ['#1840d0', '#3c98f0'],
    [-4]: ['#c42418', '#f0642c']
  }
};

const glassColors = (row: string, bay: number): string[] =>
  APSE_GLASS[row][bay] ?? APSE_GLASS[row][bay - Math.sign(bay)];

const addWindowBars = (mesh: Mesh, { outline, at, bars }: WindowOpening) => {
  const { x, y, wide, tall } = extentOf(outline);
  const mesh2 = createMesh();
  bars.forEach((bar, index) => {
    for (const share of bar) {
      const at2 = index ? y + share * tall : x + share * wide;
      const outline2 = clipOutline(outline, index, at2 - 0.025, at2 + 0.025);
      if (outline2.length > 2) {
        mesh2.flat(
          outline2.map(([x, y]): Vec3 => [x, y, 0.02 + index * 0.006]),
          [0, 0, 1]
        );
      }
    }
  });
  mesh.join(mesh2, at);
};

const addColoredPanes = (mesh: Mesh, { outline, at, bars }: WindowOpening, colors: string[], seed: number) => {
  const { x, y, wide, tall } = extentOf(outline);
  const [columns, rows] = bars.map((bar) => [0, ...bar, 1]);
  const mesh2 = createMesh();
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < columns.length; j++) {
      const outline2 = clipOutline(
        clipOutline(outline, 0, x + columns[j - 1] * wide - 1e-6, x + columns[j] * wide + 1e-6),
        1,
        y + rows[i - 1] * tall - 1e-6,
        y + rows[i] * tall + 1e-6
      );
      if (outline2.length < 3) continue;
      const height = (rows[i - 1] + rows[i]) / 2 + (hash(seed, j, i) - 0.5) * 0.3;
      const color = new Color(colors[max(0, min(colors.length - 1, floor(height * colors.length)))]);
      const shade = 0.92 + 0.16 * hash(seed, i, j + 9);
      mesh2.color([color.r * shade, color.g * shade, color.b * shade]).flat(
        outline2.map(([x, y]): Vec3 => [x, y, 0]),
        [0, 0, 1]
      );
    }
  }
  mesh.join(mesh2, at);
};

const APSE_SIDE_WALL = {
  foot: 22.9,
  top: 30.7,
  in: 14.6,
  out: 22.66,
  z: -15.01,
  arch: { x: 17.05, half: 1.5, top: 28 }
};

const buildApseSideWall = (model: Model) => {
  const meshes: Meshes = {};
  const { foot, top, in: inValue, out, z, arch } = APSE_SIDE_WALL;
  const [spot, spot2, ...outline] = archOutline(arch.x, foot, arch.top, arch.half * 2, model.high ? 24 : 12);
  meshIn(meshes, 'ashlar').board(
    [[inValue, foot], spot, ...outline.reverse(), spot2, [out, foot], [out, top], [inValue, top]],
    [],
    0.3,
    basis([0, 0, z], [1, 0, 0], UP, [0, 0, 1]),
    { smooth: true }
  );
  addMeshes(model, meshes, [placed(0, 0, 0), placed(0, 0, 0, 0, [-1, 1, 1])]);
};

export const buildApse = (model: Model) => {
  const { high } = model;
  buildApseBell(model);
  buildApseSideWall(model);
  const { z, r, step } = APSE;
  const around = (angle: number, flip = 1, stretch = 1, shift = 0, z2 = z) =>
    basis([shift * flip, 0, z2], [cos(angle) * stretch * flip, 0, sin(angle) * stretch], UP, [
      sin(angle) * flip,
      0,
      -cos(angle)
    ]);
  const spot: Vec2 = [1, -1];
  const reach = r * cos(step / 2);
  const sidePlaces = [
    (side: number) => around(PI / 2, side, 1.1, 8.645 - reach, -21.5),
    (side: number) => around(PI / 2 + 0.23, side, 1.14, 8 - reach * cos(0.23), -17.2 - reach * sin(0.23))
  ];
  const bayPlace = (bay: number) => {
    const distance = abs(bay);
    const side = bay < 0 ? -1 : 1;
    return distance > 3 ? sidePlaces[distance - 4](side) : around(distance * step, side);
  };
  const glassMesh = createMesh();
  const addBays = ({ s, windows }: { s: Meshes; windows: WindowOpening[] }, bays: number[]) => {
    addMeshes(model, s, bays.map(bayPlace));
    for (const bay of bays) {
      const mesh = createMesh();
      windows.forEach((windowValue, index) => {
        addColoredPanes(mesh, windowValue, glassColors(windowValue.row, bay), bay * 31 + index);
      });
      glassMesh.join(mesh, bayPlace(bay));
    }
  };
  addBays(buildUpperBay('a', high), [0, 2, -2, 4, -4]);
  addBays(buildUpperBay('b', high), [1, -1, 3, -3, 5, -5]);
  addBays(buildLowerBay(high, true), [0, 1, -1, 2, -2, 3, -3]);
  addBays(buildLowerBay(high, false), [4, -4, 5, -5]);
  model.add(MATERIALS.glass, glassMesh);
  const galleryMesh = createMesh();
  galleryMesh.sheet(
    high ? 28 : 14,
    1,
    (share, low) => {
      const angle = lerp(-2.15, 2.15, share);
      return low ? [sin(angle) * 8.5, 57.5, z - cos(angle) * 8.5] : bellPoint(angle, 66.6, -0.1);
    },
    { flip: true }
  );
  for (const [x, z, z2] of [
    [8.75, -18.7, -20.4],
    [8.9, -22.7, -24.5]
  ]) {
    for (const side of spot) {
      for (const [y, y2, inset] of [
        [30.4, 51, 0],
        [51, 58, 0.85]
      ]) {
        facing(
          galleryMesh,
          [
            [x * side, y, z],
            [x * side, y, z2],
            [(x - inset) * side, y2, z2],
            [(x - inset) * side, y2, z]
          ],
          [0, 40, -21]
        );
      }
    }
  }
  for (const side of spot) {
    facing(
      galleryMesh,
      [
        [13.6 * side, 29.25, -15.1],
        [14.5 * side, 29.25, -15.1],
        [14.5 * side, 29.25, -13.8],
        [13.6 * side, 29.25, -13.8]
      ],
      [13 * side, 0, -14]
    );
  }
  model.add(MATERIALS.gallery, galleryMesh);
  const ringMesh = createMesh();
  const ringTips = LIMB_TIPS.filter((tip) => tip.vault === 'apse' && tip.column[0] > 0);
  for (const [degrees, y] of APSE_FEET) {
    const point = bellPoint(degrees * (PI / 180), y, -0.7);
    const distanceTo = (z: LimbTip) => hypot(z.at[0] - point[0], z.at[2] - point[2]);
    const { at, along } = ringTips.reduce((a, b) => (distanceTo(b) < distanceTo(a) ? b : a));
    const point2 = add(at, along, (50.3 - at[1]) / along[1]);
    for (const mirror of [(point: Vec3) => point, mirrorX]) {
      ringMesh.tube(
        [point2, mix3(point2, point, 0.4), mix3(point2, point, 0.75), point, mix3(point2, point, 1.05)].map(mirror),
        [0.385, 0.42, 0.5, 0.58, 0.55],
        high ? 16 : 8
      );
    }
  }
  model.add(MATERIALS.ring, ringMesh);
};
