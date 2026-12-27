// 栄光のファサード側(入口)の壁。

import { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { lerp, scale3, smoothstep, TAU, UP } from '../math';
import { basis, createMesh, type Mesh, ring } from '../mesh';
import type { Model } from '../model';
import { between, bowed, pairs, railing, rectangle } from '../outline';
import { colorAlong, mixColors, paintedSheet, palette } from '../paintedSheet';
import type { CeilingPlan, Doorway, LampHole, Meshes, RimLine } from '../shapes';
import { placeGeorge, placeStoups } from '../statues/places';
import type { Literal, Vec2, Vec3 } from '../types';

const { PI, cos, sin, min, max, hypot, atan2: atan, ceil } = Math;

const GLORY = {
  inner: [11.35, 52.92],
  flat: [9.6, 51.7],
  corner: [6.14, 51.7],
  jamb: [3.7, 53.4],
  side: [2.97, 54.05],
  pane: [2.32, 54.75],
  screen: [3.08, 54.8],
  top: 45.4,
  aisle: 30.9,
  windows: [
    [8.3, 18.2, 18.2],
    [18.77, 27.02, 28.9],
    [30.3, 41.65, 43.3]
  ],
  row: 0.825,
  porch: { z: 52.25, x: 2.5, y: 5.15, back: [3.66, 53.42] },
  door: { foot: 0.12, side: 4.69, mid: 4.86 },
  way: { at: 1.34, half: 0.7, light: 3.19, spring: 4.1, top: 4.48 },
  high: { x: 7.53, half: 0.4, foot: 8.4, light: 9.82, spring: 10.86, top: 11.2 },
  aisleDoor: { x: 17.25, half: 0.45 },
  stair: { at: [12.6, 52.6], r: 1.18, core: 0.3, niche: 1.3, turn: 3, top: 28 }
} satisfies Literal;

const lampHole = (x: number, z: number, radius: number, top: number): LampHole => ({ at: [x, z], r: radius, top });

const rimLine = (values: number[], values2: number[]): RimLine => ({
  at: Array.from(
    { length: values.length / 3 },
    (_, index): Vec3 => [values[index * 3], values[index * 3 + 2], values[index * 3 + 1]]
  ),
  bow: pairs(values2)
});

const LOW_CEILING = {
  rims: [
    rimLine(
      [
        19.4, 52.35, 9.4, 18.9, 50.6, 9.6, 16.1, 49.35, 9.6, 14.7, 49.25, 9.7, 12.7, 49.05, 9.7, 11.28, 49.15, 9.7,
        9.61, 49.41, 9.75, 7.99, 49.69, 9.7, 5.92, 50.25, 9.72, 0, 50.95, 9.8
      ],
      [0, 0, 0.3, 0.3, 0.12, 0.2, 0.2, 0.3, 0.15, 0.3, 0.12, 0.32, 0.25, 0.1, 0.24, 0.26, 0.24, 0.4]
    ),
    rimLine(
      [
        19.3, 52.35, 8.37, 18.7, 50.8, 8.37, 16, 49.6, 8.37, 14.65, 49.5, 8.37, 12.7, 49.35, 8.37, 11.2, 49.45, 8.37,
        9.5, 49.7, 8.37, 8, 49.95, 8.37, 5.85, 50.25, 8.37, 0, 50.47, 8.37
      ],
      [0, 0, 0.3, 0, 0.12, 0, 0.2, 0, 0.15, 0, 0.12, 0, 0.2, 0, 0.18, 0, 0.27, 0]
    ),
    rimLine(
      [
        19.1, 52.35, 0, 18.5, 51, 0, 16, 49.9, 0, 14.65, 49.8, 0, 12.7, 49.65, 0, 11.15, 49.75, 0, 9.3, 50, 0, 7.95,
        50.1, 0, 5.95, 50.5, 0, 0, 50.32, 0
      ],
      [0, 0, 0.3, 0, 0.1, 0, 0.15, 0, 0.12, 0, 0.1, 0, 0.15, 0, 0.15, 0, 0.36, 0]
    )
  ],
  holes: [
    lampHole(0, 53.97, 0.6, 8.5),
    lampHole(1.2, 51.29, 0.32, 8),
    lampHole(4.15, 51.4, 0.42, 8),
    lampHole(7.3, 50.45, 0.4, 8),
    lampHole(10.12, 50.35, 0.4, 8),
    lampHole(12.35, 50.45, 0.3, 8),
    lampHole(14.9, 50.75, 0.4, 8),
    lampHole(17.4, 51.2, 0.4, 8)
  ],
  fall: 0.45,
  edge: pairs([
    0, 7.25, 0.42, 7.67, 1, 7.8, 1.75, 7.59, 2.42, 7.42, 3.26, 7.2, 4.09, 7.45, 4.76, 7.75, 5.95, 7.1, 6.76, 7.75, 7.3,
    7.92, 8.2, 7.7, 9.1, 7.2, 10.1, 7.8, 11.2, 7.25, 12.35, 7.8, 13.5, 7.25, 14.9, 7.9, 16.2, 7.2, 17.4, 7.9, 19.2, 7.3
  ])
};

const HIGH_CEILING = {
  rims: [
    rimLine(
      [
        13.9, 47.6, 14.7, 12.16, 48.54, 14.8, 10.44, 48.53, 14.8, 8.08, 48.79, 14.65, 7.09, 48.91, 14.6, 4.78, 48.5,
        14.85, 3.17, 48.61, 14.8, 0, 48.83, 14.4
      ],
      [0.35, 0.3, 0, 0, 0.44, 0.36, 0, 0, 0.42, 0.37, 0, 0, 0.33, 0.2]
    ),
    rimLine(
      [
        14.3, 47.9, 0, 12.2, 49, 0, 10.39, 49.11, 0, 8.05, 49.36, 0, 7.2, 49.3, 0, 4.7, 49.12, 0, 2.9, 49, 0, 0, 49.17,
        0
      ],
      [0.25, 0, 0, 0, 0.2, 0, 0, 0, 0.34, 0, 0, 0, 0.12, 0]
    )
  ],
  holes: [
    lampHole(0, 50.03, 0.18, 13.1),
    lampHole(1.49, 50.01, 0.14, 13.1),
    lampHole(3.65, 49.99, 0.18, 13.1),
    lampHole(5.88, 49.97, 0.14, 13.1),
    lampHole(7.34, 49.95, 0.18, 13.1),
    lampHole(8.81, 49.94, 0.14, 13.1),
    lampHole(10.95, 49.92, 0.18, 13.1),
    lampHole(12.97, 49.9, 0.14, 13.1)
  ],
  fall: 0.6,
  edge: pairs([
    0, 12.5, 0.4, 12.9, 1.05, 12.8, 1.7, 13.05, 2.35, 12.65, 3, 12.3, 3.65, 12.55, 4.95, 12.85, 5.76, 13.1, 6.57, 12.95,
    8, 12.75, 9.4, 12.95, 10.4, 12.6, 12.2, 12.6, 14.5, 12.9
  ])
};

const GLORY_STEPS = {
  half: [6, 5, 3.95, 3.07, 2.6, 1.86],
  z: 50,
  y: 14.3,
  tread: 0.62,
  rise: 0.72
};

const GLASS_TINTS = { day: '#d6e6dc', side: '#bcd6d8', bar: '#3f6d69', eye: '#c4e8da' };

const facingNorth = (z: number) => basis([0, 0, z], [-1, 0, 0], UP, [0, 0, -1]);

const MIRROR_X = new Matrix4().makeScale(-1, 1, 1);

export const buildGlory = (model: Model) => {
  const halves: Meshes = {};
  const whole: Meshes = {};
  for (const key of [
    'half',
    'cut',
    'cast',
    'gallery',
    'glass',
    'iron',
    'dark',
    'bronze',
    'letters',
    'saint',
    'marble',
    'clear',
    'oak',
    'timber',
    'steel',
    'lamp',
    'wood'
  ]) {
    halves[key] = createMesh();
    whole[key] = createMesh();
  }
  buildGloryWalls(halves);
  buildGloryWindows(halves, whole);
  buildGloryPorch(halves, whole, model.high);
  buildGloryCeiling(whole, LOW_CEILING, model.high, true);
  buildGloryCeiling(whole, HIGH_CEILING, model.high, false);
  buildOrganSteps(whole, model.high);
  placeGeorge(whole.saint, model.high);
  placeStoups(whole.marble, whole.dark, whole.cast, model.high);
  buildGloryStair(halves, model.high);
  const looks = {
    half: MATERIALS.ashlar,
    cut: MATERIALS.dressed,
    cast: MATERIALS.concrete,
    gallery: MATERIALS.gallery,
    glass: MATERIALS.etched,
    iron: MATERIALS.iron,
    dark: MATERIALS.dark,
    bronze: MATERIALS.bronze,
    letters: MATERIALS.letters,
    saint: MATERIALS.altar,
    marble: MATERIALS.pure,
    clear: MATERIALS.clear,
    oak: MATERIALS.walnut,
    timber: MATERIALS.timber,
    steel: MATERIALS.steel,
    lamp: MATERIALS.lamp,
    wood: MATERIALS.walnut
  };
  for (const [key, look] of Object.entries(looks)) {
    model.add(look, whole[key]);
    model.add(look, halves[key]);
    model.add(look, halves[key], MIRROR_X);
  }
};

const addDoorLight = ({ clear, glass }: Meshes, matrix: Matrix4, half: number, light: number, spring: number) => {
  const mesh = createMesh();
  const mesh2 = createMesh();
  const depth = -0.6;
  const [point, point2, point3] = palette('#ffffff', '#aab0c0', '#83869a');
  const xAt = (share: number, depth: number) => lerp(-half, half, share) * (1 + depth * 0.22);
  paintedSheet(
    mesh,
    [6, 6],
    (across, share) => [xAt(across, depth), lerp(light, spring, share), depth],
    [0, 0, 1],
    (across, value) =>
      mixColors(point2, point, smoothstep(0.02, 0.3, min(across, 1 - across)) * smoothstep(1, 0.72, value))
  );
  for (const edge of [0, 1]) {
    paintedSheet(
      mesh2,
      [2, 3],
      (inValue, share) => [xAt(edge, inValue * depth), lerp(light, spring, share), inValue * depth],
      [edge ? -1 : 1, 0, 0],
      (inValue, up) => mixColors(mixColors(point3, point2, 0.45 + inValue * 0.6), point, 0.35 * (1 - up))
    );
  }
  for (const [y, y2] of [
    [spring, -1],
    [light, 1]
  ]) {
    paintedSheet(
      mesh2,
      [1, 2],
      (across, inValue) => [xAt(across, inValue * depth), y, inValue * depth],
      [0, y2, 0],
      (_, inValue) => (y2 < 0 ? mixColors(point3, point2, inValue * 0.7) : point)
    );
  }
  clear.join(mesh, matrix);
  glass.join(mesh2, matrix);
};

const doorway = (meshes: Meshes, mesh: Mesh, matrix: Matrix4, middle: number, door: Doorway): Vec2[] => {
  const { half, foot = 0.012, light, spring, top } = door;
  const matrix2 = matrix.clone().multiply(new Matrix4().makeTranslation(0, 0, -0.42));
  mesh.board(rectangle(middle - half, middle + half, foot, light), [], 0, matrix2);
  addDoorLight(meshes, matrix2.clone().multiply(new Matrix4().makeTranslation(middle, 0, 0)), half, light, spring);
  meshes.cut.board(pairs([middle - half, spring, middle + half, spring, middle, top]), [], 0, matrix2);
  const mesh2 = createMesh().box(middle - half, middle + half, light - 0.04, light + 0.04, 0, 0.05, 0, [
    '-x',
    '+x',
    '-z'
  ]);
  meshes.dark.join(mesh2, matrix2);
  return pairs([middle - half, foot, middle + half, foot, middle + half, spring, middle, top, middle - half, spring]);
};

const buildGloryWalls = (meshes: Meshes) => {
  const { inner, flat, corner, jamb, side, screen, top, aisle, way, high, aisleDoor, stair } = GLORY;
  const distance = hypot(flat[0] - corner[0], flat[1] - corner[1]);
  const matrix = between(flat, corner);
  const aisleEdge = flat[0] - 7.7;
  meshes.half.board(
    pairs([0, 0, distance, 0, distance, top, aisleEdge, top, aisleEdge, aisle, 0, aisle]),
    [doorway(meshes, meshes.timber, matrix, flat[0] - high.x, high)],
    0.42,
    matrix,
    { edge: false }
  );
  const matrix2 = between(corner, jamb);
  meshes.half.board(
    rectangle(0, hypot(corner[0] - jamb[0], corner[1] - jamb[1]), 0, top),
    [doorway(meshes, meshes.bronze, matrix2, way.at, way)],
    0.42,
    matrix2,
    { edge: false }
  );
  const x = hypot(inner[0] - flat[0], inner[1] - flat[1]);
  const matrix3 = between(inner, flat);
  meshes.half.board(
    rectangle(0, x, 0, aisle),
    [doorway(meshes, meshes.bronze, matrix3, x - way.at, { ...way, half: 0.62 })],
    0.42,
    matrix3,
    { edge: false }
  );
  meshes.half.upright([jamb, screen], 0, 8.7).upright([jamb, side], 8.2, top);
  const [stairX, stairZ] = stair.at;
  const nicheSteps = 14;
  const spot: Vec2 = [13.84, 52.2];
  const angle = atan(spot[1] - stairZ, spot[0] - stairX);
  const angle2 = atan(inner[1] - stairZ, inner[0] - stairX);
  const outline = Array.from({ length: nicheSteps + 1 }, (_, index): Vec2 => {
    const angle3 = lerp(angle, angle2, index / nicheSteps);
    return [stairX + cos(angle3) * stair.niche, stairZ + sin(angle3) * stair.niche];
  });
  meshes.half
    .upright([...pairs([16.4, 52.4, 16.4, 51.9, 15.75, 51.9, 15.6, 53.3, 14.9, 53.3, 14.62, 52.1]), spot], 0, aisle)
    .upright(outline, 0, aisle)
    .upright(pairs([23.3, 52.4, 22.4, 52.4]), 0, aisle);
  meshes.cut.level(pairs([11.2, 53, 15.7, 53, 15.7, 54, 11.2, 54]), 0, 1);
  const matrix4 = between([22.4, 52.4], [16.4, 52.4]);
  const aisleDoorAt = 22.4 - aisleDoor.x;
  meshes.half.board(
    rectangle(0, 6, 0, aisle),
    [
      doorway(meshes, meshes.bronze, matrix4, aisleDoorAt, { ...way, half: aisleDoor.half }),
      doorway(meshes, meshes.timber, matrix4, aisleDoorAt, { ...high, half: aisleDoor.half })
    ],
    0.42,
    matrix4,
    { edge: false }
  );
};

const buildGloryWindows = (halves: Meshes, whole: Meshes) => {
  const { side, pane, row } = GLORY;
  const [x, z] = pane;
  const distance = hypot(side[0] - pane[0], side[1] - pane[1]);
  const halfSpan = x + distance;
  const matrix = facingNorth(z);
  GLORY.windows.forEach(([y, top, p], index) => {
    const nextFoot = GLORY.windows[index + 1]?.[0] ?? GLORY.top;
    const heightShare = (y3: number) => (y3 - y) / (p - y);
    const acrossShare = (x4: number) => (x4 + halfSpan) / (2 * halfSpan);
    const outline = p > top ? pairs([x, top, 0.55, p - 0.3, 0, p, -0.55, p - 0.3, -x, top]) : pairs([x, top, -x, top]);
    const outline2: Vec2[] = [...pairs([-x, y, x, y]), ...outline];
    const mesh = createMesh().color(GLASS_TINTS.day);
    mesh.flat(
      outline2.map(([x, y]): Vec3 => [x, y, 0]),
      [0, 0, 1],
      outline2.map(([x4, y3]): Vec2 => [acrossShare(x4), heightShare(y3)])
    );
    whole.glass.join(mesh, matrix);
    for (const side2 of [1, -1]) {
      const points: Vec3[] = [
        [side2 * side[0], y, side[1]],
        [side2 * x, y, z],
        [side2 * x, top, z],
        [side2 * side[0], top, side[1]]
      ];
      whole.glass.color(GLASS_TINTS.side).flat(
        points,
        [-side2 * 0.7, 0, -0.7],
        [
          [acrossShare(-side2 * halfSpan), heightShare(y)],
          [acrossShare(-side2 * x), heightShare(y)],
          [acrossShare(-side2 * x), heightShare(top)],
          [acrossShare(-side2 * halfSpan), heightShare(top)]
        ]
      );
    }
    whole.cut.board([...outline, [-x, nextFoot], [x, nextFoot]], [], 0.3, matrix, { edge: true });
    halves.cut.upright([side, pane], top, nextFoot);
    const mesh2 = whole.glass.color(GLASS_TINTS.bar);
    const mesh3 = halves.glass.color(GLASS_TINTS.bar);
    const z2 = (x4: number, top: number, half: number) =>
      mesh2.box(x4 - half, x4 + half, y, top, z - 0.09, z - 0.005, 0, ['+z', 'top', 'bottom']);
    for (const x4 of [-x / 2, x / 2]) {
      z2(x4, lerp(top, p, 0.52), 0.03);
    }
    z2(0, p > top ? top + 0.75 : top, 0.03);
    for (const side of [1, -1]) {
      z2(side * x, top, 0.035);
      if (p > top) {
        mesh2.rod([0, top + 0.7, z - 0.04], [side * 0.5, p - 0.3, z - 0.04], 0.03, 0.03, 4);
      }
    }
    mesh3.rod([side[0], y, side[1]], [side[0], top, side[1]], 0.045, 0.045, 4);
    const x2 = index ? row : row * 2;
    for (let y3 = top; y3 > y + 0.2; y3 -= x2) {
      mesh2.box(-x, x, y3 - 0.025, y3 + 0.025, z - 0.07, z - 0.005, 0, ['+z', '-x', '+x']);
      mesh3.rod([side[0], y3, side[1] - 0.03], [x, y3, z - 0.04], 0.026, 0.026, 4);
    }
  });
};

const buildGloryPorch = (halves: Meshes, whole: Meshes, high: boolean) => {
  const { z, x, y, back } = GLORY.porch;
  const door = GLORY.door;
  const matrix = facingNorth(z);
  const doorLeft = -1.94;
  const doorRight = 2.02;
  const doorMiddle = (doorLeft + doorRight) / 2;
  const outline = Array.from({ length: 7 }, (_, index): Vec2 => {
    const share = index / 6;
    return [lerp(doorRight, doorLeft, share), door.side + (door.mid - door.side) * 4 * share * (1 - share)];
  });
  const outline2: Vec2[] = [...pairs([doorLeft, door.foot, doorRight, door.foot]), ...outline];
  whole.cut.level(rectangle(-5, 5, 52.98, 54.7), -0.006, 1);
  whole.bronze.board(rectangle(-x, x, 0, y), [outline2], 0.06, matrix, { edge: false });
  whole.letters.board(outline2, [], 0, facingNorth(z + 0.06));
  const mesh = createMesh();
  const addLetterBar = (left: number, right: number, low: number, high2: number, raise: number) =>
    mesh.box(left, right, low, high2, -0.06, -0.06 + raise, 0, ['-z']);
  const lineHalf = (height: number) => {
    if (height > 1.85 && height < 2.75) {
      return 1.45;
    }
    return height < 0.95 ? 0.95 : 0.5;
  };
  const random = (seed: number) => {
    const value = sin(seed * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let i = 0; i < (high ? 22 : 0); i++) {
    const height = 0.2 + i * 0.2;
    const half = lineHalf(height + 0.1);
    const letters = Math.round((half * 2) / 0.17);
    for (let j = 0; j < letters; j++) {
      const seed = i * 31 + j;
      const left = doorMiddle - half + ((j + 0.1 + 0.2 * random(seed)) * 2 * half) / letters;
      const right = left + ((1.2 + 0.4 * random(seed + 0.5)) * half) / letters;
      const low = height + 0.03 * (random(seed + 0.7) - 0.5);
      const high3 = low + 0.15;
      const stroke = 0.034;
      const raise = 0.03 + 0.05 * random(seed + 0.3);
      const stemLeft = lerp(left, right - stroke, Math.floor(random(seed + 0.1) * 3) / 2);
      addLetterBar(stemLeft, stemLeft + stroke, low, high3, raise);
      const barLow = lerp(low, high3 - stroke, Math.floor(random(seed + 0.2) * 3) / 2);
      addLetterBar(left, right, barLow, barLow + stroke, raise - 0.004);
    }
  }
  whole.bronze.join(mesh, matrix);
  const outline3: Vec2[] = [back, [x, z]];
  const outline4 = outline3.map(([x2, z4]): Vec2 => [x2 - 0.035, z4 - 0.04]);
  const points = palette('#5f7278', '#8297a0', '#b4c6ce', '#bac9d1', '#a0b1bb', '#7f929c');
  for (const [low, high4, light] of [
    [2.55, 4.95, 1],
    [0.05, 2.55, 0.8]
  ]) {
    paintedSheet(
      halves.glass,
      high ? [10, 6] : [5, 2],
      (share, share2) => [lerp(back[0], x, share), lerp(low, high4, share2), lerp(back[1], z, share)],
      [1, 0, -1],
      (share, up) => scale3(colorAlong(points, share), light * (0.84 + 0.16 * up))
    );
  }
  const sidePoint = (share: number, y: number, out = 0.03): Vec3 => [
    lerp(back[0], x, share) - out,
    y,
    lerp(back[1], z, share) - out
  ];
  halves.dark.rod(sidePoint(0.55, 0.08, 0.004), sidePoint(0.55, 2.5, 0.004), 0.006, 0.006, 4);
  for (const y2 of [1.02, 1.32]) {
    halves.dark.rod(sidePoint(0.48, y2, 0.02), sidePoint(0.62, y2, 0.02), 0.024, 0.024, 5);
  }
  halves.dark.upright([[back[0] + 0.14, back[1] + 0.14], back], 0, y);
  for (const [low, high5] of [
    [4.9, y],
    [2.5, 2.6],
    [0, 0.08]
  ]) {
    halves.dark.upright(outline4, low, high5);
  }
  halves.dark.rod([back[0] - 0.03, 0, back[1] - 0.04], [back[0] - 0.03, y, back[1] - 0.04], 0.03, 0.03, 4);
  const doorZ = GLORY.screen[0];
  const z2 = GLORY.screen[1];
  const lintel = y - 0.1;
  const [point, point2, point3] = palette('#9a9da5', '#b9bcc3', '#ffffff');
  paintedSheet(
    whole.clear,
    high ? [44, 30] : [14, 8],
    (share, share2) => [lerp(-doorZ, doorZ, share), lerp(lintel, 8.65, share2), z2],
    [0, 0, -1],
    (_, up, [value, height]) => {
      const horizon =
        value > 0.8
          ? 4.4
          : value > -1.1
            ? 6.92 + 0.05 * sin(value * 9)
            : 6.62 + (value + 1.1) * 0.42 + 0.07 * sin(value * 7);
      const mountain = smoothstep(0.09, -0.09, height - horizon) * smoothstep(0.86, 0.74, value);
      return mixColors(mixColors(point2, point, up ** 0.7), point3, max(mountain * 0.95, 0.4 * (1 - up) ** 3));
    }
  );
  const addFrame = (left: number, right: number, low: number, high6: number) =>
    whole.dark.box(left, right, low, high6, z2 - 0.1, z2 - 0.005, 0, ['+z']);
  for (const side of [1, -1]) {
    addFrame(side * 1.03 - 0.045, side * 1.03 + 0.045, y - 0.1, 8.4);
    addFrame(side * 2.35 - 0.04, side * 2.35 + 0.04, y - 0.1, 7.7);
    addFrame(side > 0 ? 1.08 : -doorZ, side > 0 ? doorZ : -1.08, 6.76, 6.85);
  }
  const sides = high ? 5 : 3;
  const steps = high ? 20 : 8;
  const circlePoint = (radius: number, y3: number, turn: number): Vec3 => [
    cos(turn) * radius,
    y3 + sin(turn) * radius,
    z2 - 0.03
  ];
  const addArc = (radius: number, y3: number, from: number, to: number, thick: number) =>
    whole.iron.tube(
      Array.from({ length: steps + 1 }, (_, index) => circlePoint(radius, y3, lerp(from, to, index / steps))),
      thick,
      sides
    );
  whole.iron.rod([0, 6.1, z2 - 0.03], [0, 8.15, z2 - 0.03], 0.018, 0.018, sides);
  whole.iron.rod([-0.59, 7.36, z2 - 0.03], [0.59, 7.36, z2 - 0.03], 0.022, 0.022, sides);
  for (let i = 0; i < 18; i++) {
    const turn = (i / 18) * TAU;
    whole.iron.rod(circlePoint(0.43, 7.4, turn), circlePoint(0.43, 7.4, turn + 0.17), 0.014, 0.014, 3);
  }
  addArc(0.46, 6.65, 0, PI, 0.016);
  addArc(0.46, 6.62, PI, TAU, 0.028);
  addArc(0.46, 5.7, 0, PI, 0.028);
  for (const y of [6.62, 5.7]) {
    whole.iron.rod([-0.47, y, z2 - 0.03], [0.47, y, z2 - 0.03], 0.028, 0.028, sides);
  }
};

const rimPoints = ({ at, bow }: RimLine, steps: number): Vec3[] => {
  const points: Vec3[] = [at[0]];
  for (let i = 1; i < at.length; i++) {
    const point = at[i - 1];
    const point2 = at[i];
    const outline = bowed(
      [
        [point[0], point[2]],
        [point2[0], point2[2]]
      ],
      bow[i - 1][0],
      steps
    );
    for (let j = 1; j <= steps; j++) {
      const share = j / steps;
      points.push([
        outline[j][0],
        lerp(point[1], point2[1], share) - bow[i - 1][1] * 4 * share * (1 - share),
        outline[j][1]
      ]);
    }
  }
  return points;
};

const mirroredRow = (points: Vec3[]): Vec3[] => [
  ...points,
  ...points
    .slice(0, -1)
    .reverse()
    .map(([x, y, z]): Vec3 => [-x, y, z])
];

const buildGloryCeiling = (whole: Meshes, ceiling: CeilingPlan, high: boolean, lower: boolean) => {
  const stepsPerRim = high ? 9 : 3;
  const lift = lower ? 0 : 0.5;
  const lamps = ceiling.holes.flatMap((hole): LampHole[] =>
    hole.at[0] ? [hole, { ...hole, at: [-hole.at[0], hole.at[1]] }] : [hole]
  );
  const heightAt = (x4: number, z4: number) =>
    max(...lamps.map((lamp) => lamp.top - ceiling.fall * max(0, hypot(x4 - lamp.at[0], z4 - lamp.at[1]) - lamp.r))) +
    lift * max(0, z4 - 50) * min(1, max(0.35, (Math.abs(x4) - 3.5) / 2));
  const rows = ceiling.rims.map((rim) => mirroredRow(rimPoints(rim, stepsPerRim)));
  const last = rows.length - 1;
  rows[last] = rows[last].map(
    ([x, , z], index): Vec3 => [
      x,
      heightOn(ceiling.edge, Math.abs(x)) + (!high || !(index % stepsPerRim) ? 0 : index % 2 ? 0.05 : -0.05),
      z
    ]
  );
  const count = rows[0].length - 1;
  for (let start = 0; start < count; start += stepsPerRim) {
    for (let j = 1; j < rows.length; j++) {
      whole.gallery.sheet(
        stepsPerRim,
        1,
        (across, lowerRow) => rows[lowerRow ? j : j - 1][start + Math.round(across * stepsPerRim)],
        { flip: true }
      );
    }
  }
  const { stair, inner, flat, corner, jamb, screen } = GLORY;
  const outline = Array.from({ length: 11 }, (_, index): Vec2 => {
    const angle = lerp(0.33, PI + 0.2, index / 10);
    return [stair.at[0] + cos(angle) * (stair.r + 0.1), stair.at[1] - sin(angle) * (stair.r + 0.1)];
  });
  const outline2: Vec2[] = lower
    ? [[19.1, 52.38], [16.4, 52.38], [16.4, 51.95], [14.2, 52], ...outline, inner, flat, corner, jamb, screen]
    : [[14.3, 52.35], ...outline, inner, flat, corner, [4.5, 50.98], [2.98, 50.88], [1.6, 51]];
  const points: CeilingSpot[] = [
    ...rows[last].map(([x, y, z]): CeilingSpot => [x, z, y]),
    ...outline2.map(([x5, z5]): Vec2 => [-x5, z5]),
    ...[...outline2].reverse()
  ];
  const lowest = min(...lamps.map((lamp) => lamp.top));
  const weightOf = (lamp: LampHole) => (lamp.r + (lamp.top - lowest) / ceiling.fall + 1) ** 2;
  const longest = high ? 0.34 : 0.9;
  for (const lamp of lamps) {
    let spots = points;
    for (const other of lamps) {
      if (other === lamp) continue;
      const wayX = other.at[0] - lamp.at[0];
      const wayZ = other.at[1] - lamp.at[1];
      const limit =
        (other.at[0] ** 2 + other.at[1] ** 2 - lamp.at[0] ** 2 - lamp.at[1] ** 2 + weightOf(lamp) - weightOf(other)) /
        2;
      spots = clipByLine(spots, (spot) => limit - spot[0] * wayX - spot[1] * wayZ);
    }
    const border: CeilingSpot[] = [];
    spots.forEach((from, index) => {
      const to = spots[(index + 1) % spots.length];
      const distance = hypot(to[0] - from[0], to[1] - from[1]);
      const pieces = max(1, ceil(distance / longest - 1e-6));
      if (distance > 1e-5) {
        for (let i = 0; i < pieces; i++) {
          border.push(i ? mixSpots(from, to, i / pieces) : from);
        }
      }
    });
    const at = ([x, z, known]: CeilingSpot, y: number = known ?? heightAt(x, z)): Vec3 => [x, y, z];
    const spokes = border.map((spot, index): { out: Vec3; near: Vec3; half: Vec3 } => {
      const distance = hypot(spot[0] - lamp.at[0], spot[1] - lamp.at[1]) || 1;
      const spot2: Vec2 = [lerp(lamp.at[0], spot[0], lamp.r / distance), lerp(lamp.at[1], spot[1], lamp.r / distance)];
      const spot3: Vec2 = [lerp(spot2[0], spot[0], 0.62), lerp(spot2[1], spot[1], 0.62)];
      return {
        out: at(spot),
        near: at(spot2),
        half: at(spot3, heightAt(...spot3) + (index % 2 ? min(0.05, distance * 0.03) : 0))
      };
    });
    const ceilingFacet = (point: Vec3, point2: Vec3, point3: Vec3) =>
      whole.gallery.flat([point, point2, point3], [0, -1, 0]);
    spokes.forEach((spoke, index) => {
      const next = spokes[(index + 1) % spokes.length];
      if (high) {
        ceilingFacet(spoke.near, next.near, spoke.half);
        ceilingFacet(next.near, next.half, spoke.half);
        ceilingFacet(spoke.half, next.half, index % 2 ? next.out : spoke.out);
        if (index % 2) {
          ceilingFacet(spoke.half, next.out, spoke.out);
        } else {
          ceilingFacet(next.half, next.out, spoke.out);
        }
      } else {
        ceilingFacet(spoke.near, next.near, spoke.out);
        ceilingFacet(next.near, next.out, spoke.out);
      }
    });
    const sides = high ? 18 : 9;
    const outline = ring(lamp.at[0], lamp.at[1], lamp.r, lamp.r, sides);
    const lampHeight = heightAt(...lamp.at);
    if (lower) {
      whole.glass.color(GLASS_TINTS.eye).level(outline, lampHeight + 0.1, -1);
    } else {
      whole.lamp.level(outline, lampHeight + 0.03, -1);
    }
    (lower ? whole.gallery : whole.steel).lathe(
      lamp.at[0],
      lampHeight,
      lamp.at[1],
      pairs(
        lower
          ? [lamp.r + 0.02, -0.02, lamp.r - 0.01, 0.1]
          : [lamp.r + 0.045, 0.02, lamp.r + 0.035, -0.045, lamp.r, -0.04, lamp.r, 0.03]
      ),
      sides,
      true
    );
  }
};

// [x, z, 高さ]。高さは、決まっている縁の点だけが持つ
type CeilingSpot = [number, number, number?];

const mixSpots = (a: CeilingSpot, b: CeilingSpot, share: number): CeilingSpot => [
  lerp(a[0], b[0], share),
  lerp(a[1], b[1], share),
  a[2] === undefined || b[2] === undefined ? undefined : lerp(a[2], b[2], share)
];

const heightOn = (outline: Vec2[], x: number) => {
  const next = max(
    1,
    outline.findIndex(([x2]) => x2 >= x)
  );
  const spot = outline[next - 1];
  const spot2 = outline[next];
  return lerp(spot[1], spot2[1], min(1, max(0, (x - spot[0]) / (spot2[0] - spot[0]))));
};

const clipByLine = (spots: CeilingSpot[], sideOf: (spot: CeilingSpot) => number): CeilingSpot[] => {
  const kept: CeilingSpot[] = [];
  spots.forEach((spot, index) => {
    const next = spots[(index + 1) % spots.length];
    const here = sideOf(spot);
    const there = sideOf(next);
    if (here >= 0) {
      kept.push(spot);
    }
    if (here > 0 !== there > 0 && Math.abs(here - there) > 1e-9 && here !== 0 && there !== 0) {
      kept.push(mixSpots(spot, next, here / (here - there)));
    }
  });
  return kept;
};

const buildOrganSteps = (whole: Meshes, high: boolean) => {
  const { half, z, y, tread, rise } = GLORY_STEPS;
  const sides = high ? 5 : 3;
  half.forEach((halfWide, index) => {
    const y2 = y + rise * index;
    const z2 = z + tread * index;
    if (index) {
      whole.cast.flat(
        [
          [-halfWide - 0.1, y2 - rise, z2],
          [halfWide + 0.1, y2 - rise, z2],
          [halfWide + 0.1, y2, z2],
          [-halfWide - 0.1, y2, z2]
        ],
        [0, 0, -1]
      );
      for (const side of [1, -1]) {
        whole.cast.flat(
          [
            [side * (halfWide + 0.1), y, z2],
            [side * (halfWide + 0.1), y, z2 + tread],
            [side * (halfWide + 0.1), y2, z2 + tread],
            [side * (halfWide + 0.1), y2, z2]
          ],
          [side, 0, 0]
        );
      }
    }
    whole.oak.box(-halfWide, halfWide, y2 + 0.5, y2 + 0.82, z2 + 0.42, z2 + 0.46, 0, ['+z', 'bottom']);
    whole.oak.box(-halfWide, halfWide, y2 + 0.4, y2 + 0.45, z2 + 0.05, z2 + 0.42, 0, ['+z', 'top']);
    if (index) {
      railing(
        whole.iron,
        [
          [halfWide, z2 + 0.02],
          [-halfWide, z2 + 0.02]
        ],
        y2,
        1,
        { bars: high ? 2 : 0, gap: 1.24, first: 0.02, thick: 0.02, sides: 4 }
      );
    }
  });
  const stepsPerRim = high ? 5 : 2;
  const points = mirroredRow(rimPoints(HIGH_CEILING.rims[0], stepsPerRim)).map(([x, y, z]): Vec3 => [x, y, z + 0.07]);
  const lineAt = (y: number): Vec3[] => points.map(([x, , z]): Vec3 => [x, y, z]);
  whole.steel.tube(lineAt(15.45), 0.028, sides);
  for (const y3 of [14.95, 15.12, 15.29]) {
    whole.steel.tube(lineAt(y3), 0.012, 3);
  }
  points.forEach(([x, y, z], index) => {
    if (!(index % stepsPerRim) || (high && index % stepsPerRim === 3)) {
      whole.steel.rod([x, y - 0.03, z], [x, 15.45, z], 0.018, 0.018, 4);
    }
  });
};

const buildGloryStair = (halves: Meshes, high: boolean) => {
  const {
    at: [x, z],
    r: radius,
    core,
    turn,
    top
  } = GLORY.stair;
  const turns = top / turn;
  const stepsPerTurn = high ? 18 : 10;
  const steps = Math.round(turns * stepsPerTurn);
  const stairAt = (degrees: number, reach: number, lift: number): Vec3 => {
    const angle = -PI * 0.233 + (degrees / stepsPerTurn) * TAU;
    return [x + cos(angle) * reach, max(0, (degrees / stepsPerTurn) * turn + lift), z + sin(angle) * reach];
  };
  halves.wood
    .sheet(steps, 1, (along, outer) => stairAt(along * steps, outer ? radius : core, -0.26), { flip: true })
    .sheet(steps, 1, (along, upper) => stairAt(along * steps, radius, upper ? 0.06 : -0.26), { flip: true })
    .sheet(steps, 1, (along, upper) => stairAt(along * steps, core, upper ? 0.06 : -0.26));
  const alongTurn = (index: number): Vec3 => {
    const angle = -PI * 0.233 + (index / stepsPerTurn) * TAU;
    return [sin(angle), 0, -cos(angle)];
  };
  if (high) {
    for (let i = 0; i < steps; i++) {
      const stepRise = turn / stepsPerTurn;
      const y = (i + 1) * stepRise;
      halves.cut
        .flat(
          [stairAt(i, core, 0), stairAt(i, radius, 0), stairAt(i, radius, stepRise), stairAt(i, core, stepRise)],
          alongTurn(i)
        )
        .flat(
          [stairAt(i, core, 0), stairAt(i, radius, 0), stairAt(i + 1, radius, 0), stairAt(i + 1, core, 0)].map(
            ([x, , z]): Vec3 => [x, y, z]
          ),
          UP
        );
    }
  }
  const railLine = (lift: number, radius: number): Vec3[] =>
    Array.from({ length: steps + 1 }, (_, index) => stairAt(index, radius, lift));
  halves.steel.tube(railLine(1, radius - 0.03), 0.026, high ? 5 : 3);
  for (const lift of high ? [0.3, 0.53, 0.76] : [0.5]) {
    halves.steel.tube(railLine(lift, radius - 0.03), 0.011, 3);
  }
  for (let index = 0; index <= steps; index += 5) {
    halves.steel.rod(stairAt(index, radius - 0.03, 0), stairAt(index, radius - 0.03, 1), 0.02, 0.02, 4);
  }
};
