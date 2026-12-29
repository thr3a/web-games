/** 歩ける場所の種類。床の色と、面する建物の見た目が変わる */
export type Kind =
  'station' | 'avenue' | 'plaza' | 'tunnel' | 'street' | 'stairs' | 'river' | 'court' | 'garden' | 'snow';

/** 1m四方のマス目で持つ街の地形。x は東、z は南がプラス */
export type Grid = {
  width: number;
  depth: number;
  minX: number;
  minZ: number;
  kind: (Kind | null)[];
  /** 地面の高さ */
  height: Float32Array;
  /** 歩道橋など、地面の上に重なる床の高さ。なければ NaN */
  deck: Float32Array;
  /** 建物の屋上の高さ。建物でなければ -Infinity */
  roof: Float32Array;
  /** 木や屋台など、地面側だけをふさぐ障害物 */
  blocked: Uint8Array;
};

/** 一歩で上り下りできる段差 */
const MAX_STEP = 0.6;
const DECK_THICKNESS = 0.5;

export const createGrid = (width = 380, depth = 310): Grid => {
  const size = width * depth;
  return {
    width,
    depth,
    minX: -width / 2,
    minZ: -depth / 2,
    kind: new Array<Kind | null>(size).fill(null),
    height: new Float32Array(size),
    deck: new Float32Array(size).fill(Number.NaN),
    roof: new Float32Array(size).fill(Number.NEGATIVE_INFINITY),
    blocked: new Uint8Array(size)
  };
};

/** マスの番号。街の外なら -1 */
export const cellAt = (grid: Grid, x: number, z: number) => {
  const cx = Math.floor(x - grid.minX);
  const cz = Math.floor(z - grid.minZ);
  if (cx < 0 || cz < 0 || cx >= grid.width || cz >= grid.depth) return -1;
  return cz * grid.width + cx;
};

/** 矩形の中のマスを順に処理する。範囲は x0 以上 x1 未満 */
export const eachCell = (
  grid: Grid,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  visit: (cell: number, x: number, z: number) => void
) => {
  for (let z = Math.floor(z0); z < z1; z++) {
    for (let x = Math.floor(x0); x < x1; x++) {
      const cell = cellAt(grid, x + 0.5, z + 0.5);
      if (cell >= 0) visit(cell, x + 0.5, z + 0.5);
    }
  }
};

export const block = (grid: Grid, x0: number, z0: number, x1: number, z1: number) =>
  eachCell(grid, x0, z0, x1, z1, (cell) => {
    grid.blocked[cell] = 1;
  });

/** いまの高さから歩いて移れる床の高さ。移れなければ null */
export const stepTo = (grid: Grid, x: number, z: number, y: number): number | null => {
  const cell = cellAt(grid, x, z);
  if (cell < 0 || grid.kind[cell] === null) return null;
  const deck = grid.deck[cell];
  if (Math.abs(deck - y) <= MAX_STEP) return deck;
  if (grid.blocked[cell]) return null;
  const ground = grid.height[cell];
  return Math.abs(ground - y) <= MAX_STEP ? ground : null;
};

/** いまの高さに一番近い床の高さ */
export const nearestFloor = (grid: Grid, x: number, z: number, y: number) => {
  const cell = cellAt(grid, x, z);
  if (cell < 0) return y;
  const ground = grid.height[cell];
  const deck = grid.deck[cell];
  return Math.abs(deck - y) < Math.abs(ground - y) ? deck : ground;
};

/** カメラがめり込む場所かどうか */
export const isSolid = (grid: Grid, x: number, y: number, z: number) => {
  const cell = cellAt(grid, x, z);
  if (cell < 0) return true;
  if (y < grid.height[cell] + 0.2) return true;
  if (y < grid.roof[cell] + 0.2) return true;
  const deck = grid.deck[cell];
  return y > deck - DECK_THICKNESS - 0.2 && y < deck + 0.2;
};
