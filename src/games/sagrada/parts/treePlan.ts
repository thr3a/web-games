// 木のように枝分かれする柱の、枝の位置と太さ。
import { Vector3 } from 'three';
import { add, cross, normalize, subtract, UP } from '../math';
import { basis, placed } from '../mesh';
import { COLUMNS } from '../plan';
import type { LimbTip } from '../shapes';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';

export const { cos, sin, PI, min, max, hypot, abs, round } = Math;

export const mirrorZ = ([from, to]: Vec4[]): Vec4[] => [
  [from[0], from[1], -from[2], from[3]],
  [to[0], to[1], -to[2], to[3]]
];

export const swapAxes = ([from, to]: Vec4[]): Vec4[] => [
  [from[2], from[1], from[0], from[3]],
  [to[2], to[1], to[0], to[3]]
];

export const GRANITE_TREE = {
  trunk: [
    [-0.74, 16.88, 0, 0.51],
    [-1.94, 30, 0, 0.6]
  ],
  high: [
    [-2.05, 31, 0.1, 0.5],
    [-3.3, 41.93, 1.47, 0.3]
  ],
  joint: { at: [-2.3, 34.2, 0], half: [0.52, 0.76] },
  side: { foot: [0.12, 17.4, 0, 0.45], waist: [0.36, 20.9, 0, 0.47], at: [0.44, 22.35, 0] },
  half: [0.41, 0.52],
  inner: [
    [0.22, 22.35, 0.26, 0.32],
    [-0.1, 28.26, 1.42, 0.29]
  ],
  outer: [
    [0.66, 22.35, 0.26, 0.32],
    [1.64, 28.38, 1.22, 0.29]
  ],
  pair: [
    [
      [0.23, 22.35, 0, 0.3],
      [-0.1, 28.26, -1.42, 0.27]
    ],
    [
      [0.65, 22.35, 0, 0.3],
      [1.64, 28.38, -1.22, 0.27]
    ]
  ]
} satisfies Literal;

export const BALCONY_TREES = {
  tree: { at: [-30, 7.5], foot: 20 },
  slim: [
    [-30, 20, 14.75, 0.34],
    [-30, 24, 14.18, 0.33],
    [-30, 29.2, 13.85, 0.3],
    [-30, 31, 13.75, 0.75]
  ],
  stubs: [
    [
      [30, 24.9, 7.78, 0.42],
      [30, 29.3, 7.98, 0.4],
      [30, 31, 8.05, 0.95]
    ],
    [
      [30, 24.9, 13.82, 0.31],
      [30, 29.3, 14.02, 0.3],
      [30, 31, 14.1, 0.8]
    ]
  ]
};

export const BASALT_TREE = {
  trunk: [
    [-0.48, 20.5, 0, 0.54],
    [-1.87, 29.9, 0, 0.57]
  ],
  away: [
    [-2.05, 31, 0.15, 0.46],
    [-3.39, 41.93, 1.12, 0.33]
  ],
  near: [
    [-2.2, 31, -0.4, 0.46],
    [-3.6, 41.93, -1.6, 0.33]
  ],
  joint: { at: [-2.3, 31.8, -0.2], half: [0.5, 0.86] },
  second: { at: [-0.45, 31.8, -2.3], half: [0.64, 0.5] },
  side: [
    [0.5, 21.4, -0.1, 0.35],
    [1.6, 28.3, 0.06, 0.27]
  ]
} satisfies Literal;

export const PORPHYRY_TREE = {
  trunk: [
    [-0.4, 27, -0.38, 0.8],
    [-1.01, 44.7, -1.01, 0.88]
  ],
  middle: [
    [-1.3, 45.6, -1.35, 0.64],
    [-3.4, 58.5, -3.5, 0.48]
  ],
  flank: [
    [-1.6, 45.6, -0.55, 0.52],
    [-4.2, 56.8, 1.07, 0.5]
  ],
  joint: { at: [-1.1, 45.3, -1.1], r: 0.95 },
  back: [
    [0.42, 25, 0.42, 0.66],
    [0.74, 29.6, 0.74, 0.74]
  ],
  fork: { at: [0.8, 30.2, 0.8], r: 0.86 },
  high: [
    [1.05, 29.4, 0.3, 0.5],
    [2.15, 45, 0.1, 0.5]
  ]
} satisfies Literal;

export const AISLE_TREE = {
  inner: [
    [-0.52, 21.75, 0.43, 0.24],
    [-1.4, 28.07, 1.41, 0.27]
  ],
  outer: [
    [0.18, 21.75, 0.46, 0.25],
    [1.19, 28.02, 1.63, 0.27]
  ]
} satisfies Literal;

export const CORNER_TREE = {
  inner: [
    [-0.5, 22, -0.18, 0.32],
    [-1.21, 28.1, 0.25, 0.31]
  ],
  outer: [
    [-0.44, 22, 0.46, 0.32],
    [-1.36, 28.1, 1.6, 0.3]
  ],
  joint: 21.9,
  half: 0.82
} satisfies Literal;

export const RING_TREES = [
  {
    trunk: [
      [-0.63, 17.8, 0.27, 0.57],
      [-1.55, 30.3, 0.4, 0.65],
      [-2.25, 47, 1, 0.45],
      [-4.5, 62.5, 2.1, 0.28]
    ],
    near: [
      [0.05, 17.7, -0.35, 0.3],
      [-0.52, 28.2, -1.2, 0.24]
    ],
    far: [
      [0.3, 17.7, 0.3, 0.3],
      [-0.27, 28.2, 1.4, 0.24]
    ]
  },
  {
    trunk: [
      [-0.68, 17.8, 0, 0.58],
      [-1.2, 30.3, -0.1, 0.62],
      [-2.13, 46.5, -0.15, 0.47],
      [-4.28, 62.5, -0.18, 0.28]
    ],
    near: [
      [0.3, 17.7, -0.33, 0.3],
      [-0.01, 28.2, -1.35, 0.24]
    ],
    far: [
      [0.3, 17.7, 0.33, 0.3],
      [-0.15, 28.2, 1.15, 0.24]
    ]
  },
  {
    trunk: [
      [-0.63, 17.8, -0.27, 0.57],
      [-1.35, 29.8, -0.65, 0.63],
      [-1.45, 45.6, -0.8, 0.47],
      [-3.31, 62.5, -1.95, 0.28]
    ],
    near: [
      [0.35, 17.7, -0.2, 0.3],
      [0.5, 28.2, -1.15, 0.24]
    ],
    far: [
      [0.1, 17.7, 0.4, 0.3],
      [-0.65, 28.2, 1, 0.24]
    ]
  },
  {
    trunk: [
      [-0.48, 17.8, -0.48, 0.57],
      [-0.75, 29.9, -0.9, 0.65],
      [-1.04, 46.8, -1.4, 0.48],
      [-2.01, 62.5, -2.5, 0.28]
    ],
    near: [
      [0.4, 17.7, 0.05, 0.3],
      [1.14, 28.2, -0.4, 0.24]
    ],
    far: [
      [0.02, 17.7, 0.4, 0.3],
      [-0.89, 28.2, 0.85, 0.24]
    ]
  },
  {
    trunk: [
      [-0.2, 17.8, -0.65, 0.57],
      [-0.3, 30.4, -0.9, 0.66],
      [-0.33, 49.6, -0.6, 0.5],
      [-0.64, 62.2, -2.9, 0.28]
    ],
    near: [
      [0.35, 17.7, 0.15, 0.3],
      [1.22, 28.2, -0.04, 0.24]
    ],
    far: [
      [-0.3, 17.7, 0.2, 0.3],
      [-1.13, 28.2, -0.36, 0.24]
    ]
  }
] satisfies Literal;

export const OUTER_TREE = {
  foot: 13.1,
  split: 20.6,
  inward: 1.2,
  aside: 1.45,
  top: 27.95,
  middle: [0, -23.5]
};

export const signOf = (value: number) => (value < 0 ? -1 : 1);

export const mirroredAt = ([x, z]: Vec2) => {
  const x2 = signOf(x);
  const z2 = signOf(z);
  return abs(x) <= abs(z) + 1e-6
    ? placed(x, 0, z, 0, [x2, 1, z2])
    : basis([x, 0, z], [0, 0, z2], [0, 1, 0], [x2, 0, 0]);
};

export const turnedAt = ([x, z]: Vec2) =>
  placed(x, 0, z, abs(x) <= abs(z) + 1e-6 ? (x < 0 ? PI : 0) : z < 0 ? PI / 2 : -PI / 2);

export const toRoom = (spot: Vec2, point: Vec3): Vec3 => {
  const vector = new Vector3(...point).applyMatrix4(turnedAt(spot));
  return [vector.x, vector.y, vector.z];
};

export const limbPoint = (column: Vec2, [out, y, along]: Vec3 | Vec4): Vec3 => {
  const [columnX, columnZ] = column;
  const signX = signOf(columnX);
  const signZ = signOf(columnZ);
  return abs(columnX) <= abs(columnZ) + 1e-6
    ? [columnX + signX * out, y, columnZ + signZ * along]
    : [columnX + signX * along, y, columnZ + signZ * out];
};

const NEAR_SANDSTONE = COLUMNS.sandstone.at.filter(([, z]) => z < 16);

export const COLUMN_GROUPS = {
  corner: [...NEAR_SANDSTONE, ...NEAR_SANDSTONE.map(([x, z]): Vec2 => [x, -z])],
  aisle: COLUMNS.sandstone.at.filter(([, z]) => z > 16),
  nave: COLUMNS.granite.at.filter(([x, z]) => abs(x) < abs(z)),
  transept: COLUMNS.granite.at.filter(([x, z]) => abs(x) > abs(z)),
  balcony: [1, -1].map((side): Vec2 => [BALCONY_TREES.tree.at[0], side * BALCONY_TREES.tree.at[1]])
};

export const outerTree = ([x, z]: Vec2): { trunk: Vec4[]; limbs: Vec4[][] } => {
  const point = normalize([OUTER_TREE.middle[0] - x, 0, OUTER_TREE.middle[1] - z]);
  const point2 = cross(UP, point);
  const point3At = (scale: number, scale2: number, y: number, radius: number): Vec4 => {
    const point3 = add(add([x, y, z], point, scale), point2, scale2);
    return [point3[0], point3[1], point3[2], radius];
  };
  const limb = (side: number): Vec4[] => [
    point3At(0.2, side * 0.22, OUTER_TREE.split - 0.6, 0.32),
    point3At(OUTER_TREE.inward, side * OUTER_TREE.aside, OUTER_TREE.top, 0.24)
  ];
  return {
    trunk: [point3At(0, 0, OUTER_TREE.foot, 0.5), point3At(0.2, 0, OUTER_TREE.split, 0.55)],
    limbs: [limb(1), limb(-1)]
  };
};

export const LIMB_OVERRUN = 0.5;

export const LIMB_TIPS = (() => {
  const tips: LimbTip[] = [];
  const addTip = (name: string, vault: string, column: Vec2, limb: Vec4[], local = true) => {
    const [point, point2] = limb
      .slice(-2)
      .map((section): Vec3 => (local ? limbPoint(column, section) : [section[0], section[1], section[2]]));
    tips.push({
      name,
      vault,
      column,
      at: point2,
      along: normalize(subtract(point2, point)),
      r: limb[limb.length - 1][3]
    });
  };
  for (const spot of [...COLUMNS.granite.at, ...COLUMN_GROUPS.balcony]) {
    addTip('granite high away', 'high', spot, GRANITE_TREE.high);
    addTip('granite high near', 'high', spot, mirrorZ(GRANITE_TREE.high));
  }
  for (const spot of [...COLUMN_GROUPS.transept, ...COLUMN_GROUPS.balcony]) {
    addTip('granite inner near', 'aisle', spot, GRANITE_TREE.pair[0]);
    addTip('granite outer near', 'aisle', spot, GRANITE_TREE.pair[1]);
  }
  for (const spot of COLUMN_GROUPS.nave) {
    addTip('granite inner away', 'aisle', spot, GRANITE_TREE.inner);
    addTip('granite inner near', 'aisle', spot, mirrorZ(GRANITE_TREE.inner));
    addTip('granite outer away', 'aisle', spot, GRANITE_TREE.outer);
    addTip('granite outer near', 'aisle', spot, mirrorZ(GRANITE_TREE.outer));
  }
  for (const spot of COLUMNS.basalt.at) {
    addTip('basalt high away', 'high', spot, BASALT_TREE.away);
    addTip('basalt high near', 'high', spot, BASALT_TREE.near);
    addTip('basalt high near, second trunk', 'high', spot, swapAxes(BASALT_TREE.near));
    addTip('basalt high side, second trunk', 'high', spot, swapAxes(BASALT_TREE.away));
    addTip('basalt outer', 'aisle', spot, BASALT_TREE.side);
    addTip('basalt away', 'aisle', spot, swapAxes(BASALT_TREE.side));
  }
  for (const spot of COLUMNS.porphyry.at) {
    addTip('porphyry middle', 'crossing', spot, PORPHYRY_TREE.middle);
    addTip('porphyry flank away', 'crossing', spot, PORPHYRY_TREE.flank);
    addTip('porphyry flank out', 'crossing', spot, swapAxes(PORPHYRY_TREE.flank));
    addTip('porphyry high out', 'high', spot, PORPHYRY_TREE.high);
    addTip('porphyry high away', 'high', spot, swapAxes(PORPHYRY_TREE.high));
  }
  for (const spot of COLUMN_GROUPS.aisle) {
    addTip('aisle inner away', 'aisle', spot, AISLE_TREE.inner);
    addTip('aisle inner near', 'aisle', spot, mirrorZ(AISLE_TREE.inner));
    addTip('aisle outer away', 'aisle', spot, AISLE_TREE.outer);
    addTip('aisle outer near', 'aisle', spot, mirrorZ(AISLE_TREE.outer));
  }
  for (const spot of COLUMN_GROUPS.corner) {
    addTip('corner inner', 'aisle', spot, CORNER_TREE.inner);
    addTip('corner inner, other side', 'aisle', spot, swapAxes(CORNER_TREE.inner));
    addTip('corner outer', 'aisle', spot, CORNER_TREE.outer);
    addTip('corner outer, other side', 'aisle', spot, swapAxes(CORNER_TREE.outer));
  }
  COLUMNS.ring.at.forEach((spot, index) => {
    const tree = RING_TREES[index >> 1];
    addTip('ring trunk', 'apse', spot, tree.trunk);
    addTip('ring near', 'ambulatory', spot, tree.near);
    addTip('ring far', 'ambulatory', spot, tree.far);
  });
  for (const spot of COLUMNS.outer.at) {
    outerTree(spot).limbs.forEach((limb, index) => {
      addTip(`outer ${index ? 'second' : 'first'}`, 'ambulatory', spot, limb, false);
    });
  }
  return tips;
})();
