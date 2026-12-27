// 像を形づくる「粘土」。丸い塊を距離関数で表し、足したり(cut なら)削ったりする。
// 面にするのは sculpt.ts の meshClay。
import { add, cross, dot, normalize, subtract } from './math';
import type { Vec3, Vec4 } from './types';

const { hypot, max, min, sqrt } = Math;

// 点から塊の表面までの距離。内側は負
export type Distance = (x: number, y: number, z: number) => number;
export type Lump = {
  far: Distance;
  // ほかの塊と滑らかにつながる幅
  k: number;
  cut: boolean;
};
// 平たくつぶす向きと比率
export type Stretch = [Vec3, number];

export type Clay = {
  lumps: Lump[];
  // 両端の太さが違う棒
  limb: (
    from: Vec3,
    to: Vec3,
    radiusFrom: number,
    radiusTo: number,
    blend: number,
    stretch?: Stretch,
    cut?: boolean
  ) => void;
  egg: (center: Vec3, radii: Vec3, blend: number, side?: Vec3, up?: Vec3, cut?: boolean) => void;
  // [x, y, z, 太さ] の点を滑らかにつないだひも
  rope: (points: Vec4[], blend: number, cut?: boolean, steps?: number) => void;
};

const catmullRom = (before: Vec4, from: Vec4, to: Vec4, after: Vec4, share: number): Vec4 => {
  const at = (index: number) =>
    0.5 *
    (2 * from[index] +
      (to[index] - before[index]) * share +
      (2 * before[index] - 5 * from[index] + 4 * to[index] - after[index]) * share * share +
      (3 * from[index] - before[index] - 3 * to[index] + after[index]) * share * share * share);
  return [at(0), at(1), at(2), at(3)];
};

const capsule = (from: Vec3, to: Vec3, radiusFrom: number, radiusTo: number, stretch?: Stretch): Distance => {
  const [x0, y0, z0] = from;
  const [wayX, wayY, wayZ] = subtract(to, from);
  const lengthSquared = dot([wayX, wayY, wayZ], [wayX, wayY, wayZ]) || 1;
  const flat = stretch && normalize(stretch[0]);
  const grow = stretch ? 1 / stretch[1] - 1 : 0;
  return (x, y, z) => {
    let offX = x - x0;
    let offY = y - y0;
    let offZ = z - z0;
    const along = max(0, min(1, (offX * wayX + offY * wayY + offZ * wayZ) / lengthSquared));
    const radius = radiusFrom + (radiusTo - radiusFrom) * along;
    offX -= wayX * along;
    offY -= wayY * along;
    offZ -= wayZ * along;
    if (!flat) return sqrt(offX * offX + offY * offY + offZ * offZ) - radius;
    const side = offX * flat[0] + offY * flat[1] + offZ * flat[2];
    const shift = side * grow;
    offX += shift * flat[0];
    offY += shift * flat[1];
    offZ += shift * flat[2];
    const distance = sqrt(offX * offX + offY * offY + offZ * offZ) || 1e-9;
    const lean = (side * (1 + grow)) / distance;
    return (distance - radius) / sqrt(1 + lean * lean * ((1 + grow) * (1 + grow) - 1));
  };
};

const ellipsoid = (center: Vec3, radii: Vec3, side: Vec3, up: Vec3): Distance => {
  const [sx, sy, sz] = normalize(side);
  const [ux, uy, uz] = normalize(add(up, [sx, sy, sz], -dot(up, [sx, sy, sz])));
  const [fx, fy, fz] = cross([sx, sy, sz], [ux, uy, uz]);
  const [x0, y0, z0] = center;
  const perSide = 1 / radii[0];
  const perUp = 1 / radii[1];
  const perFront = 1 / radii[2];
  const least = min(...radii);
  return (x, y, z) => {
    const dx = x - x0;
    const dy = y - y0;
    const dz = z - z0;
    const a = (dx * sx + dy * sy + dz * sz) * perSide;
    const b = (dx * ux + dy * uy + dz * uz) * perUp;
    const c = (dx * fx + dy * fy + dz * fz) * perFront;
    const size = sqrt(a * a + b * b + c * c);
    const slope = sqrt(a * a * perSide * perSide + b * b * perUp * perUp + c * c * perFront * perFront);
    return slope < 1e-9 ? -least : (size * (size - 1)) / slope;
  };
};

export const createClay = (): Clay => {
  const lumps: Lump[] = [];
  return {
    lumps,
    limb: (from, to, radiusFrom, radiusTo, blend, stretch, cut = false) => {
      lumps.push({ far: capsule(from, to, radiusFrom, radiusTo, stretch), k: blend, cut });
    },
    egg: (center, radii, blend, side = [1, 0, 0], up = [0, 1, 0], cut = false) => {
      lumps.push({ far: ellipsoid(center, radii, side, up), k: blend, cut });
    },
    rope: (points, blend, cut = false, steps = 3) => {
      const pointAt = (index: number) => points[max(0, min(points.length - 1, index))];
      const line: Vec4[] = [];
      for (let i = 0; i < points.length - 1; i++) {
        for (let j = 0; j < steps; j++) {
          line.push(catmullRom(pointAt(i - 1), pointAt(i), pointAt(i + 1), pointAt(i + 2), j / steps));
        }
      }
      line.push([...points[points.length - 1]]);
      const pieces = line.slice(1).map((to, index) => {
        const from = line[index];
        return capsule([from[0], from[1], from[2]], [to[0], to[1], to[2]], from[3], to[3]);
      });
      // 遠い点は、全体を包む球までの距離で済ませる
      const middle = (axis: number) => line.reduce((sum, point) => sum + point[axis], 0) / line.length;
      const [x0, y0, z0] = [middle(0), middle(1), middle(2)];
      const reach = max(...line.map(([x, y, z, radius]) => hypot(x - x0, y - y0, z - z0) + radius));
      lumps.push({
        far: (x, y, z) => {
          const dx = x - x0;
          const dy = y - y0;
          const dz = z - z0;
          const outside = sqrt(dx * dx + dy * dy + dz * dz) - reach;
          if (outside > 0.05) return outside;
          let least = 9;
          for (const piece of pieces) least = min(least, piece(x, y, z));
          return least;
        },
        k: blend,
        cut
      });
    }
  };
};
