// 建物全体の寸法。1 単位 = 1m。+x が生誕、-x が受難、+z が栄光のファサード、-z が後陣。
import type { Vec2 } from './types';

export const BAY = 7.5;

const bothSides = (spots: Vec2[]): Vec2[] =>
  spots.flatMap(([x, z]): Vec2[] => [
    [x, z],
    [-x, z]
  ]);

type ColumnKind = { ribs: number; r: number; at: Vec2[] };

export const COLUMNS: {
  porphyry: ColumnKind;
  basalt: ColumnKind;
  granite: ColumnKind;
  sandstone: ColumnKind;
  ring: ColumnKind;
  outer: ColumnKind;
} = {
  porphyry: {
    ribs: 12,
    r: 1.147,
    at: bothSides([
      [7.5, 7.5],
      [7.5, -7.5]
    ])
  },
  basalt: {
    ribs: 10,
    r: 0.94,
    at: bothSides([
      [15, 7.5],
      [15, -7.5],
      [7.5, 15],
      [7.5, -15]
    ])
  },
  granite: {
    ribs: 8,
    r: 0.795,
    at: bothSides([
      [7.5, 22.5],
      [7.5, 30],
      [7.5, 37.5],
      [7.5, 45],
      [22.5, 7.5],
      [22.5, -7.5]
    ])
  },
  sandstone: {
    ribs: 6,
    r: 0.553,
    at: bothSides([
      [15, 15],
      [15, 22.5],
      [15, 30],
      [15, 37.5],
      [15, 45]
    ])
  },
  ring: {
    ribs: 8,
    r: 0.746,
    at: bothSides([
      [8.52, -19.35],
      [8.77, -23.67],
      [7.88, -27.45],
      [5.47, -30.5],
      [1.97, -32.22]
    ])
  },
  outer: {
    ribs: 6,
    r: 0.68,
    at: bothSides([
      [14.71, -19.38],
      [15, -23.67],
      [13.54, -30.19],
      [9.34, -35.43],
      [3.3, -38.32]
    ])
  }
};

export const COLUMN_HEIGHTS = {
  polish: { porphyry: 2.21, basalt: 2.21, granite: 2.7 },
  granite: { neck: 14.95, top: 18 },
  porphyry: { neck: 23.7, top: 28 },
  basalt: { neck: 18.8, top: 22 },
  ring: { neck: 15.43, top: 18.3 },
  sandstone: { joint: 11.06, top: 13 }
};

export const VAULT_HEIGHTS = { aisle: 30.3, apse: { y: 75.5 } };

export const AISLE = { wall: 22.57 };

export const TRANSEPT = { nativity: { doors: { x: 31.9 } } };

export const PRESBYTERY = {
  floor: 1.92,
  front: 1.625,
  riser: 0.1477,
  table: { half: 1.345, deep: 0.47, high: 0.87, z: -15.33 }
};

export const ALTAR_CROSS = { half: 0.793, arm: 8.24, foot: 6.08, z: -14.35 };
