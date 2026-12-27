// 側廊の窓まわりの、折り紙のように折れた壁。点は [壁に沿う位置, 高さ, 手前への出] で表す。
import { abs, hypot, mix3, TAU } from './math';
import { createMesh, type Mesh } from './mesh';
import type { Vec2, Vec3 } from './types';

// 窓枠が壁から出る深さ
export const FRAME_DEPTH = 0.045;
export const INWARD: Vec3 = [-1, 0, 0];

const { atan2: atan } = Math;

type Triangle = [Vec3, Vec3, Vec3];

export type FoldedWall = {
  x: number;
  facing: Vec3;
  skin: Mesh;
  iron: Mesh;
  at: (point: Vec3) => Vec3;
  tri: (a: Vec3, b: Vec3, c: Vec3) => void;
  // 陰になる面を暗くして張る
  dim: (shade: number, ...triangles: Triangle[]) => void;
  crease: (from: Vec3, to: Vec3, width?: number, shade?: number) => void;
  dart: (left: Vec3, right: Vec3, tip: Vec3) => void;
  fan: (center: Vec3, around: Vec3[], open?: boolean) => void;
  // 外と内の 2 つの輪の間を三角形で埋める
  ring: (outer: Vec3[], inner: Vec3[], center: Vec2) => void;
  band: (outer: Vec2[], inner: Vec2[]) => void;
  bar: (left: number, right: number, low: number, high: number) => void;
};

export const createFoldedWall = (x: number, facing: Vec3 = INWARD): FoldedWall => {
  const wall: FoldedWall = {
    x,
    facing,
    skin: createMesh(),
    iron: createMesh(),

    at: ([s, y, out]) => [wall.x - out, y, s],

    tri: (a, b, c) => {
      const u = b.map((value, index) => value - a[index]);
      const v = c.map((value, index) => value - a[index]);
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const size = hypot(normal[0], normal[1], normal[2]);
      if (size < 1e-6) return;
      const points = [wall.at(a), wall.at(b), wall.at(c)];
      wall.skin.flat(points, wall.facing);
      // 壁に対してほぼ直角の面は、裏からも見える
      if (abs(normal[2]) < size * 0.12) {
        wall.skin.flat(points, [-wall.facing[0], -wall.facing[1], -wall.facing[2]]);
      }
    },

    dim: (shade, ...triangles) => {
      const tint = wall.skin.tint;
      wall.skin.color([tint[0] * shade, tint[1] * shade, tint[2] * shade]);
      for (const [a, b, c] of triangles) wall.tri(a, b, c);
      wall.skin.color(tint);
    },

    crease: (from, to, width = 0.03, shade = 0.3) => {
      const length = hypot(to[0] - from[0], to[1] - from[1]) || 1;
      const acrossS = ((from[1] - to[1]) / length) * width * 0.5;
      const acrossY = ((to[0] - from[0]) / length) * width * 0.5;
      const beside = ([s, y, out]: Vec3, way: number): Vec3 => [s + acrossS * way, y + acrossY * way, out + 0.012];
      wall.dim(
        shade,
        [beside(from, 1), beside(from, -1), beside(to, 0.6)],
        [beside(from, -1), beside(to, -0.6), beside(to, 0.6)]
      );
    },

    dart: (left, right, tip) => {
      const middle = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2, 0];
      wall.tri(left, right, tip);
      const lower = left[1] < right[1] ? left : right;
      const point = mix3(lower, tip, 0.45);
      const scale = 0.05 / (hypot(tip[0] - middle[0], tip[1] - middle[1]) || 1);
      const across = [(tip[1] - middle[1]) * scale, -(tip[0] - middle[0]) * scale];
      const way = across[1] < 0 ? 1 : -1;
      wall.dim(0.4, [lower, tip, [point[0] + across[0] * way, point[1] + across[1] * way, 0.04]]);
    },

    fan: (center, around, open = false) => {
      around.forEach((point, index) => {
        if (!index && open) return;
        wall.dim([1, 0.84, 0.94, 0.8][index % 4], [center, around[(index || around.length) - 1], point]);
      });
    },

    ring: (outer, inner, [s, y]) => {
      const sorted = (points: Vec3[]) => {
        const angleOf = (point: Vec3) => (atan(point[1] - y, point[0] - s) + TAU) % TAU;
        return [...points].sort((a, b) => angleOf(a) - angleOf(b));
      };
      const distance = (a: Vec3, b: Vec3) => hypot(a[0] - b[0], a[1] - b[1]);
      const outside = sorted(outer);
      let inside = sorted(inner);
      // いちばん近い組から始める
      let start = [0, 0];
      outside.forEach((a, i) => {
        inside.forEach((b, j) => {
          if (distance(a, b) < distance(outside[start[0]], inside[start[1]])) start = [i, j];
        });
      });
      outside.push(...outside.splice(0, start[0]));
      inside = [...inside.slice(start[1]), ...inside.slice(0, start[1])];
      const outsideAt = (index: number) => outside[index % outside.length];
      const insideAt = (index: number) => inside[index % inside.length];
      const foldPenalty = (a: Vec3, b: Vec3, c: Vec3) =>
        (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 1e-5 ? 100 : 0;
      // 辺の長さの合計が最小になる張り方を、動的計画法で選ぶ
      const stride = inside.length + 1;
      const costs = new Float64Array((outside.length + 1) * stride).fill(Infinity);
      const steps = new Uint8Array(costs.length);
      costs[0] = 0;
      for (let i = 0; i <= outside.length; i++) {
        for (let j = 0; j <= inside.length; j++) {
          const length = distance(outsideAt(i), insideAt(j));
          const cell = i * stride + j;
          if (i) {
            const cost = costs[cell - stride] + length + foldPenalty(outsideAt(i - 1), outsideAt(i), insideAt(j));
            if (cost < costs[cell]) {
              costs[cell] = cost;
              steps[cell] = 1;
            }
          }
          if (j) {
            const cost = costs[cell - 1] + length + foldPenalty(outsideAt(i), insideAt(j), insideAt(j - 1));
            if (cost < costs[cell]) {
              costs[cell] = cost;
              steps[cell] = 0;
            }
          }
        }
      }
      let i = outside.length;
      let j = inside.length;
      while (i || j) {
        if (steps[i * stride + j]) {
          wall.tri(outsideAt(i - 1), outsideAt(i), insideAt(j));
          i--;
        } else {
          wall.tri(outsideAt(i), insideAt(j), insideAt(j - 1));
          j--;
        }
      }
    },

    band: (outer, inner) => {
      outer.forEach((from, index) => {
        const next = (index + 1) % outer.length;
        const to = outer[next];
        const innerFrom = inner[index];
        const innerTo = inner[next];
        wall.iron.flat(
          [from, to, innerTo, innerFrom].map(([s, y]) => wall.at([s, y, FRAME_DEPTH])),
          INWARD
        );
        const edge: Vec3[] = [
          [innerFrom[0], innerFrom[1], FRAME_DEPTH],
          [innerTo[0], innerTo[1], FRAME_DEPTH],
          [innerTo[0], innerTo[1], 0],
          [innerFrom[0], innerFrom[1], 0]
        ];
        wall.iron.flat(
          edge.map((point) => wall.at(point)),
          [-0.01, innerTo[0] - innerFrom[0], -(innerTo[1] - innerFrom[1])]
        );
      });
    },

    bar: (left, right, low, high) => {
      wall.iron.box(wall.x - 0.04, wall.x - 0.006, low, high, left, right, 0, [
        '+x',
        right - left > high - low ? '+z' : 'top'
      ]);
    }
  };
  return wall;
};
