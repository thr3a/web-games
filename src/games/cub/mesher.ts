import * as THREE from 'three';
import { clamp, type Sdf } from './sdf';

export type Bounds = { min: [number, number, number]; max: [number, number, number] };

export const gradient = (sdf: Sdf, x: number, y: number, z: number, step = 0.0012) => {
  const gx = sdf(x + step, y, z) - sdf(x - step, y, z);
  const gy = sdf(x, y + step, z) - sdf(x, y - step, z);
  const gz = sdf(x, y, z + step) - sdf(x, y, z - step);
  return [gx / (2 * step), gy / (2 * step), gz / (2 * step)];
};

const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => [i, i | bit]));

// 形状関数を格子で調べて面を張る（surface nets）。頂点は最後に本来の表面へ寄せる。
// shade を渡すと、頂点ごとの明るさ（0〜1）を頂点色として付ける。
export const meshSdf = (sdf: Sdf, { min, max }: Bounds, cell: number, shade?: Sdf) => {
  const [nx, ny, nz] = [0, 1, 2].map((axis) => Math.ceil((max[axis] - min[axis]) / cell) + 1);
  const at = (i: number, j: number, k: number) => (i * ny + j) * nz + k;
  const values = new Float32Array(nx * ny * nz);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      for (let k = 0; k < nz; k++) values[at(i, j, k)] = sdf(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    }
  }

  const positions: number[] = [];
  const ids = new Int32Array(values.length).fill(-1);
  const corner = new Float32Array(8);
  for (let i = 0; i < nx - 1; i++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let k = 0; k < nz - 1; k++) {
        let negative = 0;
        for (let c = 0; c < 8; c++) {
          corner[c] = values[at(i + CORNERS[c][0], j + CORNERS[c][1], k + CORNERS[c][2])];
          if (corner[c] < 0) negative++;
        }
        if (negative === 0 || negative === 8) continue;
        const sum = [0, 0, 0];
        let count = 0;
        for (const [a, b] of EDGES) {
          if (corner[a] < 0 === corner[b] < 0) continue;
          const t = corner[a] / (corner[a] - corner[b]);
          for (let axis = 0; axis < 3; axis++) {
            sum[axis] += CORNERS[a][axis] + (CORNERS[b][axis] - CORNERS[a][axis]) * t;
          }
          count++;
        }
        ids[at(i, j, k)] = positions.length / 3;
        positions.push(
          min[0] + (i + sum[0] / count) * cell,
          min[1] + (j + sum[1] / count) * cell,
          min[2] + (k + sum[2] / count) * cell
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
        const inside = values[at(i, j, k)] < 0;
        const self = ids[at(i, j, k)];
        if (inside !== values[at(i + 1, j, k)] < 0) {
          quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], self, ids[at(i, j - 1, k)], !inside);
        }
        if (inside !== values[at(i, j + 1, k)] < 0) {
          quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], self, ids[at(i, j, k - 1)], !inside);
        }
        if (inside !== values[at(i, j, k + 1)] < 0) {
          quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], self, ids[at(i - 1, j, k)], !inside);
        }
      }
    }
  }

  const settle = (p: number) => {
    const [x, y, z] = [positions[p], positions[p + 1], positions[p + 2]];
    const [gx, gy, gz] = gradient(sdf, x, y, z);
    const move = clamp(sdf(x, y, z) / Math.max(gx * gx + gy * gy + gz * gz, 0.05), -cell / 2, cell / 2);
    positions[p] = x - gx * move;
    positions[p + 1] = y - gy * move;
    positions[p + 2] = z - gz * move;
  };
  // 隣の頂点との間隔を均してから表面へ寄せる。均さないと、細い三角形が裏返って点々の穴に見える。
  const sums = new Float32Array(positions.length);
  const counts = new Uint16Array(positions.length / 3);
  for (let pass = 0; pass < 3; pass++) {
    sums.fill(0);
    counts.fill(0);
    for (let i = 0; i < index.length; i++) {
      const self = index[i];
      const next = index[i % 3 === 2 ? i - 2 : i + 1];
      for (let axis = 0; axis < 3; axis++) sums[self * 3 + axis] += positions[next * 3 + axis];
      counts[self]++;
    }
    for (let id = 0; id < counts.length; id++) {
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
  for (let p = 0; p < positions.length; p += 3) {
    settle(p);
    const [x, y, z] = [positions[p], positions[p + 1], positions[p + 2]];
    const [gx, gy, gz] = gradient(sdf, x, y, z);
    const length = Math.hypot(gx, gy, gz) || 1;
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
