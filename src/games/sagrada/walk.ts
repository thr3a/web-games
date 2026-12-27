// 歩ける場所の判定と、床の高さ。

import { BENCH_BLOCKS } from './parts/benches';
import { CHAPELS } from './parts/chapels';
import { FLOOR_LEVELS } from './parts/presbytery';
import { COLUMNS } from './plan';
import type { Literal, Vec2, Vec4 } from './types';

const { abs, hypot, max } = Math;

const isInside = (outline: Vec2[], x: number, z: number) => {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x0, z0] = outline[i];
    const [x1, z1] = outline[j];
    if (z0 > z !== z1 > z && x < x0 + ((z - z0) / (z1 - z0)) * (x1 - x0)) {
      inside = !inside;
    }
  }
  return inside;
};

const distanceTo = (outline: Vec2[], x: number, z: number) => {
  let least = Infinity;
  outline.slice(1).forEach(([x1, z1], index) => {
    const [x0, z0] = outline[index];
    const wayX = x1 - x0;
    const wayZ = z1 - z0;
    const share = Math.min(1, max(0, ((x - x0) * wayX + (z - z0) * wayZ) / (wayX * wayX + wayZ * wayZ || 1)));
    least = Math.min(least, hypot(x - x0 - wayX * share, z - z0 - wayZ * share));
  });
  return least;
};

const WALK_HALF: Vec2[] = [
  [0, 50.6],
  [20.7, 50.6],
  [20.7, 13.4],
  [28.4, 13.4],
  [28.4, -13.2],
  [13.6, -13.2],
  [13.6, -14.7],
  [14.3, -16.2],
  [14.4, -19.4],
  [14.7, -23.7],
  [13.3, -30],
  [9.1, -35.2],
  [3.2, -38],
  [0, -38.4]
];

const WALK_AREA: Vec2[] = [...WALK_HALF, ...WALK_HALF.map(([x, z]): Vec2 => [-x, z]).reverse()];

const REAR_STEP = { z: -13.89, y: 0.15 };

const CHAPEL_WALK = { z: CHAPELS.z, edge: -14.08, back: -14.7, half: 2.15, y: 0.3 };

const inChapel = (x: number, z: number, half: number, back: number) =>
  ([...Array(CHAPELS.count)] satisfies Literal).some((_, index) => {
    const angle = (index - (CHAPELS.count - 1) / 2) * CHAPELS.turn;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const offX = x;
    const offZ = z - CHAPEL_WALK.z;
    const across = offX * cosine + offZ * sine;
    const along = offZ * cosine - offX * sine;
    return abs(across) < half && along < CHAPEL_WALK.edge && along > back;
  });

const COLUMN_BLOCKS = Object.entries(COLUMNS).flatMap(([kind, { r, at }]) =>
  at.map(([x, z]) => ({ x, z, r: r + (kind === 'ring' ? 0.24 : 0.3) }))
);

const FURNITURE_BLOCKS: Vec4[] = [
  [-1.85, 1.85, -16.45, -14.45],
  [-5.35, -4.4, -12.75, -11.8],
  [6.4, 7.9, 42.4, 43.4],
  [-7.9, -6.4, 42.4, 43.4]
];

export const rise = (x: number, z: number) => {
  let height = z < REAR_STEP.z ? REAR_STEP.y : 0;
  if (z < -20 && inChapel(x, z, 2.75, -20)) return CHAPEL_WALK.y;
  for (const level of FLOOR_LEVELS) {
    if (level.y > height && isInside(level.line, x, z)) {
      height = level.y;
    }
  }
  return height;
};

export const walk = (x: number, z: number) => {
  if (
    (!isInside(WALK_AREA, x, z) && !inChapel(x, z, CHAPEL_WALK.half, CHAPEL_WALK.back)) ||
    COLUMN_BLOCKS.some((column) => (x - column.x) ** 2 + (z - column.z) ** 2 < column.r * column.r) ||
    BENCH_BLOCKS.some(
      (bench) => x > bench.x0 - 0.22 && x < bench.x1 + 0.22 && z > bench.z0 - 0.12 && z < bench.z1 + 0.12
    ) ||
    FURNITURE_BLOCKS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
  )
    return false;
  const line = FLOOR_LEVELS[FLOOR_LEVELS.length - 1].line;
  const line2 = FLOOR_LEVELS[FLOOR_LEVELS.length - 2].line;
  const outline = line2.slice(0, -2);
  const besideChoir = z < -13.8 && abs(x) > 4.9;
  if (isInside(line, x, z)) {
    return !(z < -24.2 || besideChoir || (z < -23.2 && abs(x) > 1.9) || abs(x) > 6.9);
  }
  if (distanceTo(line, x, z) < 0.4 && z < -14.6) {
    return false;
  }
  if (isInside(line2, x, z)) {
    return abs(x) < 2.05 || (z < -11.3 && !besideChoir && distanceTo(outline, x, z) > 0.4);
  }
  return z < -9.6 && z > -14.7 && abs(x) < 8.2 && abs(x) > 2.05 && distanceTo(outline, x, z) < 0.45
    ? false
    : !(abs(x) > 7.5 && abs(x) < 9.45 && z < -13 && z > -17.1);
};
