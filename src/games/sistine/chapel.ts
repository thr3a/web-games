// 礼拝堂の壁・天井・家具の形状。描画とベイクの両方がこのモジュールの結果を使う。
import {
  BAY,
  BAY_COUNT,
  bayCenter,
  FRESCO_WIDTH,
  HALF_LENGTH,
  HALF_WIDTH,
  JUDGMENT_BOTTOM_Y,
  LEVELS,
  SPANDREL_TIP_X,
  SPRING_Y,
  TOE_HALF,
  type Vec3,
  WINDOW
} from './dims';
import {
  type Atlas,
  createPatch,
  linspace,
  mergePatches,
  type Patch,
  type PatchSpec,
  packPatches,
  type Uv
} from './patches';
import { archHeight, barrelHeight, CEILING_PHOTO, CORNER_TOE_Z, CORNER_WEBS, projectPhoto, SIDE_WEBS } from './vault';

export type Collider = { minX: number; maxX: number; minZ: number; maxZ: number };

type Add = (spec: PatchSpec) => void;

// 壁に向かって右を s、手前を out とする座標
type Frame = { x: number; z: number; right: [number, number]; normal: [number, number] };

const frameAt = (frame: Frame, s: number, y: number, out: number): Vec3 => [
  frame.x + frame.right[0] * s + frame.normal[0] * out,
  y,
  frame.z + frame.right[1] * s + frame.normal[1] * out
];

const southBay = (index: number): Frame => ({ x: -HALF_WIDTH, z: bayCenter(index), right: [0, -1], normal: [1, 0] });
const northBay = (index: number): Frame => ({ x: HALF_WIDTH, z: bayCenter(index), right: [0, 1], normal: [-1, 0] });
const ALTAR_WALL: Frame = { x: 0, z: -HALF_LENGTH, right: [1, 0], normal: [0, 1] };
const ENTRANCE_WALL: Frame = { x: 0, z: HALF_LENGTH, right: [-1, 0], normal: [0, -1] };

const shift = (frame: Frame, s: number): Frame => {
  const [x, , z] = frameAt(frame, s, 0, 0);
  return { ...frame, x, z };
};

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

const photoUv = (p: Vec3): Uv => {
  const [px, py] = projectPhoto(p);
  const inside = (value: number, size: number) => Math.min(size - 2, Math.max(2, value)) / size;
  return [inside(px, CEILING_PHOTO.width), 1 - inside(py, CEILING_PHOTO.height)];
};

// ---------------- 部品

type QuadOptions = {
  uv?: (s: number, y: number, u: number, v: number) => Uv;
  density?: number;
  columns?: number;
  rows?: number;
};

// 壁に平行な長方形
const wallQuad = (
  add: Add,
  frame: Frame,
  material: string,
  [s0, s1, y0, y1]: [number, number, number, number],
  out = 0,
  { uv = (s, y) => [s, y], density, columns = 1, rows = 1 }: QuadOptions = {}
) => {
  if (s1 - s0 < 1e-4 || y1 - y0 < 1e-4) return;
  add({
    material,
    density,
    us: linspace(columns),
    vs: linspace(rows),
    position: (u, v) => frameAt(frame, lerp(s0, s1, u), lerp(y0, y1, v), out),
    uv: (u, v) => uv(lerp(s0, s1, u), lerp(y0, y1, v), u, v)
  });
};

type ProfilePoint = [out: number, y: number];

// 断面を壁に沿って引き伸ばした繰形。断面は下から上へ並べる。
const moulding = (
  add: Add,
  frame: Frame,
  material: string,
  s0: number,
  s1: number,
  profile: ProfilePoint[],
  density = 5
) => {
  const lengths = profile.slice(1).map(([out, y], i) => Math.hypot(out - profile[i][0], y - profile[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let from = 0;
  profile.slice(1).forEach((end, i) => {
    const start = profile[i];
    const v0 = from / total;
    from += lengths[i];
    const v1 = from / total;
    add({
      material,
      density,
      us: [0, 1],
      vs: [0, 1],
      position: (u, v) => frameAt(frame, lerp(s0, s1, u), lerp(start[1], end[1], v), lerp(start[0], end[0], v)),
      uv: (u, v) => [lerp(s0, s1, u), lerp(v0, v1, v)]
    });
  });
};

type BoxOptions = { density?: number; bottom?: boolean; uvOffset?: Uv };

const box = (
  add: Add,
  material: string,
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
  { density = 10, bottom = false, uvOffset = [0, 0] }: BoxOptions = {}
) => {
  const face = (origin: Vec3, right: Vec3, up: Vec3) => {
    const width = Math.hypot(...right);
    const height = Math.hypot(...up);
    add({
      material,
      density,
      us: [0, 1],
      vs: [0, 1],
      position: (u, v) => [
        origin[0] + right[0] * u + up[0] * v,
        origin[1] + right[1] * u + up[1] * v,
        origin[2] + right[2] * u + up[2] * v
      ],
      uv: (u, v) => [u * width + uvOffset[0], v * height + uvOffset[1]]
    });
  };
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  face([x0, y0, z1], [w, 0, 0], [0, h, 0]);
  face([x1, y0, z0], [-w, 0, 0], [0, h, 0]);
  face([x1, y0, z1], [0, 0, -d], [0, h, 0]);
  face([x0, y0, z0], [0, 0, d], [0, h, 0]);
  face([x0, y1, z1], [w, 0, 0], [0, 0, -d]);
  if (bottom) face([x0, y0, z0], [w, 0, 0], [0, 0, d]);
};

// 回転体。断面は [半径, 高さ] を下から上へ並べる。
const lathe = (
  add: Add,
  material: string,
  x: number,
  z: number,
  baseY: number,
  profile: [number, number][],
  segments = 14,
  density = 8
) => {
  const last = profile.length - 1;
  add({
    material,
    density,
    us: linspace(segments),
    vs: linspace(last),
    position: (u, v) => {
      const at = v * last;
      const i = Math.min(last - 1, Math.max(0, Math.floor(at)));
      const radius = lerp(profile[i][0], profile[i + 1][0], at - i);
      const angle = u * Math.PI * 2;
      return [
        x + Math.sin(angle) * radius,
        baseY + lerp(profile[i][1], profile[i + 1][1], at - i),
        z + Math.cos(angle) * radius
      ];
    },
    uv: (u, _v, p) => [u, p[1]]
  });
};

// 最後の審判の画像上の位置。画像の 2 つの半円の中心と天井側のアーチがそろうように縮尺を決めている。
export const judgmentUv = (p: Vec3): Uv => [0.505 + p[0] / 13.8, 1 - (0.0127 + (19.1 - p[1]) / 15.18)];

// 祭壇の壁の上端。2 つの半円が並ぶ。
export const judgmentTop = (x: number) =>
  Math.abs(x) <= TOE_HALF ? SPRING_Y : archHeight(TOE_HALF, HALF_WIDTH, Math.abs(x));

// ---------------- 天井

const HYP_STEPS = 12;
// 壁に近いほど天井の傾きが急なので、壁側を細かく刻む（0 = スパンドレルの先端、1 = 壁）
const HYP = linspace(HYP_STEPS).map((t) => 1 - (1 - t) ** 2);
// 両端の柱の付け根で、天井写真に写っている範囲が終わる位置（祭壇側と入口側）と、そこでの幅
const FOOT = { altarZ: 19.71, entranceZ: 19.2 };
const footStep = (z: number) => (HALF_LENGTH - z) / (HALF_LENGTH - CORNER_TOE_Z);
const footX = (z: number) => TOE_HALF + (HALF_WIDTH - TOE_HALF) * footStep(z);
const toeStep = (z: number) => (footX(z) - TOE_HALF) / (SPANDREL_TIP_X - TOE_HALF);
const TOE_STEPS = [
  0,
  0.004,
  0.014,
  0.032,
  0.06,
  0.11,
  toeStep(FOOT.altarZ),
  toeStep(FOOT.entranceZ),
  0.46,
  0.6,
  0.74,
  0.88
];
const X_RIGHT = [
  ...TOE_STEPS.map((t) => lerp(TOE_HALF, SPANDREL_TIP_X, t)),
  ...HYP.map((t) => lerp(SPANDREL_TIP_X, HALF_WIDTH, t))
];
const X_ALL = [...X_RIGHT.map((x) => -x).reverse(), 0, ...X_RIGHT];
const DOWN: Vec3 = [0, -1, 0];

const xFractions = X_ALL.map((x) => (x + HALF_WIDTH) / (HALF_WIDTH * 2));
const cosineSpace = (count: number) => linspace(count).map((t) => (1 - Math.cos(Math.PI * t)) / 2);

const buildVault = (add: Add) => {
  // 隣り合うスパンドレルの辺までの奥行き（柱の中心線から）
  const ribHalf = (x: number) => {
    const t = Math.max(0, (Math.abs(x) - SPANDREL_TIP_X) / (HALF_WIDTH - SPANDREL_TIP_X));
    return lerp(BAY / 2, TOE_HALF, t);
  };
  const cornerZ = (x: number) => {
    const t = Math.max(0, (Math.abs(x) - TOE_HALF) / (HALF_WIDTH - TOE_HALF));
    return lerp(HALF_LENGTH, CORNER_TOE_Z, t);
  };
  const surface = (zFrom: (x: number) => number, zTo: (x: number) => number, vs: number[]) =>
    add({
      material: 'ceiling',
      us: xFractions,
      vs,
      facing: DOWN,
      position: (u, v) => {
        const x = lerp(-HALF_WIDTH, HALF_WIDTH, u);
        const z = lerp(zFrom(x), zTo(x), v);
        return [x, barrelHeight(x, z), z];
      },
      uv: (_u, _v, p) => photoUv(p)
    });
  for (const rib of [-BAY, 0, BAY]) {
    surface(
      (x) => rib - ribHalf(x),
      (x) => rib + ribHalf(x),
      linspace(30)
    );
  }
  const endRows = linspace(44).map((t) => 1 - (1 - t) ** 1.7);
  for (const [end, footZ, footMaterial] of [
    [-1, FOOT.altarZ, 'judgment'],
    [1, FOOT.entranceZ, 'marble']
  ] as const) {
    surface(
      (x) => end * (2 * BAY - ribHalf(x)),
      (x) => end * Math.min(footZ, cornerZ(x)),
      endRows
    );
    // 写真に写っていない付け根は、祭壇側では「最後の審判」の写真で補い、入口側では石にする
    const half = footX(footZ);
    add({
      material: footMaterial,
      us: X_ALL.filter((x) => Math.abs(x) <= half + 1e-6).map((x) => (x + half) / (half * 2)),
      vs: linspace(16).map((t) => 1 - (1 - t) ** 1.7),
      facing: DOWN,
      position: (u, v) => {
        const x = lerp(-half, half, u);
        const z = end * lerp(footZ, Math.max(footZ, cornerZ(x)), v);
        return [x, barrelHeight(x, z), z];
      },
      uv: (_u, _v, p) => (footMaterial === 'judgment' ? judgmentUv(p) : [p[0], p[1]])
    });
  }
  for (const web of SIDE_WEBS) {
    add({
      material: 'ceiling',
      us: cosineSpace(32),
      vs: HYP.map((t) => 1 - t).reverse(),
      facing: DOWN,
      position: (u, v) => {
        const x = lerp(lerp(web.a[0], web.b[0], u), web.tip[0], v);
        const z = lerp(lerp(web.a[1], web.b[1], u), web.tip[1], v);
        return [x, web.height(x, z), z];
      },
      uv: (_u, _v, p) => photoUv(p)
    });
  }
  const cornerColumns = X_RIGHT.map((x) => (HALF_WIDTH - x) / (HALF_WIDTH - TOE_HALF)).reverse();
  for (const web of CORNER_WEBS) {
    add({
      material: 'ceiling',
      us: cornerColumns,
      vs: cosineSpace(32),
      facing: DOWN,
      position: (u, v) => {
        const x = lerp(lerp(web.a[0], web.b[0], u), web.tip[0], v);
        const z = lerp(lerp(web.a[1], web.b[1], u), web.tip[1], v);
        return [x, web.height(x, z), z];
      },
      uv: (_u, _v, p) => photoUv(p)
    });
  }
};

// ---------------- 窓のある上段の壁

// 写真に写っている範囲の下端。ここから下は描き起こした壁にする。
const PHOTO_WALL_Y = 15.15;
const IMPOST_BOTTOM = 14.93;

type ArchSpan = { from: number; to: number };

const windowTop = (s: number) => WINDOW.archY + Math.sqrt(Math.max(0, WINDOW.halfWidth ** 2 - s * s));

// photoAt は、壁の上の点が天井写真のどこに当たるかを求めるための位置（入口側の壁は側壁の絵を借りる）
const buildUpperBay = (
  add: Add,
  frame: Frame,
  halfSpan: number,
  arch: ArchSpan,
  open: boolean,
  photoAt: (s: number, y: number) => Vec3,
  bay: number
) => {
  const bottom = LEVELS.mainCorniceTop;
  const { halfWidth, sillY, archY } = WINDOW;
  const wallTop = (s: number) => (s <= arch.from || s >= arch.to ? SPRING_Y : archHeight(arch.from, arch.to, s));

  // 窓の左右と下
  for (const side of [-1, 1]) {
    const outer = side * halfSpan;
    const heights = [bottom, sillY, archY, archY + 0.14, archY + 0.28, PHOTO_WALL_Y];
    add({
      material: 'plaster',
      us: linspace(1),
      vs: heights.map((y) => (y - bottom) / (PHOTO_WALL_Y - bottom)),
      position: (u, v) => {
        const y = lerp(bottom, PHOTO_WALL_Y, v);
        const inner = side * (y <= archY ? halfWidth : Math.sqrt(Math.max(0, halfWidth ** 2 - (y - archY) ** 2)));
        return side < 0 ? frameAt(frame, lerp(outer, inner, u), y, 0) : frameAt(frame, lerp(inner, outer, u), y, 0);
      },
      uv: (u, v) => {
        const s = side < 0 ? lerp(outer, -halfWidth, u) : lerp(halfWidth, outer, u);
        return [s, lerp(bottom, PHOTO_WALL_Y, v)];
      }
    });
  }
  wallQuad(add, frame, 'plaster', [-halfWidth, halfWidth, bottom, sillY]);

  // ルネット
  const notch = Math.sqrt(halfWidth ** 2 - (PHOTO_WALL_Y - archY) ** 2);
  const columns = [
    -halfSpan,
    ...cosineSpace(32).map((t) => lerp(arch.from, arch.to, t)),
    ...linspace(12, -notch, notch),
    halfSpan
  ]
    .sort((a, b) => a - b)
    .filter((s, i, all) => i === 0 || s - all[i - 1] > 1e-6);
  add({
    material: 'ceiling',
    us: columns.map((s) => (s + halfSpan) / (halfSpan * 2)),
    vs: linspace(10),
    position: (u, v) => {
      const s = lerp(-halfSpan, halfSpan, u);
      const low = Math.abs(s) < notch ? windowTop(s) : PHOTO_WALL_Y;
      return frameAt(frame, s, lerp(low, wallTop(s) + 0.01, v), 0);
    },
    uv: (u, v) => {
      const s = lerp(-halfSpan, halfSpan, u);
      const low = Math.abs(s) < notch ? windowTop(s) : PHOTO_WALL_Y;
      return photoUv(photoAt(s, lerp(low, wallTop(s), v)));
    }
  });

  // 窓の抱き（奥へ向かってすぼまる）
  const depth = open ? WINDOW.depth : 0.18;
  const taper = open ? WINDOW.taper : 0.97;
  const middle = (sillY + archY) / 2;
  const outline: Uv[] = [
    ...linspace(6).map((t): Uv => [halfWidth, lerp(sillY, archY, t)]),
    ...linspace(20)
      .slice(1)
      .map((t): Uv => [Math.cos(t * Math.PI) * halfWidth, archY + Math.sin(t * Math.PI) * halfWidth]),
    ...linspace(6)
      .slice(1)
      .map((t): Uv => [-halfWidth, lerp(archY, sillY, t)])
  ];
  const last = outline.length - 1;
  const outlineAt = (t: number): Uv => {
    const i = Math.min(last - 1, Math.floor(t * last));
    return [lerp(outline[i][0], outline[i + 1][0], t * last - i), lerp(outline[i][1], outline[i + 1][1], t * last - i)];
  };
  const shrink = ([s, y]: Uv, t: number): Uv => [
    s * lerp(1, taper, t),
    middle + (y - middle) * lerp(1, lerp(taper, 1, 0.5), t)
  ];
  add({
    material: 'stucco',
    us: linspace(last),
    vs: linspace(4),
    position: (u, v) => {
      const [s, y] = shrink(outlineAt(u), v);
      return frameAt(frame, s, y, -depth * v);
    },
    uv: (u, v) => [u * 11, v]
  });
  const sillAt = (u: number, v: number) => shrink([lerp(-halfWidth, halfWidth, u), sillY], v);
  add({
    material: 'marble',
    us: [0, 1],
    vs: linspace(3),
    position: (u, v) => {
      const [s, y] = sillAt(u, v);
      return frameAt(frame, s, y, -depth * v);
    },
    uv: (u, v) => [u * halfWidth * 2, v * depth]
  });
  const pane = [...linspace(16).map((t) => -Math.cos(t * Math.PI))];
  add({
    material: open ? 'glass' : 'blind',
    us: pane.map((c) => (c + 1) / 2),
    vs: [0, 0.35, 0.75, 1],
    density: 6,
    position: (u, v) => {
      const s = lerp(-halfWidth, halfWidth, u);
      const [ps, py] = shrink([s, lerp(sillY, windowTop(s), v)], 1);
      return frameAt(frame, ps, py, -depth);
    },
    uv: (_u, _v, p) => [(p[0] - frame.x) * frame.right[0] + (p[2] - frame.z) * frame.right[1], p[1]]
  });

  // 柱頭の繰形と付け柱
  const impost: ProfilePoint[] = [
    [0, IMPOST_BOTTOM],
    [0.05, IMPOST_BOTTOM + 0.03],
    [0.05, IMPOST_BOTTOM + 0.1],
    [0.12, IMPOST_BOTTOM + 0.18],
    [0.12, PHOTO_WALL_Y + 0.02],
    [0, PHOTO_WALL_Y + 0.05]
  ];
  const impostInner = 1.2;
  moulding(add, frame, 'cornice', -halfSpan, -impostInner, impost, 8);
  moulding(add, frame, 'cornice', impostInner, halfSpan, impost, 8);
  for (const side of [-1, 1]) {
    const inner = side * (halfSpan - 0.4);
    const span: [number, number] = side < 0 ? [-halfSpan, inner] : [inner, halfSpan];
    const pilasterUv = (s: number, y: number): Uv => [0.5 + ((s - side * halfSpan) / 0.8) * 0.94, (y - bottom) / 3.7];
    wallQuad(add, frame, 'grotesque', [span[0], span[1], bottom, IMPOST_BOTTOM], 0.06, { uv: pilasterUv });
    add({
      material: 'marble',
      us: [0, 1],
      vs: [0, 1],
      density: 6,
      position: (u, v) =>
        frameAt(frame, inner, lerp(bottom, IMPOST_BOTTOM, v), side < 0 ? lerp(0.06, 0, u) : lerp(0, 0.06, u)),
      uv: (u, v) => [v * 5, u * 0.05 + 0.5]
    });
    // 窓の両脇の壁龕に立つ教皇
    const nicheCenter = side * ((halfWidth + halfSpan - 0.4) / 2 + 0.03);
    const cell = (bay * 2 + (side < 0 ? 0 : 1)) % POPE_CELLS;
    wallQuad(
      add,
      frame,
      'popes',
      [nicheCenter - POPE.width / 2, nicheCenter + POPE.width / 2, POPE.bottom, POPE.top],
      0.012,
      {
        uv: (_s, _y, u, v) => [(cell + POPE.margin + u * (1 - POPE.margin * 2)) / POPE_CELLS, v]
      }
    );
  }
};

// tools/sistineTextures.ts の POPES の数
export const POPE_CELLS = 5;
// 教皇像 1 体の大きさと高さ（m）。margin は、隣の像がにじまないよう画像の左右を捨てる割合。
export const POPE = { width: 1.32, bottom: 10.15, top: 14.11, margin: 0.01 };

// ---------------- 側壁と両端の壁

const LOWER_CORNICE: ProfilePoint[] = [
  [0, LEVELS.drapeTop],
  [0.05, LEVELS.drapeTop + 0.02],
  [0.05, LEVELS.drapeTop + 0.07],
  [0.03, LEVELS.drapeTop + 0.08],
  [0.03, LEVELS.drapeTop + 0.3],
  [0.1, LEVELS.drapeTop + 0.34],
  [0.1, LEVELS.drapeTop + 0.4],
  [0.2, LEVELS.drapeTop + 0.46],
  [0.2, LEVELS.lowerCorniceTop],
  [0, LEVELS.lowerCorniceTop + 0.02]
];

const MAIN_CORNICE: ProfilePoint[] = [
  [0, LEVELS.mainCorniceBottom],
  [0.06, LEVELS.mainCorniceBottom + 0.03],
  [0.06, LEVELS.mainCorniceBottom + 0.2],
  [0.12, LEVELS.mainCorniceBottom + 0.25],
  [0.12, LEVELS.mainCorniceBottom + 0.32],
  [0.36, LEVELS.mainCorniceBottom + 0.41],
  [0.42, LEVELS.mainCorniceBottom + 0.43],
  [0.42, LEVELS.mainCorniceBottom + 0.52],
  [0.48, LEVELS.mainCorniceBottom + 0.59],
  [0.48, LEVELS.mainCorniceTop],
  [0, LEVELS.mainCorniceTop + 0.01]
];

type Hole = { s0: number; s1: number; y0: number; y1: number };

const drapeUv = (s: number, y: number): Uv => [
  s / FRESCO_WIDTH + 0.5,
  (y - LEVELS.dadoTop) / (LEVELS.drapeTop - LEVELS.dadoTop)
];

const buildLowerBay = (add: Add, frame: Frame, halfSpan: number, fresco: string, drape: string, hole?: Hole) => {
  const half = FRESCO_WIDTH / 2;
  const { dadoTop, drapeTop, lowerCorniceTop, frescoBottom, frescoTop, mainCorniceBottom } = LEVELS;

  wallQuad(add, frame, 'marble', [-half, half, 0, dadoTop]);
  const dadoRail: ProfilePoint[] = [
    [0, dadoTop - 0.08],
    [0.05, dadoTop - 0.05],
    [0.05, dadoTop],
    [0, dadoTop + 0.02]
  ];
  moulding(add, frame, 'marble', -half, half, dadoRail);

  if (hole) {
    const { s0, s1, y0, y1 } = hole;
    wallQuad(add, frame, drape, [-half, s0, dadoTop, drapeTop], 0, { uv: drapeUv });
    wallQuad(add, frame, drape, [s1, half, dadoTop, drapeTop], 0, { uv: drapeUv });
    wallQuad(add, frame, drape, [s0, s1, dadoTop, y0], 0, { uv: drapeUv });
    wallQuad(add, frame, drape, [s0, s1, y1, drapeTop], 0, { uv: drapeUv });
  } else {
    wallQuad(add, frame, drape, [-half, half, dadoTop, drapeTop], 0, { uv: drapeUv });
  }

  wallQuad(add, frame, 'plaster', [-half, half, lowerCorniceTop, frescoBottom]);
  wallQuad(add, frame, fresco, [-half, half, frescoBottom, frescoTop], 0.005, { uv: (_s, _y, u, v) => [u, v] });
  wallQuad(add, frame, 'plaster', [-half, half, frescoTop, mainCorniceBottom]);
  // 壁画の額縁
  const rim = 0.07;
  const strips: [number, number, number, number][] = [
    [-half, half, frescoBottom - rim, frescoBottom],
    [-half, half, frescoTop, frescoTop + rim],
    [-half, -half + rim, frescoBottom, frescoTop],
    [half - rim, half, frescoBottom, frescoTop]
  ];
  for (const strip of strips) {
    wallQuad(add, frame, 'gilt', strip, 0.03, { density: 5 });
  }

  // 付け柱（隣のベイと半分ずつ受け持つ）
  const width = halfSpan - half;
  const tiers: [number, number, number][] = [
    [0, dadoTop, 0],
    [dadoTop, drapeTop, 0.02],
    [lowerCorniceTop, mainCorniceBottom, 0.35]
  ];
  for (const [y0, y1, offset] of tiers) {
    for (const side of [-1, 1]) {
      const span: [number, number] = side < 0 ? [-halfSpan, -half] : [half, halfSpan];
      const material = y0 === 0 ? 'marble' : 'grotesque';
      wallQuad(add, frame, material, [span[0], span[1], y0, y1], 0.08, {
        uv: (s, y) => (y0 === 0 ? [s, y] : [0.5 + (s - side * halfSpan) / (width * 2), (y - y0) / 3.7 + offset])
      });
      add({
        material: 'marble',
        us: [0, 1],
        vs: [0, 1],
        density: 6,
        position: (u, v) =>
          frameAt(frame, side * half, lerp(y0, y1, v), side < 0 ? lerp(0.08, 0, u) : lerp(0, 0.08, u)),
        uv: (u, v) => [lerp(y0, y1, v), 0.5 + u * 0.05]
      });
    }
  }
};

export const SOUTH_FRESCOES = ['mosesEgypt', 'mosesTrials', 'redSea', 'goldenCalf', 'korah', 'mosesDeath'];
export const NORTH_FRESCOES = ['baptism', 'temptations', 'apostles', 'sermon', 'keys', 'supper'];

// 聖歌隊席のあるベイ（北壁、仕切りのすぐ祭壇側）
const CHOIR_BAY = 3;
const CHOIR = { s0: -2.3, s1: 2.3, y0: 2.45, y1: 4.55, depth: 1.7 };

const drapeName = (index: number) => (index % 2 === 0 ? 'drapeGold' : 'drapeSilver');

const sideArch = (index: number, frame: Frame): ArchSpan => {
  // 壁の座標 s は、南壁では z と逆向きに進む
  const direction = frame.right[1];
  const center = bayCenter(index);
  const inner = BAY / 2 - TOE_HALF;
  const zFrom = index === 0 ? -HALF_LENGTH : center - inner;
  const zTo = index === BAY_COUNT - 1 ? HALF_LENGTH : center + inner;
  const ends = [(zFrom - center) * direction, (zTo - center) * direction].sort((a, b) => a - b);
  return { from: ends[0], to: ends[1] };
};

const buildSideWalls = (add: Add) => {
  for (let i = 0; i < BAY_COUNT; i++) {
    for (const [frame, fresco, shiftDrape] of [
      [southBay(i), SOUTH_FRESCOES[i], 0],
      [northBay(i), NORTH_FRESCOES[i], 1]
    ] as const) {
      const isChoir = shiftDrape === 1 && i === CHOIR_BAY;
      buildLowerBay(add, frame, BAY / 2, fresco, drapeName(i + shiftDrape), isChoir ? CHOIR : undefined);
      buildUpperBay(
        add,
        frame,
        BAY / 2,
        sideArch(i, frame),
        true,
        (s, y) => frameAt(frame, s, y, 0),
        i + shiftDrape * 3
      );
    }
  }
  for (const frame of [
    { ...southBay(0), z: 0 },
    { ...northBay(0), z: 0 }
  ]) {
    moulding(add, frame, 'cornice', -HALF_LENGTH, HALF_LENGTH, LOWER_CORNICE);
    moulding(add, frame, 'corniceGold', -HALF_LENGTH, HALF_LENGTH, MAIN_CORNICE);
  }
};

const DOOR_FRAME = 0.22;

// 閉じた扉と大理石の枠
const buildDoor = (add: Add, frame: Frame, halfWidth: number, base: number, height: number, leaves: number) => {
  wallQuad(add, frame, 'door', [-halfWidth, halfWidth, base, height], 0.03, {
    uv: (_s, _y, u, v) => [u * leaves, v]
  });
  const post = (s0: number, s1: number, y0: number, y1: number, out: number) => {
    wallQuad(add, frame, 'marble', [s0, s1, y0, y1], out);
    const side = (s: number, reverse: boolean) =>
      add({
        material: 'marble',
        us: [0, 1],
        vs: [0, 1],
        position: (u, v) => frameAt(frame, s, lerp(y0, y1, v), reverse ? lerp(0, out, u) : lerp(out, 0, u)),
        uv: (u, v) => [u * out, v * (y1 - y0)]
      });
    side(s0, true);
    side(s1, false);
  };
  post(-halfWidth - DOOR_FRAME, -halfWidth, base, height, 0.12);
  post(halfWidth, halfWidth + DOOR_FRAME, base, height, 0.12);
  moulding(add, frame, 'marble', -halfWidth - DOOR_FRAME - 0.08, halfWidth + DOOR_FRAME + 0.08, [
    [0, height],
    [0.12, height],
    [0.12, height + 0.2],
    [0.24, height + 0.28],
    [0.24, height + 0.36],
    [0, height + 0.38]
  ]);
};

const buildAltarWall = (add: Add) => {
  const frame = ALTAR_WALL;
  const { dadoTop } = LEVELS;
  const top = JUDGMENT_BOTTOM_Y - 0.3;
  wallQuad(add, frame, 'marble', [-HALF_WIDTH, HALF_WIDTH, 0, dadoTop]);
  for (const center of [-4.55, 0, 4.55]) {
    const half = center === 0 ? 2.4 : 2.15;
    wallQuad(add, shift(frame, center), 'altarPanel', [-half, half, dadoTop, top], 0, {
      columns: 2,
      // 円の飾りは中央だけ。両脇は扉と重なるので、無地の部分を使う。
      uv: (_s, _y, u, v) => [center === 0 ? u : Math.abs(u - 0.5) * 0.34, v]
    });
  }
  moulding(add, frame, 'cornice', -HALF_WIDTH, HALF_WIDTH, [
    [0, top],
    [0.06, top + 0.03],
    [0.06, top + 0.12],
    [0.16, top + 0.2],
    [0.16, top + 0.28],
    [0, JUDGMENT_BOTTOM_Y]
  ]);
  buildDoor(add, shift(frame, -4.75), 0.68, STAIRS.rise * STAIRS.count, 2.95, 1);
  buildDoor(add, shift(frame, 4.75), 0.68, STAIRS.rise * STAIRS.count, 2.95, 1);

  const half = cosineSpace(32).map((t) => lerp(TOE_HALF, HALF_WIDTH, t));
  const columns = [...half.map((x) => -x).reverse(), ...half];
  add({
    material: 'judgment',
    us: columns.map((x) => (x + HALF_WIDTH) / (HALF_WIDTH * 2)),
    vs: linspace(12),
    position: (u, v) => {
      const x = lerp(-HALF_WIDTH, HALF_WIDTH, u);
      return [x, lerp(JUDGMENT_BOTTOM_Y, judgmentTop(x) + 0.01, v), -HALF_LENGTH];
    },
    uv: (_u, _v, p) => judgmentUv(p)
  });
};

const buildEntranceWall = (add: Add) => {
  const half = HALF_WIDTH / 2;
  // 入口側の壁は天井写真に写っていないので、側壁のルネットの絵を借りる
  const lenders = [2, 3];
  [-1, 1].forEach((side, i) => {
    const frame = shift(ENTRANCE_WALL, side * half);
    const lender = side < 0 ? northBay(lenders[i]) : southBay(lenders[i]);
    // 右壁（s が負の側）が北の「キリストの復活」、左が南の「モーセの遺体をめぐる争い」
    buildLowerBay(add, frame, half, side < 0 ? 'resurrection' : 'mosesBody', drapeName(i));
    const arch = side < 0 ? { from: -half, to: half - TOE_HALF } : { from: TOE_HALF - half, to: half };
    buildUpperBay(add, frame, half, arch, false, (s, y) => frameAt(lender, s, y, 0), i * 2 + 1);
  });
  moulding(add, ENTRANCE_WALL, 'cornice', -HALF_WIDTH, HALF_WIDTH, LOWER_CORNICE);
  moulding(add, ENTRANCE_WALL, 'corniceGold', -HALF_WIDTH, HALF_WIDTH, MAIN_CORNICE);
  buildDoor(add, shiftOut(ENTRANCE_WALL, 0.09), 1.35, 0, 3.9, 2);
};

const shiftOut = (frame: Frame, out: number): Frame => {
  const [x, , z] = frameAt(frame, 0, 0, out);
  return { ...frame, x, z };
};

// ---------------- 床と家具

const buildFloor = (add: Add) =>
  add({
    material: 'floor',
    us: linspace(8),
    vs: linspace(24),
    density: 16,
    position: (u, v) => [lerp(-HALF_WIDTH, HALF_WIDTH, u), 0, lerp(HALF_LENGTH, -HALF_LENGTH, v)],
    uv: (u, _v, p) => [u, -p[2] / BAY]
  });

// 壁際の低い段と長椅子
export const STEP = { height: 0.17, depth: 0.95 };

const buildBenches = (add: Add) => {
  for (const side of [-1, 1]) {
    const outer = side * HALF_WIDTH;
    const inner = side * (HALF_WIDTH - STEP.depth);
    box(
      add,
      'marble',
      [Math.min(outer, inner), 0, STAIRS.front - 0.1],
      [Math.max(outer, inner), STEP.height, HALF_LENGTH - 0.02]
    );
    for (let i = 1; i < BAY_COUNT; i++) {
      const center = bayCenter(i);
      const half = 2.7;
      const wall = HALF_WIDTH - 0.1;
      const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
        box(
          add,
          'wood',
          [Math.min(side * x0, side * x1), y0, center + z0],
          [Math.max(side * x0, side * x1), y1, center + z1],
          { density: 9, bottom: true, uvOffset: [i * 0.37, y0] }
        );
      const base = STEP.height;
      slab(wall - 0.46, wall, base + 0.4, base + 0.45, -half, half);
      slab(wall - 0.04, wall, base + 0.45, base + 0.92, -half, half);
      slab(wall - 0.08, wall, base + 0.92, base + 0.97, -half - 0.02, half + 0.02);
      for (const z of [-half, -half / 3, half / 3, half - 0.07]) {
        slab(wall - 0.42, wall - 0.03, base, base + 0.4, z, z + 0.07);
      }
    }
  }
};

// 細長い壺形の手すり子
const BALUSTER: [number, number][] = [
  [0.055, 0],
  [0.055, 0.05],
  [0.03, 0.08],
  [0.06, 0.2],
  [0.045, 0.34],
  [0.028, 0.44],
  [0.045, 0.5],
  [0.055, 0.54],
  [0.055, 0.6]
];

export const SCREEN = { z: 6.82, gate: 0.95, halfDepth: 0.17 };

const buildScreen = (add: Add) => {
  const { z, gate, halfDepth } = SCREEN;
  const wall = HALF_WIDTH;
  const baseTop = 1.18;
  const beam = 3.12;
  for (const side of [-1, 1]) {
    const range = (from: number, to: number): [number, number] => [
      Math.min(side * from, side * to),
      Math.max(side * from, side * to)
    ];
    const slab = (
      material: string,
      from: number,
      to: number,
      y0: number,
      y1: number,
      depth: number,
      bottom = false
    ) => {
      const [x0, x1] = range(from, to);
      box(add, material, [x0, y0, z - depth], [x1, y1, z + depth], { bottom });
    };
    slab('marble', gate, wall, 0, 0.16, halfDepth + 0.05);
    slab('marble', gate, wall, 0.16, baseTop - 0.1, halfDepth);
    slab('marble', gate, wall, baseTop - 0.1, baseTop, halfDepth + 0.06, true);
    // 腰壁の浮き彫りパネル
    const count = 4;
    const width = (wall - gate) / count;
    for (let i = 0; i < count; i++) {
      const [x0, x1] = range(gate + width * i + 0.16, gate + width * (i + 1) - 0.16);
      for (const face of [-1, 1]) {
        const frame: Frame =
          face > 0
            ? { x: 0, z: z + halfDepth, right: [1, 0], normal: [0, 1] }
            : { x: 0, z: z - halfDepth, right: [-1, 0], normal: [0, -1] };
        const [s0, s1] = face > 0 ? [x0, x1] : [-x1, -x0];
        wallQuad(add, frame, 'relief', [s0, s1, 0.26, 0.98], 0.012, { uv: (_s, _y, u, v) => [u, v], density: 16 });
      }
    }
    // 角柱と、その上の梁・燭台
    for (let i = 0; i <= count; i++) {
      const x = side * Math.min(wall - 0.1, gate + 0.1 + width * i * (1 - 0.2 / (wall - gate)));
      box(add, 'marble', [x - 0.12, baseTop, z - 0.12], [x + 0.12, baseTop + 0.12, z + 0.12]);
      box(add, 'marble', [x - 0.085, baseTop + 0.12, z - 0.085], [x + 0.085, beam - 0.14, z + 0.085], { density: 14 });
      box(add, 'gilt', [x - 0.12, beam - 0.14, z - 0.12], [x + 0.12, beam, z + 0.12], { bottom: true });
      lathe(add, 'marble', x, z, beam + 0.3, [
        [0.13, 0],
        [0.13, 0.06],
        [0.05, 0.12],
        [0.1, 0.3],
        [0.06, 0.45],
        [0.035, 0.6],
        [0.07, 0.68],
        [0.045, 0.86],
        [0.12, 0.98],
        [0.12, 1.02],
        [0, 1.03]
      ]);
    }
    slab('marble', gate, wall, beam, beam + 0.2, 0.13, true);
    slab('marble', gate, wall, beam + 0.2, beam + 0.3, 0.19, true);
    // 金色の格子
    const bars = Math.round((wall - gate) / 0.145);
    for (let i = 1; i < bars; i++) {
      const x = side * lerp(gate, wall, i / bars);
      lathe(
        add,
        'gilt',
        x,
        z,
        baseTop,
        [
          [0.011, 0],
          [0.011, 1.2],
          [0.011, 1.8]
        ],
        6,
        3
      );
    }
    for (const y of [baseTop + 0.55, baseTop + 1.15]) slab('gilt', gate, wall, y, y + 0.03, 0.014, true);
  }
  // 出入口の上の梁
  box(add, 'marble', [-gate, beam, z - 0.13], [gate, beam + 0.2, z + 0.13], { bottom: true });
  box(add, 'marble', [-gate, beam + 0.2, z - 0.19], [gate, beam + 0.3, z + 0.19], { bottom: true });
};

const buildChoir = (add: Add) => {
  const { s0, s1, y0, y1, depth } = CHOIR;
  const frame = northBay(CHOIR_BAY);
  const at = (s: number, y: number, out: number) => frameAt(frame, s, y, out);
  const inner = (position: PatchSpec['position'], size: Uv, material: string) =>
    add({ material, us: [0, 1], vs: [0, 1], position, uv: (u, v) => [u * size[0], v * size[1]] });
  const width = s1 - s0;
  const height = y1 - y0;
  inner((u, v) => at(lerp(s0, s1, u), lerp(y0, y1, v), -depth), [width, height], 'plaster');
  inner((u, v) => at(s0, lerp(y0, y1, v), lerp(0, -depth, u)), [depth, height], 'plaster');
  inner((u, v) => at(s1, lerp(y0, y1, v), lerp(-depth, 0, u)), [depth, height], 'plaster');
  inner((u, v) => at(lerp(s0, s1, u), y0, lerp(0, -depth, v)), [width, depth], 'marble');
  inner((u, v) => at(lerp(s0, s1, u), y1, lerp(-depth, 0, v)), [width, depth], 'wood');

  // 張り出した床と手すり
  const front = 0.42;
  const slab = (material: string, a: number, b: number, low: number, high: number, near: number, far: number) => {
    const p = at(a, low, near);
    const q = at(b, high, far);
    box(
      add,
      material,
      [Math.min(p[0], q[0]), low, Math.min(p[2], q[2])],
      [Math.max(p[0], q[0]), high, Math.max(p[2], q[2])],
      { bottom: true, density: 12 }
    );
  };
  slab('marble', s0 - 0.12, s1 + 0.12, y0 - 0.12, y0, 0, front);
  slab('gilt', s0 - 0.08, s1 + 0.08, y0 - 0.2, y0 - 0.12, 0, front - 0.06);
  for (const s of [s0 + 0.1, s0 + width * 0.3, s0 + width * 0.7, s1 - 0.1]) {
    slab('marble', s - 0.07, s + 0.07, y0 - 0.62, y0 - 0.2, 0, 0.26);
  }
  const posts = 5;
  for (let i = 0; i < posts; i++) {
    const s = lerp(s0 + 0.02, s1 - 0.02, i / (posts - 1));
    slab('marble', s - 0.09, s + 0.09, y0, y0 + 0.72, front - 0.2, front - 0.02);
  }
  slab('marble', s0 - 0.1, s1 + 0.1, y0 + 0.72, y0 + 0.82, front - 0.24, front + 0.02);
  const balusters = 24;
  for (let i = 0; i <= balusters; i++) {
    const [x, , z] = at(lerp(s0 + 0.18, s1 - 0.18, i / balusters), 0, front - 0.11);
    lathe(add, 'marble', x, z, y0, [...BALUSTER, [0.055, 0.72]], 10, 6);
  }
};

const CANDLESTICK: [number, number][] = [
  [0.12, 0],
  [0.12, 0.03],
  [0.05, 0.08],
  [0.03, 0.14],
  [0.055, 0.22],
  [0.025, 0.32],
  [0.022, 0.5],
  [0.045, 0.56],
  [0.022, 0.64],
  [0.075, 0.74],
  [0.075, 0.76],
  [0, 0.765]
];

export const ALTAR = { z: -18.1, halfWidth: 1.75, halfDepth: 0.6 };
// 祭壇の前の、部屋の幅いっぱいの階段
export const STAIRS = { front: -13.9, tread: 0.4, rise: 0.13, count: 4 };

const buildAltar = (add: Add) => {
  const { z, halfWidth, halfDepth } = ALTAR;
  const { front: stairFront, tread, rise, count } = STAIRS;
  for (let i = 0; i < count; i++) {
    const near = stairFront - tread * i;
    box(
      add,
      'marble',
      [-HALF_WIDTH, rise * i, i === count - 1 ? -HALF_LENGTH : near - tread - 0.02],
      [HALF_WIDTH, rise * (i + 1), near],
      { density: 14, uvOffset: [i * 0.7, i * 0.3] }
    );
  }
  const platform = rise * count;
  box(add, 'marble', [-2.6, platform, z - 1.1], [2.6, platform + 0.14, z + 1.25], {
    density: 14,
    uvOffset: [0.4, 1.1]
  });
  const base = platform + 0.14;
  const top = base + 0.98;
  box(add, 'marble', [-halfWidth, base, z - halfDepth], [halfWidth, base + 0.12, z + halfDepth], { density: 16 });
  box(
    add,
    'marble',
    [-halfWidth + 0.1, base + 0.12, z - halfDepth + 0.08],
    [halfWidth - 0.1, top - 0.12, z + halfDepth - 0.08],
    { density: 16 }
  );
  const panel: Frame = { x: 0, z: z + halfDepth - 0.08, right: [1, 0], normal: [0, 1] };
  for (const [center, half] of [
    [-1.08, 0.44],
    [0, 0.5],
    [1.08, 0.44]
  ]) {
    wallQuad(add, panel, 'porphyry', [center - half, center + half, base + 0.22, top - 0.22], 0.012, { density: 16 });
  }
  box(
    add,
    'marble',
    [-halfWidth - 0.04, top - 0.12, z - halfDepth - 0.04],
    [halfWidth + 0.04, top, z + halfDepth + 0.04],
    {
      density: 16,
      bottom: true
    }
  );
  box(
    add,
    'linen',
    [-halfWidth - 0.05, top, z - halfDepth + 0.06],
    [halfWidth + 0.05, top + 0.012, z + halfDepth - 0.06],
    {
      density: 16
    }
  );
  const shelf = z - halfDepth + 0.16;
  box(add, 'marble', [-halfWidth, top + 0.012, shelf - 0.16], [halfWidth, top + 0.16, shelf + 0.14], { density: 14 });
  const standY = top + 0.16;
  for (const x of [-1.5, -1.05, -0.6, 0.6, 1.05, 1.5]) {
    lathe(add, 'gilt', x, shelf, standY, CANDLESTICK, 16, 14);
    lathe(
      add,
      'wax',
      x,
      shelf,
      standY + 0.76,
      [
        [0.026, 0],
        [0.026, 0.3],
        [0.025, 0.6],
        [0, 0.605]
      ],
      12,
      12
    );
  }
  // 祭壇の十字架
  lathe(
    add,
    'gilt',
    0,
    shelf,
    standY,
    [
      [0.16, 0],
      [0.16, 0.04],
      [0.06, 0.1],
      [0.035, 0.3],
      [0.05, 0.36],
      [0.02, 0.42]
    ],
    16,
    14
  );
  box(add, 'gilt', [-0.028, standY + 0.4, shelf - 0.018], [0.028, standY + 1.55, shelf + 0.018], { density: 16 });
  box(add, 'gilt', [-0.34, standY + 1.14, shelf - 0.018], [0.34, standY + 1.196, shelf + 0.018], {
    density: 16,
    bottom: true
  });
};

// ---------------- まとめ

export type Chapel = { patches: Patch[]; atlas: Atlas };

export const buildChapel = (): Chapel => {
  const patches: Patch[] = [];
  const add: Add = (spec) => {
    patches.push(createPatch(spec));
  };
  buildVault(add);
  buildSideWalls(add);
  buildAltarWall(add);
  buildEntranceWall(add);
  buildFloor(add);
  buildBenches(add);
  buildScreen(add);
  buildChoir(add);
  buildAltar(add);
  return { patches, atlas: packPatches(patches) };
};

export const chapelMeshes = ({ patches, atlas }: Chapel) => mergePatches(patches, atlas);

// 歩ける範囲を決める障害物（床の上の長方形）
export const COLLIDERS: Collider[] = [
  { minX: -HALF_WIDTH, maxX: -HALF_WIDTH + STEP.depth, minZ: STAIRS.front, maxZ: HALF_LENGTH },
  { minX: HALF_WIDTH - STEP.depth, maxX: HALF_WIDTH, minZ: STAIRS.front, maxZ: HALF_LENGTH },
  { minX: -HALF_WIDTH, maxX: -SCREEN.gate, minZ: SCREEN.z - 0.23, maxZ: SCREEN.z + 0.23 },
  { minX: SCREEN.gate, maxX: HALF_WIDTH, minZ: SCREEN.z - 0.23, maxZ: SCREEN.z + 0.23 },
  { minX: -HALF_WIDTH, maxX: HALF_WIDTH, minZ: -HALF_LENGTH, maxZ: STAIRS.front }
];
