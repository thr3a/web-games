// 生誕のファサードの扉と、その外の景色。

import { DOWN, hash, lerp, scale3, smoothstep, TAU, UP } from '../math';
import { createMesh, type Mesh } from '../mesh';
import { facet, facingWest, mirrored, moldingAlong, pairs, rectangle, stainedPanel } from '../outline';
import { colorOf, mixColors } from '../paintedSheet';
import { TRANSEPT } from '../plan';
import type { Meshes } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { IVY_OUTLINES } from './ivyOutlines';

const { PI, abs, cos, sin, hypot, min, max, floor, sqrt } = Math;

const NATIVITY_DOOR = {
  wall: 31.45,
  door: TRANSEPT.nativity.doors.x,
  z: [0.3, 3],
  step: [0.82, 2.55],
  high: [6.505, 7.015],
  sill: 4.5,
  glass: 35.1,
  sides: [0.2, 3.12],
  ivy: 35.3,
  plate: 35.45,
  street: 78
} satisfies Literal;

export const quarterRound = (spot: Vec2, spot2: Vec2, spot3: Vec2, steps: number): Vec2[] =>
  Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const angle = ((index / steps) * PI) / 2;
    const fromShare = 1 - sin(angle);
    const toShare = 1 - cos(angle);
    return [
      spot2[0] + (spot[0] - spot2[0]) * fromShare + (spot3[0] - spot2[0]) * toShare,
      spot2[1] + (spot[1] - spot2[1]) * fromShare + (spot3[1] - spot2[1]) * toShare
    ];
  });

const steppedHead = (
  [left, right]: Vec2,
  [stepLeft, stepRight]: Vec2,
  [lowTop, highTop]: Vec2,
  foot: number,
  steps: number
): Vec2[] => [
  [right, foot],
  ...quarterRound([right, lowTop - 0.36], [right, lowTop], [right - 0.28, lowTop], steps),
  [stepRight, lowTop],
  ...quarterRound([stepRight, highTop - 0.2], [stepRight, highTop], [stepRight - 0.18, highTop], steps),
  ...quarterRound([stepLeft + 0.18, highTop], [stepLeft, highTop], [stepLeft, highTop - 0.2], steps),
  [stepLeft, lowTop],
  ...quarterRound([left + 0.28, lowTop], [left, lowTop], [left, lowTop - 0.36], steps),
  [left, foot]
];

export const nativityOpenings = (high: boolean): Vec2[][] => {
  const outline = steppedHead(NATIVITY_DOOR.z, NATIVITY_DOOR.step, NATIVITY_DOOR.high, 0.012, high ? 7 : 3);
  return [outline, mirrored(outline)];
};

const toPairs = (outline: number[]): Vec2[] => pairs(outline);

const insideOutline = (outline: Vec2[], x: number, value: number) => {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    if (
      outline[i][1] > value !== outline[j][1] > value &&
      x < ((outline[j][0] - outline[i][0]) * (value - outline[i][1])) / (outline[j][1] - outline[i][1]) + outline[i][0]
    ) {
      inside = !inside;
    }
  }
  return inside;
};

export const buildNativityDoors = (meshes: Meshes, high: boolean) => {
  buildNativityLeaves(meshes);
  buildNativityPorch(meshes);
  const sides: ('left' | 'right')[] = ['left', 'right'];
  for (const side of sides) {
    buildIvy(meshes.out, side, high);
    buildVineBackdrop(meshes.out, side, high);
    buildIvyReveal(meshes.out, side, high);
  }
  buildNativityStreet(meshes.out, high);
};

const buildNativityLeaves = ({ timber, door, cut }: Meshes, _?: undefined) => {
  const [left, right] = NATIVITY_DOOR.z;
  const step = (right - left - 0.2) / 4;
  const panes: [Vec2[], string][] = [];
  for (let i = 0; i < 2; i++) {
    panes.push([
      rectangle(lerp(left, right, i / 2) + 0.09, lerp(left, right, (i + 1) / 2) - 0.09, 2.79, 4.09),
      '#c9d2cf'
    ]);
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      panes.push([
        rectangle(left + 0.15 + i * step, left + 0.05 + (i + 1) * step, 0.5 + j * 0.73, 1.16 + j * 0.73),
        j ? '#aab4b8' : '#8d979c'
      ]);
    }
  }
  for (const side of [1, -1]) {
    const onSide = (outline: Vec2[]): Vec2[] => (side > 0 ? outline : mirrored(outline));
    const pieces = panes.map(([outline, tint]): [Vec2[], string] => [onSide(outline), tint]);
    timber.board(
      onSide(rectangle(left - 0.02, right + 0.02, 0, NATIVITY_DOOR.sill + 0.01)),
      pieces.map(([outline]) => outline),
      0.07,
      facingWest(NATIVITY_DOOR.door),
      { edge: false }
    );
    stainedPanel(door, facingWest(NATIVITY_DOOR.door), pieces, 0.05);
    for (const [from, to, low, high, proud] of [
      [2.6, 3.42, 4.17, NATIVITY_DOOR.sill, 0.05],
      [2.86, 3.3, 3.87, 4.17, 0.03]
    ]) {
      cut.box(
        NATIVITY_DOOR.wall - proud,
        NATIVITY_DOOR.door,
        low,
        high,
        min(side * from, side * to),
        max(side * from, side * to)
      );
    }
  }
  cut.box(NATIVITY_DOOR.wall - 0.05, NATIVITY_DOOR.door, 4.17, NATIVITY_DOOR.sill, -0.72, 0.72);
  cut.box(NATIVITY_DOOR.wall - 0.03, NATIVITY_DOOR.door, 3.87, 4.17, -0.46, 0.46);
  cut.box(NATIVITY_DOOR.wall - 0.16, NATIVITY_DOOR.wall - 0.05, 4.19, NATIVITY_DOOR.sill + 0.03, -0.21, 0.21);
};

const buildNativityPorch = ({ wall, cut, door, iron }: Meshes) => {
  const outerX = NATIVITY_DOOR.wall + 0.58;
  const high = NATIVITY_DOOR.high[1] + 0.005;
  for (const side of [1, -1]) {
    const inner = side * NATIVITY_DOOR.z[0];
    const outer = side * NATIVITY_DOOR.z[1];
    const innerFar = side * NATIVITY_DOOR.sides[0];
    const outerFar = side * NATIVITY_DOOR.sides[1];
    facet(
      wall,
      [0, 0, -side],
      [outerX, 0, outer, NATIVITY_DOOR.glass, 0, outerFar, NATIVITY_DOOR.glass, high, outerFar, outerX, high, outer]
    );
    facet(
      wall,
      [0, 0, side],
      [outerX, 0, inner, NATIVITY_DOOR.glass, 0, innerFar, NATIVITY_DOOR.glass, high, innerFar, outerX, high, inner]
    );
    facet(wall, DOWN, [
      outerX - 0.3,
      high,
      inner,
      outerX - 0.3,
      high,
      outer,
      NATIVITY_DOOR.glass + 0.1,
      high,
      outerFar,
      NATIVITY_DOOR.glass + 0.1,
      high,
      innerFar
    ]);
    facet(cut, UP, [
      NATIVITY_DOOR.door,
      NATIVITY_DOOR.sill,
      inner,
      NATIVITY_DOOR.door,
      NATIVITY_DOOR.sill,
      outer,
      NATIVITY_DOOR.glass + 0.1,
      NATIVITY_DOOR.sill,
      outerFar,
      NATIVITY_DOOR.glass + 0.1,
      NATIVITY_DOOR.sill,
      innerFar
    ]);
    facet(cut, DOWN, [
      NATIVITY_DOOR.door,
      4.36,
      inner,
      NATIVITY_DOOR.door,
      4.36,
      outer,
      NATIVITY_DOOR.glass + 0.1,
      4.36,
      outerFar,
      NATIVITY_DOOR.glass + 0.1,
      4.36,
      innerFar
    ]);
    facet(
      cut,
      [-1, 0, 0],
      [
        NATIVITY_DOOR.glass + 0.1,
        4.36,
        innerFar,
        NATIVITY_DOOR.glass + 0.1,
        4.36,
        outerFar,
        NATIVITY_DOOR.glass + 0.1,
        NATIVITY_DOOR.sill,
        outerFar,
        NATIVITY_DOOR.glass + 0.1,
        NATIVITY_DOOR.sill,
        innerFar
      ]
    );
    facet(cut, UP, [
      NATIVITY_DOOR.door,
      0.004,
      inner,
      NATIVITY_DOOR.door,
      0.004,
      outer,
      36,
      0.004,
      outerFar,
      36,
      0.004,
      innerFar
    ]);
    const left = min(innerFar, outerFar);
    const right = max(innerFar, outerFar);
    stainedPanel(door, facingWest(NATIVITY_DOOR.glass), [
      [rectangle(left, right, NATIVITY_DOOR.sill, high), '#e2ebea']
    ]);
    moldingAlong(
      iron,
      [
        [right, NATIVITY_DOOR.sill],
        [right, high],
        [left, high],
        [left, NATIVITY_DOOR.sill]
      ],
      pairs([-0.03, -0.02, -0.03, 0.03, 0, 0.03]),
      facingWest(NATIVITY_DOOR.glass)
    );
  }
};

const LEAF_SHAPES = [0, 1].map((kind): Vec2[] => {
  const lobes = kind ? 5 : 3;
  const outline: Vec2[] = [];
  for (let i = 0; i < lobes; i++) {
    const angle = PI / 2 + ((i - (lobes - 1) / 2) / (lobes - 1)) * 4.3;
    const reach = i === (lobes - 1) / 2 ? 0.58 : 0.47;
    outline.push([cos(angle - 0.38) * 0.36, sin(angle - 0.38) * 0.36], [cos(angle) * reach, sin(angle) * reach]);
  }
  outline.push([0, -0.2]);
  return outline;
});

const addLeaf = (
  mesh: Mesh,
  place: (z: number, y: number) => Vec3,
  point: Vec3,
  x: number,
  value: number,
  size: number,
  angle: number,
  detailed: boolean
) => {
  const cosSize = cos(angle) * size;
  const sinSize = sin(angle) * size;
  const outline = LEAF_SHAPES[detailed ? 1 : 0];
  const center = mesh.corner(place(x, value), point);
  const values = outline.map(([u, v]) =>
    mesh.corner(place(x + u * cosSize - v * sinSize, value + u * sinSize + v * cosSize), point)
  );
  const point2 = place(0, 0);
  const point3 = place(1, 0);
  const point4 = place(0, 1);
  const point5 = point3.map((n, index) => n - point2[index]);
  const point6 = point4.map((n2, index) => n2 - point2[index]);
  const facing =
    point[0] * (point5[1] * point6[2] - point5[2] * point6[1]) +
      point[1] * (point5[2] * point6[0] - point5[0] * point6[2]) +
      point[2] * (point5[0] * point6[1] - point5[1] * point6[0]) >
    0;
  values.forEach((corner, index) => {
    const next = values[(index + 1) % values.length];
    if (facing) {
      mesh.tri(center, corner, next);
    } else {
      mesh.tri(center, next, corner);
    }
  });
};

const IVY_COLORS = {
  low: [0.12, 0.104, 0.094],
  letters: [0.08, 0.1, 0.155],
  copper: [0.34, 0.22, 0.14],
  dark: [0.05, 0.05, 0.062]
} satisfies Literal;

const buildIvy = (mesh: Mesh, side: 'left' | 'right', high: boolean) => {
  const { outline, holes } = IVY_OUTLINES[side][high ? 'fine' : 'plain'];
  const outline2 = toPairs(outline).map(([x2, y2]): Vec2 => [x2, y2 < 4.93 ? 4.4 : y2]);
  const outlines = holes.map(toPairs);
  const ivyColor = (value: number): Vec3 =>
    mixColors(IVY_COLORS.low, IVY_COLORS.letters, smoothstep(5.05, 5.55, value));
  const planeAt =
    (x: number): ((z: number, y: number) => Vec3) =>
    (z, y) => [x, y, z];
  const mesh2 = createMesh();
  mesh2.board(outline2, outlines, 0, facingWest(NATIVITY_DOOR.ivy));
  for (let i = 0; i < mesh2.corners; i++) {
    mesh2.tints.data.set(ivyColor(mesh2.at.data[i * 3 + 1]), i * 3);
  }
  mesh.join(mesh2);
  const isInside = (x2: number, value: number) =>
    insideOutline(outline2, x2, value) && !outlines.some((outline) => insideOutline(outline, x2, value));
  const left = min(...outline2.map((spot) => spot[0]));
  const right = max(...outline2.map((spot) => spot[0]));
  const low = min(...outline2.map((spot) => spot[1]));
  const top = max(...outline2.map((spot) => spot[1]));
  const gap = high ? 0.074 : 0.17;
  let seed = side === 'left' ? 1 : 5e3;
  for (let y3 = low; y3 < top; y3 += gap) {
    for (let x3 = left; x3 < right; x3 += gap) {
      seed++;
      const x4 = x3 + (hash(seed, 1) - 0.5) * gap;
      const value = y3 + (hash(seed, 2) - 0.5) * gap;
      const size = 0.075 + 0.05 * hash(seed, 3);
      const margin = size * 0.42;
      if (
        !isInside(x4, value) ||
        !isInside(x4 + margin, value) ||
        !isInside(x4 - margin, value) ||
        !isInside(x4, value + margin) ||
        !isInside(x4, value - margin)
      )
        continue;
      const kind = hash(seed, 4);
      const point = ivyColor(value);
      const copper = kind > 0.88 ? 0.6 * (1 - smoothstep(5.2, 5.7, value)) : 0;
      mesh.color(
        mixColors(
          scale3(mixColors(point, IVY_COLORS.dark, kind < 0.42 ? 0.75 : 0), 0.75 + 0.75 * hash(seed, 5)),
          IVY_COLORS.copper,
          copper
        )
      );
      addLeaf(
        mesh,
        planeAt(NATIVITY_DOOR.ivy - 0.012 - 0.05 * hash(seed, 6)),
        [-1, 0, 0],
        x4,
        value,
        size,
        (hash(seed, 7) - 0.5) * 2.4 + PI,
        high
      );
    }
  }
};

const buildVineBackdrop = (mesh: Mesh, side: 'left' | 'right', high: boolean) => {
  const way = side === 'left' ? -1 : 1;
  const steps = high ? 6 : 3;
  const outline: Vec2[] = [
    [2.98, 4.2],
    ...quarterRound([2.98, 5.62], [2.98, 5.9], [2.7, 5.9], steps),
    [2.67, 5.92],
    ...quarterRound([2.67, 6.62], [2.67, 6.9], [2.38, 6.9], steps),
    [2.36, 7.02],
    [0.02, 7.02],
    [0.02, 4.2]
  ];
  const onSide = (outline: Vec2[]): Vec2[] => (way > 0 ? outline : mirrored(outline));
  const point = colorOf('#c9b898');
  mesh.color(point).board(onSide(rectangle(0.02, 5, 4.2, 9)), [onSide(outline)], 0, facingWest(NATIVITY_DOOR.plate));
  const outline2 = outline.slice(0, -2);
  outline2.forEach(([x2, y2], index) => {
    const spot = outline2[index + 1];
    if (!spot) return;
    const level = abs(spot[1] - y2) < abs(spot[0] - x2);
    mesh.color(level ? '#a59b7b' : '#e9e3cf');
    facet(mesh, level ? [0, -1, 0] : [0, 0, -way], [
      NATIVITY_DOOR.plate,
      y2,
      way * x2,
      NATIVITY_DOOR.plate,
      spot[1],
      way * spot[0],
      NATIVITY_DOOR.plate + 0.3,
      spot[1],
      way * spot[0],
      NATIVITY_DOOR.plate + 0.3,
      y2,
      way * x2
    ]);
  });
  const outline3 = toPairs(IVY_OUTLINES.sky[side]);
  const border: Vec2[] = [];
  const gap = high ? 0.036 : 0.16;
  outline3.forEach((spot, index) => {
    const spot2 = outline3[index + 1];
    if (!spot2) {
      border.push(spot);
      return;
    }
    const pieces = max(1, Math.round(hypot(spot2[0] - spot[0], spot2[1] - spot[1]) / gap));
    for (let i = 0; i < pieces; i++) {
      border.push([lerp(spot[0], spot2[0], i / pieces), lerp(spot[1], spot2[1], i / pieces)]);
    }
  });
  if (border[0][1] > 4.3) {
    border.unshift([border[0][0], 4.2]);
  }
  border.push([border[border.length - 1][0], 4.2]);
  if (high) {
    border.forEach((spot, index) => {
      if (index && index < border.length - 1) {
        border[index] = [spot[0] + 0.05 * (hash(index, way + 2) - 0.5), spot[1] + 0.05 * (hash(index, way + 7) - 0.5)];
      }
    });
  }
  const spot: Vec2 = [way * 1.45, 4.9];
  const rows = high ? 30 : 6;
  const outline4 = onSide(outline);
  const noise = (x3: number, y3: number, seed: number) => {
    const whole = floor(x3);
    const whole2 = floor(y3);
    const share = smoothstep(0, 1, x3 - whole);
    const share2 = smoothstep(0, 1, y3 - whole2);
    const cornerValue = (dx: number, dy: number) => hash(whole + dx, whole2 + dy, seed);
    return lerp(
      lerp(cornerValue(0, 0), cornerValue(1, 0), share),
      lerp(cornerValue(0, 1), cornerValue(1, 1), share),
      share2
    );
  };
  const ridges = (x3: number, y3: number, seed: number) => sqrt(abs(2 * noise(x3, y3, seed) - 1));
  const bark = (x3: number, value: number) => {
    const distance = hypot(x3 - spot[0], (value - 4.6) * 0.8);
    const angle = Math.atan2(value - 4.6, (x3 - spot[0]) * way);
    const warp = 0.9 * noise(x3 * 1.7, value * 1.7, 3);
    return (
      0.62 * ridges(distance * 3.1 + warp, angle * 1.5 + distance * 0.9, 1) +
      0.28 * ridges(x3 * 5.5 + value * 2.5, value * 5.5 - x3 * 2.5, 2) +
      0.1 * noise(x3 * 15, value * 15, 4)
    );
  };
  const point2 = colorOf('#fffbee');
  const point3 = colorOf('#d3b891');
  const point4 = colorOf('#745c3c');
  const point5 = colorOf('#ccbb9b');
  const columns = border.map(([x3, y3]) => {
    const offX = x3 - spot[0];
    const offY = y3 - spot[1];
    const distance = hypot(offX, offY) || 1;
    const spot2: Vec2 = offY < 0 ? [Math.sign(offX) * distance, 0] : [offX, offY];
    const smooth = smoothstep(0.2, 0.75, offY / distance) * (way < 0 ? 1 : 0.6);
    let reach = 0;
    for (
      ;
      reach < 1.4 && insideOutline(outline4, x3 + (spot2[0] / distance) * reach, y3 + (spot2[1] / distance) * reach);
    ) {
      reach += 0.05;
    }
    reach += 0.35;
    return Array.from({ length: rows + 1 }, (_, index) => {
      const out = (index / rows) ** 1.1;
      const value = reach * out;
      const z = x3 + (spot2[0] / distance) * value;
      const value2 = y3 + (spot2[1] / distance) * value;
      const share = smooth * smoothstep(0.3, 0.45, value);
      const height = lerp(bark(z, value2), 0.6, share);
      const step = 0.025;
      const [slopeX, slopeY] = [(bark(z + step, value2) - height) / step, (bark(z, value2 + step) - height) / step].map(
        (part) => part * (1 - share)
      );
      const lit = 0.46 + 0.55 * (height - 0.6) - 0.1 * slopeY - 0.06 * slopeX * Math.sign(offX);
      const edge = 1 - smoothstep(0, 0.3, value);
      const low = smoothstep(5.5, 4.8, value2);
      mesh.color(
        mixColors(
          mixColors(
            mixColors(point4, point3, min(1, max(0, lit * 1.5))),
            point2,
            min(1, max(0, lit - 0.55) * 1.3 + 0.25 * edge + 0.45 * low)
          ),
          point5,
          share
        )
      );
      return mesh.corner(
        [
          lerp(36.3, 35.62, smoothstep(0, 0.7, value / 1.9)) - 0.2 * (height - 0.4) * smoothstep(0, 0.1, value),
          value2,
          z
        ],
        [-1, 0, 0]
      );
    });
  });
  for (let i = 1; i < columns.length; i++) {
    for (let j = 1; j <= rows; j++) {
      const a = columns[i - 1][j - 1];
      const b2 = columns[i][j - 1];
      const c = columns[i][j];
      const d2 = columns[i - 1][j];
      mesh.tri(a, b2, c);
      mesh.tri(a, c, d2);
    }
  }
};

const buildIvyReveal = (mesh: Mesh, side: 'left' | 'right', high: boolean) => {
  const way = side === 'left' ? -1 : 1;
  const z2 = way * 3.02;
  mesh.color([0.055, 0.06, 0.075]);
  facet(mesh, [0, 0, -way], [33.4, 0.05, z2, 35.2, 0.05, z2, 35.2, 4.15, z2, 33.4, 4.15, z2]);
  const gap = high ? 0.135 : 0.42;
  const placeAt = (x: number, y: number): Vec3 => [x, y, z2 - way * 0.02];
  let seed = way > 0 ? 2e4 : 3e4;
  for (let y2 = 0.15; y2 < 4.1; y2 += gap) {
    for (let x2 = 33.45; x2 < 35.15; x2 += gap) {
      seed++;
      const tone = hash(seed, 1);
      mesh.color(tone > 0.72 ? [0.42, 0.44, 0.5] : tone > 0.4 ? [0.17, 0.17, 0.25] : [0.13, 0.16, 0.12]);
      addLeaf(
        mesh,
        placeAt,
        [0, 0, -way],
        x2 + (hash(seed, 2) - 0.5) * gap,
        y2 + (hash(seed, 3) - 0.5) * gap,
        high ? 0.15 : 0.4,
        hash(seed, 4) * TAU,
        false
      );
    }
  }
  mesh.color([0.09, 0.08, 0.065]);
  facet(
    mesh,
    [-1, 0, 0],
    [35.35, 4.26, way * 0.1, 35.35, 4.26, way * 3.2, 35.35, 4.4, way * 3.2, 35.35, 4.4, way * 0.1]
  );
  for (let i = 0, count = high ? 70 : 34; i < count; i++) {
    seed++;
    const z3 = lerp(0.22, 3.05, (i + hash(seed, 2)) / count);
    const hang = max(
      0,
      ...(way < 0 ? [2.5, 0.85] : [2.25, 1.1]).map(
        (middle, index) => 1 - (abs(z3 - middle) / (index ? 0.45 : 0.3)) ** 2
      )
    );
    mesh.color(mixColors(IVY_COLORS.dark, IVY_COLORS.low, hash(seed, 1)));
    addLeaf(
      mesh,
      (z, y) => [35.34, y, z],
      [-1, 0, 0],
      way * z3,
      4.28 - (0.03 + 0.16 * hang) * hash(seed, 3),
      high ? 0.13 : 0.17,
      PI + hash(seed, 4) - 0.5,
      high
    );
  }
};

// 外の景色を描く道具。木は葉を丸く並べて描き、扉の向こうにぼんやり見える程度にする
export const outdoorPainter = (
  mesh: Mesh,
  high: boolean,
  seed: number
): {
  flat: (x: number, point: Vec3, outline: Vec2[]) => Mesh;
  glare: (tint: string) => Vec3;
  tree: (
    x2: number,
    z2: number,
    y2: number,
    halfWide: number,
    halfHigh: number,
    kind: 'far' | 'near',
    leaves: number,
    leafSize?: number,
    clumps?: number
  ) => void;
  green: { far: Vec3[]; near: Vec3[]; shade: Vec3[] };
} => {
  const flat = (x: number, point: Vec3, outline: Vec2[]) => mesh.color(point).board(outline, [], 0, facingWest(x));
  const glare = (tint: string): Vec3 => scale3(colorOf(tint), 1.9);
  const green = {
    far: ['#d5ebec', '#c6e2e0', '#cfe8ea', '#b4d6d0'].map(colorOf),
    near: ['#d8e4a8', '#bdd487', '#a3c274', '#cbdd98', '#8cb06e'].map(colorOf),
    shade: ['#7d9f78', '#688c6c'].map(colorOf)
  };
  const leafDisc = (x: number, y: number, z: number, size: number, seed2: number) => {
    const length = high ? 6 : 5;
    const tint = mesh.tint;
    const center = mesh.color(scale3(tint, 1.12)).corner([x, y + size * 0.2, z], [-1, 0, 0]);
    const values = Array.from({ length }, (_, index) => {
      mesh.color(scale3(tint, 0.78 + 0.16 * sin((index / length) * TAU)));
      const angle = (index / length) * TAU;
      const radius = size * (0.55 + 0.75 * hash(seed2, index, 9));
      return mesh.corner([x, y + sin(angle) * radius, z + cos(angle) * radius], [-1, 0, 0]);
    });
    mesh.tint = tint;
    values.forEach((corner, index) => {
      mesh.tri(center, corner, values[(index + 1) % length]);
    });
  };
  return {
    flat,
    glare,
    tree: (
      x2: number,
      z2: number,
      y2: number,
      halfWide: number,
      halfHigh: number,
      kind: 'far' | 'near',
      leaves: number,
      leafSize: number = kind === 'far' ? 0.34 : 0.27,
      clumps = 0
    ) => {
      const count = high ? leaves : Math.ceil(leaves / 7);
      const size = leafSize * (high ? 1 : 2.4);
      mesh.color(mixColors(green[kind][1], green.shade[0], kind === 'far' ? 0.12 : 0.45));
      leafDisc(x2 + 0.4, y2 - 0.2 * halfHigh, z2, min(halfWide, halfHigh) * 0.6, ++seed);
      if (clumps) {
        pairs([-0.1, 0.62, 0.1, 0.46, 0.28, 0.3]).forEach(([lift, grow], index) => {
          leafDisc(x2 + 0.45, y2 + lift * halfHigh, z2, min(halfWide, halfHigh) * grow, seed * 31 + index);
        });
      }
      for (let i = 0; i < clumps; i++) {
        const angle = (i / clumps) * TAU + 1.3 * hash(++seed, 1);
        const out = 0.45 + 0.3 * hash(seed, 2);
        mesh.color(mixColors(green[kind][floor(hash(seed, 3) * 5)], green.shade[seed % 2], 0.62 - 0.3 * sin(angle)));
        leafDisc(
          x2 + 0.2,
          y2 + sin(angle) * out * halfHigh,
          z2 + cos(angle) * out * halfWide,
          min(halfWide, halfHigh) * 0.4,
          seed
        );
      }
      for (let i = 0; i < count; i++) {
        seed++;
        const angle = hash(seed, 1) * TAU;
        const out = hash(seed, 2) ** (clumps ? 0.36 : 0.5);
        const z = cos(angle) * out * halfWide;
        const x = sin(angle) * out * halfHigh;
        const light = smoothstep(-0.9, 0.8, x / halfHigh + 0.7 * (hash(seed, 3) - 0.5));
        const point = green[kind][floor(hash(seed, 4) * green[kind].length)];
        mesh.color(mixColors(mixColors(point, green.shade[seed % 2], kind === 'far' ? 0.15 : 0.5), point, light));
        leafDisc(x2 - 0.3 * (i / count) - 0.02, y2 + x, z2 + z, size * (0.5 + 0.8 * hash(seed, 5)), seed);
      }
    },
    green
  };
};

const buildNativityStreet = (mesh: Mesh, high: boolean) => {
  const { flat, glare, tree, green } = outdoorPainter(mesh, high, 4e4);
  flat(NATIVITY_DOOR.street, glare('#f4f8ff'), rectangle(-75, 75, -2, 60));
  mesh.color('#f4efe2');
  facet(mesh, UP, [36, -0.02, -40, 36, -0.02, 40, NATIVITY_DOOR.street, -0.02, 70, NATIVITY_DOOR.street, -0.02, -70]);
  const houseX = NATIVITY_DOOR.street - 1;
  flat(houseX, glare('#e9f1fc'), rectangle(-30, 26, 0, 14.5));
  for (let i = 0; i < 5; i++) {
    const low = 1.2 + i * 2.75;
    flat(houseX - 0.1, glare('#cfdff5'), rectangle(-30, 26, low - 0.45, low - 0.3));
    for (let j = 0; j < 40; j++) {
      const left = -29.6 + j * 1.4 + 0.25 * (j % 3);
      flat(
        houseX - 0.1,
        glare(['#bcd3f1', '#c9dbf4', '#aecbee'][(j * 5 + i) % 3]),
        rectangle(left, left + 0.85, low, low + 1.35)
      );
      if (high) {
        flat(houseX - 0.2, glare('#e9f1fc'), rectangle(left, left + 0.85, low + 0.9, low + 0.98));
      }
    }
  }
  const trees = (kind: 'far' | 'near', table: number[][], leaves: number) => {
    for (const [x, z, y, halfWide, halfHigh] of table) {
      tree(x, z, y, halfWide, halfHigh, kind, abs(z) < 9 ? leaves : leaves / 3);
    }
  };
  trees(
    'far',
    [
      [70, -21, 4.2, 6, 4.4],
      [68, -12, 4.6, 5, 4.2],
      [69, -5.5, 5, 4.4, 4.4],
      [70, 1, 3.6, 4.4, 3.4],
      [68, 7.5, 4.8, 4.4, 4.6],
      [70, 15, 4.6, 5.5, 4.6],
      [70, 24, 4.6, 6, 4.6]
    ],
    420
  );
  trees(
    'near',
    [
      [54, -16, 3, 4.6, 3],
      [52, -9, 2.6, 4, 2.6],
      [50, -3.4, 1.5, 2.2, 1.3],
      [51, 0.6, 1.9, 2.3, 2.4],
      [50, 4.2, 2.2, 2.4, 2.2],
      [53, 10, 3.2, 4, 3.2],
      [54, 18, 3, 4.6, 3]
    ],
    620
  );
  flat(55.5, mixColors(green.near[4], green.shade[1], 0.6), rectangle(-45, 45, -0.1, 1.5));
  mesh.color('#7d5f52');
  facet(mesh, [-1, 0, 0], [49.5, -0.02, -2, 49.5, -0.02, -1.7, 49.5, 3.4, -3.1, 49.5, 3.4, -3.25]);
};
