import * as THREE from 'three';
import { noRest, portion, type Rest } from './load';
import { clamp, hypot3, type Sdf } from './sdf';

export type Bounds = { min: [number, number, number]; max: [number, number, number] };

export const gradient = (sdf: Sdf, x: number, y: number, z: number, step = 0.0012) => {
  const gx = sdf(x + step, y, z) - sdf(x - step, y, z);
  const gy = sdf(x, y + step, z) - sdf(x, y - step, z);
  const gz = sdf(x, y, z + step) - sdf(x, y, z - step);
  return [gx / (2 * step), gy / (2 * step), gz / (2 * step)];
};

const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => [i, i | bit]));

// 格子をこの点数ごとの塊に分け、表面から遠い塊は中心の 1 点だけ調べて済ませる
const BLOCK = 4;
// 塊の中心の値が、塊の半径のこの倍数より大きければ、表面は塊を通らないとみなす
const BLOCK_MARGIN = 2.5;

// 格子の各点が形の内側か外側かを調べる。表面の近くだけは正確な値、遠くは符号だけが正しい値になる。
const sampleGrid = async (sdf: Sdf, min: Bounds['min'], [nx, ny, nz]: number[], cell: number, rest: Rest) => {
  const [left, low, back] = min;
  const values = new Float32Array(nx * ny * nz);
  const middle = (BLOCK - 1) / 2;
  const reach = middle * Math.sqrt(3) * cell * BLOCK_MARGIN;
  for (let i0 = 0; i0 < nx; i0 += BLOCK) {
    await rest(i0 / nx);
    const i1 = Math.min(nx, i0 + BLOCK);
    for (let j0 = 0; j0 < ny; j0 += BLOCK) {
      const j1 = Math.min(ny, j0 + BLOCK);
      for (let k0 = 0; k0 < nz; k0 += BLOCK) {
        const k1 = Math.min(nz, k0 + BLOCK);
        const center = sdf(left + (i0 + middle) * cell, low + (j0 + middle) * cell, back + (k0 + middle) * cell);
        const far = Math.abs(center) > reach;
        for (let i = i0; i < i1; i++) {
          for (let j = j0; j < j1; j++) {
            const row = (i * ny + j) * nz;
            if (far) {
              values.fill(center, row + k0, row + k1);
              continue;
            }
            for (let k = k0; k < k1; k++) values[row + k] = sdf(left + i * cell, low + j * cell, back + k * cell);
          }
        }
      }
    }
  }
  return values;
};

// 頂点を何個動かすごとに、画面へ順番を譲るか確かめるか
const REST_EVERY = 1024;

// 形状関数を格子で調べて面を張る（surface nets）。頂点は最後に本来の表面へ寄せる。
// shade を渡すと、頂点ごとの明るさ（0〜1）を頂点色として付ける。
export const meshSdf = async (sdf: Sdf, { min, max }: Bounds, cell: number, shade?: Sdf, rest = noRest) => {
  const [nx, ny, nz] = [0, 1, 2].map((axis) => Math.ceil((max[axis] - min[axis]) / cell) + 1);
  const at = (i: number, j: number, k: number) => (i * ny + j) * nz + k;
  const values = await sampleGrid(sdf, min, [nx, ny, nz], cell, portion(rest, 0, 0.4));

  const positions: number[] = [];
  const ids = new Int32Array(values.length).fill(-1);
  const corner = new Float32Array(8);
  const offsets = CORNERS.map(([i, j, k]) => at(i, j, k));
  // 内側の点を 1 とした表。大半の升目は 8 点とも同じ側なので、足し算だけで見分けて飛ばす。
  const inner = new Uint8Array(values.length);
  for (let i = 0; i < values.length; i++) if (values[i] < 0) inner[i] = 1;
  const [alongY, alongX] = [nz, ny * nz];
  for (let i = 0; i < nx - 1; i++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let k = 0; k < nz - 1; k++) {
        const base = (i * ny + j) * nz + k;
        const negative =
          inner[base] +
          inner[base + 1] +
          inner[base + alongY] +
          inner[base + alongY + 1] +
          inner[base + alongX] +
          inner[base + alongX + 1] +
          inner[base + alongX + alongY] +
          inner[base + alongX + alongY + 1];
        if (negative === 0 || negative === 8) continue;
        for (let c = 0; c < 8; c++) corner[c] = values[base + offsets[c]];
        let sumX = 0;
        let sumY = 0;
        let sumZ = 0;
        let count = 0;
        for (let edge = 0; edge < EDGES.length; edge++) {
          const a = EDGES[edge][0];
          const b = EDGES[edge][1];
          if (corner[a] < 0 === corner[b] < 0) continue;
          const t = corner[a] / (corner[a] - corner[b]);
          const from = CORNERS[a];
          const to = CORNERS[b];
          sumX += from[0] + (to[0] - from[0]) * t;
          sumY += from[1] + (to[1] - from[1]) * t;
          sumZ += from[2] + (to[2] - from[2]) * t;
          count++;
        }
        ids[at(i, j, k)] = positions.length / 3;
        positions.push(
          min[0] + (i + sumX / count) * cell,
          min[1] + (j + sumY / count) * cell,
          min[2] + (k + sumZ / count) * cell
        );
      }
    }
  }

  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let i = 1; i < nx - 1; i++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let k = 1; k < nz - 1; k++) {
        const base = (i * ny + j) * nz + k;
        const own = inner[base];
        if (own === inner[base + alongX] && own === inner[base + alongY] && own === inner[base + 1]) continue;
        const inside = own === 1;
        const self = ids[base];
        if (own !== inner[base + alongX]) {
          quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], self, ids[at(i, j - 1, k)], !inside);
        }
        if (own !== inner[base + alongY]) {
          quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], self, ids[at(i, j, k - 1)], !inside);
        }
        if (own !== inner[base + 1]) {
          quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], self, ids[at(i - 1, j, k)], !inside);
        }
      }
    }
  }

  // 頂点ごとに何度も呼ぶので、配列を作らずに傾きを求める
  const step = 0.0012;
  const settle = (p: number) => {
    const x = positions[p];
    const y = positions[p + 1];
    const z = positions[p + 2];
    const gx = (sdf(x + step, y, z) - sdf(x - step, y, z)) / (2 * step);
    const gy = (sdf(x, y + step, z) - sdf(x, y - step, z)) / (2 * step);
    const gz = (sdf(x, y, z + step) - sdf(x, y, z - step)) / (2 * step);
    const move = clamp(sdf(x, y, z) / Math.max(gx * gx + gy * gy + gz * gz, 0.05), -cell / 2, cell / 2);
    positions[p] = x - gx * move;
    positions[p + 1] = y - gy * move;
    positions[p + 2] = z - gz * move;
  };
  // 隣の頂点との間隔を均してから表面へ寄せる。均さないと、細い三角形が裏返って点々の穴に見える。
  const sums = new Float32Array(positions.length);
  const counts = new Uint16Array(positions.length / 3);
  for (let pass = 0; pass < 3; pass++) {
    const settleRest = portion(rest, 0.4 + pass * 0.15, 0.55 + pass * 0.15);
    sums.fill(0);
    counts.fill(0);
    for (let i = 0; i < index.length; i++) {
      const self = index[i];
      const next = index[i % 3 === 2 ? i - 2 : i + 1];
      for (let axis = 0; axis < 3; axis++) sums[self * 3 + axis] += positions[next * 3 + axis];
      counts[self]++;
    }
    for (let id = 0; id < counts.length; id++) {
      if (id % REST_EVERY === 0) await settleRest(id / counts.length);
      if (counts[id] === 0) continue;
      const p = id * 3;
      for (let axis = 0; axis < 3; axis++) {
        positions[p + axis] = (positions[p + axis] + sums[p + axis] / counts[id]) / 2;
      }
      settle(p);
    }
  }

  const normals = new Float32Array(positions.length);
  const colors = new Float32Array(positions.length);
  const shadeRest = portion(rest, 0.85, 1);
  for (let p = 0; p < positions.length; p += 3) {
    if (p % (REST_EVERY * 3) === 0) await shadeRest(p / positions.length);
    settle(p);
    const [x, y, z] = [positions[p], positions[p + 1], positions[p + 2]];
    const [gx, gy, gz] = gradient(sdf, x, y, z);
    const length = hypot3(gx, gy, gz) || 1;
    normals[p] = gx / length;
    normals[p + 1] = gy / length;
    normals[p + 2] = gz / length;
    colors.fill(shade ? shade(x, y, z) : 1, p, p + 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(index);
  return geometry;
};

// 車体の側面に沿わせて貼る薄い面。map は (u, v) → 真横から見た (x, y)。
// u は見る人から見て左から右、v は下から上。side は右側が 1、左側が -1。
export const surfacePatch = (
  sdf: Sdf,
  map: (u: number, v: number) => [number, number],
  side: 1 | -1,
  segments: [number, number],
  lift = 0.0009
) => {
  const [columns, rows] = segments;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const [u, v] = [i / columns, j / rows];
      const [x, y] = map(u, v);
      // 外側から車体に当たるまで近づけ、最後に二分法で詰める
      let outside = 0.2;
      while (outside > 0 && sdf(x, y, outside * side) > 0) outside -= 0.003;
      let inside = outside;
      outside += 0.003;
      for (let pass = 0; pass < 12; pass++) {
        const middle = (inside + outside) / 2;
        if (sdf(x, y, middle * side) > 0) outside = middle;
        else inside = middle;
      }
      const z = outside * side;
      const [gx, gy, gz] = gradient(sdf, x, y, z);
      const length = Math.hypot(gx, gy, gz) || 1;
      positions.push(x + (gx / length) * lift, y + (gy / length) * lift, z + (gz / length) * lift);
      normals.push(gx / length, gy / length, gz / length);
      uvs.push(u, v);
      if (i === columns || j === rows) continue;
      const a = j * (columns + 1) + i;
      const b = a + columns + 1;
      index.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
};
