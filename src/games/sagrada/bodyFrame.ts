// 体の部分(腕・頭・手など)ごとの座標系。単位を縮めて、その部分に沿った向きで粘土を盛る。
import type { Clay } from './clay';
import { add, cross, dot, normalize } from './math';
import type { Vec3, Vec4 } from './types';

export type BodyFrame = {
  up: Vec3;
  at: (side: number, up: number, out: number) => Vec3;
  egg: (clay: Clay, center: Vec3, radii: Vec3, blend: number, cut?: boolean, side?: Vec3, up?: Vec3) => void;
  limb: (clay: Clay, from: Vec3, to: Vec3, radiusFrom: number, radiusTo: number, blend: number, cut?: boolean) => void;
  rope: (clay: Clay, points: Vec4[], blend: number, cut?: boolean) => void;
};

export const createBodyFrame = (origin: Vec3, upward: Vec3, outward: Vec3, scale = 0.01): BodyFrame => {
  const up = normalize(upward);
  const out = normalize(add(outward, up, -dot(outward, up)));
  const side = cross(up, out);
  const way = (alongSide: number, alongUp: number, alongOut: number) =>
    add(add(add([0, 0, 0], side, alongSide), up, alongUp), out, alongOut);
  const at = (alongSide: number, alongUp: number, alongOut: number) =>
    add(origin, way(alongSide, alongUp, alongOut), scale);
  return {
    up,
    at,
    egg: (clay, center, radii, blend, cut = false, eggSide = [1, 0, 0], eggUp = [0, 1, 0]) =>
      clay.egg(
        at(...center),
        [radii[0] * scale, radii[1] * scale, radii[2] * scale],
        blend * scale,
        way(...eggSide),
        way(...eggUp),
        cut
      ),
    limb: (clay, from, to, radiusFrom, radiusTo, blend, cut = false) =>
      clay.limb(at(...from), at(...to), radiusFrom * scale, radiusTo * scale, blend * scale, undefined, cut),
    rope: (clay, points, blend, cut = false) =>
      clay.rope(
        points.map(([x, y, z, radius]): Vec4 => [...at(x, y, z), radius * scale]),
        blend * scale,
        cut
      )
  };
};
