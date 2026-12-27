// 平面で切る処理と、真下の面を探す処理。
import { lerp, mix3, normalize } from '../math';
import { createMesh, type Mesh } from '../mesh';
import type { Vec2, Vec3 } from '../types';
import { abs, isTriangle, min } from './vaultSkin';

export const clipMesh = (mesh: Mesh, sideOf: (point: Vec3) => number) => {
  const mesh2 = createMesh();
  const vertexAt = (index: number): { p: Vec3; n: Vec3; m: Vec2 } => ({
    p: [mesh.at.data[index * 3], mesh.at.data[index * 3 + 1], mesh.at.data[index * 3 + 2]],
    n: [mesh.normals.data[index * 3], mesh.normals.data[index * 3 + 1], mesh.normals.data[index * 3 + 2]],
    m: [mesh.map.data[index * 2], mesh.map.data[index * 2 + 1]]
  });
  for (let start = 0; start < mesh.order.size; start += 3) {
    const triangle = [0, 1, 2].map((corner) => vertexAt(mesh.order.data[start + corner]));
    const kept: { p: Vec3; n: Vec3; m: Vec2 }[] = [];
    triangle.forEach((vertex, index) => {
      const next = triangle[(index + 1) % 3];
      const here = sideOf(vertex.p);
      const there = sideOf(next.p);
      if (here >= 0) {
        kept.push(vertex);
      }
      if (here >= 0 === there >= 0) return;
      const share = here / (here - there);
      kept.push({
        p: mix3(vertex.p, next.p, share),
        n: normalize(mix3(vertex.n, next.n, share)),
        m: [lerp(vertex.m[0], next.m[0], share), lerp(vertex.m[1], next.m[1], share)]
      });
    });
    const corners = kept.map((vertex) => mesh2.corner(vertex.p, vertex.n, ...vertex.m));
    for (let j = 1; j < corners.length - 1; j++) {
      if (isTriangle(kept[0].p, kept[j].p, kept[j + 1].p)) {
        mesh2.tri(corners[0], corners[j], corners[j + 1]);
      }
    }
  }
  return mesh2;
};

export const heightBelow = (mesh: Mesh, x: number, z: number) => {
  const { data } = mesh.at;
  let lowest = Infinity;
  for (let start = 0; start < mesh.order.size; start += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => mesh.order.data[start + corner] * 3);
    const abX = data[b] - data[a];
    const abZ = data[b + 2] - data[a + 2];
    const acX = data[c] - data[a];
    const acZ = data[c + 2] - data[a + 2];
    const area = abX * acZ - abZ * acX;
    if (abs(area) < 1e-7) continue;
    const offX = x - data[a];
    const offZ = z - data[a + 2];
    const shareB = (offX * acZ - offZ * acX) / area;
    const shareC = (abX * offZ - abZ * offX) / area;
    if (!(shareB < -1e-4) && !(shareC < -1e-4) && !(shareB + shareC > 1.0001)) {
      lowest = min(lowest, data[a + 1] + shareB * (data[b + 1] - data[a + 1]) + shareC * (data[c + 1] - data[a + 1]));
    }
  }
  return lowest;
};
