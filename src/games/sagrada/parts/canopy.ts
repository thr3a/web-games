// 祭壇の上に吊られた七角形の天蓋。

import type { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { add, hash, lerp, mix3, normalize, scale3, subtract, TAU } from '../math';
import { createMesh, type Mesh, placed } from '../mesh';
import type { Model } from '../model';
import type { CanopyRing } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';

const CANOPY_TILT = (13.4 * Math.PI) / 180;

const CANOPY_CENTER = { x: 0.04, y: 9.54, z: -15.05 };

const CANOPY_RINGS = {
  low: { r: 2.46, n: 0 },
  top: { r: 2.45, n: 0.305 },
  inLow: { r: 2.18, n: -0.065 },
  inTop: { r: 2.03, n: 0.12 },
  hole: { r: 0.41, n: 1.15 },
  cord: { r: 2.353, n: -0.01 }
};

const canopyPoint = (across: number, along: number, up = 0): Vec3 => [
  CANOPY_CENTER.x + across,
  CANOPY_CENTER.y + along * Math.sin(CANOPY_TILT) + up * Math.cos(CANOPY_TILT),
  CANOPY_CENTER.z + along * Math.cos(CANOPY_TILT) - up * Math.sin(CANOPY_TILT)
];

export const canopyCorner = (corner: number, { r, n }: CanopyRing): Vec3 => {
  const turn = (corner / 7) * TAU;
  const along = Math.cos(turn) * r;
  return canopyPoint(Math.sin(turn) * r, along, r < 2.3 ? n - along * 0.016 : n);
};

const raised = (point: Vec3, lift: number): Vec3 => [
  point[0],
  point[1] + lift * Math.cos(CANOPY_TILT),
  point[2] - lift * Math.sin(CANOPY_TILT)
];

const onCanopy = (side: number, share: number, ring: CanopyRing, lift = 0): Vec3 =>
  raised(mix3(canopyCorner(side, ring), canopyCorner(side + 1, ring), share), lift);

const beyondRing = (from: CanopyRing, to: CanopyRing, length: number): CanopyRing => {
  const share = length / Math.hypot(to.r - from.r, to.n - from.n);
  return { r: to.r + (to.r - from.r) * share, n: to.n + (to.n - from.n) * share };
};

const TAB_HEIGHT = 0.08;

const PANEL_EDGES = { out: [0.122, 0.375, 0.61, 0.865], in: [0.075, 0.387, 0.637, 0.925] };

const LEFT_WORDS: Vec2 = [0.084, 0.378];

const MIDDLE_WORDS: Vec2 = [0.394, 0.608];

const RIGHT_WORDS: Vec2 = [0.624, 0.918];

const bandCell = (row: number, [y, z]: Vec2): Vec3 => [row, y, z];

const LATE_WORDS: Vec2 = [0.602, 0.918];

const SMALL_CORNER = bandCell(10, [0.004, 0.071]);

const thirdCell = (row: number, which: number): Vec3 => bandCell(row, [which * 0.294 + 0.004, which * 0.294 + 0.29]);

const cornerCell = (which: number): Vec3 => bandCell(14, [which * 0.1797 + 0.004, which * 0.1797 + 0.176]);

const OUTER_TEXTS = [
  { words: [bandCell(1, LEFT_WORDS), bandCell(1, MIDDLE_WORDS), bandCell(1, RIGHT_WORDS)], corner: cornerCell(0) },
  { words: [bandCell(2, LEFT_WORDS), bandCell(2, MIDDLE_WORDS), bandCell(2, RIGHT_WORDS)], corner: cornerCell(1) },
  { words: [thirdCell(12, 2), bandCell(3, MIDDLE_WORDS), thirdCell(12, 1)], corner: bandCell(3, [0.765, 0.924]) },
  { words: [bandCell(4, LEFT_WORDS), bandCell(4, MIDDLE_WORDS), bandCell(4, RIGHT_WORDS)], corner: cornerCell(2) },
  {
    words: [bandCell(5, RIGHT_WORDS), bandCell(5, MIDDLE_WORDS), bandCell(6, LEFT_WORDS)],
    corner: bandCell(5, LEFT_WORDS)
  },
  { words: [thirdCell(12, 0), bandCell(0, MIDDLE_WORDS), thirdCell(12, 0)], corner: bandCell(6, RIGHT_WORDS) },
  { words: [bandCell(0, LEFT_WORDS), bandCell(6, MIDDLE_WORDS), bandCell(0, RIGHT_WORDS)], corner: cornerCell(3) }
];

const SHARED_WORDS = bandCell(9, [0.418, 0.578]);

const INNER_TEXTS = [
  { words: [bandCell(10, LEFT_WORDS), SHARED_WORDS, bandCell(10, LATE_WORDS)], corner: SMALL_CORNER },
  { words: [thirdCell(13, 1), SHARED_WORDS, thirdCell(13, 2)], corner: SMALL_CORNER },
  { words: [bandCell(9, [0.728, 0.918]), SHARED_WORDS, thirdCell(13, 0)], corner: bandCell(7, [0.105, 0.183]) },
  { words: [bandCell(9, LEFT_WORDS), SHARED_WORDS, bandCell(9, [0.606, 0.722])], corner: cornerCell(4) },
  { words: [bandCell(7, [0.7, 0.918]), SHARED_WORDS, bandCell(8, LEFT_WORDS)], corner: bandCell(8, [0.675, 0.855]) },
  { words: [bandCell(0, LEFT_WORDS), SHARED_WORDS, bandCell(7, LEFT_WORDS)], corner: bandCell(7, [0.105, 0.183]) },
  { words: [bandCell(11, LEFT_WORDS), SHARED_WORDS, bandCell(11, LATE_WORDS)], corner: SMALL_CORNER }
];

const PLAIN_CELL: Vec3 = [2, 0.012, 0.066];

const CANOPY_COLORS = {
  back: [1.32, 0.7, 0.27],
  white: [2.4, 1.7, 1],
  frame: [0.09, 0.073, 0.042],
  brass: [0.189, 0.104, 0.034],
  strut: [0.042, 0.029, 0.017],
  rib: [0.45, 0.22, 0.02],
  cloth: {
    pale: [0.285, 0.156, 0.058],
    tan: [0.155, 0.087, 0.03],
    ochre: [0.182, 0.089, 0.01],
    dark: [0.092, 0.053, 0.007]
  }
} satisfies Literal;

const turnedShape = (lampMesh: Mesh, rings: [number, number, Vec3][], sides: number) => {
  const stride = sides + 1;
  const corners = lampMesh.corners;
  for (const [radius, y, point] of rings) {
    lampMesh.color(point);
    for (let i = 0; i <= sides; i++) {
      const angle = (-i / sides) * TAU;
      lampMesh.corner([Math.cos(angle) * radius, y, Math.sin(angle) * radius], [Math.cos(angle), 0, Math.sin(angle)]);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const low = corners + i * stride + j;
      const high = corners + (i + 1) * stride + j;
      lampMesh.tri(high, high + 1, low + 1);
      lampMesh.tri(high, low + 1, low);
    }
  }
};

const buildCanopyBand = (model: Model, lampMesh: Mesh) => {
  const bandMesh = createMesh();
  const addRods = (points: Vec3[], point: Vec3, radius = 0.011) => {
    lampMesh.color(point);
    for (let i = 1; i < points.length; i++) {
      lampMesh.rod(points[i - 1], points[i], radius, radius, model.high ? 4 : 3);
    }
  };
  const addPanel = (points: Vec3[], outline: Vec2[], point: Vec3, point2: Vec3, point3: Vec3 = CANOPY_COLORS.back) => {
    const [row, left, right] = point2 ?? PLAIN_CELL;
    bandMesh.flat(
      points,
      point,
      outline.map(([share, share2]): Vec2 => [lerp(left, right, share), row + lerp(0.045, 0.955, share2)])
    );
    lampMesh.color(scale3(point3, 0.8 + 0.2 * hash(points[0][0], points[0][1]))).flat(
      points.map((point2) => add(point2, point, -0.006)),
      [-point[0], -point[1], -point[2]]
    );
  };
  for (let i = 0; i < 7; i++) {
    const angle = ((i + 0.5) / 7) * TAU;
    const point = normalize(subtract(canopyPoint(Math.sin(angle), Math.cos(angle)), canopyPoint(0, 0)));
    const point2 = normalize(subtract(canopyPoint(0, 0, -0.55), canopyPoint(Math.sin(angle), Math.cos(angle))));
    const outerTexts = OUTER_TEXTS[i];
    const innerTexts = INNER_TEXTS[i];
    for (let j = 0; j < 3; j++) {
      for (const [rings, edges, point3, point4, point5, inner] of [
        [[CANOPY_RINGS.low, CANOPY_RINGS.top], PANEL_EDGES.out, point, outerTexts.words[j], CANOPY_COLORS.frame, false],
        [
          [CANOPY_RINGS.inLow, CANOPY_RINGS.inTop],
          PANEL_EDGES.in,
          point2,
          innerTexts.words[2 - j],
          CANOPY_COLORS.brass,
          true
        ]
      ] satisfies Literal) {
        const from = edges[j];
        const to = edges[j + 1];
        const outline: Vec2[] =
          j === 1
            ? [
                [1, 0],
                [0.83, TAB_HEIGHT],
                [0.17, TAB_HEIGHT],
                [0, 0]
              ]
            : [
                [1, 0],
                [0, 0]
              ];
        const points: Vec3[] = [
          onCanopy(i, from, rings[0]),
          onCanopy(i, to, rings[0]),
          ...outline.map(([share, drop]) => onCanopy(i, lerp(from, to, share), beyondRing(rings[0], rings[1], drop)))
        ];
        const outline2: Vec2[] = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1]
        ];
        const point = inner ? CANOPY_COLORS.back : CANOPY_COLORS.white;
        const outline3 = inner ? outline2.map(([u2, v2]): Vec2 => [1 - u2, v2]) : outline2;
        addPanel([points[0], points[1], points[2], points[points.length - 1]], outline3, point3, point4, point);
        if (j === 1) {
          addPanel(points.slice(2), outline2, point3, PLAIN_CELL, point);
        }
        addRods(points.slice(2), point5);
        addRods([points[1], points[2]], point5);
        if (!j) {
          addRods([points[0], points[points.length - 1]], point5);
        }
      }
    }
    for (let j = 0; j < 4; j++) {
      const from = j / 4;
      const to = (j + 1) / 4;
      lampMesh
        .color(scale3(CANOPY_COLORS.back, 0.85 + 0.3 * hash(i, j, 21)))
        .flat(
          [
            onCanopy(i, from, CANOPY_RINGS.inTop),
            onCanopy(i, to, CANOPY_RINGS.inTop),
            onCanopy(i, to, CANOPY_RINGS.top),
            onCanopy(i, from, CANOPY_RINGS.top)
          ],
          [0, -1, 0]
        );
    }
    const point3 = canopyCorner(i, CANOPY_RINGS.low);
    const height = CANOPY_RINGS.top.n - CANOPY_RINGS.low.n + 0.05;
    const points: Vec3[] = [
      onCanopy(i - 1, PANEL_EDGES.out[3], CANOPY_RINGS.low),
      onCanopy(i - 1, PANEL_EDGES.out[3], CANOPY_RINGS.top)
    ];
    const points2: Vec3[] = [
      onCanopy(i, PANEL_EDGES.out[0], CANOPY_RINGS.low),
      onCanopy(i, PANEL_EDGES.out[0], CANOPY_RINGS.top)
    ];
    const point4 = onCanopy(i - 1, 0.945, CANOPY_RINGS.top, 0.05);
    const point5 = onCanopy(i, 0.055, CANOPY_RINGS.top, 0.05);
    const angle2 = (i / 7) * TAU;
    const point6 = normalize(subtract(canopyPoint(Math.sin(angle2), Math.cos(angle2)), canopyPoint(0, 0)));
    const share = (height - 0.05) / height;
    addPanel(
      [points[0], point3, point4, points[1]],
      [
        [0, 0],
        [0.5, 0],
        [0.32, 1],
        [0, share]
      ],
      point6,
      outerTexts.corner
    );
    addPanel(
      [point3, point5, point4],
      [
        [0.5, 0],
        [0.68, 1],
        [0.32, 1]
      ],
      point6,
      outerTexts.corner
    );
    addPanel(
      [point3, points2[0], points2[1], point5],
      [
        [0.5, 0],
        [1, 0],
        [1, share],
        [0.68, 1]
      ],
      point6,
      outerTexts.corner
    );
    addRods([points[1], point4, point5, points2[1]], CANOPY_COLORS.frame);
    addRods([canopyCorner(i, CANOPY_RINGS.low), canopyCorner(i + 1, CANOPY_RINGS.low)], CANOPY_COLORS.frame, 0.017);
    if (model.high) {
      for (const point of [point4, point5]) {
        addRods([add(point3, point6, 0.004), point], scale3(CANOPY_COLORS.back, 0.3), 0.005);
      }
    }
    const point7 = onCanopy(i - 1, PANEL_EDGES.in[3], CANOPY_RINGS.inLow);
    const point8 = onCanopy(i, PANEL_EDGES.in[0], CANOPY_RINGS.inLow);
    const point9 = onCanopy(i - 1, PANEL_EDGES.in[3], CANOPY_RINGS.inTop);
    const point10 = onCanopy(i, PANEL_EDGES.in[0], CANOPY_RINGS.inTop);
    addPanel(
      [point7, point8, point10, point9],
      [
        [1, 0],
        [0, 0],
        [0, 1],
        [1, 1]
      ],
      normalize(subtract(canopyPoint(0, 0, -0.55), canopyPoint(Math.sin(angle2), Math.cos(angle2)))),
      innerTexts.corner
    );
    addRods([point9, point10], CANOPY_COLORS.brass);
    addRods([point7, point8, onCanopy(i, PANEL_EDGES.in[3], CANOPY_RINGS.inLow)], CANOPY_COLORS.brass, 0.015);
    const struts = model.high ? 9 : 5;
    for (let j = 0; j < struts; j++) {
      const share = (j + 0.5) / struts;
      const point = onCanopy(i, lerp(PANEL_EDGES.in[0], PANEL_EDGES.in[3], share), CANOPY_RINGS.inLow);
      for (const side of [-1, 1]) {
        addRods([onCanopy(i, share + (side * 0.36) / struts, CANOPY_RINGS.low), point], CANOPY_COLORS.strut, 0.0062);
      }
    }
    lampMesh.color([3, 2, 1.1]);
    lampMesh.ball(canopyCorner(i, { r: 2.4, n: 0 }), 0.04, 0.05, 0.04, model.high ? 8 : 5);
  }
  model.add(MATERIALS.band, bandMesh);
};

const buildCanopyCloth = (model: Model, lampMesh: Mesh) => {
  const { pale, tan, ochre, dark } = CANOPY_COLORS.cloth;
  const rows = model.high ? 8 : 4;
  const rimAt = (side: number, along: number): Vec3 => {
    const cornerAt = (corner: number, share: number): Vec3 =>
      mix3(onCanopy(corner - 1, 0.925, CANOPY_RINGS.inTop), onCanopy(corner, 0.075, CANOPY_RINGS.inTop), share);
    if (along < 0.075) return cornerAt(side, 0.5 + (along / 0.075) * 0.5);
    if (along > 1 - 0.075) return cornerAt(side + 1, ((along - 1 + 0.075) / 0.075) * 0.5);
    const tabFrom = PANEL_EDGES.in[1];
    const tabTo = PANEL_EDGES.in[2];
    const rise = Math.min(1, Math.max(0, Math.min(along - tabFrom, tabTo - along) / ((tabTo - tabFrom) * 0.17)));
    return onCanopy(side, along, beyondRing(CANOPY_RINGS.inLow, CANOPY_RINGS.inTop, 0.004 + TAB_HEIGHT * rise));
  };
  const clothAt = (side: number, along: number, share: number): Vec3 => {
    const middle = 4 * along * (1 - along);
    const sag = Math.sin(Math.PI * share ** 0.8) * (0.02 + 0.07 * middle);
    const ripple = Math.sin(along * 47 + side * 2) * 0.012 * Math.sin(Math.PI * share) * middle;
    return raised(mix3(rimAt(side, along), onCanopy(side, along, CANOPY_RINGS.hole), share), ripple - sag);
  };
  const points: Vec3[] = [pale, tan, pale, ochre, pale, dark, tan, pale, ochre, tan, pale, dark];
  for (let i = 0; i < 7; i++) {
    const values = Array.from({ length: 6 }, (_, index) => 0.6 + hash(i, index, 2) * 0.9);
    const total = values.reduce((sum, width) => sum + width);
    let from = 0;
    values.forEach((width, index) => {
      const to = from + width / total;
      const point = points[(i * 5 + index) % points.length];
      const columns = model.high ? 4 : 2;
      const corners = lampMesh.corners;
      for (let j = 0; j <= rows; j++) {
        for (let k = 0; k <= columns; k++) {
          const along = lerp(from, to, k / columns);
          const down = j / rows;
          lampMesh.color(
            scale3(
              point,
              (1.16 - 0.34 * down) * (1 + 0.13 * Math.sin(along * 47 + i * 2 + 1.2) * Math.sin(Math.PI * down))
            )
          );
          lampMesh.corner(clothAt(i, along, down), [0, -1, 0]);
        }
      }
      for (let j = 0; j < rows; j++) {
        for (let k = 0; k < columns; k++) {
          const low = corners + j * (columns + 1) + k;
          const high = low + columns + 1;
          lampMesh.tri(low, high + 1, low + 1);
          lampMesh.tri(low, high, high + 1);
        }
      }
      from = to;
    });
    lampMesh
      .color(CANOPY_COLORS.rib)
      .rod(add(rimAt(i, 0), [0, -0.01, 0]), add(canopyCorner(i, CANOPY_RINGS.hole), [0, -0.01, 0]), 0.013, 0.013, 4);
    lampMesh
      .color(CANOPY_COLORS.brass)
      .rod(canopyCorner(i, CANOPY_RINGS.hole), canopyCorner(i + 1, CANOPY_RINGS.hole), 0.02, 0.02, 4);
    for (const [along, down] of [
      [0.2, 0.17],
      [0.52, 0.2],
      [0.8, 0.15],
      [0.34, 0.45],
      [0.7, 0.5]
    ].slice(0, model.high ? 5 : 3)) {
      const point = clothAt(i, along + (hash(i, along * 9) - 0.5) * 0.08, down + (hash(i, down * 7, 3) - 0.5) * 0.1);
      const turn = hash(i, along * 5, down) * 6;
      const petalPoint = (step: number, radius: number): Vec3 => [
        point[0] + Math.cos(turn + (step / 10) * TAU) * radius,
        point[1] - 0.02,
        point[2] + Math.sin(turn + (step / 10) * TAU) * radius
      ];
      lampMesh.color([0.029, 0.02, 0.012]);
      for (let step = 0; step < 10; step += 2) {
        lampMesh.flat(
          [point, petalPoint(step - 1, 0.018), petalPoint(step, 0.045), petalPoint(step + 1, 0.018)],
          [0, -1, 0]
        );
      }
      lampMesh.color([0.319, 0.223, 0.126]).ball([point[0], point[1] - 0.02, point[2]], 0.012, 0.008, 0.012, 4);
    }
  }
};

const buildGrapes = (point: Vec3, high: boolean) => {
  const mesh = createMesh();
  const [columns, rows] = high ? [12, 11] : [6, 6];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      const down = i / rows;
      const angle = (-(j % columns) / columns) * TAU;
      const raised2 = (j + i) % 2 === 0;
      const reach = 0.052 * Math.sin(Math.PI * Math.min(1, 0.16 + down * 0.98) ** 0.62) + 0.006;
      const radius = reach * (raised2 ? 1.08 : 0.9);
      mesh.color(scale3(point, (raised2 ? 1.3 : 0.32) * (1.1 - 0.3 * down)));
      mesh.corner(
        [Math.cos(angle) * radius, -0.015 - down * 0.2, Math.sin(angle) * radius * 0.85],
        [Math.cos(angle), 0, Math.sin(angle)]
      );
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const low = i * (columns + 1) + j;
      const high2 = low + columns + 1;
      if ((j + i) % 2) {
        mesh.tri(high2, high2 + 1, low);
        mesh.tri(high2 + 1, low + 1, low);
      } else {
        mesh.tri(high2, low + 1, low);
        mesh.tri(high2, high2 + 1, low + 1);
      }
    }
  }
  return mesh;
};

const buildCanopyVine = (model: Model, ironMesh: Mesh) => {
  const mesh = createMesh();
  const bronzeMesh = createMesh();
  const grapes = (
    [
      [0.03, 0.019, 0.02],
      [0.275, 0.285, 0.024],
      [0.42, 0.24, 0.007],
      [0.165, 0.036, 0.024]
    ] satisfies Literal
  ).map((point): { body: Mesh; at: Matrix4[] } => ({ body: buildGrapes(point, model.high), at: [] }));
  const outline: Vec2[] = model.high
    ? [
        [0, 0],
        [0.035, 0.028],
        [0.075, 0.012],
        [0.062, -0.02],
        [0.088, -0.06],
        [0.05, -0.068],
        [0.045, -0.105],
        [0.018, -0.1],
        [0, -0.145]
      ]
    : [
        [0, 0],
        [0.075, 0.012],
        [0.088, -0.06],
        [0, -0.145]
      ];
  for (const side of [-1, 1]) {
    for (let i = 1; i < outline.length - 1; i++) {
      const points = [outline[0], outline[i], outline[i + 1]].map(
        ([x, y]): Vec3 => [x * side, y, Math.abs(x) * 0.45 - y * 0.2]
      );
      mesh.flat(points, [0, 0, 1]);
      mesh.flat(points, [0, 0, -1]);
    }
  }
  const leafPlaces: Matrix4[] = [];
  const vinePoint = (side: number, share: number, share2: number, lift: number): Vec3 => {
    const point = mix3(
      onCanopy(side, share, CANOPY_RINGS.low),
      onCanopy(side, lerp(0.05, 0.95, share), CANOPY_RINGS.inLow),
      share2
    );
    return raised(point, lift);
  };
  for (let i = 0; i < 7; i++) {
    const angle = ((i + 0.5) / 7) * TAU;
    const bunches = model.high ? 12 : 8;
    const steps = model.high ? 24 : 8;
    bronzeMesh.tube(
      Array.from({ length: steps + 1 }, (_, index) =>
        vinePoint(
          i,
          index / steps,
          0.32 + Math.sin(index * 1.1 + i) * 0.2,
          -0.05 + Math.sin(index * 0.8 + i * 2) * 0.03
        )
      ),
      0.007,
      3
    );
    for (let j = 0; j < bunches; j++) {
      const along = (j + 0.3 + hash(i, j) * 0.4) / bunches;
      const point = vinePoint(
        i,
        along,
        j % 2 ? 0.05 + hash(i, j, 1) * 0.2 : 0.5 + hash(i, j, 1) * 0.35,
        -0.045 - hash(i, j, 7) * 0.07
      );
      const kind = hash(i * 3.1, j * 1.7, 4);
      grapes[kind < 0.27 ? 0 : kind < 0.62 ? 1 : kind < 0.95 ? 2 : 3].at.push(
        placed(point[0], point[1], point[2], angle + hash(j, i) * 3, 0.85 + hash(i, j, 2) * 0.35)
      );
      if (!model.high && j % 2) continue;
      const point2 = vinePoint(i, along + 0.5 / bunches, 0.1 + hash(i, j, 3) * 0.6, -0.03 - hash(i, j, 5) * 0.09);
      leafPlaces.push(
        placed(point2[0], point2[1], point2[2], angle + (hash(i, j, 6) - 0.5) * 2.4, 0.7 + hash(i, j, 8) * 0.4)
      );
    }
    const stalks = model.high ? 9 : 5;
    for (let j = 0; j < stalks; j++) {
      const point = onCanopy(i, (j + 0.2 + hash(i, j, 9) * 0.6) / stalks, CANOPY_RINGS.top);
      const height = 0.45 + hash(i, j, 10) * 0.4;
      const leanX = (hash(i, j, 11) - 0.5) * 0.3;
      const leanZ = (hash(i, j, 12) - 0.5) * 0.3;
      const stalkPoint = (share: number): Vec3 => [
        point[0] + leanX * share * share,
        point[1] + height * share,
        point[2] + leanZ * share * share
      ];
      bronzeMesh.tube(
        model.high ? [stalkPoint(0), stalkPoint(0.35), stalkPoint(0.7), stalkPoint(1)] : [stalkPoint(0), stalkPoint(1)],
        0.0042,
        3
      );
      const point2 = normalize(subtract(stalkPoint(1), stalkPoint(0.8)));
      bronzeMesh.tube(
        [stalkPoint(1), add(stalkPoint(1), point2, 0.05), add(stalkPoint(1), point2, 0.13)],
        [0.009, 0.017, 0.005],
        model.high ? 4 : 3
      );
      if (model.high) {
        for (let k = 0; k < 3; k++) {
          const at = 0.3 + k * 0.2 + hash(i, j, k) * 0.1;
          const turn = hash(j, k, i) * TAU;
          const wayX = Math.cos(turn);
          const wayZ = Math.sin(turn);
          const point = stalkPoint(at);
          const length = 0.13 + hash(k, j, i) * 0.08;
          const points: Vec3[] = [
            point,
            add(point, [wayX * length * 0.5, length * 0.5, wayZ * length * 0.5]),
            add(point, [wayX * length, length * 0.35, wayZ * length])
          ];
          const point2: Vec3 = [-wayZ * 0.008, 0, wayX * 0.008];
          for (const side of [1, -1]) {
            bronzeMesh.flat(
              [
                subtract(points[0], point2),
                add(points[0], point2),
                add(points[1], point2),
                subtract(points[1], point2)
              ],
              [wayX * -side, side, wayZ * -side]
            );
            bronzeMesh.flat(
              [subtract(points[1], point2), add(points[1], point2), points[2]],
              [wayX * side * 0.2, side, wayZ * side * 0.2]
            );
          }
        }
      }
    }
  }
  for (const { body, at } of grapes) {
    model.many(MATERIALS.lamp, body, at);
  }
  for (const matrix of leafPlaces) {
    ironMesh.join(mesh, matrix);
  }
  model.add(MATERIALS.bronze, bronzeMesh);
};

const buildCanopyLamps = (model: Model, ironMesh: Mesh) => {
  const lampMesh = createMesh();
  const point: Vec3 = [0.74, 0.25, 0];
  const point2: Vec3 = [0.4, 0.12, 0];
  const point3: Vec3 = [0.033, 0.019, 0.007];
  turnedShape(
    lampMesh,
    model.high
      ? [
          [0.066, 0.205, [0.1, 0.035, 0.004]],
          [0.081, 0.202, [0.191, 0.066, 0.005]],
          [0.082, 0.186, [0.22, 0.075, 0.005]],
          [0.075, 0.178, point3],
          [0.076, 0.164, point3],
          [0.072, 0.158, point2],
          [0.068, 0.137, point],
          [0.055, 0.108, point],
          [0.038, 0.085, [0.55, 0.165, 0]],
          [0.026, 0.066, point2],
          [0.02, 0.036, [0.25, 0.075, 0.005]],
          [0.017, 0.012, [0.08, 0.02, 0.006]],
          [0.003, 0, [0.05, 0.012, 0.004]]
        ]
      : [
          [0.076, 0.205, [0.191, 0.066, 0.005]],
          [0.075, 0.17, point3],
          [0.068, 0.137, point],
          [0.027, 0.063, point2],
          [0.004, 0, [0.06, 0.015, 0.005]]
        ],
    model.high ? 12 : 7
  );
  const outline: Vec2[] = [
    [0, 0.55],
    [0.14, 0.5],
    [0.23, 0.53],
    [0.337, 0.6],
    [0.495, 0.635],
    [0.658, 0.645],
    [0.845, 0.7],
    [1.11, 0.8],
    [1.2, 0.82],
    [1.458, 0.95],
    [1.804, 1.05],
    [3.1, 1.35],
    [3.5, 1.39]
  ];
  const dropAt = (along: number) => {
    const next = Math.max(
      1,
      outline.findIndex(([at]) => at >= along)
    );
    const spot = outline[next - 1];
    const spot2 = outline[next];
    return lerp(spot[1], spot2[1], (along - spot[0]) / (spot2[0] - spot[0]));
  };
  const layout = [
    [0.14, 0.23, 0.337, 0.495, 0.658, 0.755, 0.845],
    [0.11, 0.2, 0.293, 0.458, 0.608, 0.69, 0.804],
    [0.13, 0.23, 0.33, 0.52, 0.69, 0.79, 0.88],
    [0.125, 0.217, 0.316, 0.5, 0.65, 0.745, 0.83]
  ];
  const places: Matrix4[] = [];
  const addLamp = (side: number, along: number) => {
    const point = onCanopy(side, along, CANOPY_RINGS.cord);
    const around = side + along > 3.5 ? 7 - side - along : side + along;
    const point2: Vec3 = [point[0], point[1] - dropAt(around), point[2]];
    const x = (side / 7) * TAU + hash(side, along);
    const point3: Vec3 = [point2[0], point2[1] + 0.33, point2[2]];
    places.push(placed(...point2, x, [0.87, 0.92, 0.87]));
    ironMesh.rod(point3, point, 0.0032, 0.0032, 3);
    for (let i = 0; i < (model.high ? 3 : 2); i++) {
      const turn = (i / (model.high ? 3 : 2)) * TAU + x;
      ironMesh.rod(
        [point2[0] + Math.cos(turn) * 0.065, point2[1] + 0.157, point2[2] + Math.sin(turn) * 0.065],
        point3,
        0.0026,
        0.0026,
        3
      );
    }
  };
  addLamp(0, 0);
  for (let i = 0; i < 7; i++) {
    const values = layout[Math.min(i, 6 - i)];
    for (const along of i > 3 ? values.map((value) => 1 - value) : values) {
      addLamp(i, along);
    }
  }
  model.many(MATERIALS.lamp, lampMesh, places);
};

const buildCanopyCables = (ironMesh: Mesh) => {
  const y = 14.9;
  const z = -15;
  const radius = 1.02;
  for (const side of [-1, 1]) {
    const crownPoint = (angle: number): Vec3 => [
      side * (7.5 + Math.sin(angle) * radius),
      y,
      z + Math.cos(angle) * radius
    ];
    const anchor = (corner: number): Vec3 =>
      canopyCorner(side > 0 ? corner : 7 - corner, { r: CANOPY_RINGS.low.r + 0.01, n: 0.16 });
    ironMesh.rod(crownPoint(0.08), anchor(1), 0.011, 0.011, 4);
    ironMesh.rod(crownPoint(Math.PI + 0.12), anchor(2), 0.011, 0.011, 4);
  }
};

export const buildCanopy = (model: Model) => {
  const lampMesh = createMesh();
  const ironMesh = createMesh();
  buildCanopyBand(model, lampMesh);
  buildCanopyCloth(model, lampMesh);
  buildCanopyVine(model, ironMesh);
  buildCanopyLamps(model, ironMesh);
  buildCanopyCables(ironMesh);
  model.add(MATERIALS.lamp, lampMesh);
  model.add(MATERIALS.iron, ironMesh);
};
