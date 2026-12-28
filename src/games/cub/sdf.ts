// 形状を「表面で 0、内側で負」になる関数として表す。滑らかにつなぐ・削るための部品。
export type Sdf = (x: number, y: number, z: number) => number;
export type Point2 = [number, number];

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

// 角を k の幅で溶かし合わせる和集合と共通部分
export const smoothUnion = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * h * k) / 6;
};
export const smoothIntersect = (a: number, b: number, k: number) => -smoothUnion(-a, -b, k);

// 角の丸い四角形に近い断面。power が大きいほど四角くなる。
export const superellipse = (u: number, v: number, halfU: number, halfV: number, power: number) =>
  ((Math.abs(u / halfU) ** power + Math.abs(v / halfV) ** power) ** (1 / power) - 1) * Math.min(halfU, halfV);

export const ellipsoid = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const outer = Math.hypot(x / rx, y / ry, z / rz);
  const inner = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return inner < 1e-9 ? -Math.min(rx, ry, rz) : (outer * (outer - 1)) / inner;
};

export const ellipse = (x: number, y: number, rx: number, ry: number) => ellipsoid(x, y, 0, rx, ry, 1);

type Point3 = [number, number, number];

// 両端の太さが違う丸棒
export const capsule = (x: number, y: number, z: number, a: Point3, b: Point3, ra: number, rb: number) => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - lerp(ra, rb, t);
};

export const segment = (x: number, y: number, a: Point2, b: Point2) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
  return { distance: Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t };
};

// 多角形までの符号付き距離。z だけを変えて続けて呼ばれるので、直前の答えを覚えておく。
export const polygon = (points: Point2[]) => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let lastX = Number.NaN;
  let lastY = Number.NaN;
  let last = 0;
  return (x: number, y: number) => {
    if (x === lastX && y === lastY) return last;
    // 十分に離れた点は、外枠までの距離で済ませる
    const outside = Math.hypot(Math.max(left - x, x - right, 0), Math.max(low - y, y - high, 0));
    if (outside > 0.045) return outside;
    let nearest = Number.POSITIVE_INFINITY;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[j];
      const [dx, dy] = [bx - ax, by - ay];
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      nearest = Math.min(nearest, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2);
      if (ay > y !== by > y && x < (dx * (y - ay)) / dy + ax) inside = !inside;
    }
    lastX = x;
    lastY = y;
    last = Math.sqrt(nearest) * (inside ? -1 : 1);
    return last;
  };
};

type Flat = (x: number, y: number) => number;

// 計算の重い平面の関数を表にしておき、滑らかに補間して引く。表の外では元の関数を呼ぶ。
export const tabulate = (exact: Flat, min: Point2, max: Point2, cell: number): Flat => {
  const columns = Math.ceil((max[0] - min[0]) / cell) + 1;
  const rows = Math.ceil((max[1] - min[1]) / cell) + 1;
  const table = new Float32Array(columns * rows);
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) table[i * rows + j] = exact(min[0] + i * cell, min[1] + j * cell);
  }
  const cubic = (a: number, b: number, c: number, d: number, t: number) =>
    b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  return (x, y) => {
    const [u, v] = [(x - min[0]) / cell, (y - min[1]) / cell];
    if (u < 1 || v < 1 || u >= columns - 2 || v >= rows - 2) return exact(x, y);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const at = (column: number) => {
      const k = column * rows + j;
      return cubic(table[k - 1], table[k], table[k + 1], table[k + 2], v - j);
    };
    return cubic(at(i - 1), at(i), at(i + 1), at(i + 2), u - i);
  };
};

// 頂点の多い輪郭を何度も調べるときに使う、多角形までの距離の表
export const polygonTable = (points: Point2[], cell = 0.0025, margin = 0.05) => {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return tabulate(
    polygon(points),
    [Math.min(...xs) - margin, Math.min(...ys) - margin],
    [Math.max(...xs) + margin, Math.max(...ys) + margin],
    cell
  );
};

// 平面図形に厚みを付け、縁を round の半径で丸める
export const extrude = (flat: number, depth: number, round: number) => {
  const u = flat + round;
  const v = depth + round;
  return Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0)) - round;
};

// 与えた点を通る、曲がり方まで連続な曲線（自然三次スプライン）
export const spline = (points: Point2[]) => {
  const n = points.length;
  const bend = new Array<number>(n).fill(0);
  const work = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const ratio = (x1 - x0) / (x2 - x0);
    const pivot = ratio * bend[i - 1] + 2;
    bend[i] = (ratio - 1) / pivot;
    const slope = (y2 - y1) / (x2 - x1) - (y1 - y0) / (x1 - x0);
    work[i] = ((6 * slope) / (x2 - x0) - ratio * work[i - 1]) / pivot;
  }
  for (let i = n - 2; i >= 0; i--) bend[i] = bend[i] * bend[i + 1] + work[i];
  // 格子を調べるときは同じ値で続けて呼ばれるので、直前の答えを使い回す
  let lastValue = Number.NaN;
  let last = 0;
  return (value: number) => {
    if (value === lastValue) return last;
    lastValue = value;
    const x = clamp(value, points[0][0], points[n - 1][0]);
    let i = 0;
    while (i < n - 2 && x > points[i + 1][0]) i++;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const h = x1 - x0;
    const a = (x1 - x) / h;
    const b = (x - x0) / h;
    last = a * y0 + b * y1 + (((a ** 3 - a) * bend[i] + (b ** 3 - b) * bend[i + 1]) * h * h) / 6;
    return last;
  };
};
