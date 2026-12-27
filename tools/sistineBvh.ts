// 三角形の集まりに光線を当てるための木構造。ワーカー間で共有できる配列だけで持つ。

export type Bvh = { bounds: Float32Array; links: Int32Array; order: Int32Array; triangles: Float32Array };
export type Hit = { triangle: number; distance: number; u: number; v: number };

const LEAF_SIZE = 4;
const BINS = 12;

const shared = (floats: number) => new Float32Array(new SharedArrayBuffer(floats * 4));
const sharedInt = (ints: number) => new Int32Array(new SharedArrayBuffer(ints * 4));

// vertices は三角形ごとに 9 個の座標
export const buildBvh = (vertices: Float32Array): Bvh => {
  const count = vertices.length / 9;
  const order = sharedInt(count);
  const centers = new Float32Array(count * 3);
  const boxes = new Float32Array(count * 6);
  for (let t = 0; t < count; t++) {
    order[t] = t;
    for (let c = 0; c < 3; c++) {
      const a = vertices[t * 9 + c];
      const b = vertices[t * 9 + 3 + c];
      const d = vertices[t * 9 + 6 + c];
      boxes[t * 6 + c] = Math.min(a, b, d);
      boxes[t * 6 + 3 + c] = Math.max(a, b, d);
      centers[t * 3 + c] = (boxes[t * 6 + c] + boxes[t * 6 + 3 + c]) / 2;
    }
  }
  const bounds = shared(count * 2 * 6);
  // 葉: [先頭, 個数]、枝: [左の子, -1]（右の子は左の次）
  const links = sharedInt(count * 2 * 2);
  let nodes = 1;

  const fitBounds = (node: number, start: number, size: number) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = start; i < start + size; i++) {
      for (let c = 0; c < 3; c++) {
        box[c] = Math.min(box[c], boxes[order[i] * 6 + c]);
        box[c + 3] = Math.max(box[c + 3], boxes[order[i] * 6 + c + 3]);
      }
    }
    bounds.set(box, node * 6);
  };
  const area = (box: number[]) => {
    const x = box[3] - box[0];
    const y = box[4] - box[1];
    const z = box[5] - box[2];
    return x < 0 ? 0 : x * y + y * z + z * x;
  };

  const stack: [number, number, number][] = [[0, 0, count]];
  while (stack.length > 0) {
    const [node, start, size] = stack.pop() ?? [0, 0, 0];
    fitBounds(node, start, size);
    links[node * 2] = start;
    links[node * 2 + 1] = size;
    if (size <= LEAF_SIZE) continue;
    let best = { cost: Infinity, axis: 0, split: 0 };
    for (let axis = 0; axis < 3; axis++) {
      let low = Infinity;
      let high = -Infinity;
      for (let i = start; i < start + size; i++) {
        low = Math.min(low, centers[order[i] * 3 + axis]);
        high = Math.max(high, centers[order[i] * 3 + axis]);
      }
      if (high - low < 1e-6) continue;
      const bins = Array.from({ length: BINS }, () => ({
        count: 0,
        box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      }));
      for (let i = start; i < start + size; i++) {
        const t = order[i];
        const bin = bins[Math.min(BINS - 1, Math.floor(((centers[t * 3 + axis] - low) / (high - low)) * BINS))];
        bin.count++;
        for (let c = 0; c < 3; c++) {
          bin.box[c] = Math.min(bin.box[c], boxes[t * 6 + c]);
          bin.box[c + 3] = Math.max(bin.box[c + 3], boxes[t * 6 + c + 3]);
        }
      }
      const sweep = (list: typeof bins) => {
        const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        let total = 0;
        return list.map((bin) => {
          total += bin.count;
          for (let c = 0; c < 3; c++) {
            box[c] = Math.min(box[c], bin.box[c]);
            box[c + 3] = Math.max(box[c + 3], bin.box[c + 3]);
          }
          return area(box) * total;
        });
      };
      const left = sweep(bins);
      const right = sweep([...bins].reverse()).reverse();
      for (let b = 1; b < BINS; b++) {
        const cost = left[b - 1] + right[b];
        if (cost < best.cost) best = { cost, axis, split: low + ((high - low) * b) / BINS };
      }
    }
    if (best.cost === Infinity) continue;
    let middle = start;
    for (let i = start; i < start + size; i++) {
      if (centers[order[i] * 3 + best.axis] >= best.split) continue;
      const swap = order[i];
      order[i] = order[middle];
      order[middle] = swap;
      middle++;
    }
    if (middle === start || middle === start + size) continue;
    const child = nodes;
    nodes += 2;
    links[node * 2] = child;
    links[node * 2 + 1] = -1;
    stack.push([child, start, middle - start], [child + 1, middle, start + size - middle]);
  }

  // 葉の並びに合わせて [頂点, 辺1, 辺2] に直しておく
  const triangles = shared(count * 9);
  for (let i = 0; i < count; i++) {
    const t = order[i] * 9;
    for (let c = 0; c < 3; c++) {
      triangles[i * 9 + c] = vertices[t + c];
      triangles[i * 9 + 3 + c] = vertices[t + 3 + c] - vertices[t + c];
      triangles[i * 9 + 6 + c] = vertices[t + 6 + c] - vertices[t + c];
    }
  }
  return { bounds, links, order, triangles };
};

// 最も近い三角形を探す。anyHit なら何かに当たった時点で返す（影の判定用）。
export const createTracer = ({ bounds, links, order, triangles }: Bvh, skip?: Uint8Array) => {
  const stack = new Int32Array(96);
  const hit: Hit = { triangle: -1, distance: 0, u: 0, v: 0 };
  return (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    limit: number,
    anyHit: boolean
  ): Hit | null => {
    const ix = 1 / dx;
    const iy = 1 / dy;
    const iz = 1 / dz;
    let best = limit;
    hit.triangle = -1;
    const enter = (node: number) => {
      const k = node * 6;
      const x0 = (bounds[k] - ox) * ix;
      const x1 = (bounds[k + 3] - ox) * ix;
      const y0 = (bounds[k + 1] - oy) * iy;
      const y1 = (bounds[k + 4] - oy) * iy;
      const z0 = (bounds[k + 2] - oz) * iz;
      const z1 = (bounds[k + 5] - oz) * iz;
      const near = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0);
      const far = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
      return near <= far && near < best ? near : Infinity;
    };
    let top = 0;
    stack[top++] = 0;
    while (top > 0) {
      const node = stack[--top];
      if (enter(node) === Infinity) continue;
      const size = links[node * 2 + 1];
      const first = links[node * 2];
      if (size < 0) {
        const a = enter(first);
        const b = enter(first + 1);
        if (a <= b) {
          if (b < Infinity) stack[top++] = first + 1;
          if (a < Infinity) stack[top++] = first;
        } else {
          if (a < Infinity) stack[top++] = first;
          stack[top++] = first + 1;
        }
        continue;
      }
      for (let i = first; i < first + size; i++) {
        const k = i * 9;
        const e1x = triangles[k + 3];
        const e1y = triangles[k + 4];
        const e1z = triangles[k + 5];
        const e2x = triangles[k + 6];
        const e2y = triangles[k + 7];
        const e2z = triangles[k + 8];
        const px = dy * e2z - dz * e2y;
        const py = dz * e2x - dx * e2z;
        const pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-12 && det < 1e-12) continue;
        const inverse = 1 / det;
        const tx = ox - triangles[k];
        const ty = oy - triangles[k + 1];
        const tz = oz - triangles[k + 2];
        const u = (tx * px + ty * py + tz * pz) * inverse;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y;
        const qy = tz * e1x - tx * e1z;
        const qz = tx * e1y - ty * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * inverse;
        if (v < 0 || u + v > 1) continue;
        const distance = (e2x * qx + e2y * qy + e2z * qz) * inverse;
        if (distance < 1e-4 || distance >= best) continue;
        if (skip?.[order[i]]) continue;
        best = distance;
        hit.triangle = order[i];
        hit.distance = distance;
        hit.u = u;
        hit.v = v;
        if (anyHit) return hit;
      }
    }
    return hit.triangle < 0 ? null : hit;
  };
};
