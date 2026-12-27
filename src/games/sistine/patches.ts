// 格子状の面（パッチ）を集めて、材質ごとの頂点データとライトマップの割り付けを作る。
// 描画とベイクの両方から使うので、DOM に触れず、毎回同じ結果になるようにする。
import type { Vec3 } from './dims';

export type Uv = [number, number];

export type PatchSpec = {
  material: string;
  // 格子の分割位置（0〜1 の昇順）
  us: number[];
  vs: number[];
  // u を右、v を上に見たとき手前を向く面として扱う
  position: (u: number, v: number) => Vec3;
  uv?: (u: number, v: number, p: Vec3) => Uv;
  // 法線をこの向きの側にそろえる
  facing?: Vec3;
  // ライトマップの解像度（1m あたりのテクセル数）
  density?: number;
};

export type Patch = {
  material: string;
  columns: number;
  rows: number;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  // 格子線ごとのライトマップ上の位置（矩形の中で 0〜1）
  lightU: Float32Array;
  lightV: Float32Array;
  // ライトマップ上の矩形（テクセル）
  rect: { x: number; y: number; width: number; height: number };
  flipped: boolean;
};

export type MeshData = {
  material: string;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  lightUvs: Float32Array;
  indices: Uint32Array;
};

export type Atlas = { width: number; height: number };

const DEFAULT_DENSITY = 12;
const MAX_RECT = 700;
const ATLAS_WIDTH = 1024;
const PADDING = 1;

export const linspace = (count: number, from = 0, to = 1) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

export const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const normalize = (a: Vec3): Vec3 => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};

// 三角形の頂点のように面がつぶれる所を避けるため、端から少し内側で傾きを測る
const NORMAL_INSET = 0.004;
const NORMAL_STEP = 0.002;

const surfaceNormal = (position: PatchSpec['position'], u: number, v: number): Vec3 => {
  const inset = (value: number) => Math.min(1 - NORMAL_INSET, Math.max(NORMAL_INSET, value));
  const cu = inset(u);
  const cv = inset(v);
  const du = subtract(position(cu + NORMAL_STEP, cv), position(cu - NORMAL_STEP, cv));
  const dv = subtract(position(cu, cv + NORMAL_STEP), position(cu, cv - NORMAL_STEP));
  return normalize(cross(du, dv));
};

// 格子線の並びを、面の上の道のりに比例した 0〜1 に直す
const arcFractions = (lengths: number[]) => {
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  const result = new Float32Array(lengths.length + 1);
  let sum = 0;
  lengths.forEach((length, i) => {
    sum += length;
    result[i + 1] = sum / total;
  });
  return { fractions: result, total };
};

// 三角関数の最下位の桁はブラウザによって違う。切り上げの境目で枚数が変わり、ライトマップとずれるのを防ぐ。
const ROUND_MARGIN = 1e-3;
const texels = (length: number, density: number) =>
  Math.min(MAX_RECT, Math.max(2, Math.ceil(length * density - ROUND_MARGIN) + 1));

export const createPatch = (spec: PatchSpec): Patch => {
  const { us, vs, position } = spec;
  const columns = us.length;
  const rows = vs.length;
  const positions = new Float32Array(columns * rows * 3);
  const normals = new Float32Array(columns * rows * 3);
  const uvs = new Float32Array(columns * rows * 2);
  let facingSum = 0;
  vs.forEach((v, j) => {
    us.forEach((u, i) => {
      const k = j * columns + i;
      const p = position(u, v);
      const n = surfaceNormal(position, u, v);
      positions.set(p, k * 3);
      normals.set(n, k * 3);
      uvs.set(spec.uv ? spec.uv(u, v, p) : [u, v], k * 2);
      if (spec.facing) facingSum += dot(n, spec.facing);
    });
  });
  const flipped = facingSum < 0;
  if (flipped) for (let k = 0; k < normals.length; k++) normals[k] = -normals[k];

  const point = (i: number, j: number): Vec3 => {
    const k = (j * columns + i) * 3;
    return [positions[k], positions[k + 1], positions[k + 2]];
  };
  const spanU = us
    .slice(1)
    .map((_, i) => Math.max(...vs.map((_v, j) => Math.hypot(...subtract(point(i + 1, j), point(i, j))))));
  const spanV = vs
    .slice(1)
    .map((_, j) => Math.max(...us.map((_u, i) => Math.hypot(...subtract(point(i, j + 1), point(i, j))))));
  const alongU = arcFractions(spanU);
  const alongV = arcFractions(spanV);
  const density = spec.density ?? DEFAULT_DENSITY;
  return {
    material: spec.material,
    columns,
    rows,
    positions,
    normals,
    uvs,
    lightU: alongU.fractions,
    lightV: alongV.fractions,
    rect: { x: 0, y: 0, width: texels(alongU.total, density), height: texels(alongV.total, density) },
    flipped
  };
};

// 高さの順に棚へ並べて詰める
export const packPatches = (patches: Patch[]): Atlas => {
  const order = patches.map((_, i) => i).sort((a, b) => patches[b].rect.height - patches[a].rect.height || a - b);
  let x = PADDING;
  let y = PADDING;
  let shelf = 0;
  for (const index of order) {
    const { rect } = patches[index];
    if (x + rect.width + PADDING > ATLAS_WIDTH) {
      x = PADDING;
      y += shelf + PADDING * 2;
      shelf = 0;
    }
    rect.x = x;
    rect.y = y;
    x += rect.width + PADDING * 2;
    shelf = Math.max(shelf, rect.height);
  }
  return { width: ATLAS_WIDTH, height: Math.ceil((y + shelf + PADDING) / 64) * 64 };
};

export const mergePatches = (patches: Patch[], atlas: Atlas): MeshData[] => {
  const groups = new Map<string, Patch[]>();
  for (const patch of patches) {
    const group = groups.get(patch.material);
    if (group) group.push(patch);
    else groups.set(patch.material, [patch]);
  }
  return [...groups].map(([material, group]) => {
    const vertexCount = group.reduce((sum, patch) => sum + patch.columns * patch.rows, 0);
    const indexCount = group.reduce((sum, patch) => sum + (patch.columns - 1) * (patch.rows - 1) * 6, 0);
    const data: MeshData = {
      material,
      positions: new Float32Array(vertexCount * 3),
      normals: new Float32Array(vertexCount * 3),
      uvs: new Float32Array(vertexCount * 2),
      lightUvs: new Float32Array(vertexCount * 2),
      indices: new Uint32Array(indexCount)
    };
    let base = 0;
    let cursor = 0;
    for (const patch of group) {
      const { columns, rows, rect } = patch;
      data.positions.set(patch.positions, base * 3);
      data.normals.set(patch.normals, base * 3);
      data.uvs.set(patch.uvs, base * 2);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          const k = base + j * columns + i;
          // 端の頂点を端のテクセルの中心に合わせ、隣のパッチの色がにじまないようにする
          data.lightUvs[k * 2] = (rect.x + 0.5 + patch.lightU[i] * (rect.width - 1)) / atlas.width;
          data.lightUvs[k * 2 + 1] = (rect.y + 0.5 + patch.lightV[j] * (rect.height - 1)) / atlas.height;
          if (i === columns - 1 || j === rows - 1) continue;
          const quad = [k, k + 1, k + columns + 1, k, k + columns + 1, k + columns];
          if (patch.flipped) quad.reverse();
          data.indices.set(quad, cursor);
          cursor += 6;
        }
      }
      base += columns * rows;
    }
    return data;
  });
};
