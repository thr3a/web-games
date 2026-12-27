// 扉の脇の小さな出入口。
import { DOWN, lerp, scale3, smoothstep, UP } from '../math';
import { createMesh, type Mesh } from '../mesh';
import {
  archedOpening,
  between,
  facet,
  facingWest,
  mirroredPair,
  offsetOutline,
  pairs,
  rectangle,
  ribbedHood,
  stainedPanel
} from '../outline';
import { colorOf, heightColors, mixColors, paintedSheet } from '../paintedSheet';
import type { Meshes } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { quarterRound } from './nativityDoors';

const { min } = Math;

const paintRoom = (
  out: Mesh,
  high: boolean,
  way: number,
  {
    x: [x1, x],
    z: [x2, x3],
    y,
    back,
    near,
    far,
    floor,
    top
  }: {
    x: Vec2;
    z: Vec2;
    y: number;
    // 高さごとの壁の色。far は横の位置でも変わる
    back: (y: number) => Vec3;
    near: (y: number) => Vec3;
    far: (y: number, across: number) => Vec3;
    floor: Vec3[];
    top: Vec3;
  }
) => {
  const spot: Vec2 = high ? [8, 20] : [3, 8];
  const shadeEdges = (point: Vec3, across: number): Vec3 =>
    scale3(point, 1 - 0.22 * (1 - smoothstep(0, 0.22, min(across, 1 - across))));
  paintedSheet(
    out,
    spot,
    (share, up) => [x, up * y, way * lerp(x2, x3, share)],
    [-1, 0, 0],
    (across, _, [, y2]) => shadeEdges(back(y2), across),
    2,
    [x3 - x2, 1]
  );
  for (const [z, colorAt, facing] of [
    [x2, near, 1],
    [x3, far, -1]
  ] satisfies Literal) {
    paintedSheet(
      out,
      spot,
      (share, y2) => [lerp(x1, x, share), y2 * y, way * z],
      [0, 0, way * facing],
      (across, _, [, y3]) => shadeEdges(colorAt(y3, across), min(1, 0.3 + across)),
      2,
      [x - x1, 1]
    );
  }
  paintedSheet(
    out,
    high ? [6, 6] : [2, 2],
    (share, share2) => [lerp(x1, x, share), 0.004, way * lerp(x2, x3, share2)],
    UP,
    (across, along) => shadeEdges(mixColors(floor[0], floor[1], across), along),
    5,
    [x - x1, x3 - x2]
  );
  paintedSheet(
    out,
    [1, 1],
    (share, share2) => [lerp(x1, x, share), y, way * lerp(x2, x3, share2)],
    DOWN,
    () => top
  );
};

const SIDE_DOOR = { z: [10.15, 12.57], tip: 11.47, mid: 11.36, deep: 0.58 };

const SIDE_DOOR_OUTLINE = pairs([
  SIDE_DOOR.z[0],
  0.012,
  SIDE_DOOR.z[1],
  0.012,
  SIDE_DOOR.z[1],
  5.62,
  SIDE_DOOR.tip,
  6.27,
  SIDE_DOOR.z[0],
  5.85
]);

export const buildSideDoor = (
  { half, timber, clear, steel, out }: Meshes,
  wallX: number,
  spot: Vec2,
  low: number,
  high: boolean
) => {
  const [left, right] = SIDE_DOOR.z;
  const doorX = wallX + SIDE_DOOR.deep;
  const headAt = (z: number) => lerp(5.82, 5.65, (z - left) / (right - left));
  half.board(rectangle(...spot, 0, low), [SIDE_DOOR_OUTLINE], 0, facingWest(wallX));
  facet(half, [0, 0, 1], [wallX, 0, left, doorX + 0.04, 0, left, doorX + 0.04, headAt(left), left, wallX, 5.85, left]);
  facet(
    half,
    [0, 0, -1],
    [wallX, 0, right, doorX + 0.04, 0, right, doorX + 0.04, headAt(right), right, wallX, 5.62, right]
  );
  const steps = high ? 3 : 1;
  for (const [[z0, y], [z1, y1]] of [
    [SIDE_DOOR_OUTLINE[4], SIDE_DOOR_OUTLINE[3]],
    [SIDE_DOOR_OUTLINE[3], SIDE_DOOR_OUTLINE[2]]
  ]) {
    for (let i = 0; i < steps; i++) {
      const from = lerp(z0, z1, i / steps);
      const to = lerp(z0, z1, (i + 1) / steps);
      facet(
        half,
        [-0.3, -1, 0],
        [
          wallX,
          lerp(y, y1, i / steps),
          from,
          wallX,
          lerp(y, y1, (i + 1) / steps),
          to,
          doorX + 0.04,
          headAt(to),
          to,
          doorX + 0.04,
          headAt(from),
          from
        ]
      );
    }
  }
  const pieces: [Vec2[], string][] = [];
  const mesh = createMesh();
  const mesh2 = createMesh();
  for (const [left3, right3] of pairs([left + 0.08, SIDE_DOOR.mid - 0.065, SIDE_DOOR.mid + 0.065, right - 0.08])) {
    pieces.push([pairs([left3, 3, right3, 3, right3, headAt(right3) - 0.07, left3, headAt(left3) - 0.07]), '#fff']);
  }
  for (const [left, right3] of pairs([10.35, 10.74, 10.81, 11.2, 11.52, 11.91, 11.98, 12.37])) {
    for (const [low, high] of pairs([0.5, 1.15, 1.25, 1.92, 2.01, 2.66])) {
      pieces.push([rectangle(left, right3, low, high), '#fff']);
    }
  }
  mesh.board(
    pairs([left, 0.012, right, 0.012, right, headAt(right), left, headAt(left)]),
    pieces.map(([outline]) => outline),
    0.07,
    facingWest(doorX),
    { edge: false }
  );
  for (const [left3, right3, low2, high2, proud] of [
    [left, right, 2.74, 2.96, 0.03],
    [left, left + 0.09, 0.012, 5.7, 0.02],
    [right - 0.09, right, 0.012, 5.6, 0.02],
    [SIDE_DOOR.mid - 0.055, SIDE_DOOR.mid - 0.006, 0.02, 2.74, 0.018],
    [SIDE_DOOR.mid + 0.006, SIDE_DOOR.mid + 0.055, 0.02, 2.74, 0.018]
  ]) {
    mesh.box(doorX - proud, doorX, low2, high2, left3, right3, 0, ['+x']);
  }
  for (const matrix of mirroredPair(0)) {
    timber.join(mesh, matrix);
  }
  stainedPanel(mesh2, facingWest(doorX), pieces, 0.045);
  clear.join(mesh2);
  for (const shift of [-0.11, 0.11]) {
    steel.ball([doorX - 0.045, 1.2, SIDE_DOOR.mid + shift], 0.022, 0.022, 0.022, 6);
  }
  const sideColor = heightColors(
    [5.9, '#3c3b27'],
    [5.2, '#565b47'],
    [4.4, '#687868'],
    [3.7, '#6a7f7b'],
    [2.6, '#65726b'],
    [1.6, '#626d65'],
    [0.6, '#4c534a'],
    [0, '#41443c']
  );
  for (const [way, back] of [
    [
      1,
      heightColors(
        [6.2, '#4b5557'],
        [5, '#7189a0'],
        [3.9, '#7f99b4'],
        [3, '#738ca4'],
        [2, '#62788e'],
        [1, '#506478'],
        [0, '#384452']
      )
    ],
    [
      -1,
      heightColors(
        [6.2, '#4d5136'],
        [5.2, '#7f8759'],
        [4, '#959d69'],
        [3, '#8a9264'],
        [2.3, '#787d55'],
        [1.4, '#626748'],
        [0, '#3b3a28']
      )
    ]
  ] satisfies Literal) {
    const wallColor = (y3: number): Vec3 => scale3(mixColors(sideColor(y3), back(y3), way > 0 ? 0 : 0.4), 1.35);
    paintRoom(out, high, way, {
      x: [doorX + 0.03, 36],
      z: [9.5, 15.1],
      y: 6.9,
      back,
      near: wallColor,
      far: wallColor,
      floor: [colorOf('#3b3a37'), colorOf('#5d5f5b')],
      top: colorOf('#34352b')
    });
    const [from, to] = way > 0 ? [14.98, 15.1] : [-15.1, -14.98];
    out.color('#3d433e').box(33.92, 34.2, 0, 6.9, from, to);
  }
};

export const ticketDoorOpenings = (z: number): Vec2[][] => [
  archedOpening(z, 3.05, 5, 5.3, 0.38, 1),
  rectangle(z - 0.38, z + 0.38, 0.012, 2.05)
];

export const buildTicketDoor = ({ iron, clear, steel, out }: Meshes, wallX: number, z: number, high: boolean) => {
  const leafX = wallX + 0.06;
  const [steps, sides] = high ? [8, 4] : [4, 3];
  const half = 0.33;
  paintedSheet(
    out,
    [1, 5],
    (share, up) => [leafX + 0.06, 0.1 + up * 1.95, z + lerp(-half - 0.03, half + 0.03, share)],
    [-1, 0, 0],
    (_, up) => mixColors(colorOf('#191b20'), colorOf('#0b0c0f'), up)
  );
  out
    .color('#1c1e24')
    .board(
      rectangle(z - 0.38, z + 0.38, 0.012, 2.05),
      [rectangle(z - half, z + half, 0.16, 2)],
      0.04,
      facingWest(leafX),
      { edge: false }
    );
  stainedPanel(clear, facingWest(leafX), [[rectangle(z - half, z + half, 0.16, 2), '#fff']], 0.035);
  const addScroll = (fromZ: number, fromY: number, toZ: number, toY: number, bulgeZ: number, bulgeY: number) =>
    out.tube(
      Array.from({ length: steps + 1 }, (_, index): Vec3 => {
        const share = index / steps;
        const swell = 4 * share * (1 - share);
        return [leafX + 0.012, lerp(fromY, toY, share) + bulgeY * swell, z + lerp(fromZ, toZ, share) + bulgeZ * swell];
      }),
      0.0115,
      sides
    );
  out.color('#303239');
  out.rod([leafX + 0.012, 0.16, z], [leafX + 0.012, 2, z], 0.013, 0.013, sides);
  for (const y of [1.77, 1.075, 0.38]) {
    out.rod([leafX + 0.012, y, z - half], [leafX + 0.012, y, z + half], 0.013, 0.013, sides);
    for (const side of [1, -1]) {
      addScroll(side * half, y - 0.25, side * half, y + 0.25, -side * 0.12, 0);
    }
  }
  for (const y2 of [1.425, 0.73]) {
    for (const side of [1, -1]) {
      addScroll(-half, y2, half, y2, 0, side * 0.1);
    }
  }
  addScroll(-half, 2, half, 2, 0, -0.07);
  steel.box(leafX - 0.02, leafX, 0.98, 1.08, z - 0.365, z - 0.335, 0, ['+x']);
  for (const y2 of [0.2, 1.86]) {
    iron.box(wallX - 0.035, leafX, y2, y2 + 0.12, z + 0.36, z + 0.41, 0, ['+x']);
  }
  const gateX = wallX + 0.13;
  const outline = archedOpening(z, 3.1, 4.97, 5.22, 0.33, 1);
  iron.board(archedOpening(z, 3.05, 5, 5.3, 0.38, 1), [outline], 0.04, facingWest(gateX), { edge: false });
  stainedPanel(clear, facingWest(gateX), [[outline, '#fff']], 0.03);
  iron.box(gateX - 0.005, gateX + 0.03, 3.86, 3.9, z - half, z + half, 0, ['+x']);
  iron.box(gateX - 0.005, gateX + 0.03, 3.1, 3.86, z - 0.02, z + 0.02, 0, ['+x']);
};

const LIFT_DOOR = { z: [11.15, 13.35], view: [11.2, 13.8, 7.1, 9.3] } satisfies Literal;

export const liftDoorOpenings = (high: boolean): Vec2[][] => {
  const steps = high ? 5 : 2;
  const [left, right] = LIFT_DOOR.z;
  return [
    [
      [right, 0.012],
      ...quarterRound([right, 3.98], [right, 4.22], [right - 0.24, 4.22], steps),
      [12.95, 4.22],
      ...quarterRound([12.95, 4.5], [12.95, 4.79], [12.66, 4.79], steps),
      [11.89, 4.79],
      [11.89, 4.29],
      ...quarterRound([11.68, 4.29], [11.47, 4.29], [11.47, 4.1], steps),
      ...quarterRound([11.38, 4.1], [left, 4.1], [left, 3.87], steps),
      [left, 0.012]
    ],
    rectangle(...LIFT_DOOR.view)
  ];
};

export const buildLiftDoor = ({ leaf, pane, iron, out }: Meshes, x: number, high: boolean) => {
  const [left, right] = LIFT_DOOR.z;
  const leafX = x + 0.2;
  const addBar = (from: number, to: number, low: number, high2: number) =>
    leaf.box(leafX - 0.03, leafX + 0.05, low, high2, from, to);
  addBar(left, right, 3.52, 3.6);
  addBar(left, right, 2.71, 2.8);
  addBar(12.2, 12.31, 2.8, 3.52);
  addBar(right - 0.12, right, 0.012, 4);
  addBar(left, left + 0.12, 0.012, 3.9);
  const [outline, outline2] = liftDoorOpenings(high);
  stainedPanel(pane, facingWest(leafX), [
    [[[left + 0.1, 3.6], [right - 0.1, 3.6], ...outline.slice(1, -1).filter(([, y]) => y > 3.6)], '#fff'],
    [rectangle(left + 0.1, 12.2, 2.8, 3.52), '#fff'],
    [rectangle(12.31, right - 0.1, 2.8, 3.52), '#fff']
  ]);
  const leafWidth = 1.06;
  const pieces = pairs([0.11, 0.49, 0.57, 0.95]).flatMap(([left, right]) =>
    pairs([0.38, 1.03, 1.11, 1.83, 1.91, 2.58]).map(([low, high]): [Vec2[], string] => [
      rectangle(left, right, low, high),
      '#fff'
    ])
  );
  for (const [hinge, placeAt] of [
    [right - 0.13, (z: number) => between([leafX + 0.05 + leafWidth, z], [leafX + 0.05, z])],
    [left + 0.13, (z: number) => between([leafX + 0.05, z], [leafX + 0.05 + leafWidth, z])]
  ] satisfies Literal) {
    leaf.board(
      rectangle(0, leafWidth, 0.012, 2.69),
      pieces.map(([outline]) => outline),
      0.05,
      placeAt(hinge)
    );
    stainedPanel(pane, placeAt(hinge), pieces, 0.025);
  }
  const grilleX = x + 0.36;
  for (const z of [11.24, 12.17, 12.83, 13.76]) {
    iron.box(grilleX - 0.03, grilleX + 0.03, 7.1, 9.3, z - 0.025, z + 0.025, 0, ['+x']);
  }
  for (const y of [7.13, 8.6, 9.27]) {
    iron.box(grilleX - 0.03, grilleX + 0.03, y - 0.025, y + 0.025, 11.2, 13.8, 0, ['+x']);
  }
  stainedPanel(pane, facingWest(grilleX), [[outline2, '#fff']]);
  const coolColor = heightColors(
    [10.4, '#8c93a6'],
    [6, '#c2c0c4'],
    [4.6, '#d9d0c6'],
    [3.2, '#c4b9b1'],
    [1.6, '#a7a0a4'],
    [0, '#8f8a96']
  );
  const warmColor = heightColors(
    [10.4, '#979eb0'],
    [6, '#dcd6d0'],
    [4.4, '#efe0c8'],
    [2.6, '#ecd0a0'],
    [1, '#dfba80'],
    [0, '#b8966a']
  );
  paintRoom(out, high, 1, {
    x: [x + 0.39, x + 3.6],
    z: [10.7, 14.1],
    y: 10.4,
    back: heightColors(
      [10.4, '#9494a2'],
      [8.6, '#807d8a'],
      [6.6, '#7d7783'],
      [5.7, '#b8a895'],
      [4.4, '#c9b394'],
      [2.8, '#cbae84'],
      [1.2, '#be9a68'],
      [0, '#9e7e58']
    ),
    near: heightColors([10.4, '#8c8893'], [6.4, '#867c7e'], [4.4, '#ac9377'], [1, '#9b7c5a'], [0, '#80684d']),
    far: (y: number, value: number): Vec3 => mixColors(coolColor(y), warmColor(y), smoothstep(0.5, 0.62, value)),
    floor: [scale3(colorOf('#e6e3ec'), 1.1), colorOf('#c9bdb2')],
    top: scale3(colorOf('#f4f8ff'), 1.6)
  });
};

export const DOOR_CANOPY = pairs([30.5, 12.5, 30.12, 12.66, 29.7, 13.2, 29.5, 14, 29.45, 15]);

export const buildDoorCanopy = (mesh: Mesh) => {
  ribbedHood(
    mesh,
    DOOR_CANOPY,
    1,
    pairs([0.05, 2.97, 0, 2.97 - 0.05, 0.02, 2.97 - 0.3, 0.14, 2.97 - 0.5, 0.42, 2.97 - 0.68, 0.9, 2.97 - 0.78])
  );
  mesh.level([...offsetOutline(DOOR_CANOPY, 0.05), [30.6, 15], [30.6, 12.5]], 2.97, 1);
};
