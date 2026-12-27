// 生誕のファサード側の壁。
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import { type Look, MATERIALS } from '../materials';
import { lerp, TAU, UP } from '../math';
import { archOutline, basis, createMesh, type Mesh, placed, ring } from '../mesh';
import type { Model } from '../model';
import {
  archedOpening,
  between,
  cylinder,
  facet,
  facingWest,
  floorVent,
  glazeOpenings,
  mirrored,
  mirroredPair,
  moldingAlong,
  offsetOutline,
  pairs,
  petalOutline,
  pointedArch,
  prism,
  railing,
  rectangle,
  splineThrough,
  spotsAlong,
  stairProfile,
  standAlong
} from '../outline';
import type { Meshes } from '../shapes';
import { placeJoseph } from '../statues/places';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { buildEndWindows } from './endWindows';
import { buildNativityDoors, nativityOpenings } from './nativityDoors';
import { buildLiftDoor, liftDoorOpenings } from './sideDoors';

export const { PI, cos, sin, hypot, min, max, sign } = Math;

const NATIVITY = {
  mid: -0.1,
  wall: 31.45,
  turn: 5.1,
  front: 29.45,
  z: [7, 8.2],
  bay: { x: 31.2, from: 9.74, mid: 0.65 },
  niches: [
    [0, 4.87, 0.5],
    [7.1, 9.55, 0.33],
    [14.5, 16.87, 0.33]
  ],
  slit: { z: [7.29, 7.85], high: [0, 1.92, 1.8] },
  low: [6.95, 6.6, 6.2, 5.92, 5.62],
  high: { top: 13.67, under: 13.27 },
  gallery: 20.8,
  blue: 35.5,
  upper: 32.65
};

const NATIVITY_CURVES = {
  low: pairs([
    31.47, 4, 31.05, 4.05, 30.1, 4.75, 29.05, 5.6, 28.35, 6.6, 28.1, 7.6, 28.3, 8.6, 29, 9.4, 30.3, 9.9, 31, 9.95
  ]),
  high: pairs([
    31.47, 4.25, 30.97, 4.32, 30, 5, 28.95, 5.75, 28.2, 6.6, 27.85, 7.6, 28.1, 8.7, 28.9, 9.5, 30.3, 10, 31, 10.05
  ]),
  gallery: pairs([
    30.9, 3.4, 29.66, 4.2, 28.75, 4.95, 27.95, 5.7, 27.4, 6.5, 27.15, 7.5, 27.45, 8.5, 28.25, 9.4, 29.3, 9.95, 30.5,
    10.2, 31.1, 10.3
  ])
};

const NATIVITY_TOWER = { near: [31.3, 3.95], far: [28.45, 6.35], top: 38.8 } satisfies Literal;

export const buildNativity = (model: Model) => {
  const shared: Meshes = {};
  const mirroredOnly: Meshes = {};
  const places = mirroredPair(NATIVITY.mid);
  for (const key of [
    'wall',
    'cut',
    'half',
    'carved',
    'blue',
    'bars',
    'staff',
    'picture',
    'timber',
    'iron',
    'dark',
    'leaf',
    'pane',
    'day',
    'out'
  ]) {
    shared[key] = createMesh();
    mirroredOnly[key] = createMesh();
  }
  buildPortalWall(shared, model.high);
  buildPortalVault(shared, model.high);
  buildJosephStand(shared, model.high);
  buildBlueWindow(shared, model.high);
  buildUpperWindow(shared, model.high);
  buildPassageWalls(model, shared, model.high);
  buildInnerGallery(shared, model.high);
  buildTowerWalls(model, shared, model.high);
  buildUpperArch(shared, model.high);
  buildLiftBay(mirroredOnly, model.high);
  buildStairTower(model, model.high);
  const doors = Object.fromEntries(
    ['wall', 'cut', 'timber', 'door', 'iron', 'out'].map((key): [string, Mesh] => [key, createMesh()])
  );
  buildNativityDoors(doors, model.high);
  model.add(MATERIALS.ashlar, doors.wall);
  model.add(MATERIALS.dressed, doors.cut);
  model.add(MATERIALS.timber, doors.timber);
  model.add(MATERIALS.iron, doors.iron);
  model.add(MATERIALS.sheer, doors.door);
  model.add(MATERIALS.outside, doors.out);
  floorVent(shared.iron, NATIVITY.wall, 4.1, model.high);
  model.add(MATERIALS.ashlar, shared.wall, places[0]);
  model.add(MATERIALS.dressed, shared.cut, places[0]);
  model.add(MATERIALS.timber, shared.timber, places[0]);
  model.add(MATERIALS.altar, shared.bars, places[0]);
  model.add(MATERIALS.iron, shared.staff, places[0]);
  model.add(MATERIALS.joseph, shared.blue, places[0]);
  model.add(MATERIALS.nativity, shared.picture, places[0]);
  const places2 = [places[0], mirroredPair(NATIVITY.bay.mid)[1]];
  for (const [meshes, places3] of [
    [shared, places],
    [mirroredOnly, places2]
  ] satisfies Literal) {
    for (const matrix of places3) {
      model.add(MATERIALS.ashlar, meshes.half, matrix);
      model.add(MATERIALS.dressed, meshes.carved, matrix);
      model.add(MATERIALS.dark, meshes.dark, matrix);
      model.add(MATERIALS.iron, meshes.iron, matrix);
      model.add(MATERIALS.timber, meshes.leaf, matrix);
      model.add(MATERIALS.sheer, meshes.pane, matrix);
      model.add(MATERIALS.etched, meshes.day, matrix);
      model.add(MATERIALS.outside, meshes.out, matrix);
    }
  }
  const ashlarMesh = createMesh()
    .upright(pairs([NATIVITY.bay.x, 15.1, NATIVITY.bay.x, 15.8]), 0, 21.2)
    .upright(pairs([31.5, 15.1, 31.5, 15.8]), NATIVITY.gallery, 34.5);
  model.add(MATERIALS.ashlar, ashlarMesh, places2[1]);
  buildEndWindows(model, 1);
};

const PORTAL_HALF = pairs([3.33, 17.6, 2.75, 17.98, 2.2, 18.32, 1.65, 18.62, 1.1, 18.9, 0.55, 19.13, 0, 19.3]);

const PORTAL_CURVE: Vec2[] = [...PORTAL_HALF, ...mirrored(PORTAL_HALF.slice(0, -1).reverse())];

const PORTAL_OUTER = (() => {
  const outline = offsetOutline(PORTAL_CURVE, 0.62).slice(1, PORTAL_HALF.length);
  outline.unshift([3.74, 17.62]);
  return [...outline, ...mirrored(outline.slice(0, -1).reverse())];
})();

const PORTAL_SETBACK = 0.33;

const buildPortalWall = ({ wall, cut }: Meshes, high: boolean) => {
  const outline: Vec2[] = [[3.33, 9.1], [3.33, 17.5], ...PORTAL_OUTER, [-3.33, 17.5], [-3.33, 9.1]];
  const wall2 = NATIVITY.wall;
  wall.board(
    rectangle(-5.1, NATIVITY.turn, 0, 19.95),
    [...nativityOpenings(high).map((outline) => outline.map(([z, y]): Vec2 => [z - NATIVITY.mid, y])), outline],
    0.6,
    facingWest(wall2),
    { edge: false }
  );
  for (const side of [1, -1]) {
    facet(
      wall,
      [0, 0, -side],
      [
        wall2 + 0.5,
        9.1,
        3.36 * side,
        NATIVITY.blue,
        9.1,
        3.62 * side,
        NATIVITY.blue,
        19,
        3.62 * side,
        wall2 + 0.5,
        19,
        3.36 * side
      ]
    );
  }
  facet(cut, UP, [wall2, 9.1, -3.4, wall2, 9.1, 3.4, NATIVITY.blue, 9.1, 3.7, NATIVITY.blue, 9.1, -3.7]);
  for (const side of [1, -1]) {
    for (const low of [13.95, 16.2]) {
      cylinder(cut, [wall2 + 0.05, side * 3.42], low, low + 0.42, 0.32, high ? 12 : 6, true);
    }
  }
  const steps = high ? 20 : 8;
  const roundRow = (radius: number): Vec2[] =>
    Array.from(
      { length: steps + 1 },
      (_, index): Vec2 => [wall2 - 0.1 - sin((PI * index) / steps) * radius, -cos((PI * index) / steps) * radius]
    );
  const balconyOutline = (out: number, half: number, radius: number): Vec2[] => [
    [wall2, -half],
    [wall2 - out, -half],
    ...roundRow(radius).filter(([x]) => x < wall2 - out),
    [wall2 - out, half],
    [wall2, half]
  ];
  prism(cut, balconyOutline(0.5, 3.8, 1.5), 8.74, 8.92);
  prism(cut, balconyOutline(0.38, 3.45, 1.38), 8.16, 8.74, false);
  prism(cut, balconyOutline(0.45, 3.5, 1.45), 7.85, 8.16);
  for (const [radius, low, high2] of [
    [1.12, 7.5, 7.85],
    [0.86, 7.2, 7.5],
    [0.58, 6.86, 7.2],
    [0.36, 6.45, 6.86],
    [0.2, 6.08, 6.45]
  ]) {
    prism(cut, roundRow(radius), low, high2);
  }
  for (const side of [1, -1]) {
    const from = min(side * 1.14, side * 2.08);
    const to = max(side * 1.14, side * 2.08);
    cut.box(wall2 - 0.3, wall2, 6.95, 7.85, from, to, 0, ['+x', 'top']);
  }
};

const buildPortalVault = ({ cut, wall }: Meshes, high: boolean) => {
  const curve = new CatmullRomCurve3(
    PORTAL_CURVE.map(([z, y]) => new Vector3(0, y, z)),
    false,
    'centripetal'
  );
  const length2 = curve.getLength();
  const vaultX = NATIVITY.wall + PORTAL_SETBACK;
  const depth = 2.2;
  const vaultPoint = (along: number, inward: number, lift = 0): Vec3 => {
    const vector = curve.getPointAt(min(1, max(0, along)));
    const vector2 = curve.getTangentAt(min(1, max(0, along)));
    return [vaultX + inward * depth, vector.y - vector2.z * lift - inward * 0.15, vector.z + vector2.y * lift];
  };
  wall.board(
    [[3.33, 17.5], ...PORTAL_OUTER, [-3.33, 17.5], ...PORTAL_CURVE.slice().reverse()],
    [],
    0,
    facingWest(vaultX)
  );
  const columns = high ? 24 : 12;
  const addStrip = (inFrom: number, inTo: number, liftFrom: number, liftTo: number) =>
    cut.sheet(columns, 1, (along, share) =>
      vaultPoint(along, lerp(inFrom, inTo, share), lerp(liftFrom, liftTo, share))
    );
  if (high) {
    const bands = 4;
    const bandLift = 0.3;
    const lip = 0.035;
    const length = 12;
    for (let i = 0; i < bands; i++) {
      const start = i / bands;
      const end = (i + 1) / bands;
      addStrip(start, start + lip, 0, 0);
      addStrip(start + lip, start + lip, 0, bandLift);
      addStrip(start + lip, end, bandLift, bandLift);
      addStrip(end, end, bandLift, 0);
      const coffers = 8 - (i % 2);
      for (let j = 0; j < coffers; j++) {
        const center = (j + 0.5 + (i % 2) * 0.5) / 8;
        const middle = (start + lip + end) / 2;
        const ringAt = (scale: number, lift: number): Vec3[] =>
          Array.from({ length }, (_, index): Vec3 => {
            const angle = (index / length) * TAU;
            return vaultPoint(
              center + (cos(angle) * 0.29 * scale) / length2,
              middle + (sin(angle) * 0.215 * scale) / depth,
              lift
            );
          });
        const rows: Vec3[][] = [
          ringAt(1, bandLift),
          ringAt(1, 0.02),
          ringAt(0.8, 0.02),
          ringAt(0.66, 0.09),
          ringAt(0.4, 0.05)
        ];
        const point = vaultPoint(center, middle);
        for (let k = 1; k < rows.length; k++) {
          for (let m = 0; m < length; m++) {
            const next = (m + 1) % length;
            const points = rows[k - 1];
            const points2 = rows[k];
            const point2: Vec3 =
              k === 1 ? [points[m][0] - point[0], points[m][1] - point[1], points[m][2] - point[2]] : [0, -1, 0];
            cut.flat([points[m], points[next], points2[next], points2[m]], point2);
          }
        }
        cut.flat(rows[4], [0, -1, 0]);
      }
    }
  } else {
    addStrip(0, 1, 0, 0);
  }
  cut.sheet(high ? 16 : 6, 1, (along, share) => [
    lerp(vaultX + depth - 0.12, NATIVITY.blue, share),
    vaultPoint(along, 1)[1] + 0.04 * (1 - share),
    vaultPoint(along, 1)[2] * lerp(1, 1.08, share)
  ]);
  for (const z2 of [-2.64, -1.76, -0.88, 0, 0.88, 1.76, 2.64]) {
    const y2 = curve.getPointAt((3.33 - z2) / 6.66).y;
    const keystone = !z2;
    const [halfFoot, halfTop, top] = keystone ? [0.28, 0.46, 0.6] : [0.3, 0.33, 0.52];
    const mesh = createMesh().board(
      pairs([-halfFoot, -0.36, halfFoot, -0.36, halfTop, top, -halfTop, top]),
      [],
      keystone ? 1 : 0.85
    );
    cut.join(
      mesh,
      new Matrix4()
        .makeRotationX(z2 * 0.17)
        .setPosition(keystone ? 30.62 : 30.75, y2, z2)
        .multiply(facingWest(0))
    );
  }
};

const buildJosephStand = ({ cut, wall, staff }: Meshes, high: boolean) => {
  const steps = high ? 5 : 3;
  const outline = pairs([
    -3.36, 11.62, -2.62, 11.62, -2.62, 11.9, -1.78, 11.9, -1.78, 12.15, 1.78, 12.15, 1.78, 11.9, 2.62, 11.9, 2.62,
    11.62, 3.36, 11.62
  ]);
  const outline2: Vec2[] = [
    ...pointedArch(2.5, 10.9, 11.25, 0.84, steps),
    ...pointedArch(0, 10.9, 11.8, 1.52, steps + 1),
    ...pointedArch(-2.5, 10.9, 11.25, 0.84, steps)
  ];
  wall.board([...outline, ...outline2], [], 0.55, facingWest(31.42), { back: true });
  for (const side of [1, -1]) {
    for (const [from, to, low] of [
      [2.52, 3.6, 11.3],
      [1.7, 2.75, 11.6],
      [0.8, 1.95, 11.86]
    ]) {
      cut.box(31.12, 32.1, low, low + 0.36, min(side * from, side * to), max(side * from, side * to));
    }
  }
  const sides = high ? 24 : 12;
  const x = 31.65;
  cylinder(cut, [x, 0], 12.36, 12.7, 1, sides, true);
  cylinder(cut, [x, 0], 11.95, 12.36, 0.62, sides);
  cylinder(cut, [x - 0.1, 0], 11.2, 11.95, 0.32, high ? 14 : 8);
  for (const z of [-1.62, 1.62]) {
    cut.rod([31.6, 9.1, z], [31.6, 10.95, z], 0.09, 0.09, 8);
  }
  placeJoseph(cut, staff, high);
};

const buildBlueWindow = ({ cut, blue }: Meshes, high: boolean) => {
  const matrix = facingWest(NATIVITY.blue);
  const openings: Vec2[][] = [];
  const lowOpenings: Vec2[][] = [];
  const y = 17.46;
  const addCircle = (x: number, y: number, radius: number) =>
    openings.push(ring(x, y, radius, radius, radius < 0.2 ? 6 : high ? 14 : 8));
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * TAU;
    const angle2 = angle + PI / 4;
    const around = (out: number, aside: number): Vec2 => [
      cos(angle2) * out - sin(angle2) * aside,
      y + sin(angle2) * out + cos(angle2) * aside
    ];
    addCircle(cos(angle) * 1.02, y + sin(angle) * 1.02, 0.34);
    const outline: Vec2[] = [
      around(0.34, 0),
      around(0.58, -0.2),
      around(0.9, -0.27),
      around(1.2, -0.17),
      around(1.46, 0),
      around(1.2, 0.17),
      around(0.9, 0.27),
      around(0.58, 0.2)
    ];
    openings.push(outline);
    for (const turn of [-0.42, 0.42]) {
      addCircle(cos(angle2 + turn) * 1.37, y + sin(angle2 + turn) * 1.37, 0.12);
    }
  }
  for (const x2 of [-1.5, 1.5]) {
    addCircle(x2, 14.86, 0.43);
    for (const shift of [-0.45, 0.45]) {
      addCircle(x2 + shift, 14, 0.36);
    }
    for (const shift of [-0.6, 0.6]) {
      addCircle(x2 + shift, 14.72, 0.1);
    }
    for (const shift of [-0.66, 0, 0.66]) {
      const top = shift ? 12.68 : 12.9;
      addCircle(x2 + shift, 13.12, 0.19);
      addCircle(x2 + shift, 10.62, 0.24);
      openings.push(archedOpening(x2 + shift, 11.3, top - 0.32, top, 0.225, high ? 4 : 2));
      lowOpenings.push(archedOpening(x2 + shift, 9.3, 9.95, 10.2, 0.2, high ? 3 : 2));
    }
    openings.push(pairs([x2 * 1.5, 16.65, x2 * 1.5 - 0.14, 16.2, x2 * 1.5 + 0.14, 16.2]));
  }
  cut.board(rectangle(-3.75, 3.75, 9.1, 19.4), [...openings, ...lowOpenings], 0.1, matrix, {
    edge: false,
    smooth: true
  });
  glazeOpenings(blue, 'joseph', matrix, openings, 0.06);
  glazeOpenings(blue, 'joseph', matrix, lowOpenings, 0.06, { part: [0, 0.13, 1, 0.38] });
  const outline = stairProfile(high ? 2 : 1, 0.22, 0.2);
  moldingAlong(cut, ring(0, y, 1.56, 1.56, high ? 32 : 14), stairProfile(high ? 3 : 1, 0.45, 0.3), matrix, true);
  for (const middle of [-1.5, 1.5]) {
    moldingAlong(
      cut,
      [[middle + 1.06, 9.1], ...pointedArch(middle, 13.7, 15.75, 1.06, high ? 8 : 4), [middle - 1.06, 9.1]],
      outline,
      matrix
    );
  }
  moldingAlong(cut, [[2.85, 9.1], ...pointedArch(0, 13.6, 19.2, 2.85, high ? 12 : 6), [-2.85, 9.1]], outline, matrix);
  cut.box(NATIVITY.blue - 0.3, NATIVITY.blue, 10.98, 11.14, -2.8, 2.8, 0, ['+x']);
};

const buildUpperWindow = ({ cut, bars, wall, picture }: Meshes, high: boolean) => {
  const matrix = facingWest(NATIVITY.upper);
  const openings: Vec2[][] = [];
  const spot: Vec2 = [0, 36.15];
  const pairs2: Vec4 = [-2.98, -1.2, 1.2, 2.98];
  const addCircle = (x2: number, y: number, radius: number) =>
    openings.push(ring(x2, y, radius, radius, radius < 0.15 ? 5 : radius < 0.4 ? (high ? 12 : 6) : high ? 18 : 8));
  for (const x2 of pairs2) {
    for (const shift of [-0.34, 0.34]) {
      openings.push(archedOpening(x2 + shift, 25.36, 26.8, 27.22, 0.245, high ? 4 : 2));
      addCircle(x2 + shift, 27.65, 0.235);
    }
    addCircle(x2, 28.5, 0.49);
    addCircle(x2, 27.32, 0.09);
  }
  for (const x2 of [-2.1, 2.1]) {
    const outerX = sign(x2) * 3.44;
    addCircle(x2, 30.62, 0.51);
    for (let i = 0; i < 8; i++) {
      addCircle(x2 + cos((i / 8) * TAU) * 0.99, 30.62 + sin((i / 8) * TAU) * 0.99, 0.27);
    }
    addCircle(outerX, 33.2, 0.2);
    openings.push(pairs([outerX - 0.17, 33.5, outerX + 0.17, 33.5, outerX + 0.1 * sign(x2), 34.05]));
  }
  addCircle(...spot, 0.76);
  for (let i = 0; i < 20; i++) {
    const turn = (i / 20) * TAU;
    openings.push(petalOutline(spot, turn, 0.94, 2.27, 0.17, 0.53, high ? 5 : 2));
    addCircle(spot[0] + cos(turn + TAU / 40) * 2.7, spot[1] + sin(turn + TAU / 40) * 2.7, 0.4);
  }
  bars.board(rectangle(-4.35, 4.35, 25.05, 41.2), openings, 0.1, matrix, { edge: false, smooth: true });
  const values = [25, 27.29, 27.4, 28, 29.2, 32, 45];
  const values2 = [0, 0.185, 0.2, 0.25, 0.34, 0.53, 1];
  values.slice(1).forEach((upTo, index) => {
    const outlines = openings.filter((outline) => {
      const middleY = outline.reduce((sum, spot) => sum + spot[1], 0) / outline.length;
      return middleY > values[index] && middleY < upTo;
    });
    glazeOpenings(
      picture,
      'nativity',
      matrix,
      outlines,
      0.06,
      { part: [0, values2[index], 1, values2[index + 1]] },
      [0.95, 1.4, 0.5]
    );
  });
  moldingAlong(cut, ring(...spot, 3.14, 3.14, high ? 48 : 20), stairProfile(high ? 2 : 1, 0.36, 0.24), matrix, true);
  const outline = Array.from({ length: (high ? 32 : 12) + 1 }, (_, index, steps = high ? 32 : 12): Vec2 => {
    const angle = -0.35 + ((PI + 0.7) * index) / steps;
    return [spot[0] + cos(angle) * 3.52, spot[1] + sin(angle) * 3.52];
  });
  moldingAlong(cut, outline, stairProfile(high ? 2 : 1, 0.42, 0.5), matrix);
  for (const x2 of [-2.1, 2.1]) {
    moldingAlong(cut, ring(x2, 30.62, 1.36, 1.36, high ? 28 : 14), stairProfile(high ? 2 : 1, 0.27, 0.2), matrix, true);
    const steps = high ? 14 : 7;
    const outline = Array.from({ length: steps + 1 }, (_, index): Vec2 => {
      const angle = PI - 0.12 - ((PI - 0.24) * index) / steps;
      return [x2 + cos(angle) * 1.5, 30.62 + sin(angle) * 1.5];
    });
    cut.board(
      [...pointedArch(x2, 30.8, 33.6, 1.68, high ? 10 : 5), ...outline],
      [],
      0,
      facingWest(NATIVITY.upper - 0.03)
    );
    moldingAlong(
      cut,
      [[x2 + 1.7, 25.2], ...pointedArch(x2, 30.4, 33.6, 1.7, high ? 10 : 5), [x2 - 1.7, 25.2]],
      stairProfile(high ? 3 : 1, 0.36, 0.42),
      matrix
    );
  }
  for (const middle of pairs2) {
    moldingAlong(
      cut,
      [[middle + 0.62, 25.2], ...pointedArch(middle, 28.35, 29.5, 0.62, high ? 7 : 4), [middle - 0.62, 25.2]],
      stairProfile(high ? 2 : 1, 0.2, 0.17),
      matrix
    );
  }
  cut.box(31.85, NATIVITY.upper, 24.42, 24.72, -4.12, 4.12, 0, ['+x']);
  facet(
    cut,
    [-1, 1, 0],
    [31.85, 24.725, -4.12, 31.85, 24.725, 4.12, NATIVITY.upper, 25.3, 4.12, NATIVITY.upper, 25.3, -4.12]
  );
  facet(wall, [-1, 0, 0], [31.98, 23.4, -4.3, 31.98, 23.4, 4.3, 31.98, 24.42, 4.3, 31.98, 24.42, -4.3]);
};

const buildPassageWalls = (model: Model, { half, carved, dark, day, iron }: Meshes, high: boolean) => {
  const [left, right] = NATIVITY.z;
  const front = NATIVITY.front;
  const wallTop = NATIVITY.gallery - 0.9;
  half.upright(
    [
      [NATIVITY.wall, NATIVITY.turn],
      [front, left]
    ],
    0,
    wallTop
  );
  half.upright(
    [
      [front, right],
      [NATIVITY.bay.x - 0.7, NATIVITY.bay.from]
    ],
    0,
    wallTop
  );
  const outline = splineThrough(
    [
      [front, left],
      [front - 0.22, left + 0.35],
      [front - 0.22, right - 0.35],
      [front, right]
    ],
    high ? 8 : 3
  );
  NATIVITY.niches.forEach(([low, high, inset], index) => {
    const nicheX = front + inset;
    const nextLow = NATIVITY.niches[index + 1]?.[0] ?? wallTop;
    half.upright(outline, high, nextLow).level(outline, high, -1);
    if (index) {
      half.level(outline, low, 1);
    }
    facet(half, [0, 0, 1], [front, low, left, nicheX, low, left, nicheX, high, left, front, high, left]);
    facet(half, [0, 0, -1], [front, low, right, nicheX, low, right, nicheX, high, right, front, high, right]);
    facet(carved, [0, -1, 0], [front, high, left, nicheX, high, left, nicheX, high, right, front, high, right]);
    if (!index) {
      facet(half, [-1, 0, 0], [nicheX, low, left, nicheX, low, right, nicheX, high, right, nicheX, high, left]);
      return;
    }
    const [slitLeft, slitRight] = NATIVITY.slit.z;
    const slitTop = low + NATIVITY.slit.high[index];
    const outline2 = pairs([
      slitLeft,
      low,
      slitRight,
      low,
      slitRight,
      slitTop - 0.12,
      slitRight - 0.1,
      slitTop,
      slitLeft + 0.1,
      slitTop,
      slitLeft,
      slitTop - 0.12
    ]);
    half.board(rectangle(left, right, low, high), [outline2], 0.5, facingWest(nicheX), { edge: false });
    facet(
      dark,
      [-1, 0, 0],
      [
        nicheX + 0.5,
        low,
        slitLeft,
        nicheX + 0.5,
        low,
        slitRight,
        nicheX + 0.5,
        slitTop,
        slitRight,
        nicheX + 0.5,
        slitTop,
        slitLeft
      ]
    );
    day.color(index > 1 ? '#a8c8f4' : '#39434a');
    facet(
      day,
      [-1, 0, 0],
      [
        nicheX + 0.49,
        low,
        slitLeft + 0.12,
        nicheX + 0.49,
        low,
        slitRight - 0.1,
        nicheX + 0.49,
        slitTop - 0.5,
        slitRight - 0.1,
        nicheX + 0.49,
        slitTop - 0.5,
        slitLeft + 0.12
      ]
    );
  });
  const steps = high ? 28 : 10;
  const outline2 = splineThrough(NATIVITY_CURVES.low, steps);
  const outline3 = splineThrough(NATIVITY_CURVES.high, steps);
  for (let i = 0; i < 4; i++) {
    const outline = offsetOutline(outline2, 0.27 * i);
    carved
      .upright(outline, NATIVITY.low[i + 1] + 0.08, NATIVITY.low[i])
      .upright(offsetOutline(outline, 0.1), NATIVITY.low[i + 1], NATIVITY.low[i + 1] + 0.08);
    carved.level(outline, NATIVITY.low[i + 1] + 0.08, -1).level(offsetOutline(outline, 0.1), NATIVITY.low[i + 1], -1);
  }
  carved.level(outline2, NATIVITY.low[0], 1);
  railing(iron, offsetOutline(outline2, 0.18).slice(1, -1), NATIVITY.low[0], 1.1, { gap: 1.2, first: 0.05 });
  const { top, under } = NATIVITY.high;
  const corbel = (radius: number) => cylinder(createMesh(), [0, 0], 0, 0.42, radius, high ? 14 : 8);
  const places = mirroredPair(NATIVITY.mid);
  const addCorbels = (
    mesh: Mesh,
    outline: Vec2[],
    gap: number,
    x: number,
    first: number,
    material: Look = MATERIALS.dressed
  ) =>
    model.many(
      material,
      mesh,
      places.flatMap((matrix) =>
        spotsAlong(outline, gap, first).map((spot) =>
          matrix.clone().multiply(placed(spot.at[0], x, spot.at[1], spot.turn))
        )
      )
    );
  prism(carved, outline3, under, top);
  carved
    .upright(offsetOutline(outline3, 0.42), under - 0.42, under)
    .level(offsetOutline(outline3, 0.42), under - 0.42, -1);
  carved
    .upright(offsetOutline(outline3, 0.75), under - 0.84, under - 0.42)
    .level(offsetOutline(outline3, 0.75), under - 0.84, -1);
  addCorbels(corbel(0.44), offsetOutline(outline3, 0.4).slice(1, -1), 0.82, under - 0.42, 0.6);
  addCorbels(corbel(0.32), offsetOutline(outline3, 0.78).slice(1, -1), 0.82, under - 0.84, 0.95);
  const mesh = createMesh().box(-0.34, 0.5, 0.12, 2.45, -0.15, 0.15, 0, ['top', '+x', 'bottom']);
  cylinder(mesh, [-0.12, 0], 0, 0.3, 0.26, high ? 10 : 6, true);
  const outline4: Vec2[] = [
    [NATIVITY.wall, 5.05],
    [front + 0.2, 6.85],
    [front - 0.15, 7.2],
    [front - 0.15, 8.05],
    [front + 0.2, 8.4],
    [30.4, 9.6]
  ];
  addCorbels(mesh, outline4, 0.8, 9.93, 0.75, MATERIALS.ashlar);
};

const buildInnerGallery = ({ wall, cut, half, carved }: Meshes, high: boolean) => {
  const low = NATIVITY.gallery;
  const outline = splineThrough(NATIVITY_CURVES.gallery, high ? 28 : 12);
  const outline2: Vec2[] = [[30.9, 0], ...outline];
  const closedBack = (outline: Vec2[]): Vec2[] => [...outline, [31.6, 10.3], [31.6, 0]];
  carved.upright(outline2, low - 0.35, low).level(closedBack(outline2), low, 1);
  const spot: Vec2 = [31.6, 2.95];
  const points: Vec3[] = [
    [0.1, 0.95, 0.35],
    [0.3, 1.55, 0.95],
    [0.55, 2.25, 1.55]
  ];
  carved.level(closedBack(outline2), low - 0.35, -1);
  points.forEach(([distance, underLow, underHigh], index) => {
    const outline2: Vec2[] = index
      ? offsetOutline([spot, ...outline.slice(1)], distance)
      : [[31.2, 0], [31.2, 3.35], ...offsetOutline(outline, distance).slice(2)];
    (index ? carved : half).upright(outline2, low - underLow, low - underHigh);
    carved.level(
      index ? [...outline2, [31.6, 10.3], [31.6, outline2[0][1]]] : closedBack(outline2),
      low - underLow,
      -1
    );
  });
  const spots = spotsAlong(outline, 1, 0.4);
  const mesh = createMesh().box(0, 0.2, -1.05, -0.35, -0.13, 0.13, 0, ['top', '+x']);
  const mesh2 = createMesh()
    .box(0.02, 0.36, -1.1, -0.75, -0.12, 0.12, 0, ['top', '+x'])
    .box(0.2, 0.6, -1.65, -1.28, -0.12, 0.12, 0, ['top', '+x'])
    .box(0.42, 0.72, -3.72, -2, -0.11, 0.11, 0, ['top', '+x'])
    .box(0.52, 0.86, -4.12, -3.72, -0.085, 0.085, 0, ['top', '+x']);
  standAlong(carved, mesh, spots, low);
  standAlong(carved, mesh2, spots.slice(1, 8), low);
  for (const z2 of [0.32, 2.08]) {
    carved.box(31, 31.2, low - 0.95, low - 0.35, z2 - 0.1, z2 + 0.1, 0, ['+x', 'top']);
  }
  const matrix = facingWest(31);
  const sides = high ? 14 : 8;
  const archMiddles: Vec4 = [-2.8, -1.1, 1.1, 2.8];
  const outlines = archMiddles.map((middle) => archedOpening(middle, low + 0.02, 22.85, 23.42, 0.53, high ? 7 : 3));
  cut.board(rectangle(-3.75, 3.75, low, 24.1), outlines, 0.35, matrix, { edge: false });
  facet(cut, UP, [31, 24.1, -3.75, 31, 24.1, 3.75, 32, 24.1, 3.75, 32, 24.1, -3.75]);
  for (const z2 of archMiddles) {
    const steps = high ? 8 : 4;
    const outline = Array.from(
      { length: steps + 1 },
      (_, index): Vec2 => [31.35 + sin((PI * index) / steps) * 0.95, z2 - cos((PI * index) / steps) * 0.62]
    );
    wall.upright(outline, low, 24.35).level(outline, 24.35, -1);
    moldingAlong(
      cut,
      archedOpening(z2, 22.6, 22.85, 23.42, 0.55, high ? 6 : 3),
      pairs([0, 0, 0, 0.07, 0.12, 0.07, 0.12, 0]),
      matrix
    );
  }
  for (const [z2, radius, low2, top] of [
    [1.95, 0.36, 22.75, 23.45],
    [0.38, 0.3, 22.95, 23.6]
  ]) {
    cylinder(carved, [30.98, z2], low2, top, radius, sides, true);
    carved.box(30.84, 31.02, low, low2, z2 - 0.13, z2 + 0.13, 0, ['+x', 'top', 'bottom']);
  }
  const mesh3 = createMesh().box(0.12, 0.34, 0, 1.76, -0.11, 0.11, 0, ['top', 'bottom']);
  cylinder(mesh3, [0.24, 0], 1.75, 2.5, 0.35, sides, true).box(0.24, 1.9, 1.75, 2.5, -0.35, 0.35, 0, ['-x', '+x']);
  standAlong(carved, mesh3, spots.slice(0, 7), low);
};

const buildTowerWalls = (model: Model, { half, carved }: Meshes, high: boolean) => {
  const { near, far, top } = NATIVITY_TOWER;
  const gallery = NATIVITY.gallery;
  const matrix = between(near, far);
  const distance = hypot(far[0] - near[0], far[1] - near[1]);
  const upper = NATIVITY.upper;
  facet(half, [0, 0, -1], [near[0], gallery, near[1], near[0], 35.4, near[1], upper, 35.4, 4.2, upper, gallery, 4.2]);
  half.board(pairs([0, gallery, distance, gallery, distance, top, 0, 35.4]), [], 0, matrix);
  half.upright([far, [28.95, 6.62], [31.1, 7.3], [31.6, 7.4], [31.6, 10.35]], gallery, 45.4);
  half.upright(pairs([29.43, 7.8, 31.6, 7.8]), 38.5, 45.4);
  for (const [z, half] of pairs([8, 0.2, 7.47, 0.23])) {
    const mesh = createMesh()
      .box(-half, half, 24, 25.5, -half, half)
      .box(-half + 0.07, half, gallery, 24, -half + 0.07, half, 0, ['top', 'bottom']);
    carved.join(mesh, placed(28.7 + half * 1.42, 0, z, PI / 4));
  }
  carved.join(createMesh().box(-0.42, 0.42, gallery, 24.95, -0.42, 0.42, 0, ['bottom']), placed(30, 0, 7.8, PI / 4));
  carved
    .box(29.3, 30.3, 24.5, 25.9, 13.2, 13.95)
    .box(29.45, 30.3, 23.6, 24.5, 13.2, 13.62, 0, ['top'])
    .box(29.6, 30.3, gallery, 23.6, 13.2, 13.5, 0, ['top', 'bottom']);
  const courses = 10;
  const courseRise = (top - 35.4) / courses;
  for (let i = 0; i < courses; i++) {
    const y = 35.4 + i * courseRise;
    const inset = (1.7 * i) / courses;
    const spot: Vec2 = [near[0] + inset * 0.35, near[1] - inset * 0.75];
    const spot2: Vec2 = [far[0] + 0.9, far[1] - 0.85 - inset * 0.1];
    carved
      .upright([spot, spot2], y, y + courseRise * 0.6)
      .upright(offsetOutline([spot, spot2], 0.09), y + courseRise * 0.6, y + courseRise);
    carved.level([spot, spot2, [spot2[0] + 1, spot2[1] + 1], [upper, 4.2]], y, -1);
    const [x, z3] = spot;
    facet(carved, [0, 0, -1], [x, y, z3, x, y + courseRise, z3, upper, y + courseRise, z3 + 0.2, upper, y, z3 + 0.2]);
  }
  const mesh = createMesh();
  const addBlock = (
    left: number,
    right: number,
    low: number,
    high2: number,
    out: number,
    skip: ('bottom' | 'top')[] = []
  ) => mesh.box(left, right, low, high2, 0, out, 0, ['-z', ...skip]);
  addBlock(0.62, 2.72, 30.42, 30.82, 0.62);
  addBlock(0.7, 2.64, 30.05, 30.42, 0.5, ['top']);
  for (const x2 of [0.62, 1.55, 2.44]) {
    addBlock(x2, x2 + 0.28, 30.82, x2 > 2 ? 34.3 : 33.9, 0.5, ['bottom']);
  }
  const teeth = high ? 6 : 3;
  for (let i = 0; i < teeth; i++) {
    const y = 34.2 + i * 0.08;
    addBlock(0.5 + (i * 2.3) / teeth, 0.5 + ((i + 0.55) * 2.3) / teeth, y, y + 0.5, 0.55);
  }
  const mesh2 = createMesh().box(-0.17, 0.17, 0, 0.4, -0.17, 0.17, PI / 4, ['-x', '-z', 'top']);
  [5, 6, 7, 8, 7, 8, 5, 4, 5, 2].forEach((count, index) => {
    for (let row = index % 2 ? 1 : 0; row <= count; row += 2) {
      mesh.join(
        mesh2,
        placed(
          0.72 + index * 0.215,
          29.68 - row * 0.27,
          max(0.02, 0.36 - row * 0.035 + 0.05 * sin(index * 5 + row * 3))
        )
      );
    }
  });
  carved.join(mesh, matrix);
  const dressedMesh = createMesh();
  const outline = pairs([0, 0.1, 0.11, 0, 0.16, -0.3, 0.09, -0.62, 0, -0.86]);
  for (const side of [1, -1]) {
    outline.slice(1).forEach(([x3, y], index) => {
      const [x2, y2] = outline[index];
      const bulge = (y3: number) => 0.13 + 0.12 * sin(((0.1 - y3) / 0.96) * PI);
      const points: Vec3[] = [
        [bulge(y2), y2, 0],
        [bulge(y), y, 0],
        [bulge(y) - 0.07, y, x3 * side],
        [bulge(y2) - 0.07, y2, x2 * side]
      ];
      dressedMesh.flat(index < 3 ? points : points.slice(0, 3).concat(points.slice(3)), [1, 0.2, side]);
    });
  }
  const rowsHigh = high ? 25 : 13;
  model.many(
    MATERIALS.dressed,
    dressedMesh,
    mirroredPair(NATIVITY.mid).flatMap((matrix) =>
      Array.from({ length: rowsHigh * 3 }, (_, index) => {
        const row = (index / 3) | 0;
        const column = (index % 3) - 1;
        return matrix
          .clone()
          .multiply(
            placed(
              far[0] + 0.06,
              22.3 + ((row + (column ? 0.5 : 0)) * 9.2) / rowsHigh,
              far[1] - (row / rowsHigh) * 0.25,
              PI - 0.5 + column * 1.25,
              [1.15, high ? 1 : 1.6, 1.15]
            )
          );
      })
    )
  );
};

const buildUpperArch = ({ cut, wall, half }: Meshes, high: boolean) => {
  const steps = high ? 7 : 4;
  const outline = pairs([5.2, 38.76, 4.9, 39.6, 4.15, 40.5, 3.05, 41.5, 1.9, 42.4, 0.9, 42.85, 0, 43.05]);
  const sections = Array.from({ length: steps + 1 }, (_, index): { x: number; l: Vec2[] } => {
    const share = index / steps;
    const outline2 = outline.map(
      ([x2, y]): Vec2 => [x2 * lerp(0.52, 1, share), lerp(38.75, 38.76, share) + (y - 38.76) * lerp(0.4, 1, share)]
    );
    return { x: lerp(31.9, 29.43, share), l: [...outline2, ...mirrored(outline2.slice(0, -1).reverse())] };
  });
  const columns = sections[0].l.length - 1;
  sections.slice(0, -1).forEach(({ x, l }, index) => {
    const next = sections[index + 1];
    const cornerAt = (outline: Vec2[], along: number): Vec2 => outline[Math.round(along * columns)];
    cut.sheet(columns, 1, (along, share) => [lerp(x, next.x, share), cornerAt(l, along)[1], cornerAt(l, along)[0]], {
      flip: true
    });
    const ledgeAt = (along: number, out: number): Vec3 => {
      const spot = cornerAt(out < 0.5 ? l : next.l, along);
      return [next.x, spot[1], spot[0]];
    };
    cut.sheet(columns, 1, ledgeAt, { flip: true });
  });
  const lastSection = sections[steps];
  wall.board(
    [[7.8, 38.5], [7.8, 45.6], [-7.8, 45.6], [-7.8, 38.5], ...lastSection.l.slice().reverse()],
    [],
    0,
    facingWest(lastSection.x)
  );
  cut.sheet(
    columns,
    1,
    (along, share) => {
      const spot = sections[0].l[Math.round(along * columns)];
      return [lerp(NATIVITY.upper + 0.05, sections[0].x, share), spot[1], spot[0]];
    },
    { flip: true }
  );
  const outline2 = sections.flatMap(({ x, l }, index): Vec2[] =>
    index
      ? [
          [x, sections[index - 1].l[0][0]],
          [x, l[0][0]]
        ]
      : [[NATIVITY.upper + 0.05, l[0][0]]]
  );
  half.level([...outline2, [lastSection.x, 7.8], [NATIVITY.upper + 0.05, 7.8]], 38.755, -1);
};

const buildLiftBay = (meshes: Meshes, high: boolean) => {
  const { half, carved, dark } = meshes;
  const { x, from } = NATIVITY.bay;
  const steps = high ? 5 : 3;
  const sides = high ? 12 : 6;
  const steps2 = high ? 8 : 5;
  const outlines = [
    [11.5, 0.54, 12.85],
    [12.55, 0.72, 13.2],
    [13.62, 0.6, 12.95]
  ].map(([x, width, top]) => archOutline(x, 9.95, top, width, steps2));
  const outlines2: Vec2[][] = [
    archedOpening(11.1, 15.2, 18.3, 19.15, 0.55, steps),
    archedOpening(12.9, 15.2, 18.4, 19.25, 0.63, steps)
  ];
  half.upright(
    [
      [x - 0.7, from],
      [x, 10.3]
    ],
    0,
    NATIVITY.gallery
  );
  half.board(
    rectangle(10.3, 15.1, 0, 21.2),
    [...liftDoorOpenings(high), ...outlines, ...outlines2],
    0.4,
    facingWest(x),
    { edge: false }
  );
  facet(half, [-1, 0, 0], [x + 0.4, 9.7, 11, x + 0.4, 9.7, 14.1, x + 0.4, 13.4, 14.1, x + 0.4, 13.4, 11]);
  facet(dark, [-1, 0, 0], [x + 0.41, 15, 10.4, x + 0.41, 15, 13.9, x + 0.41, 19.5, 13.9, x + 0.41, 19.5, 10.4]);
  buildLiftDoor(meshes, x, high);
  for (const z of [11.85, 12.5, 13.15]) {
    carved.rod([x + 0.12, 7.1, z], [x + 0.12, 9.1, z], 0.07, 0.07, steps2);
  }
  for (const z2 of [11.2, 12, 13.1, 13.95]) {
    cylinder(carved, [x + 0.02, z2], 9.27, 9.75, 0.24, sides, true);
  }
  const outline = pairs([x, 10.75, 30.1, 10.75, 29.9, 11, 29.9, 13, 30.1, 13.25, x, 13.4]);
  prism(carved, outline, 6.85, 7.05);
  prism(half, offsetOutline(outline, 0.08), 5.85, 6.85, false);
  prism(carved, offsetOutline(outline, 0.45), 5.55, 5.85, false);
  for (const z2 of [11.1, 13]) {
    carved.box(x - 0.6, x, 4.85, 5.55, z2 - 0.3, z2 + 0.3, 0, ['+x', 'top']);
  }
  half.box(x - 0.18, x, 13.9, 15.05, 10.75, 14, 0, ['+x', 'top']);
  carved.box(x - 0.3, x, 15.05, 15.22, 10.7, 14.1, 0, ['+x']);
  const outline2 = pairs([10.3, 25.7, 10.3, 23.9]);
  for (const [from2, to] of pairs([10.3, 11.4, 11.4, 12.55, 12.55, 13.75, 13.75, 15])) {
    const outline = pointedArch((from2 + to) / 2, 24.15, 24.9, (to - from2) / 2 - 0.12, steps).reverse();
    outline2.push(...outline, [to, 23.8]);
  }
  carved.board([...outline2, [15, 25.7]], [], 0.3, facingWest(30.95));
  carved.level(pairs([30.95, 10.3, 30.95, 15, 31.6, 15, 31.6, 10.3]), 25.7, 1);
  for (const z of [11.4, 12.55, 13.75]) {
    carved.rod([31.1, NATIVITY.gallery, z], [31.1, 23.85, z], 0.09, 0.09, steps2);
    carved.rod([31.12, 25.7, z + 0.2], [31.12, 28.6, z + 0.2], 0.12, 0.12, steps2);
  }
  const outline3 = archedOpening(12.4, 25.6, 27.2, 28.2, 0.5, steps);
  half.board(rectangle(10.3, 15.1, NATIVITY.gallery, 34.5), [outline3], 0.4, facingWest(31.5), { edge: false });
  facet(dark, [-1, 0, 0], [31.9, 25.5, 11.8, 31.9, 25.5, 13, 31.9, 28.3, 13, 31.9, 28.3, 11.8]);
};

const STAIR_TOWER = {
  mid: 0.35,
  at: [29.49, 13.89],
  turn: -0.59,
  wall: 0.545,
  front: 0.33,
  ledges: [8.45, 10.98, 13.66, 16.24, 18.6, 20.41],
  under: [9.75, 12.24, 14.93, 17.46, 20.05],
  wide: { ledge: 1.09, drum: 0.89, ring: 0.99 },
  gallery: pairs([31.3, 10.25, 30.45, 10.45, 30.75, 12.2, 30.3, 12.9, 28.75, 14.5, 22.35, 14.5]),
  top: 21.95
};

const buildStairTower = (model: Model, high: boolean) => {
  const shared = { half: createMesh(), carved: createMesh(), dark: createMesh() };
  const { half, carved, dark } = shared;
  const { ledge, drum, ring } = STAIR_TOWER.wide;
  const steps = high ? 20 : 9;
  const wall = STAIR_TOWER.wall;
  const arcAt = (radius: number): Vec2[] => {
    const reach = Math.acos(-wall / radius);
    return Array.from({ length: steps + 1 }, (_, index): Vec2 => {
      const angle = lerp(-reach, reach, index / steps);
      return [-cos(angle) * radius, sin(angle) * radius];
    });
  };
  const blockAt = (front: number, half2: number): Vec2[] =>
    pairs([wall, -half2, -front, -half2, -front, half2, wall, half2]);
  carved.lathe(0, 0, 0, pairs([0, 6.27, 0.13, 6.27, 0.6, 6.88]), steps + 4);
  carved.lathe(0, 0, 0, pairs([0.6, 6.88, 0.67, 6.92, drum, 7.17]), steps + 4);
  STAIR_TOWER.ledges.forEach((high, index) => {
    const low = index ? STAIR_TOWER.under[index - 1] : 7.17;
    const round = index < 3;
    const high2 = high - (index ? 0.33 : 0.28);
    prism(carved, round ? arcAt(ledge) : blockAt(STAIR_TOWER.front + 0.06, 1.14), high2, high, false);
    if (index === 5) return;
    const outline = round ? arcAt(drum) : blockAt(STAIR_TOWER.front - 0.03, 1.035);
    if (index && round) {
      prism(carved, arcAt(ring), low, low + 0.32, false);
    }
    half.upright(outline, index && round ? low + 0.32 : low, high2);
    if (!round) {
      half.level(outline, low, -1);
    }
  });
  const [, , ledge3, ledge4, ledge5] = STAIR_TOWER.ledges;
  for (const [y, y2] of pairs([
    STAIR_TOWER.ledges[0],
    STAIR_TOWER.under[0],
    STAIR_TOWER.ledges[1],
    STAIR_TOWER.under[1]
  ])) {
    carved.rod([-0.8, y, -0.24], [-0.8, y2, -0.24], 0.075, 0.075, high ? 8 : 4);
  }
  for (const side of [1, -1]) {
    const sideBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, half: Mesh = carved) =>
      half.box(x0, x1, y0, y1, min(z0 * side, z1 * side), max(z0 * side, z1 * side), 0, ['+x', 'top', 'bottom']);
    for (const y2 of [STAIR_TOWER.under[2], STAIR_TOWER.under[3]]) {
      for (const [radius, x, drop] of [
        [0.17, -0.1, 0.17],
        [0.13, -0.02, 0.44]
      ]) {
        carved.rod([x, y2 - drop, side * 0.64], [x, y2 - drop, side * 1.02], radius, radius, high ? 10 : 5, true);
      }
    }
    sideBox(0.08, wall, ledge3, STAIR_TOWER.under[2], 0.72, 0.98, half);
    sideBox(0.05, wall, ledge4, STAIR_TOWER.under[3], 0.64, 1, half);
    sideBox(-0.24, wall, ledge5, STAIR_TOWER.under[4], 0.72, 1.03, half);
    carved.box(
      -0.2,
      0.2,
      STAIR_TOWER.under[4] - 0.3,
      STAIR_TOWER.under[4],
      min(side * 0.5, side * 0.72),
      max(side * 0.5, side * 0.72),
      0,
      ['top', side > 0 ? '+z' : '-z']
    );
  }
  const matrix = placed(STAIR_TOWER.at[0], 0, STAIR_TOWER.at[1], STAIR_TOWER.turn);
  const placed2 = { half: createMesh(), carved: createMesh(), dark };
  placed2.half.join(half, matrix);
  placed2.carved.join(carved, matrix);
  const spot: Vec2 = [30.66, 13.12];
  const spot2: Vec2 = [29, 15.6];
  const x = hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
  const doorAt = 1.4;
  const outlines = STAIR_TOWER.ledges.slice(0, 5).map((ledge2): Vec2[] => {
    const low = ledge2 + 0.02;
    const high2 = ledge2 + 1.17;
    return pairs([
      doorAt - 0.25,
      low,
      doorAt + 0.25,
      low,
      doorAt + 0.25,
      high2 - 0.2,
      doorAt + 0.16,
      high2 - 0.2,
      doorAt + 0.16,
      high2,
      doorAt - 0.16,
      high2,
      doorAt - 0.16,
      high2 - 0.2,
      doorAt - 0.25,
      high2 - 0.2
    ]);
  });
  placed2.half.board(rectangle(0, x, 0, 21.2), outlines, 0.25, between(spot, spot2), { edge: false });
  placed2.half.upright([[31.3, 13.62], spot], 0, 21.2);
  dark.board(rectangle(doorAt - 0.3, doorAt + 0.3, 8.4, 19.9), [], 0, between(spot, spot2, 0.26));
  const gallery = STAIR_TOWER.gallery;
  const galleryFoot = 21.1;
  const outline = gallery.slice(0, 4);
  const outline2 = offsetOutline(gallery, -0.08);
  placed2.carved
    .upright(outline2, STAIR_TOWER.top - 0.3, STAIR_TOWER.top)
    .level([...outline2, ...[...gallery].reverse()], STAIR_TOWER.top - 0.3, -1);
  placed2.half
    .upright(outline, galleryFoot, STAIR_TOWER.top - 0.3)
    .upright(gallery.slice(3, 5), STAIR_TOWER.ledges[5], STAIR_TOWER.top - 0.3);
  placed2.half.level([...outline, [31.3, 12.9]], galleryFoot, -1);
  placed2.half.level([...gallery.slice(3, 5), [29.74, 14.5], spot, [31.3, 12.9]], STAIR_TOWER.ledges[5], -1);
  const springing = 16.2;
  placed2.half.board(
    [
      [22.36, springing],
      ...pointedArch(26.35, springing, 20.6, 2.95, high ? 10 : 5).reverse(),
      [29.74, springing],
      [29.74, STAIR_TOWER.top - 0.3],
      [22.36, STAIR_TOWER.top - 0.3]
    ],
    [],
    0.5,
    basis([0, 0, 14.5], [1, 0, 0], UP, [0, 0, -1])
  );
  for (let i = 0; i < 3; i++) {
    const mesh = createMesh().box(0.05 + i * 0.2, 0.95, -0.42, 0, -0.17, 0.17, 0, i ? ['+x'] : ['+x', 'top']);
    standAlong(placed2.carved, mesh, spotsAlong(outline.slice(1), 0.62, i % 2 ? 0.5 : 0.2), galleryFoot - i * 0.42);
  }
  for (const matrix of mirroredPair(STAIR_TOWER.mid)) {
    model.add(MATERIALS.ashlar, placed2.half, matrix);
    model.add(MATERIALS.dressed, placed2.carved, matrix);
    model.add(MATERIALS.dark, placed2.dark, matrix);
  }
};
