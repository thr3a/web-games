import { CatmullRomCurve3, Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { GOLD, ICE, PALE_GOLD, PARTY, SNOW } from './palette';
import { mix, TAU } from './shapes';
import { addGarland, CREAM, DARK_WOOD, GLAZED, type Kit, LIT, type Local, PLAIN, RED, ring, SHINGLE } from './stallKit';

export const GINGER = rgb(0xa8622c);
export const CHESTNUT = rgb(0x7a3f1e);
export const GREEN = rgb(0x24573a);
const COCOA = rgb(0x4a2614);
const AMBER = rgb(0xff9a3c);
const GRAPE_LIGHT = rgb(0xd050c8);

/** 店ごとに変える飾り。何の店か、字がなくても形で伝える */
export type Decor = {
  /** 間口の葉飾りに下げる玉と、リボンの色 */
  bead: Rgb;
  ribbon: Rgb;
  /** 間口の葉飾りに混ぜる、色付きの電球 */
  lights: readonly Rgb[];
  /** 屋根の下の三角の壁 */
  gable: (kit: Kit) => void;
  /** 台の下の羽目板の中央 */
  panel: (kit: Kit) => void;
};

/** 結び目から輪と端が垂れるリボン */
export const addBow = ({ tube, ball }: Kit, [u, y, out]: Local, size: number, tone: Rgb) => {
  for (const side of [-1, 1]) {
    const loop = [
      [0, 0],
      [0.55, 0.42],
      [1, 0.3],
      [0.9, -0.1],
      [0, 0]
    ].map(([du, dy]): Local => [u + side * du * size, y + dy * size, out]);
    tube(loop, size * 0.13, 6, tone, GLAZED);
    const tail: Local[] = [
      [u, y, out],
      [u + side * size * 0.3, y - size * 0.7, out],
      [u + side * size * 0.55, y - size * 1.3, out]
    ];
    tube(tail, size * 0.11, 6, tone, GLAZED);
  }
  ball([u, y, out + size * 0.06], size * 0.2, tone, GLAZED);
};

/** 紅白のしま模様のステッキ飴。lean は傾き、hook は曲がる向き（1 か -1） */
export const addCane = (
  { tube }: Kit,
  [u, y, out]: Local,
  { lean, scale = 1, hook = 1, stripes = 9 }: { lean: number; scale?: number; hook?: number; stripes?: number }
) => {
  const bends = [
    [0, 0],
    [0, 0.06],
    [0, 0.12],
    [0, 0.175],
    [0.01, 0.2],
    [0.03, 0.215],
    [0.052, 0.205],
    [0.06, 0.18]
  ].map(([du, dy]) => new Vector3(u + (du * hook + dy * lean) * scale, y + dy * scale, out));
  const path = new CatmullRomCurve3(bends).getSpacedPoints(stripes).map((point): Local => [point.x, point.y, point.z]);
  path.slice(1).forEach((to, index) => {
    tube([path[index], to], 0.009 * scale, scale > 1 ? 10 : 5, index % 2 === 0 ? RED : CREAM, GLAZED);
  });
};

/** 白い砂糖で縁取った、ハート形のレープクーヘン。cordTop を渡すと、その高さからひもで吊る */
export const addHeart = (kit: Kit, [u, y, out]: Local, size: number, cordTop?: number) => {
  const outline = Array.from({ length: 24 }, (_, i) => {
    const t = (-i / 24) * TAU;
    const across = 16 * Math.sin(t) ** 3;
    const up = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [(across / 17) * size, (up / 17) * size] as const;
  });
  kit.plate([u, y, out], outline, GINGER, PLAIN);
  const trace = (share: number, forward: number, radius: number, color: Rgb) =>
    kit.tube(
      [...outline, outline[0]].map(([du, dy]): Local => [u + du * share, y + dy * share, out + forward]),
      radius * size,
      5,
      color,
      PLAIN
    );
  trace(1, -0.006, 0.108, GINGER);
  trace(0.84, 0.004, 0.054, CREAM);
  trace(0.36, 0.004, 0.069, RED);
  if (cordTop === undefined) return;
  const cord: Local[] = [
    [u, y + size * 0.28, out],
    [u, cordTop, out]
  ];
  kit.tube(cord, 0.004, 4, RED, PLAIN);
};

/** ぶどうの房。at は房の付け根、grain は1粒の半径 */
const addGrapes = (kit: Kit, [u, y, out]: Local, grain: number) => {
  const { random } = kit;
  const tones = [rgb(0x4a1c5e), rgb(0x6d2356), rgb(0x8c2f4e)];
  [3, 4, 5, 4, 3, 2, 1].forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const across = i - (count - 1) / 2;
      // 房の芯に近い粒ほど手前へふくらませる
      const swell = (1 - Math.abs(across) / 2.6) * grain * 1.4;
      const spot: Local = [u + across * grain * 1.75, y - (row + 0.6) * grain * 1.5, out + swell];
      kit.ball(spot, grain * random.range(0.95, 1.1), random.pick(tones), GLAZED, 12);
      if ((i + row) % 3 !== 0) continue;
      const light: Local = [spot[0] + grain * 0.85, spot[1] - grain * 0.6, spot[2] + grain * 0.75];
      kit.lamp(light, 0.018, GRAPE_LIGHT, 1.9, 0.006);
    }
  });
};

/** 5つに裂けた、ぶどうの葉 */
const addVineLeaf = (kit: Kit, [u, y, out]: Local, size: number, turn: number) => {
  const outline = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * TAU + turn;
    const reach = size * (i % 2 === 0 ? 1 : 0.62);
    return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  });
  kit.plate([u, y, out], outline, mix(rgb(0x3f8a4e), rgb(0x8a9a3c), kit.random.next() * 0.6), PLAIN);
  for (const [du, dy] of outline.filter((_, i) => i % 2 === 0)) {
    const vein: Local[] = [
      [u, y, out + 0.003],
      [u + du * 0.85, y + dy * 0.85, out + 0.003]
    ];
    kit.tube(vein, size * 0.03, 4, rgb(0xb9c98a), PLAIN);
  }
};

/** 松ぼっくり。at は下の先 */
const addPineCone = ({ lathe }: Kit, spot: Local, size: number) => {
  const rows = 7;
  const scales = Array.from({ length: rows }, (_, i) => {
    const wide = Math.sin(((i + 0.8) / (rows + 0.6)) * Math.PI) ** 0.8 * size * 0.36;
    const y = (i / rows) * size;
    return [
      [wide * 0.62, y],
      [wide, y + (size / rows) * 0.55]
    ] as const;
  }).flat();
  lathe(spot, [[0, 0], ...scales, [0, size]], 12, rgb(0x7d5233), SHINGLE);
};

/** 電球で縁取った、六方に枝を伸ばす雪の結晶 */
const addSnowflake = ({ beam, lamp, ball }: Kit, [u, y, out]: Local, radius: number) => {
  const arm = (from: readonly [number, number], angle: number, length: number, isLong: boolean) => {
    const du = Math.cos(angle);
    const dy = Math.sin(angle);
    const start: Local = [u + from[0], y + from[1], out];
    beam(start, [start[0] + du * length, start[1] + dy * length, out], radius * 0.07, 0.016, CREAM, GLAZED);
    const count = Math.max(1, Math.round(length / 0.045));
    for (let i = 1; i <= count; i++) {
      const reach = (length * i) / count;
      const color = isLong ? SNOW : ICE;
      lamp([start[0] + du * reach, start[1] + dy * reach, out + 0.02], 0.016, color, 2, 0.004);
    }
  };
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TAU + TAU / 4;
    arm([0, 0], angle, radius, true);
    for (const [share, length] of [
      [0.42, 0.24],
      [0.68, 0.26]
    ]) {
      const root = [Math.cos(angle) * radius * share, Math.sin(angle) * radius * share] as const;
      for (const side of [-1, 1]) arm(root, angle + (side * TAU) / 6, radius * length, false);
    }
  }
  ball([u, y, out + 0.01], radius * 0.09, CREAM, GLAZED);
};

/** 明かりの入った星 */
const addStarLamp = ({ plate, lamp }: Kit, [u, y, out]: Local, size: number) => {
  const star = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * TAU + TAU / 4;
    const reach = i % 2 === 0 ? size : size * 0.42;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  });
  plate([u, y, out], star, [1.25, 0.72, 0.24], LIT);
  star.forEach(([du, dy], index) => {
    const [nu, ny] = star[(index + 1) % star.length];
    for (const t of [0, 0.5]) {
      lamp([u + du + (nu - du) * t, y + dy + (ny - dy) * t, out + 0.02], 0.018, GOLD, 1.9, 0.006);
    }
  });
};

/** 輪に沿った位置。t は 0〜1 で、真上から時計回り */
const around = ([u, y, out]: Local, radius: number, t: number, forward = 0): Local => [
  u + Math.sin(t * TAU) * radius,
  y + Math.cos(t * TAU) * radius,
  out + forward
];

/** 両端を丸めた帯の形をしたクッキー生地 */
const addDough = ({ plate }: Kit, from: Local, to: Local, radius: number) => {
  const lean = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const half = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
  const outline = Array.from({ length: 16 }, (_, i) => {
    const isFar = i < 8;
    const angle = lean - TAU / 4 + ((isFar ? i : i - 1) / 7) * (TAU / 2);
    const end = isFar ? half : -half;
    return [
      Math.cos(lean) * end + Math.cos(angle) * radius,
      Math.sin(lean) * end + Math.sin(angle) * radius
    ] as const;
  });
  plate([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2]], outline, GINGER, PLAIN);
};

/** 両手を広げたジンジャーブレッドマン。高さ約0.9m */
const addGingerbreadMan = (kit: Kit, u: number, foot: number, out: number) => {
  const { tube, ball, plate } = kit;
  const face = out + 0.012;
  const icing = (points: readonly (readonly [number, number])[]) =>
    tube(
      points.map(([du, dy]): Local => [u + du, foot + dy, face]),
      0.012,
      6,
      CREAM,
      PLAIN
    );
  plate([u, foot + 0.74, out], ring(0.155, 24), GINGER, PLAIN);
  addDough(kit, [u, foot + 0.36, out], [u, foot + 0.5, out], 0.16);
  for (const side of [-1, 1]) {
    addDough(kit, [u + side * 0.08, foot + 0.52, out], [u + side * 0.32, foot + 0.57, out], 0.072);
    addDough(kit, [u + side * 0.08, foot + 0.32, out], [u + side * 0.17, foot + 0.09, out], 0.085);
    icing([
      [side * 0.3, 0.505],
      [side * 0.325, 0.54],
      [side * 0.295, 0.575],
      [side * 0.315, 0.625]
    ]);
    icing([
      [side * 0.09, 0.1],
      [side * 0.125, 0.14],
      [side * 0.17, 0.11],
      [side * 0.205, 0.155],
      [side * 0.235, 0.14]
    ]);
    ball([u + side * 0.055, foot + 0.775, face], 0.02, COCOA, GLAZED);
  }
  icing(
    Array.from({ length: 7 }, (_, i) => {
      const angle = TAU / 2 + 0.45 + (i / 6) * (TAU / 2 - 0.9);
      return [Math.cos(angle) * 0.085, 0.74 + Math.sin(angle) * 0.085] as const;
    })
  );
  [RED, CREAM, GREEN].forEach((tone, i) => {
    ball([u, foot + 0.47 - i * 0.085, face], 0.024, tone, GLAZED);
  });
  addBow(kit, [u, foot + 0.6, out + 0.03], 0.09, RED);
};

/** ぶどうのつるを這わせた、ホットワインの店 */
export const WINE_DECOR: Decor = {
  bead: rgb(0x7d2a68),
  ribbon: rgb(0x8c1f3a),
  lights: [GRAPE_LIGHT, rgb(0xff3f6a)],
  gable: (kit) => {
    const { tube, lamp } = kit;
    const bends = [
      [-1.0, 2.62],
      [-0.72, 3.0],
      [-0.36, 3.08],
      [0, 3.38],
      [0.36, 3.08],
      [0.72, 3.0],
      [1.0, 2.62]
    ].map(([u, y]) => new Vector3(u, y, 0.13));
    const vine = new CatmullRomCurve3(bends).getSpacedPoints(36).map((point): Local => [point.x, point.y, point.z]);
    tube(vine, 0.022, 7, DARK_WOOD, SHINGLE);
    vine.forEach(([u, y, out], i) => {
      if (i % 2 === 1) lamp([u, y + 0.035, out + 0.03], 0.02, PALE_GOLD, 1.9, 0.006);
    });
    addGrapes(kit, [0, 3.26, 0.16], 0.062);
    for (const side of [-1, 1]) {
      addGrapes(kit, [side * 0.66, 2.92, 0.16], 0.043);
      addVineLeaf(kit, [side * 0.17, 3.24, 0.2], 0.14, side * 0.4);
      addVineLeaf(kit, [side * 0.53, 2.98, 0.2], 0.11, side * 0.9);
      addVineLeaf(kit, [side * 0.84, 2.86, 0.2], 0.1, side * 0.2);
      // くるくる巻いたひげ
      const curl = Array.from({ length: 16 }, (_, i): Local => {
        const reach = 0.07 * (1 - i / 18);
        const angle = i * 0.75;
        return [side * (0.32 + Math.sin(angle) * reach), 2.94 + Math.cos(angle) * reach, 0.15];
      });
      tube(curl, 0.007, 5, rgb(0x6f8a45), PLAIN);
    }
  },
  panel: (kit) => {
    const center: Local = [0, 0.53, 0.07];
    addGarland(kit, (t) => around(center, 0.23, t), 1.45, 0.075);
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.5) / 14;
      if (i % 2 === 0) kit.lamp(around(center, 0.23, t, 0.08), 0.02, PALE_GOLD, 1.8, 0.005);
      else kit.ball(around(center, 0.23, t, 0.06), 0.026, i % 4 === 1 ? rgb(0x7d2a68) : RED, GLAZED);
    }
    addBow(kit, [0, 0.33, 0.16], 0.1, rgb(0x8c1f3a));
  }
};

const GOLD_CLOTH = rgb(0xc99a3c);

/** 松ぼっくりと栗の大きなリースを掛けた、焼き栗の店 */
export const CHESTNUT_DECOR: Decor = {
  bead: CHESTNUT,
  ribbon: GOLD_CLOTH,
  lights: [AMBER, GOLD],
  gable: (kit) => {
    const { ball, lamp, tube } = kit;
    const center: Local = [0, 2.95, 0.14];
    addGarland(kit, (t) => around(center, 0.36, t), 2.3, 0.115);
    for (let i = 0; i < 9; i++) {
      const [u, y, out] = around(center, 0.36, (i + 0.5) / 9, 0.09);
      if (i % 3 === 1) addPineCone(kit, [u, y - 0.075, out], 0.15);
      else {
        for (const [du, dy] of [
          [-0.035, 0],
          [0.035, 0.01],
          [0, 0.05]
        ]) {
          ball([u + du, y + dy, out], 0.034, CHESTNUT, GLAZED, 10);
        }
      }
    }
    for (let i = 0; i < 26; i++) {
      const radius = i % 2 === 0 ? 0.29 : 0.43;
      lamp(around(center, radius, i / 26, 0.08), 0.021, i % 3 === 0 ? AMBER : PALE_GOLD, 1.9, 0.007);
    }
    addStarLamp(kit, [0, 2.95, 0.13], 0.17);
    addBow(kit, [0, 2.61, 0.27], 0.13, GOLD_CLOTH);
    // 両脇に、長さを変えて吊った松ぼっくり
    for (const side of [-1, 1]) {
      for (const [u, y] of [
        [0.68, 2.66],
        [0.86, 2.5]
      ]) {
        const cord: Local[] = [
          [side * u, y + 0.17, 0.13],
          [side * u, 2.95, 0.13]
        ];
        tube(cord, 0.006, 4, GOLD_CLOTH, PLAIN);
        addPineCone(kit, [side * u, y, 0.13], 0.18);
        lamp([side * u, y + 0.2, 0.17], 0.02, AMBER, 1.9, 0.01);
      }
      addGarland(kit, (t) => [side * (0.58 + t * 0.38), 2.97 - t * 0.06, 0.12], 0.4, 0.06);
    }
  },
  panel: (kit) => {
    addGarland(kit, (t) => [(t - 0.5) * 0.76, 0.72 - Math.sin(t * Math.PI) * 0.08, 0.07], 0.8, 0.075);
    for (const [u, y] of [
      [-0.24, 0.42],
      [0, 0.3],
      [0.24, 0.42]
    ]) {
      const cord: Local[] = [
        [u, y + 0.18, 0.1],
        [u, 0.68, 0.1]
      ];
      kit.tube(cord, 0.006, 4, GOLD_CLOTH, PLAIN);
      addPineCone(kit, [u, y, 0.1], 0.19);
    }
    for (let i = 0; i < 7; i++) kit.lamp([-0.33 + i * 0.11, 0.7, 0.15], 0.02, AMBER, 1.8, 0.006);
    addBow(kit, [0, 0.68, 0.17], 0.1, GOLD_CLOTH);
  }
};

/** 交差させた大きなステッキ飴と、雪の結晶を飾ったココアの店 */
export const COCOA_DECOR: Decor = {
  bead: CREAM,
  ribbon: RED,
  lights: [SNOW, ICE],
  gable: (kit) => {
    for (const side of [-1, 1]) {
      const out = side > 0 ? 0.13 : 0.2;
      addCane(kit, [side * -0.26, 2.5, out], { lean: side * 0.7, scale: 3.4, hook: side, stripes: 15 });
      addSnowflake(kit, [side * 0.74, 2.71, 0.12], 0.21);
    }
    addSnowflake(kit, [0, 3.45, 0.12], 0.15);
    addGarland(kit, (t) => [(t - 0.5) * 0.5, 2.8 - Math.sin(t * Math.PI) * 0.05, 0.22], 0.52, 0.07);
    addBow(kit, [0, 2.87, 0.29], 0.15, RED);
  },
  panel: (kit) => addSnowflake(kit, [0, 0.53, 0.07], 0.29)
};

/** ジンジャーブレッドマンが手を広げる、焼き菓子の店 */
export const SWEETS_DECOR: Decor = {
  bead: rgb(0xc99a3c),
  ribbon: rgb(0x2f6aa8),
  lights: PARTY,
  gable: (kit) => {
    addGingerbreadMan(kit, 0, 2.5, 0.12);
    for (const side of [-1, 1]) {
      addHeart(kit, [side * 0.72, 2.68, 0.12], 0.17);
      // 屋根の内側をなぞる、色とりどりのあめ玉のような電球
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9;
        const color = PARTY[(i + (side > 0 ? 3 : 0)) % PARTY.length];
        kit.lamp([side * 1.12 * (1 - t), 2.5 + 1.15 * t, 0.13], 0.036, color, 2, 0.008);
      }
    }
  },
  panel: (kit) => {
    addHeart(kit, [0, 0.55, 0.08], 0.27);
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const y = 0.24 + Math.floor(i / 2) * 0.12;
      kit.lamp([side * 0.41, y, 0.08], 0.03, PARTY[i % PARTY.length], 1.9, 0.006);
    }
  }
};
