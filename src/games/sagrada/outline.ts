// 断面や輪郭の線を作る関数と、それに沿った部品。

import { Matrix4, SplineCurve, Vector2 } from 'three';
import { cross, lerp, normalize, TAU, UP } from './math';
import { basis, createMesh, type Mesh, placed, ring } from './mesh';
import type { Pane } from './panes';
import { matchPanes, meanColor, PICTURE_PANES } from './panes';
import type { PictureName } from './pictures';
import type { RailingOptions, Standing } from './shapes';
import type { Vec2, Vec3, Vec4 } from './types';

const { PI, cos, sin, hypot, atan2: atan, min, max } = Math;

export const pairs = (outline: number[]): Vec2[] =>
  Array.from({ length: outline.length / 2 }, (_, index): Vec2 => [outline[index * 2], outline[index * 2 + 1]]);

export const facet = (mesh: Mesh, point: Vec3, values: number[]) =>
  mesh.flat(
    Array.from(
      { length: values.length / 3 },
      (_, index): Vec3 => [values[index * 3], values[index * 3 + 1], values[index * 3 + 2]]
    ),
    point
  );

export const rectangle = (left: number, x: number, low: number, high: number): Vec2[] =>
  pairs([left, low, x, low, x, high, left, high]);

export const mirrored = (outline: Vec2[]): Vec2[] => outline.map(([s, y]): Vec2 => [-s, y]);

export const facingWest = (x: number) => basis([x, 0, 0], [0, 0, 1], UP, [-1, 0, 0]);

export const between = (spot: Vec2, spot2: Vec2, back = 0) => {
  const xAxis = normalize([spot2[0] - spot[0], 0, spot2[1] - spot[1]]);
  const zAxis = cross(xAxis, UP);
  return basis([spot[0] - zAxis[0] * back, 0, spot[1] - zAxis[2] * back], xAxis, UP, zAxis);
};

export const mirroredPair = (z: number) => {
  const matrix = new Matrix4().makeTranslation(0, 0, z);
  return [matrix, matrix.clone().multiply(new Matrix4().makeScale(1, 1, -1))];
};

export const pointedArch = (middle: number, springing: number, top: number, half: number, steps = 8): Vec2[] => {
  const rise = top - springing;
  const steep = rise < half;
  const radius = (half * half + rise * rise) / (2 * half);
  const sweep = steep ? 0 : atan(rise, radius - half) || PI / 2;
  const outline = Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const share = index / steps;
    const angle = sweep * share;
    return steep
      ? [
          middle + half * ((1 - share) ** 2 + 1.5 * share * (1 - share)),
          springing + rise * (1.7 * share * (1 - share) + share * share)
        ]
      : [middle + half - radius + cos(angle) * radius, springing + sin(angle) * radius];
  });
  return [
    ...outline,
    ...outline
      .slice(0, -1)
      .reverse()
      .map(([s, y]): Vec2 => [2 * middle - s, y])
  ];
};

export const archedOpening = (
  t: number,
  foot: number,
  springing: number,
  top: number,
  half: number,
  steps = 6
): Vec2[] => [[t + half, foot], ...pointedArch(t, springing, top, half, steps), [t - half, foot]];

export const petalOutline = (
  spot: Vec2,
  turn: number,
  inner: number,
  outer: number,
  innerWidth: number,
  width: number,
  steps = 6
): Vec2[] => {
  const turned = (out: number, across: number): Vec2 => [
    spot[0] + cos(turn) * out - sin(turn) * across,
    spot[1] + sin(turn) * out + cos(turn) * across
  ];
  const half = width / 2;
  return [
    turned(inner, innerWidth / 2),
    turned(inner, -innerWidth / 2),
    ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
      const angle = -PI / 2 + (PI * index) / steps;
      return turned(outer - half + cos(angle) * half, sin(angle) * half);
    })
  ];
};

export const offsetOutline = (outline: Vec2[], distance: number, uClosed = false): Vec2[] =>
  outline.map(([x, y], index): Vec2 => {
    const count = outline.length;
    const spot = uClosed ? outline[(index - 1 + count) % count] : outline[max(0, index - 1)];
    const spot2 = uClosed ? outline[(index + 1) % count] : outline[min(count - 1, index + 1)];
    const normalOf = (spot: Vec2, spot2: Vec2): Vec2 => {
      const distance = hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
      return distance < 1e-6 ? [0, 0] : [(spot2[1] - spot[1]) / distance, -(spot2[0] - spot[0]) / distance];
    };
    const spot3 = normalOf(spot, [x, y]);
    const spot4 = normalOf([x, y], spot2);
    const normalX = spot3[0] + spot4[0];
    const normalY = spot3[1] + spot4[1];
    const size = hypot(normalX, normalY) || 1;
    const reach = distance / max(0.45, (spot3[0] || spot3[1]) && (spot4[0] || spot4[1]) ? size / 2 : 1);
    return [x + (normalX / size) * reach, y + (normalY / size) * reach];
  });

export const moldingAlong = (mesh: Mesh, outline: Vec2[], outline2: Vec2[], matrix: Matrix4, uClosed = false) => {
  const mesh2 = createMesh();
  const segments = uClosed ? outline.length : outline.length - 1;
  const outlines = outline2.map(([distance]): Vec2[] => {
    const outline2 = offsetOutline(outline, distance, uClosed);
    return uClosed ? [...outline2, outline2[0]] : outline2;
  });
  mesh2.tint = mesh.tint;
  for (let i = 1; i < outline2.length; i++) {
    mesh2.sheet(
      segments,
      1,
      (along, step) => {
        const step2 = i - 1 + Math.round(step);
        const [x, y] = outlines[step2][Math.round(along * segments)];
        return [x, y, outline2[step2][1]];
      },
      { flip: true, uClosed }
    );
  }
  return mesh.join(mesh2, matrix);
};

export const stairProfile = (steps: number, wide: number, high: number): Vec2[] => {
  const outline: Vec2[] = [[0, 0]];
  for (let i = 0; i < steps; i++) {
    outline.push([(wide * i) / steps + 0.02, (high * (i + 1)) / steps]);
    outline.push([(wide * (i + 1)) / steps, (high * (i + 1)) / steps]);
  }
  return [...outline, [wide + 0.02, 0]];
};

export const stainedPanel = (mesh: Mesh, matrix: Matrix4, pieces: [Vec2[], string][], depth = 0) => {
  const outline = pieces.flatMap(([outline]) => outline);
  const left = min(...outline.map((spot) => spot[0]));
  const right = max(...outline.map((spot) => spot[0]));
  const low = min(...outline.map((spot) => spot[1]));
  const top = max(...outline.map((spot) => spot[1]));
  const mesh2 = createMesh();
  for (const [outline, color] of pieces) {
    mesh2.color(color).flat(
      outline.map(([x, y]): Vec3 => [x, y, -depth]),
      [0, 0, 1],
      outline.map(([x, y]): Vec2 => [(x - left) / (right - left), (y - low) / (top - low)])
    );
  }
  mesh.join(mesh2, matrix);
};

// ガラスの平均の色から、壁に落ちる光の色を決める
export const reflectedColor = (mean: Vec3, share = 0.65): Vec3 => {
  const most = max(...mean) || 1;
  const pale = (part: number) => 1 - share + (share * part) / most;
  const point: Vec3 = [pale(mean[0]), pale(mean[1]), pale(mean[2])];
  const brightness = mean.reduce(
    (sum, part, channel) => sum + [0.3, 0.55, 0.15][channel] * part ** 1.5 * point[channel],
    0
  );
  const scale = min(1, 0.27 / brightness);
  return [point[0] * scale, point[1] * scale, point[2] * scale];
};

export const nearestPane = (picture: PictureName, x: number, y: number): { box: Pane; mean: Vec3 } => {
  const distanceTo = (pane: Pane) => hypot((pane[0] + pane[2]) / 2 - x, (pane[1] + pane[3]) / 2 - y);
  const box = PICTURE_PANES[picture].reduce((best, pane) => (distanceTo(pane) < distanceTo(best) ? pane : best));
  return { box, mean: meanColor(box) };
};

export const glazeOpenings = (
  mesh: Mesh,
  picture: PictureName,
  matrix: Matrix4,
  outlines: Vec2[][],
  depth: number,
  options: { part?: Vec4; flip?: boolean } = {},
  warmth: Vec3 = [1, 1, 1]
) => {
  const mesh2 = createMesh();
  matchPanes(picture, outlines, options).forEach(({ uv, mean }, index) => {
    const [r, g, b] = reflectedColor(mean);
    const warm = mean[0] > mean[2] * 1.3 && mean[0] > mean[1] * 0.8;
    mesh2.color(warm ? [r * warmth[0], g * warmth[1], b * warmth[2]] : [r, g, b]).flat(
      outlines[index].map(([x, y]): Vec3 => [x, y, -depth]),
      [0, 0, 1],
      outlines[index].map(uv)
    );
  });
  mesh.join(mesh2, matrix);
};

export const splay = (cut: Mesh, outline: Vec2[], outline2: Vec2[], innerX: number, outerX: number, steps: number) => {
  const segments = outline.length - 1;
  return cut.sheet(segments, steps, (along, across) => {
    const corner = Math.round(along * segments);
    const share = 1 - cos((across * PI) / 2);
    return [
      lerp(innerX, outerX, sin((across * PI) / 2)),
      lerp(outline[corner][1], outline2[corner][1], share),
      lerp(outline[corner][0], outline2[corner][0], share)
    ];
  });
};

export const splineThrough = (outline: Vec2[], steps: number): Vec2[] =>
  new SplineCurve(outline.map(([x, y]) => new Vector2(x, y))).getPoints(steps).map((spot): Vec2 => [spot.x, spot.y]);

export const prism = (mesh: Mesh, outline: Vec2[], low: number, high: number, capped = true) => {
  mesh.upright(outline, low, high).level(outline, low, -1);
  return capped ? mesh.level(outline, high, 1) : mesh;
};

export const spotsAlong = (outline: Vec2[], gap: number, first = gap / 2): Standing[] => {
  const found: Standing[] = [];
  let ahead = first;
  for (let i = 1; i < outline.length; i++) {
    const spot = outline[i - 1];
    const spot2 = outline[i];
    const distance = hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
    for (; ahead <= distance; ahead += gap) {
      found.push({
        at: [lerp(spot[0], spot2[0], ahead / distance), lerp(spot[1], spot2[1], ahead / distance)],
        turn: atan(spot2[0] - spot[0], spot2[1] - spot[1])
      });
    }
    ahead -= distance;
  }
  return found;
};

export const standAlong = (carved: Mesh, mesh: Mesh, spots: Standing[], x = 0) => {
  for (const { at, turn } of spots) {
    carved.join(mesh, placed(at[0], x, at[1], turn));
  }
  return carved;
};

export const cylinder = (
  mesh: Mesh,
  [x, y]: Vec2,
  low: number,
  top: number,
  radius: number,
  sides = 14,
  capped = false
) => {
  const ringAt = (y: number): Vec2 => [radius, y];
  mesh.lathe(x, 0, y, [ringAt(low), ringAt(top)], sides).level(ring(x, y, radius, radius, sides), low, -1);
  return capped ? mesh.level(ring(x, y, radius, radius, sides), top, 1) : mesh;
};

export const railing = (iron: Mesh, outline: Vec2[], y: number, high: number, options: RailingOptions = {}) => {
  const { bars = 1, gap = 1.2, thick = 0.022, sides = 4 } = options;
  const lineAt = (y: number): Vec3[] => outline.map(([x, z]): Vec3 => [x, y, z]);
  iron.tube(lineAt(y + high), thick, sides);
  for (let i = 1; i <= bars; i++) {
    iron.tube(lineAt(y + (high * i) / (bars + 1)), thick * 0.6, 3);
  }
  for (const { at } of spotsAlong(outline, gap, options.first ?? 0.1)) {
    iron.rod([at[0], y, at[1]], [at[0], y + high, at[1]], thick, thick, sides);
  }
  return iron;
};

export const bowed = (outline: Vec2[], bulge: number, steps: number): Vec2[] => {
  const outline2: Vec2[] = [outline[0]];
  for (let i = 1; i < outline.length; i++) {
    const spot = outline[i - 1];
    const spot2 = outline[i];
    const distance = hypot(spot2[0] - spot[0], spot2[1] - spot[1]) || 1;
    const normalX = (spot2[1] - spot[1]) / distance;
    const normalY = -(spot2[0] - spot[0]) / distance;
    for (let j = 1; j <= steps; j++) {
      const share = j / steps;
      const out = bulge * 4 * share * (1 - share);
      outline2.push([lerp(spot[0], spot2[0], share) + normalX * out, lerp(spot[1], spot2[1], share) + normalY * out]);
    }
  }
  return outline2;
};

export const towards = (outline: Vec2[], [x, y]: Vec2, distance: number): Vec2[] =>
  outline.map(([fromX, fromY]): Vec2 => {
    const aimY = max(y, fromY);
    const share = min(0.95, distance / (hypot(x - fromX, aimY - fromY) || 1));
    return [lerp(fromX, x, share), lerp(fromY, aimY, share)];
  });

export const ribbedHood = (
  mesh: Mesh,
  outline: Vec2[],
  ribs: number,
  outline2: Vec2[],
  spot?: Vec2,
  taper = 0,
  outline3: Vec2[] = outline
) => {
  const last = outline2.length - 1;
  const outlines = outline2.map(([distance], index): Vec2[] => {
    const share = min(1, (1.6 * index) / last);
    const outline2 =
      outline3 === outline
        ? outline
        : outline.map(
            ([x, y], index): Vec2 => [lerp(x, outline3[index][0], share), lerp(y, outline3[index][1], share)]
          );
    if (distance) {
      return spot ? towards(outline2, spot, distance) : offsetOutline(outline2, distance);
    }
    return outline2;
  });
  const springY = outline2[0][1];
  const strength = (at: number) => {
    const share = at / (outline.length - 1);
    return taper ? min(1, 0.4 + (0.6 * min(share, 1 - share)) / taper) : 1;
  };
  for (let start = 0; start + 1 < outline.length; start += ribs) {
    const columns = min(ribs, outline.length - 1 - start);
    mesh.sheet(
      columns,
      last,
      (across, up) => {
        const row = Math.round(up * last);
        const [x, z] = outlines[row][start + Math.round(across * columns)];
        return [x, springY - (springY - outline2[row][1]) * strength(start + Math.round(across * columns)), z];
      },
      { flip: true }
    );
  }
  return mesh;
};

export const floorVent = (iron: Mesh, x: number, z: number, high: boolean) => {
  iron.rod([x, 0.62, z], [x - 0.3, 0.62, z], 0.03, 0.03, 4);
  const slats = high ? 7 : 4;
  for (let i = 0; i < slats; i++) {
    const angle = (i / slats) * TAU;
    const at = (radius: number, y: number): Vec3 => [x - 0.3 + cos(angle) * radius, y, z + sin(angle) * radius];
    iron.rod(at(0.04, 0.34), at(0.1, 0.86), 0.022, 0.028, high ? 5 : 3);
    iron.rod(at(0.1, 0.86), at(0.22, 1.12), 0.028, 0.04, high ? 5 : 3, high);
  }
};

export const evenSteps = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, index) => lerp(from, to, index / count));
