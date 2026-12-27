// 受難のファサードの扉と、その外の景色。
import { Matrix4 } from 'three';
import { DOWN, lerp, scale3, smoothstep, UP } from '../math';
import { createMesh, type Mesh } from '../mesh';
import { facet, facingWest, mirrored, moldingAlong, offsetOutline, pairs, rectangle, stainedPanel } from '../outline';
import { colorAlong, colorOf, mixColors, paintedSheet, palette } from '../paintedSheet';
import type { Meshes } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { outdoorPainter } from './nativityDoors';

const { min, max, abs, hypot } = Math;

const PASSION_DOOR = {
  wall: 29.7,
  door: 31,
  back: 31.75,
  z: [0.79, 3.66],
  head: [6.75, 6.5],
  ceiling: 7.88,
  rib: 38.5,
  arch: pairs([
    0.5, 6.78, 0.84, 6.88, 1.05, 7.01, 1.37, 7.18, 1.7, 7.3, 2, 7.35, 2.37, 7.32, 2.7, 7.24, 3, 7.08, 3.33, 6.9, 3.65,
    6.8, 3.9, 6.72, 4.45, 6.48
  ]),
  splay: pairs([38.4, 4.45, 39.75, 4.1, 41.1, 3.66]),
  pier: pairs([38.3, 0.6, 41.1, 0.52]),
  end: 41.1,
  light: { z: [0.62, 3.47], sill: 5.4, top: [6.84, 6.56] },
  way: { z: [0.96, 3.15], top: 2.8 },
  street: 97
};

export const buildPassionDoors = (meshes: Meshes, high: boolean) => {
  buildPassionPorch(meshes, high);
  buildPassionLeaves(meshes);
  const mesh = createMesh();
  paintPorchWalls(mesh, high);
  paintPorchVault(mesh, high);
  paintPorchEnd(mesh, high);
  for (const side of [1, -1]) {
    meshes.out.join(mesh, new Matrix4().makeScale(1, 1, side));
  }
  buildPassionStreet(meshes.out, high);
};

const buildPassionPorch = ({ wall, cut, half }: Meshes, high: boolean) => {
  const { wall: wall2, door } = PASSION_DOOR;
  const inner = 0.83;
  const outer = 3.62;
  const outline: Vec2[] = [
    [inner, 6.65],
    [2.02, 6.95],
    [outer, 6.42]
  ];
  const steps = high ? 5 : 2;
  const rounding = 0.13;
  const outline2 = Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const angle = ((index / steps) * Math.PI) / 2;
    return [wall2 + rounding - Math.cos(angle) * rounding, inner - rounding + Math.sin(angle) * rounding];
  });
  const outline3: Vec2[] = [[door + 0.05, inner - 0.02], ...outline2.slice().reverse()];
  wall.upright([...outline3.map(([x, z]): Vec2 => [x, -z]), ...outline3.slice().reverse()], 0, 6.66);
  for (const side of [1, -1]) {
    facet(
      cut,
      [0, 0, side],
      [
        door + 0.08,
        6.6,
        side * (inner - 0.02),
        wall2,
        6.6,
        side * inner,
        wall2,
        6.66,
        side * inner,
        door + 0.08,
        6.8,
        side * (inner - 0.02)
      ]
    );
  }
  for (const side of [1, -1]) {
    cut.level([[wall2, side * inner], ...outline2.map(([x, z]): Vec2 => [x, side * z])], 6.65, -1);
  }
  const outlines: Vec2[][] = [outline, mirrored(outline)];
  cut.board(
    [...pairs([3.75, 8.6, -3.75, 8.6, -3.75, 6.42]), ...outlines[1].slice().reverse(), ...outlines[0], [3.75, 6.42]],
    [],
    0,
    facingWest(wall2)
  );
  for (const side of [1, -1]) {
    outline.slice(1).forEach(([z1, y1], index) => {
      const [z0, y0] = outline[index];
      const headAt = (z: number) =>
        lerp(
          PASSION_DOOR.head[0],
          PASSION_DOOR.head[1],
          (z - PASSION_DOOR.z[0]) / (PASSION_DOOR.z[1] - PASSION_DOOR.z[0])
        ) - 0.02;
      const steps2 = high ? 4 : 1;
      for (let i = 0; i < steps2; i++) {
        const from = i / steps2;
        const to = (i + 1) / steps2;
        const wallPoint = (share: number): Vec3 => [wall2, lerp(y0, y1, share), side * lerp(z0, z1, share)];
        const doorPoint = (share: number): Vec3 => [
          door + 0.05,
          headAt(lerp(z0, z1, share)),
          side * lerp(z0 - 0.02, z1 + 0.04, share)
        ];
        cut.flat([wallPoint(from), wallPoint(to), doorPoint(to), doorPoint(from)], [-0.3, -1, 0]);
      }
    });
  }
  half.upright(pairs([door + 0.1, 3.66, wall2, 3.62, 29.75, 4.1, 30.4, 5.5, 30.3, 6.1]), 0, 8.6);
};

const buildPassionLeaves = ({ timber, door, steel }: Meshes) => {
  const [inner, outer] = PASSION_DOOR.z;
  const headAt = (z: number) => lerp(PASSION_DOOR.head[0], PASSION_DOOR.head[1], (z - inner) / (outer - inner));
  const pieces2: [Vec2[], string][] = [];
  for (const [left, right] of pairs([0.86, 2.15, 2.26, 3.58])) {
    pieces2.push([
      [
        [left, 5.38],
        [right, 5.38],
        [right, headAt(right) - 0.06],
        [left, headAt(left) - 0.06]
      ],
      '#fff'
    ]);
    pieces2.push([rectangle(left, right, 3.06, 5.29), '#fff']);
  }
  for (const [left, right] of pairs([0.93, 1.49, 1.57, 2.11, 2.29, 2.85, 2.91, 3.46])) {
    for (const [low, high] of pairs([0.51, 1.2, 1.3, 2.01, 2.09, 2.78])) {
      pieces2.push([rectangle(left, right, low, high), '#fff']);
    }
  }
  for (const side of [1, -1]) {
    const onSide = (outline: Vec2[]): Vec2[] => (side > 0 ? outline : mirrored(outline));
    const pieces = pieces2.map(([outline, tint]): [Vec2[], string] => [onSide(outline), tint]);
    timber.board(
      onSide([
        [inner, 0],
        [outer, 0],
        [outer, headAt(outer)],
        [inner, headAt(inner)]
      ]),
      pieces.map(([outline]) => outline),
      0.08,
      facingWest(PASSION_DOOR.door),
      { edge: false }
    );
    for (const [from, to, low, high, proud] of [
      [inner, outer, 2.85, 3.05, 0.03],
      [inner, 0.85, 0, 6.6, 0.02],
      [3.6, outer, 0, 6.45, 0.02],
      [2.165, 2.195, 0.02, 2.85, 0.018],
      [2.205, 2.235, 0.02, 2.85, 0.018]
    ]) {
      timber.box(
        PASSION_DOOR.door - proud,
        PASSION_DOOR.door,
        low,
        high,
        min(side * from, side * to),
        max(side * from, side * to),
        0,
        ['+x']
      );
    }
    stainedPanel(door, facingWest(PASSION_DOOR.door), pieces, 0.05);
  }
  for (const y of [1.22, 1.32, 2.47]) {
    steel.ball([PASSION_DOOR.door - 0.045, y, 2.16], 0.02, 0.02, 0.02, 6);
  }
};

const PORCH_COLORS = {
  near: palette('#48493d', '#5c5d49', '#68674f', '#5b5848'),
  edge: colorOf('#363a3c'),
  lit: palette('#7f8c97', '#8ca4c0', '#7489a6', '#58667c'),
  shade: palette('#4e5663', '#454a55', '#3d3e45'),
  vault: palette('#363731', '#454740'),
  crease: colorOf('#57594e'),
  rib: palette('#59656a', '#6a777c'),
  ceiling: palette('#454846', '#525959', '#7d8b93'),
  pier: palette('#5b5f56', '#6d6a58')
};

const paintPorchWalls = (mesh: Mesh, high: boolean) => {
  const doorX = PASSION_DOOR.door + 0.08;
  const splayX = PASSION_DOOR.splay[0][0];
  const topAt = (share: number) => lerp(5.1, 6.48, share);
  paintedSheet(
    mesh,
    high ? [20, 12] : [6, 4],
    (share, up) => [
      lerp(doorX, splayX, share),
      up * (topAt(share) + 0.15),
      lerp(PASSION_DOOR.z[1], PASSION_DOOR.splay[0][1], share)
    ],
    [0.1, 0, -1],
    (_, _2, [x, y]) => {
      const nearEdge = smoothstep(lerp(1.25, 0.2, y / 6.4), lerp(0.5, 0.02, y / 6.4), splayX - x);
      return mixColors(colorAlong(PORCH_COLORS.near, 1 - y / 6.4), PORCH_COLORS.edge, nearEdge * 0.8);
    },
    1,
    [splayX - doorX, 1]
  );
  const litShare = (along: number, y: number) => {
    const border = along > 0.6 ? lerp(4, 5.35, ((along - 0.6) / 0.4) ** 0.8) : 4 - ((0.6 - along) / 0.3) * 3.4;
    return smoothstep(-0.55, 0.3, y - border);
  };
  const [spot, spot2, spot3] = PASSION_DOOR.splay;
  for (const [spot4, spot5, from, to] of [
    [spot, spot2, 0, 0.5],
    [spot2, spot3, 0.5, 1]
  ] satisfies Literal) {
    paintedSheet(
      mesh,
      high ? [14, 36] : [4, 9],
      (share, up) => [
        lerp(spot4[0], spot5[0], share),
        up * lerp(6.6, 6.78, lerp(from, to, share)),
        lerp(spot4[1], spot5[1], share)
      ],
      [-0.3, 0, -1],
      (share, _, [, y]) => {
        const share2 = lerp(from, to, share);
        const point = scale3(colorAlong(PORCH_COLORS.lit, 1 - (y - 2.2) / 4.4), lerp(0.86, 1.22, share2));
        const point2 = colorAlong(PORCH_COLORS.shade, 1 - y / 5);
        return scale3(mixColors(point2, point, litShare(share2, y)), from ? 1.05 : 0.96);
      },
      2,
      [hypot(spot5[0] - spot4[0], spot5[1] - spot4[1]), 1]
    );
  }
  const [spot4, spot5] = PASSION_DOOR.pier;
  paintedSheet(
    mesh,
    high ? [2, 10] : [1, 4],
    (across, up) => [spot4[0], up * 6.97, across * spot4[1]],
    [-1, 0, 0],
    (_, up) => colorAlong(PORCH_COLORS.pier, 1 - up),
    1,
    [spot4[1], 1]
  );
  paintedSheet(
    mesh,
    high ? [10, 28] : [3, 8],
    (share, up) => [lerp(spot4[0], spot5[0], share), up * lerp(6.85, 6.8, share), lerp(spot4[1], spot5[1], share)],
    [0, 0, 1],
    (along, _, [, y]) =>
      mixColors(
        colorAlong(PORCH_COLORS.shade, 1 - y / 5),
        scale3(colorAlong(PORCH_COLORS.lit, 1 - (y - 2.2) / 4.4), 1.12),
        litShare(along, y)
      ),
    2,
    [spot5[0] - spot4[0], 1]
  );
  paintedSheet(
    mesh,
    high ? [24, 12] : [8, 4],
    (share, across) => [lerp(PASSION_DOOR.door + 0.02, 41.5, share), 0.004, across * 4.45],
    UP,
    (_, _2, [value, , z]) => {
      const lit = smoothstep(34, 41, value) * smoothstep(1.6, 0.5, abs(z - 2.05) - 0.4);
      return mixColors(colorOf('#5a5449'), colorOf('#d9dade'), 0.06 + 0.94 * lit ** 2);
    },
    5,
    [41.5 - PASSION_DOOR.door, 4.45]
  );
};

const paintPorchVault = (mesh: Mesh, high: boolean) => {
  const last = PASSION_DOOR.arch.length - 1;
  const stepsEach = high ? 3 : 1;
  const archAt = (share: number): Vec2 => {
    const at = min(last - 1e-6, share * last);
    const index = Math.floor(at);
    const spot = PASSION_DOOR.arch[index];
    const spot2 = PASSION_DOOR.arch[index + 1];
    return [lerp(spot[0], spot2[0], at - index), lerp(spot[1], spot2[1], at - index)];
  };
  const { rib, ceiling } = PASSION_DOOR;
  const creaseAt = (share: number): Vec3 => [
    lerp(rib - 0.13, 37.1, share ** 1.4),
    lerp(6.61, ceiling, share ** 0.8),
    lerp(4.45, 3.74, share)
  ];
  paintedSheet(
    mesh,
    [last * stepsEach, high ? 5 : 2],
    (along, back) => {
      const [z, y] = archAt(along);
      const [x, , z2] = creaseAt(back);
      return [x, lerp(y + 0.13, ceiling, back ** 0.8), (z * z2) / 4.45];
    },
    [-1, -0.2, 0],
    (_, back) => mixColors(PORCH_COLORS.vault[1], PORCH_COLORS.vault[0], back ** 0.5)
  );
  paintedSheet(
    mesh,
    [1, high ? 5 : 2],
    (across, back) => {
      const [x, , z] = creaseAt(back);
      return [x, lerp(6.91, ceiling, back ** 0.8), (across * 0.5 * z) / 4.45];
    },
    [-1, -0.2, 0],
    (_, back) => colorAlong(PORCH_COLORS.vault, 1 - back)
  );
  paintedSheet(
    mesh,
    high ? [16, 5] : [5, 2],
    (share, up) => {
      const [x2, y2, z2] = creaseAt(up);
      return [
        lerp(PASSION_DOOR.door + 0.08, x2, share),
        lerp(lerp(5.1, ceiling, up ** 0.8), y2, share),
        lerp(lerp(PASSION_DOOR.z[1], 3.2, up ** 4), z2, share) - 0.004 * (1 - share)
      ];
    },
    [0, -0.4, -1],
    (along, up) => mixColors(PORCH_COLORS.vault[0], PORCH_COLORS.vault[1], (1 - up) * 0.4 + along * 0.2)
  );
  facet(mesh.color(PORCH_COLORS.vault[0]), DOWN, [
    PASSION_DOOR.door + 0.08,
    ceiling,
    0,
    37.12,
    ceiling,
    0,
    37.12,
    ceiling,
    3.9,
    PASSION_DOOR.door + 0.08,
    ceiling,
    3.4
  ]);
  mesh.color(PORCH_COLORS.crease).tube(
    (high ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.5, 1]).map((share): Vec3 => {
      const [x2, y2, z2] = creaseAt(share);
      return [x2 - 0.02, y2 - 0.02, z2 - 0.02];
    }),
    0.014,
    high ? 5 : 3
  );
  paintedSheet(
    mesh,
    [last * stepsEach, 1],
    (along, back) => {
      const [z, y] = archAt(along);
      return [rib - 0.13 + back * 0.13, y + 0.14 * (1 - back), z];
    },
    [-1, -1, 0],
    (along) => colorAlong(PORCH_COLORS.rib, abs(along - 0.35) * 1.4)
  );
  paintedSheet(
    mesh,
    [last * stepsEach, high ? 10 : 3],
    (along, share) => {
      const [z, y] = archAt(along);
      const farZ = lerp(0.5, 3.68, (z - 0.5) / 3.95);
      return [
        lerp(rib, PASSION_DOOR.end + 0.1, share),
        lerp(
          y + 0.03 * smoothstep(0, 0.1, share),
          6.88 - 0.075 * (farZ - 0.5),
          smoothstep(0, 1, share) * 0.6 + share * 0.4
        ),
        lerp(z, farZ, share)
      ];
    },
    [0, -1, 0],
    (_, back) => colorAlong(PORCH_COLORS.ceiling, back ** 1.8)
  );
  const outline = pairs([0.78, 6.74, 2.4, 6.6, 3, 6.55, 3.18, 6.53, 3.45, 6.51, 3.67, 6.49, 3.67, 5.1]);
  const outline2 = pairs([0.78, 6.86, 2.4, 6.74, 3, 6.64, 3.18, 6.58, 3.45, 6.45, 3.67, 6.24, 3.67, 5.1]);
  outline.slice(1).forEach(([z3, y3], index) => {
    facet(
      mesh.color(PORCH_COLORS.vault[1]),
      [0, -1, -0.5],
      [
        PASSION_DOOR.door + 0.06,
        outline[index][1],
        outline[index][0],
        PASSION_DOOR.door + 0.06,
        y3,
        z3,
        PASSION_DOOR.back,
        outline2[index + 1][1],
        outline2[index + 1][0],
        PASSION_DOOR.back,
        outline2[index][1],
        outline2[index][0]
      ]
    );
  });
};

const paintPorchEnd = (mesh: Mesh, high: boolean) => {
  const { light, way, end } = PASSION_DOOR;
  const [left, right] = light.z;
  const outline: Vec2[] = [
    [left, light.sill],
    [right, light.sill],
    [right, light.top[1]],
    [left, light.top[0]]
  ];
  const outline2 = pairs([0.5, 5.3, 3.68, 5.3, 3.68, 6.72, 0.5, 6.95]);
  mesh.color('#45525d').board(outline2, [outline], 0, facingWest(end + 0.08));
  const reveals: Vec3[] = [UP, [0, 0, -1], DOWN, [0, 0, 1]];
  outline.forEach(([z, y], index) => {
    const [z2, y2] = outline[(index + 1) % 4];
    mesh.color(['#ffffff', '#c3d6ee', '#56636e', '#9fb4cf'][index]).flat(
      [
        [end + 0.08, y, z],
        [end + 0.08, y2, z2],
        [end + 0.45, y2, z2],
        [end + 0.45, y, z]
      ],
      reveals[index]
    );
  });
  moldingAlong(
    mesh.color('#5f6f7c'),
    offsetOutline(outline, 0.05, true),
    pairs([0, 0, 0, 0.03, 0.03, 0.03, 0.03, 0]),
    facingWest(end + 0.08),
    true
  );
  const wallLeft = 0.48;
  const wallRight = 3.6;
  const points = palette('#54647e', '#3a4963', '#2d3850', '#262d40', '#222636');
  paintedSheet(
    mesh,
    high ? [8, 14] : [2, 5],
    (share, share2) => [
      end,
      lerp(way.top, 5.36 - 0.05 * smoothstep(0.94, 1, share), share2),
      lerp(wallLeft, wallRight, share)
    ],
    [-1, 0, 0],
    (across, up) => scale3(colorAlong(points, 1 - up), 1 - 0.16 * abs(across - 0.6)),
    4,
    [wallRight - wallLeft, 1]
  );
  mesh.color('#a9bedb');
  facet(mesh, [-1, 0, 0], [end + 0.05, 0, 3.6, end + 0.05, 0, 3.68, end + 0.05, 5.32, 3.68, end + 0.05, 5.32, 3.6]);
  mesh.color('#1d2130');
  for (const [left2, right2] of [
    [0.5, way.z[0]],
    [way.z[1], 3.6]
  ]) {
    facet(mesh, [-1, 0, 0], [end, 0, left2, end, 0, right2, end, way.top, right2, end, way.top, left2]);
  }
  facet(mesh.color('#30384a'), DOWN, [
    end,
    way.top,
    0.9,
    end,
    way.top,
    3.2,
    end + 0.6,
    way.top,
    3.2,
    end + 0.6,
    way.top,
    0.9
  ]);
  const points2 = palette('#4a4d55', '#383a42', '#2a2b33');
  for (const [[x0, z0], [x1, z1], thick, z] of [
    [[41.2, 3.12], [39.9, 3.48], 0.2, 1],
    [[41.2, 0.98], [39.9, 0.7], 0.08, -1]
  ] satisfies Literal) {
    const distance = hypot(x1 - x0, z1 - z0);
    const top = way.top - 0.03;
    paintedSheet(
      mesh,
      high ? [6, 6] : [1, 2],
      (share, way2) => [lerp(x0, x1, share), 0.03 + way2 * (top - 0.03), lerp(z0, z1, share)],
      [0, 0, -z],
      (along, up) => colorAlong(points2, along * 0.7 + 0.3 * (1 - up)),
      3,
      [distance, 1]
    );
    mesh.color('#191b25');
    facet(mesh, [-1, 0, 0], [x1, 0.03, z1, x1, 0.03, z1 + z * thick, x1, top, z1 + z * thick, x1, top, z1]);
    mesh.color('#2c3550');
    facet(
      mesh,
      [-0.2, 0, z],
      [x1, 0.03, z1 + z * thick, x0, 0.03, z0 + z * thick, x0, top, z0 + z * thick, x1, top, z1 + z * thick]
    );
  }
};

const buildPassionStreet = (mesh: Mesh, high: boolean) => {
  const { tree, flat, glare } = outdoorPainter(mesh, high, 9e4);
  const street = PASSION_DOOR.street;
  const points: Vec3[] = [glare('#fbfdff'), glare('#dce9ff'), glare('#c4daff')];
  paintedSheet(
    mesh,
    [1, 6],
    (share, up) => [street, lerp(-2, 70, up ** 1.5), lerp(-90, 90, share)],
    [-1, 0, 0],
    (_, _2, [, y]) => colorAlong(points, y / 34)
  );
  mesh.color('#efeadf');
  facet(mesh, UP, [41.4, -0.02, -40, 41.4, -0.02, 40, street, -0.02, 85, street, -0.02, -85]);
  const houseX = street - 2;
  flat(houseX, glare('#e6eefa'), rectangle(9, 60, 0, 21));
  for (let i = 0; i < 6; i++) {
    const low = 1.4 + i * 3.3;
    flat(houseX - 0.1, glare('#a3bada'), rectangle(9, 60, low - 0.5, low - 0.3));
    for (let j = 0; j < 28; j++) {
      const left = 9.8 + j * 1.75;
      flat(
        houseX - 0.1,
        glare(['#7f9ac4', '#98b2d8', '#728fba'][(j * 5 + i) % 3]),
        rectangle(left, left + 0.95, low, low + 2.1)
      );
      if (high) {
        flat(houseX - 0.2, glare('#e6eefa'), rectangle(left + 0.44, left + 0.5, low, low + 2.1));
      }
    }
  }
  for (const [x, z, y2, halfWide, halfHigh, leaves] of [
    [76, 24, 4, 6, 3.6, 300],
    [74, 15, 4.1, 5, 3.6, 420],
    [72, 8.4, 4.4, 3.8, 3.7, 800],
    [70, 2.2, 5.4, 3.7, 3.8, 1500],
    [69, -2.8, 6.4, 3.1, 4.4, 1200],
    [66, -7, 7.4, 4, 5.2, 1700],
    [68, -13, 7.6, 5, 6, 900],
    [66, -22, 7, 6.4, 5.4, 300]
  ]) {
    tree(x, z, y2, halfWide, halfHigh, 'near', leaves, 0.17, 18);
    mesh.color('#74655a');
    for (const lean of [-0.9, 0.2, 1.1]) {
      facet(
        mesh,
        [-1, 0, 0],
        [
          x - 0.4,
          -0.02,
          z - 0.13,
          x - 0.4,
          -0.02,
          z + 0.13,
          x - 0.4,
          y2 - 1.6,
          z + lean * 0.7 + 0.06,
          x - 0.4,
          y2 - 1.6,
          z + lean * 0.7 - 0.05
        ]
      );
    }
  }
  for (let i = 0; i < 9; i++) {
    tree(63 + (i % 2), -20 + i * 5, 0.9, 2.9, 0.75, 'near', abs(i - 4) < 2 ? 420 : 90, 0.13, 7);
  }
  flat(62, colorOf('#d5d8d6'), rectangle(-45, 45, -0.1, 0.5));
};
