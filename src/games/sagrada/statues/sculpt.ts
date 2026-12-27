// 粘土を面にする処理と、布・手・顔など像に共通する部分。

import { type BodyFrame, createBodyFrame } from '../bodyFrame';
import type { Clay } from '../clay';
import { add, lerp, TAU } from '../math';
import { createMesh, type Mesh } from '../mesh';
import type { DetailBox, Drape } from '../shapes';
import type { Vec2, Vec3, Vec4 } from '../types';
import { meshClay } from './crucified';

export const { abs, min, max, hypot, sin, cos, sqrt, exp, floor, PI } = Math;

export const valueAlong = (table: number[][], at: number, column = 1) => {
  const rising = table[0][0] < table[table.length - 1][0];
  let next = 1;
  for (; next < table.length - 1 && (rising ? at > table[next][0] : at < table[next][0]); ) {
    next++;
  }
  const before = table[next - 1];
  const after = table[next];
  const share = max(0, min(1, (at - before[0]) / (after[0] - before[0])));
  return before[column] + (after[column] - before[column]) * share * share * (3 - 2 * share);
};

export const distanceToOutline = (outline: Vec2[], x: number, y: number) => {
  let least = 9;
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x0, y0] = outline[j];
    const [x1, y1] = outline[i];
    const wayX = x1 - x0;
    const wayY = y1 - y0;
    const share = max(0, min(1, ((x - x0) * wayX + (y - y0) * wayY) / (wayX * wayX + wayY * wayY)));
    least = min(least, (x - x0 - wayX * share) ** 2 + (y - y0 - wayY * share) ** 2);
    if (y0 > y !== y1 > y && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) {
      inside = !inside;
    }
  }
  return inside ? -sqrt(least) : sqrt(least);
};

const bodyPoint = (body: number[][], turn: number, y: number, out: number): Vec3 => [
  valueAlong(body, y, 1) + (valueAlong(body, y, 3) + out) * sin(turn),
  y,
  valueAlong(body, y, 2) + (valueAlong(body, y, 4) + out) * cos(turn)
];

export const insideBody =
  (body: number[][], share = 0.8): ((a: Vec3) => boolean) =>
  ([x, y, z]) =>
    y > body[0][0] + 0.1 &&
    y < body[body.length - 1][0] - 0.04 &&
    hypot(
      (x - valueAlong(body, y, 1)) / valueAlong(body, y, 3),
      (z - valueAlong(body, y, 2)) / valueAlong(body, y, 4)
    ) < share;

export const drape = (mesh: Mesh, body: number[][], foldAt: (turn: number, y: number) => number, cloth: Drape) => {
  const turns = cloth.turns(cloth.low(0));
  const count = turns.length;
  const lows = turns.map((turn) => cloth.low(wrapped(turn)));
  const sideRows = cloth.side ? 1 : 0;
  const columns = count - 1 + 2 * sideRows;
  const rows = cloth.rows + cloth.lip.length;
  mesh.sheet(columns, rows, (around, up) => {
    const column = Math.round(around * columns) - sideRows;
    const row = Math.round(up * rows) - cloth.lip.length;
    const index = max(0, min(count - 1, column));
    const y = lerp(lows[index], cloth.top, max(0, row) / cloth.rows);
    const turn = cloth.turns(y)[index];
    const [out, lift] = row < 0 ? cloth.lip[-row - 1] : [0, 0];
    const [x, , z] = bodyPoint(
      body,
      turn,
      y,
      foldAt(wrapped(turn), y) - out - (column !== index ? (cloth.side ?? 0) : 0)
    );
    return [x, y + lift, z];
  });
};

const wrapped = (angle: number) => (angle > PI ? angle - TAU : angle);

export const addRock = (mesh: Mesh, [x, z]: Vec2, [halfX, halfZ]: Vec2, low: number, top: number, sides: number) =>
  mesh.sheet(
    sides,
    3,
    (around, up) => {
      const angle = around * TAU;
      const ring = Math.round(up * 3);
      const radius = [1.04, 0.95, 0.8, 0.02][ring] * (1 + 0.07 * sin(angle * 3 + x * 9) + 0.05 * sin(angle * 5 + ring));
      return [
        x + halfX * radius * sin(angle),
        [low, lerp(low, top, 0.85), top, top][ring],
        z + halfZ * radius * cos(angle)
      ];
    },
    { uClosed: true }
  );

export const foldsOf = (folds: Vec4[][]) => (turn: number, y: number) => {
  let deepest = 0;
  for (const fold of folds) {
    if (y > fold[0][0] || y < fold[fold.length - 1][0]) continue;
    const off = (turn - valueAlong(fold, y, 1)) / valueAlong(fold, y, 2);
    if (abs(off) < 1) {
      deepest = max(deepest, valueAlong(fold, y, 3) * (1 - off * off));
    }
  }
  return deepest;
};

const copyFacing = (mesh: Mesh, mesh2: Mesh, front: boolean) => {
  const data = mesh.at.data;
  const data2 = mesh.normals.data;
  const data3 = mesh.order.data;
  const copied = new Int32Array(mesh.corners).fill(-1);
  const copy = (corner: number) => {
    if (copied[corner] < 0) {
      copied[corner] = mesh2.corner(
        [data[corner * 3], data[corner * 3 + 1], data[corner * 3 + 2]],
        [data2[corner * 3], data2[corner * 3 + 1], data2[corner * 3 + 2]],
        data[corner * 3],
        data[corner * 3 + 1]
      );
    }
    return copied[corner];
  };
  for (let i = 0; i < mesh.order.size; i += 3) {
    const a = data3[i];
    const b = data3[i + 1];
    const c2 = data3[i + 2];
    const [bx, by, cx, cy] = [b, c2].flatMap(
      (other): Vec2 => [data[other * 3] - data[a * 3], data[other * 3 + 1] - data[a * 3 + 1]]
    );
    const [bz, cz] = [b, c2].map((other) => data[other * 3 + 2] - data[a * 3 + 2]);
    const facing = (bx * cy - by * cx) / (hypot(by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx) || 1);
    if (front ? facing > -0.35 : facing < -0.1) {
      mesh2.tri(copy(a), copy(b), copy(c2));
    }
  }
};

export const addClayFigure = (
  mesh: Mesh,
  clay: Clay,
  point: Vec3,
  point2: Vec3,
  cell: number,
  details: DetailBox[],
  hidden: (a: Vec3) => boolean = () => false
) => {
  const same = (point: Vec3): Vec3 => point;
  const within = (point: Vec3, detail: DetailBox, margin: number) =>
    point.every((value, index) => value > detail.lo[index] - margin && value < detail.hi[index] + margin);
  const mesh2 = createMesh();
  const mesh3 = createMesh();
  meshClay(
    mesh2,
    clay.lumps,
    point,
    point2,
    cell,
    same,
    (point) => !hidden(point) && !details.some((detail) => within(point, detail, 0))
  );
  for (const detail of details) {
    const margin = cell * 1.7;
    meshClay(
      mesh2,
      clay.lumps,
      add(detail.lo, [-margin, -margin, -margin]),
      add(detail.hi, [margin, margin, margin]),
      detail.cell,
      same,
      (point) => !hidden(point) && within(point, detail, cell * 1.5)
    );
  }
  if (cell > 0.065) return void mesh.join(mesh2);
  copyFacing(mesh2, mesh, true);
  meshClay(mesh3, clay.lumps, point, point2, 0.1, same, (point) => !hidden(point));
  copyFacing(mesh3, mesh, false);
};

export const modelFace = (clay: Clay, head: BodyFrame, face: { brow: number; lean?: number; young?: boolean }) => {
  const lean = face.lean ?? 1;
  head.egg(clay, [0, 2.2, -1.6], [7.4, 8.2, 9], 1);
  head.egg(clay, [0, -1.6, 1.8], [6.1 * lean, 9.2, 6.9], 2);
  head.egg(clay, [0, -8, 4.4], [4 * lean, 3, 3.9], 1.8);
  head.limb(clay, [0, -5, -2], [0, -14, -3.5], 5, 5.4, 2);
  for (const side of [-1, 1]) {
    head.egg(clay, [side * 3.2, 0.2, 8.7], [2.5, 1.7, 1.9], 1, true);
    head.egg(clay, [side * 3.1, 0, 6.9], [1.7, 1.1, 1.4], 0.3);
    head.rope(
      clay,
      [
        [side * 0.7, 1.9, 8.5, face.brow * 0.8],
        [side * 2.6, 2.7, 8.4, face.brow],
        [side * 5.2, 1.7, 6.6, face.brow * 0.7]
      ],
      1
    );
    head.egg(clay, [side * 3.7, -2.9, 5.7], [2.4, 2, 1.9], 3);
    head.egg(clay, [side * 1.05, -4, 8.7], [0.75, 0.7, 0.9], 0.5);
  }
  if (face.young) {
    head.egg(clay, [0, -3.6, 3.4], [5.3, 6.3, 4.6], 2.5);
  }
  head.limb(clay, [0, 1.6, 7.9], [0, -3.4, 10.2], 0.95, 1.15, 1.1);
  head.egg(clay, [0, -6.7, 6.9], [2.6, 2, 1.5], 1.8);
  const z = face.young ? 7.7 : 7.9;
  head.limb(clay, [-1.5, -6.2, z], [1.5, -6.2, z], 0.6, 0.6, 0.6);
  head.limb(clay, [-1.3, -7.6, z], [1.3, -7.6, z], 0.65, 0.65, 0.6);
  if (!face.young) {
    head.limb(clay, [-1.9, -6.9, z + 1], [1.9, -6.9, z + 1], 0.32, 0.32, 0.3, true);
  }
};

export const modelStatueHand = (
  clay: Clay,
  point: Vec3,
  point2: Vec3,
  point3: Vec3,
  size: number,
  side: number,
  high: boolean,
  curl = 0.25
) => {
  const hand = createBodyFrame(point, point2, point3, size);
  hand.egg(clay, [0, 4.5, 0], [4.2, 5.4, 1.9], 1.2);
  if (!high) {
    hand.egg(clay, [0, 11, 0.6], [3.9, 6, 1.7], 1.5);
    hand.limb(clay, [side * 3, 3, 0.6], [side * 6.4, 8.5, 2], 1.4, 1.1, 1);
    return;
  }
  for (let i = 0; i < 4; i++) {
    const i2 = side * (3 - i * 2);
    const length = [6.6, 7.6, 7, 5.4][i];
    hand.rope(
      clay,
      [
        [i2 * 0.9, 7.5, 0, 1.15],
        [i2 * 1.2, 9 + length * 0.45, 0.4 + curl * 2, 1.1],
        [i2 * 1.4, 9 + length, 0.6 + curl * 10, 0.85]
      ],
      0.5
    );
  }
  hand.limb(clay, [side * 2.6, 2.6, 0.6], [side * 5.2, 6, 1.4], 1.5, 1.2, 1);
  hand.limb(clay, [side * 5.2, 6, 1.4], [side * 6.3, 9, 1.6], 1.2, 0.9, 0.6);
};
