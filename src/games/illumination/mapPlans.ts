import { PLAN } from './plan';

/** x は東、z は南がプラス。街と同じ座標をそのまま使う */
export type Point = readonly [number, number];

export type LineKind = 'road' | 'tunnel' | 'deck';
export type Line = { kind: LineKind; width: number; points: readonly Point[] };

export type PlaceId = 'hill' | 'wisteria' | 'aurora' | 'cathedral';
/** x・z は中心。turn は時計回りに90度ずつ回した回数 */
export type Place = { id: PlaceId; x: number; z: number; turn: number };

export type PropKind = 'ornament' | 'cane' | 'box';
export type Prop = { kind: PropKind; x: number; z: number; size: number };

/** 組み替えられるものだけの配置。駅・並木道・広場・川・回廊の輪は動かさない */
export type Layout = { places: readonly Place[]; lines: readonly Line[]; props: readonly Prop[] };

export type MapPlan = { id: string; name: string; aim: string; flow: string; concern: string; layout: Layout };

export const PLACES: Record<PlaceId, { name: string; width: number; depth: number }> = {
  hill: { name: '花の丘', width: 74, depth: 54 },
  wisteria: { name: '大藤棚', width: 74, depth: 52 },
  aurora: { name: 'オーロラの雪原', width: 88, depth: 32 },
  cathedral: { name: '花のトンネル（大聖堂）', width: 78, depth: 44 }
};

const TUNNEL_WIDTH = PLAN.tunnel.radius * 2;
/** 青いトンネルの入口。スタート地点から右を向くと正面に見える */
const MOUTH: Point = [-130, 32];

const tunnel = (...points: Point[]): Line => ({ kind: 'tunnel', width: TUNNEL_WIDTH, points });
const road = (width: number, ...points: Point[]): Line => ({ kind: 'road', width, points });
const deck = (...points: Point[]): Line => ({ kind: 'deck', width: 6, points });

const place = (id: PlaceId, x: number, z: number): Place => ({ id, x, z, turn: 0 });
const AURORA = place('aurora', -52, -120);
const CATHEDRAL = place('cathedral', -69, -38);
/** 門の列の入口を駅側へ向けた大聖堂。突き当たりの薔薇窓は広場側に来る */
const CATHEDRAL_FLIPPED: Place = { ...CATHEDRAL, turn: 2 };
const PLACES_NOW = [place('hill', -73, 45), place('wisteria', 37, 98), AURORA, CATHEDRAL];

/** 大聖堂の裏から駅前へ抜ける道 */
const CATHEDRAL_BACK = road(14, [-118, -38], [-108, -38]);
/** 並木道の北側から、大聖堂の前庭へ直接入る近道 */
const CATHEDRAL_SHORTCUT = road(8, [-98, -12], [-98, -16]);
/** 回廊へ上る南の階段の脇から、花の丘の北の縁へ入る細い道 */
const STAIR_SIDE = road(6, [-61, 12], [-61, 18]);
/** 並木道の南側の建物を途切れさせて作る、広い入口 */
const AVENUE_GATE = road(20, [-88, 12], [-88, 18]);
const PLAZA_WEST = road(8, [-30, 38], [-36, 38]);
const PLAZA_SOUTH = road(18, [65, 50], [65, 72]);
const SOUTH_DECK = deck([65, 50], [65, 100]);
/** 西の回廊から花の丘の上へ張り出す展望デッキ */
const LOOKOUT = deck([-30, 32], [-52, 32]);

const PROPS_NOW: readonly Prop[] = [
  ...PLAN.ornaments.map(({ x, z, radius }): Prop => ({ kind: 'ornament', x, z, size: radius * 2 })),
  ...PLAN.canes.map(({ x, z }): Prop => ({ kind: 'cane', x, z, size: 5 })),
  ...PLAN.lightBoxes.map(({ x, z, size }): Prop => ({ kind: 'box', x, z, size }))
];

/** 南の通りにまとまっていた飾りの、散らした先。PROPS_NOW と同じ順に並べる */
const SCATTERED: readonly Point[] = [
  [-137, -58],
  [-17, -25],
  [72, 32],
  [72, -32],
  [-61, -102],
  [-49, -102],
  [59, 47],
  [71, 47],
  [-138, -97],
  [-17, 26],
  [-145, 12]
];

const scatter = (props: readonly Prop[]) =>
  props.map((prop, i): Prop => {
    const to = SCATTERED[i];
    return to ? { ...prop, x: to[0], z: to[1] } : prop;
  });

/** 藤棚の庭に置いてある箱は、藤棚と一緒に動かす */
const followWisteria = (props: readonly Prop[], dx: number, dz: number) =>
  props.map((prop): Prop => (prop.z > 110 ? { ...prop, x: prop.x + dx, z: prop.z + dz } : prop));

export const MAP_PLANS: readonly MapPlan[] = [
  {
    id: 'now',
    name: '現状',
    aim: 'いまの街。比べるための基準。',
    flow: '駅 → 右は飾りの通り → 突き当たりを左に曲がってトンネル → 藤棚',
    concern: 'トンネルの入口が通りの奥の横向きで、スタートから見えない。花の丘の入口は、階段の脇と細い道だけ。花のトンネルの入口は広場の北西の角で、スタートから遠い。',
    layout: {
      places: PLACES_NOW,
      lines: [
        road(24, [-130, 30], [-130, 98]),
        road(6, [-118, 49], [-110, 49]),
        CATHEDRAL_BACK,
        STAIR_SIDE,
        PLAZA_WEST,
        PLAZA_SOUTH,
        tunnel([-118, 88], [0, 88]),
        SOUTH_DECK
      ],
      props: PROPS_NOW
    }
  },
  {
    id: 'curve',
    name: 'A 右手にカーブするトンネル',
    aim: 'スタートのすぐ右を、そのままトンネルの入口にする。いちばん小さな変更。',
    flow: '駅 → 右のトンネル → 大きく左へ曲がる → 藤棚。花の丘へは、並木道の途中に開けた広い入口から。その向かいに、大聖堂の前庭への近道',
    concern: 'トンネルが約170mと長く、途中で抜けられない。花の丘はトンネルとつながらない。花のトンネルは、近道から入ると門をくぐる前に突き当たりへ出る。',
    layout: {
      places: PLACES_NOW,
      lines: [
        AVENUE_GATE,
        CATHEDRAL_BACK,
        CATHEDRAL_SHORTCUT,
        STAIR_SIDE,
        PLAZA_WEST,
        PLAZA_SOUTH,
        tunnel(MOUTH, [-130, 58], [-123, 78], [-104, 88], [-60, 88], [0, 88]),
        SOUTH_DECK,
        LOOKOUT
      ],
      props: scatter(PROPS_NOW)
    }
  },
  {
    id: 'fork',
    name: 'B 分かれ道のトンネル',
    aim: 'トンネルの中で道が分かれ、左は花の丘、右は藤棚に出る。',
    flow: '駅 → 右のトンネル → 分かれ道 → 左：花の丘 → 回廊や広場 ／ 右：藤棚。大聖堂の前庭へは、並木道から近道',
    concern: '分かれ目の天井は、筒どうしのつなぎ目を新しく作る必要がある。2本が並ぶ所は間が狭い。',
    layout: {
      places: PLACES_NOW,
      lines: [
        AVENUE_GATE,
        CATHEDRAL_BACK,
        CATHEDRAL_SHORTCUT,
        STAIR_SIDE,
        PLAZA_WEST,
        PLAZA_SOUTH,
        tunnel(MOUTH, [-130, 54], [-127, 70], [-118, 88], [-100, 100], [-60, 100], [-20, 94], [0, 88]),
        tunnel([-127, 70], [-112, 81], [-94, 82], [-83, 72]),
        SOUTH_DECK,
        LOOKOUT
      ],
      props: scatter(PROPS_NOW)
    }
  },
  {
    id: 'reveal',
    name: 'C 抜けたら花の丘',
    aim: 'トンネルを短いS字にして、出た瞬間に白い大樹と花畑が開ける。',
    flow: '駅 → 右のトンネル → 花の丘 → 東の小道 → 藤棚 ／ 広場。駅の左手からは、花のトンネル → 大聖堂 → 広場',
    concern: 'トンネルは約105mに縮み、藤棚まで青から紫へ変わっていく流れがなくなる。花のトンネルの向きを逆にするので、西の回廊から門の列を見通す眺めもなくなる。',
    layout: {
      places: [place('hill', -73, 45), place('wisteria', 37, 98), AURORA, CATHEDRAL_FLIPPED],
      lines: [
        AVENUE_GATE,
        CATHEDRAL_BACK,
        STAIR_SIDE,
        PLAZA_WEST,
        PLAZA_SOUTH,
        road(8, [-36, 60], [-18, 66], [-8, 82], [0, 88]),
        tunnel(MOUTH, [-130, 60], [-122, 81], [-104, 90], [-87, 86], [-78, 72]),
        SOUTH_DECK,
        LOOKOUT
      ],
      props: scatter(PROPS_NOW)
    }
  },
  {
    id: 'swap',
    name: 'D 丘と藤棚を入れ替え',
    aim: '花の丘を広場のすぐ南へ移し、南の回廊の全長から見下ろす。空いた所に藤棚を入れ、並木道から直接入れるようにする。',
    flow: '駅 → 右のトンネル → 左：藤棚 → 並木道 ／ 右：花の丘 → 回廊をくぐって広場。駅の左手からは、花のトンネル → 大聖堂 → 広場',
    concern: '動かすものが最も多い。広場のツリーと花の丘が近づき、明るさを取り合うおそれがある。花のトンネルの向きを逆にするので、西の回廊から門の列を見通す眺めはなくなる。',
    layout: {
      places: [place('hill', 17, 81), place('wisteria', -73, 45), AURORA, CATHEDRAL_FLIPPED],
      lines: [
        AVENUE_GATE,
        CATHEDRAL_BACK,
        STAIR_SIDE,
        PLAZA_WEST,
        road(14, [17, 50], [17, 54]),
        road(14, [65, 50], [65, 104]),
        road(8, [54, 80], [58, 80]),
        tunnel(MOUTH, [-130, 54], [-127, 70], [-118, 88], [-100, 99], [-60, 99], [-36, 90], [-20, 84]),
        tunnel([-127, 70], [-112, 81], [-94, 82], [-83, 71]),
        SOUTH_DECK
      ],
      props: followWisteria(scatter(PROPS_NOW), -110, -52)
    }
  }
];
