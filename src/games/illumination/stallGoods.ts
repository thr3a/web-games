import { CatmullRomCurve3, Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import type { MenuItem } from './lettering';
import {
  addCane,
  addHeart,
  CHESTNUT,
  CHESTNUT_DECOR,
  COCOA_DECOR,
  type Decor,
  GINGER,
  GREEN,
  SWEETS_DECOR,
  WINE_DECOR
} from './stallDecor';
import {
  addHeap,
  COPPER,
  COUNTER,
  CREAM,
  DARK_WOOD,
  GLAZED,
  IRON,
  type Kit,
  LIT,
  type Local,
  METAL,
  PALE_WOOD,
  PLAIN,
  PLANK,
  RED,
  WOOD
} from './stallKit';

const WINE = rgb(0x6a1020);
const COCOA = rgb(0x4a2614);
const ORANGE = rgb(0xf08a24);
const BURLAP = rgb(0xa98a5e);

/** 奥の棚の、段の高さ */
export const SHELVES = [1.18, 1.58, 1.98] as const;
export const SHELF_OUT = -1.94;

const addMug = (kit: Kit, [u, y, out]: Local, tone: Rgb, drink: Rgb) => {
  kit.lathe(
    [u, y, out],
    [
      [0.036, 0],
      [0.044, 0.014],
      [0.044, 0.1],
      [0.037, 0.1],
      [0.037, 0.084]
    ],
    10,
    tone,
    GLAZED
  );
  kit.lathe(
    [u, y, out],
    [
      [0.038, 0.086],
      [0, 0.086]
    ],
    10,
    drink,
    GLAZED
  );
  const handle = [
    [0.04, 0.082],
    [0.07, 0.078],
    [0.074, 0.05],
    [0.066, 0.026],
    [0.04, 0.022]
  ].map(([du, dy]): Local => [u + du, y + dy, out]);
  kit.tube(handle, 0.007, 5, tone, GLAZED);
};

const addBottle = (kit: Kit, spot: Local, tone: Rgb) => {
  kit.lathe(
    spot,
    [
      [0.038, 0],
      [0.04, 0.17],
      [0.034, 0.2],
      [0.014, 0.235],
      [0.014, 0.3],
      [0, 0.302]
    ],
    9,
    tone,
    GLAZED
  );
  kit.lathe(
    spot,
    [
      [0.0412, 0.05],
      [0.0412, 0.13]
    ],
    9,
    CREAM,
    PLAIN
  );
};

const addJar = (kit: Kit, spot: Local, tone: Rgb, lid: Rgb) => {
  kit.lathe(
    spot,
    [
      [0.052, 0],
      [0.058, 0.02],
      [0.058, 0.16],
      [0.046, 0.18]
    ],
    10,
    tone,
    GLAZED
  );
  kit.lathe(
    spot,
    [
      [0.052, 0.178],
      [0.052, 0.21],
      [0, 0.214]
    ],
    10,
    lid,
    METAL
  );
};

/** リボンを掛けた菓子の箱 */
const addParcel = (kit: Kit, [u, y, out]: Local, tone: Rgb) => {
  const height = kit.random.range(0.1, 0.22);
  kit.slab([u, y + height / 2, out], 0.17, height, 0.16, tone, PLAIN);
  kit.slab([u, y + height / 2, out], 0.025, height + 0.008, 0.168, CREAM, GLAZED);
  for (const side of [-1, 1]) {
    const loop: Local[] = [
      [u, y + height, out],
      [u + side * 0.05, y + height + 0.045, out],
      [u + side * 0.02, y + height + 0.005, out + 0.03]
    ];
    kit.tube(loop, 0.009, 4, CREAM, GLAZED);
  }
};

/** 湯気の立つ飲み物を温める、銅の大鍋とおたま */
const addCauldron = (kit: Kit, [u, y, out]: Local, drink: Rgb) => {
  kit.lathe(
    [u, y, out],
    [
      [0.15, 0],
      [0.17, 0.03],
      [0.23, 0.09],
      [0.25, 0.2],
      [0.235, 0.33],
      [0.255, 0.345],
      [0.225, 0.35],
      [0.225, 0.3]
    ],
    22,
    COPPER,
    METAL
  );
  kit.lathe(
    [u, y, out],
    [
      [0.228, 0.31],
      [0, 0.31]
    ],
    22,
    drink,
    GLAZED
  );
  for (const side of [-1, 1]) {
    const grip = [
      [0.24, 0.24],
      [0.29, 0.27],
      [0.29, 0.3],
      [0.24, 0.31]
    ].map(([du, dy]): Local => [u + side * du, y + dy, out]);
    kit.tube(grip, 0.012, 6, IRON, METAL);
  }
  kit.tube(
    [
      [u + 0.02, y + 0.26, out],
      [u + 0.12, y + 0.5, out - 0.1],
      [u + 0.15, y + 0.52, out - 0.13]
    ],
    0.009,
    6,
    IRON,
    METAL
  );
};

const addBowl = (kit: Kit, spot: Local, radius: number, tone: Rgb) =>
  kit.lathe(
    spot,
    [
      [radius * 0.6, 0],
      [radius * 0.9, 0.05],
      [radius, 0.1],
      [radius * 0.92, 0.1],
      [radius * 0.8, 0.055],
      [0, 0.05]
    ],
    16,
    tone,
    PLANK
  );

const PRETZEL = [
  [-0.42, 0.52],
  [-0.12, 0.02],
  [0.1, -0.2],
  [0.5, -0.35],
  [0.85, 0.05],
  [0.75, 0.55],
  [0.35, 0.8],
  [0, 0.62],
  [-0.35, 0.8],
  [-0.75, 0.55],
  [-0.85, 0.05],
  [-0.5, -0.35],
  [-0.1, -0.2],
  [0.12, 0.02],
  [0.42, 0.52]
] as const;

const addPretzel = (kit: Kit, [u, y, out]: Local, size: number) => {
  const points = PRETZEL.map(([du, dy], index) => {
    // 交わる所で生地が重なって見えるよう、端から端へ少しずつ手前に出す
    const forward = (index / (PRETZEL.length - 1) - 0.5) * size * 0.3;
    return new Vector3(u + du * size, y + dy * size, out + forward);
  });
  const path = new CatmullRomCurve3(points).getPoints(34).map((point): Local => [point.x, point.y, point.z]);
  kit.tube(path, size * 0.13, 7, GINGER, GLAZED);
};

const addCookies = (kit: Kit, u: number, tones: readonly Rgb[]) => {
  kit.slab([u, COUNTER + 0.015, -0.27], 0.66, 0.03, 0.44, DARK_WOOD, PLANK);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      const spot: Local = [u - 0.26 + column * 0.104, COUNTER + 0.03, -0.43 + row * 0.105];
      const disc = (radius: number, height: number, tone: Rgb) =>
        kit.lathe(
          spot,
          [
            [radius, 0],
            [radius, height * 0.7],
            [0, height]
          ],
          10,
          tone,
          PLAIN
        );
      disc(0.044, 0.022, GINGER);
      disc(0.03, 0.03, tones[(row + column) % tones.length]);
    }
  }
};

/** 屋台の脇の麻袋に詰めた栗 */
const addSack = (kit: Kit, spot: Local) => {
  kit.lathe(
    spot,
    [
      [0.17, 0],
      [0.24, 0.08],
      [0.25, 0.24],
      [0.2, 0.4],
      [0.24, 0.47],
      [0.19, 0.46],
      [0.18, 0.4],
      [0, 0.4]
    ],
    14,
    BURLAP,
    PLAIN
  );
  addHeap(kit, [spot[0], spot[1] + 0.42, spot[2]], 0.17, 34, 0.032, CHESTNUT);
};

/** 鉄のたがを締めた樽 */
export const addBarrel = (kit: Kit, spot: Local) => {
  const bulge = (t: number) => 0.24 + Math.sin(t * Math.PI) * 0.055;
  const staves = Array.from({ length: 8 }, (_, i) => [bulge(i / 7), (i / 7) * 0.78] as const);
  kit.lathe(spot, [...staves, [0.215, 0.78], [0.215, 0.75], [0, 0.75]], 18, WOOD, PLANK);
  for (const t of [0.08, 0.3, 0.7, 0.92]) {
    const radius = bulge(t) + 0.006;
    kit.lathe(
      spot,
      [
        [radius, t * 0.78 - 0.02],
        [radius, t * 0.78 + 0.02]
      ],
      18,
      IRON,
      METAL
    );
  }
};

/** 棚の端から端まで品を並べる */
const stock = (kit: Kit, gap: number, place: (spot: Local, index: number) => void) => {
  SHELVES.forEach((y, level) => {
    const count = Math.floor(3 / gap);
    for (let i = 0; i <= count; i++) {
      if (kit.random.chance(0.06)) continue;
      place([-1.5 + (3 / count) * i, y + 0.015, SHELF_OUT + kit.random.range(-0.03, 0.03)], i + level * 3);
    }
  });
};

export type Shop = {
  title: string;
  menu: readonly [MenuItem, MenuItem, MenuItem];
  /** 正面の羽目板と、エプロンの色 */
  paint: Rgb;
  apron: Rgb;
  decor: Decor;
  /** 店員が立つ、中央からの位置 */
  keepers: readonly number[];
  /** 台・棚・店の脇に品を並べる */
  dress: (kit: Kit) => void;
};

const MUGS: readonly Rgb[] = [RED, GREEN, CREAM];

export const SHOPS: readonly Shop[] = [
  {
    title: 'ホットワイン',
    menu: [
      ['赤ワイン', 700],
      ['白ワイン', 700],
      ['りんごジュース', 500]
    ],
    paint: rgb(0x7a1f2a),
    apron: rgb(0x8a1f2b),
    decor: WINE_DECOR,
    keepers: [-0.15],
    dress: (kit) => {
      addCauldron(kit, [0.66, COUNTER, -0.29], WINE);
      addCauldron(kit, [1.27, COUNTER, -0.29], rgb(0xc98a34));
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          addMug(kit, [-1.5 + i * 0.145, COUNTER, -0.5 + row * 0.18], MUGS[(i + row) % 3], WINE);
        }
      }
      // ワインに浮かべるオレンジ
      addBowl(kit, [0.16, COUNTER, -0.12], 0.15, PALE_WOOD);
      for (const [du, dy, dout] of [
        [-0.06, 0.1, 0.02],
        [0.06, 0.1, 0.03],
        [0, 0.1, -0.06],
        [0, 0.17, 0]
      ]) {
        kit.ball([0.16 + du, COUNTER + dy, -0.12 + dout], 0.052, ORANGE, GLAZED);
      }
      const glass = [rgb(0x1f3a24), rgb(0x3a1218), rgb(0x5a3a14)];
      stock(kit, 0.17, (spot, i) => addBottle(kit, spot, glass[(i >> 2) % 3]));
      addBarrel(kit, [2.02, 0, -0.5]);
    }
  },
  {
    title: '焼き栗',
    menu: [
      ['焼き栗 小', 600],
      ['焼き栗 大', 1000],
      ['栗のポタージュ', 500]
    ],
    paint: rgb(0x6a4020),
    apron: rgb(0x3f5a3c),
    decor: CHESTNUT_DECOR,
    keepers: [0],
    dress: (kit) => {
      // 炭火の上の、浅い鉄鍋
      kit.lathe(
        [0.95, COUNTER, -0.28],
        [
          [0.3, 0],
          [0.3, 0.1]
        ],
        24,
        IRON,
        METAL
      );
      kit.lathe(
        [0.95, COUNTER, -0.28],
        [
          [0.303, 0.035],
          [0.303, 0.06]
        ],
        24,
        [1.5, 0.32, 0.05],
        LIT
      );
      kit.lathe(
        [0.95, COUNTER, -0.28],
        [
          [0.29, 0.1],
          [0.35, 0.17],
          [0.33, 0.17],
          [0.28, 0.12],
          [0, 0.12]
        ],
        24,
        IRON,
        METAL
      );
      addHeap(kit, [0.95, COUNTER + 0.14, -0.28], 0.27, 90, 0.03, CHESTNUT);
      kit.lamp([0.95, COUNTER + 0.05, 0.04], 0.03, rgb(0xff6a20), 1.2, 0.08);
      // 紙の筒に詰めた持ち帰り
      kit.slab([-1.08, COUNTER + 0.05, -0.24], 0.84, 0.1, 0.42, PALE_WOOD, PLANK);
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 5; i++) {
          const spot: Local = [-1.4 + i * 0.16, COUNTER + 0.09, -0.34 + row * 0.2];
          kit.lathe(
            spot,
            [
              [0.02, 0],
              [0.058, 0.16],
              [0, 0.15]
            ],
            10,
            i % 2 === 0 ? CREAM : RED,
            PLAIN
          );
          addHeap(kit, [spot[0], spot[1] + 0.16, spot[2]], 0.045, 5, 0.026, CHESTNUT);
        }
      }
      stock(kit, 0.2, (spot, i) => addJar(kit, spot, i % 3 === 0 ? rgb(0xc98a34) : CHESTNUT, i % 2 ? COPPER : RED));
      addSack(kit, [2.02, 0, -0.35]);
      addSack(kit, [2.06, 0, -0.92]);
    }
  },
  {
    title: 'ココア',
    menu: [
      ['ホットココア', 600],
      ['マシュマロ入り', 700],
      ['ビターココア', 650]
    ],
    paint: rgb(0x24573a),
    apron: rgb(0x5a3420),
    decor: COCOA_DECOR,
    keepers: [0.05],
    dress: (kit) => {
      addCauldron(kit, [1.22, COUNTER, -0.29], COCOA);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 5; i++) {
          const spot: Local = [-1.46 + i * 0.17, COUNTER, -0.5 + row * 0.18];
          addMug(kit, spot, MUGS[(i + row) % 3], COCOA);
          if (row === 0) continue;
          // こんもり絞ったクリーム
          kit.lathe(
            [spot[0], COUNTER + 0.09, spot[2]],
            [
              [0.036, 0],
              [0.036, 0.018],
              [0.022, 0.034],
              [0.018, 0.044],
              [0, 0.062]
            ],
            9,
            CREAM,
            PLAIN
          );
        }
      }
      for (const u of [0.58, 0.8]) {
        kit.lathe(
          [u, COUNTER, -0.2],
          [
            [0.05, 0],
            [0.06, 0.12],
            [0.052, 0.12],
            [0, 0.1]
          ],
          12,
          u < 0.7 ? GREEN : CREAM,
          GLAZED
        );
        for (let i = 0; i < 4; i++) {
          addCane(kit, [u - 0.03 + i * 0.018, COUNTER + 0.06, -0.225 + (i % 2) * 0.05], { lean: (i - 1.5) * 0.18 });
        }
      }
      addBowl(kit, [0.3, COUNTER, -0.12], 0.14, PALE_WOOD);
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.4;
        const reach = 0.026 * Math.sqrt(i);
        const spot: Local = [
          0.3 + Math.cos(angle) * reach,
          COUNTER + 0.1 - reach * 0.25,
          -0.12 + Math.sin(angle) * reach
        ];
        kit.slab(spot, 0.036, 0.036, 0.036, i % 3 === 0 ? rgb(0xf0b8c4) : CREAM, PLAIN);
      }
      const tins = [COCOA, RED, GREEN, CREAM];
      stock(kit, 0.18, (spot, i) => addJar(kit, spot, tins[i % 4], COPPER));
      addBarrel(kit, [2.02, 0, -0.5]);
    }
  },
  {
    title: '焼き菓子',
    menu: [
      ['レープクーヘン', 500],
      ['シュトーレン', 800],
      ['プレッツェル', 400]
    ],
    paint: rgb(0x27466e),
    apron: rgb(0xb3202a),
    decor: SWEETS_DECOR,
    keepers: [-0.32, 0.42],
    dress: (kit) => {
      addCookies(kit, -1.12, [CREAM, RED, GREEN]);
      addCookies(kit, 1.12, [CREAM, COCOA, ORANGE]);
      // 粉砂糖をまぶしたシュトーレン
      kit.slab([0.05, COUNTER + 0.012, -0.2], 0.78, 0.024, 0.3, PALE_WOOD, PLANK);
      for (const u of [-0.2, 0.05, 0.3]) {
        for (const [out, size] of [
          [-0.28, 0.05],
          [-0.2, 0.062],
          [-0.12, 0.05]
        ]) {
          kit.ball([u, COUNTER + 0.05, out], size, CREAM, PLAIN);
        }
        kit.slab([u, COUNTER + 0.04, -0.2], 0.09, 0.04, 0.22, GINGER, PLAIN);
      }
      for (const u of [-1.35, -1.02, 1.02, 1.35]) addHeart(kit, [u, 1.96, -0.12], 0.13, 2.27);
      for (const u of [-0.7, 0.7]) {
        addPretzel(kit, [u, 1.93, -0.12], 0.13);
        const cord: Local[] = [
          [u, 2.03, -0.12],
          [u, 2.27, -0.12]
        ];
        kit.tube(cord, 0.004, 4, RED, PLAIN);
      }
      const papers = [RED, GREEN, rgb(0x27466e), GINGER, rgb(0xc99a3c)];
      stock(kit, 0.23, (spot, i) => addParcel(kit, spot, papers[(i * 2) % 5]));
      kit.slab([2.0, 0.2, -0.5], 0.42, 0.4, 0.5, PALE_WOOD, PLANK);
      kit.slab([1.98, 0.55, -0.55], 0.36, 0.3, 0.4, WOOD, PLANK);
      addParcel(kit, [2.0, 0.7, -0.5], RED);
    }
  }
];
