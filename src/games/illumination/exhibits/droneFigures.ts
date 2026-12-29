import { CatmullRomCurve3, Group, type Object3D, Vector3 } from 'three';
import { type Rgb, rgb } from '../boxes';
import { curve, dim, TAU } from '../shapes';

/** ドローン1機。joint が動けば、一緒に動く */
type Drone = { joint: Object3D; at: Vector3; color: Rgb };

/** ひとまとまりで灯り、動く形。長さの単位は、隣り合うドローンの間隔 */
export type Puppet = {
  root: Group;
  drones: Drone[];
  /** 明るさ。0 なら1機も描かない */
  light: number;
};

/** 1つの案に登場する形の全部 */
export type Cast = {
  puppets: readonly Puppet[];
  /** その時刻の姿勢にする */
  pose: (time: number) => void;
};

type Triple = readonly [x: number, y: number, z: number];

/** マイクラの動物の部品のような、マス目で組んだ塊。列は左から、段は上から、層は手前から数える */
type Block = {
  size: readonly [columns: number, rows: number, layers: number];
  cell: (column: number, row: number, layer: number) => Rgb | null;
};

const COLORS: ReadonlyMap<string, Rgb> = new Map([
  ['b', rgb(0xc8641e)],
  ['c', rgb(0xffdca8)],
  ['e', rgb(0x2a6cff)],
  ['g', rgb(0xffae30)],
  ['i', rgb(0x4aa8ff)],
  ['o', rgb(0xff6a14)],
  ['q', rgb(0x28e8dc)],
  ['r', rgb(0xff2018)],
  ['s', rgb(0xffa478)],
  ['w', rgb(0xe6f0ff)],
  ['y', rgb(0xffd61e)]
]);
const RED = rgb(0xff2430);
const GOLD = rgb(0xffb83c);
const WHITE = rgb(0xfff2d0);

/** 奥の層の明るさ。手前の目や模様が、すき間から見える奥の光に紛れないようにする */
const BACK_LIGHT = 0.4;

/** 正面から見たドット絵に、奥行きを付ける。back を渡すと、奥の層を模様のないその色で塗る */
const fromArt = (art: readonly string[], layers: number, back?: string): Block => ({
  size: [art[0].length, art.length, layers],
  cell: (column, row, layer) => {
    const mark = art[row]?.[column] ?? '.';
    if (mark === '.') return null;
    const color = COLORS.get(layer > 0 && back ? back : mark);
    if (!color) return null;
    return layer > 0 && back ? dim(color, BACK_LIGHT) : color;
  }
});

const createPuppet = (): Puppet => ({ root: new Group(), drones: [], light: 1 });

const createJoint = (parent: Object3D, [x, y, z]: Triple) => {
  const joint = new Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  return joint;
};

/** 塊を親につなぐ。pivot のマスが at に重なり、そこを中心に回る。層を省くと真ん中になる */
const attach = (
  { drones }: Puppet,
  parent: Object3D,
  at: Triple,
  { size: [columns, rows, layers], cell }: Block,
  [px, py, pz = (layers - 1) / 2]: readonly [column: number, row: number, layer?: number]
) => {
  const joint = createJoint(parent, at);
  const isFilled = (column: number, row: number, layer: number) =>
    column >= 0 &&
    row >= 0 &&
    layer >= 0 &&
    column < columns &&
    row < rows &&
    layer < layers &&
    cell(column, row, layer) !== null;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (let layer = 0; layer < layers; layer++) {
        const color = cell(column, row, layer);
        if (!color) continue;
        // 外から見えない中身には、ドローンを置かない
        const isBuried =
          isFilled(column - 1, row, layer) &&
          isFilled(column + 1, row, layer) &&
          isFilled(column, row - 1, layer) &&
          isFilled(column, row + 1, layer) &&
          isFilled(column, row, layer - 1) &&
          isFilled(column, row, layer + 1);
        if (!isBuried) drones.push({ joint, at: new Vector3(column - px, py - row, pz - layer), color });
      }
    }
  }
  return joint;
};

/** 左右の翼。左は右を鏡に映したもの。内側と外側の2枚で、しなりを見せる */
const attachWings = (
  puppet: Puppet,
  [x, y, z]: Triple,
  inner: readonly string[],
  outer: readonly string[],
  layers: number
) =>
  [1, -1].map((side) => {
    const shoulder = createJoint(puppet.root, [side * x, y, z]);
    shoulder.scale.x = side;
    const near = attach(puppet, shoulder, [0, 0, 0], fromArt(inner, layers), [0, 1]);
    const far = attach(puppet, near, [inner[0].length, 0, 0], fromArt(outer, layers), [0, 1]);
    return { near, far };
  });

const OWL_HEAD = [
  'bb.........bb',
  'bbb.......bbb',
  'bbbbbbbbbbbbb',
  'bccccbbbccccb',
  'bcyyycbcyyycb',
  'bcy.ycbcy.ycb',
  'bcyyycocyyycb',
  'bbccccoccccbb',
  '.bbbbbbbbbbb.'
];
const OWL_BODY = [
  '.bbbbbbbbbbb.',
  'bbbcccccccbbb',
  'bbcccccccccbb',
  'bbcbccbccbcbb',
  'bbcccccccccbb',
  'bbccbcccbccbb',
  'bbcccccccccbb',
  'bbcbccbccbcbb',
  '.bbcccccccbb.',
  '..bbbbbbbbb..',
  '...oo...oo...'
];
const OWL_INNER = ['bbbbbbb', 'bbbbbbb', 'bcbcbcb', 'ccccccc', 'bcbcbcb', 'ccccccc', '.bcbcbc', '..c.c.c'];
const OWL_OUTER = ['bbbbbb.', 'bbbbbbb', 'cbcbcbb', 'ccccccc', 'cbcbcb.', 'ccccc..', 'cbcb...', 'c.c....'];

export const createOwl = (): Cast => {
  const puppet = createPuppet();
  const { root } = puppet;
  attach(puppet, root, [0, 0, 0], fromArt(OWL_BODY, 3, 'b'), [6, 5]);
  const head = attach(puppet, root, [0, 6, 0.5], fromArt(OWL_HEAD, 3, 'b'), [6, 8]);
  const wings = attachWings(puppet, [7, 3, -0.5], OWL_INNER, OWL_OUTER, 2);
  return {
    puppets: [puppet],
    pose: (time) => {
      const beat = time * 2.4;
      root.position.y = -Math.sin(beat) * 0.7;
      for (const { near, far } of wings) {
        near.rotation.z = 0.12 + 0.5 * Math.sin(beat);
        far.rotation.z = 0.5 * Math.sin(beat - 0.9);
      }
      // ときどき、左右に首をかしげる
      head.rotation.z = curve(
        [
          [1.5, 0],
          [2.1, 0.38],
          [4, 0.38],
          [4.6, 0],
          [6.5, 0],
          [7.1, -0.38],
          [9, -0.38],
          [9.6, 0]
        ],
        time % 10
      );
    }
  };
};

const PHOENIX_HEAD = ['g.g.g', '.ggg.', 'rrrrr', 'rwrwr', 'rrgrr', 'rrgrr'];
const PHOENIX_BODY = [
  '.rrrrr.',
  'rrrorrr',
  'rrooorr',
  'roogoor',
  'roogoor',
  'rogggor',
  'rogggor',
  '.ogggo.',
  '.ogggo.',
  '..ggg..'
];
const PHOENIX_INNER = [
  'rrrrrrrrr',
  'rrrrrrrrr',
  'ooooooooo',
  'ogogogogo',
  'ggggggggg',
  'g.ggg.ggg',
  '.g.g.g.g.',
  '.g.g.g.g.',
  '...g.g.g.'
];
const PHOENIX_OUTER = [
  'rrrrrrrr.',
  'rrrrrrrrr',
  'ooooooooo',
  'ogogogogo',
  'ggggggggg',
  'g.g.g.g.g',
  'g.g.g.g..',
  'g.g.g....',
  'g.g......'
];
const TAIL_FEATHER = ['rr', 'oo', 'gg'];
const TAIL_EYE = ['.gg.', 'gqqg', 'gqqg', '.gg.'];
const TAIL_LENGTH = 5;

export const createPhoenix = (): Cast => {
  const puppet = createPuppet();
  const { root } = puppet;
  attach(puppet, root, [0, 0, 0], fromArt(PHOENIX_BODY, 3), [3, 4]);
  const head = attach(puppet, root, [0, 5, 0], fromArt(PHOENIX_HEAD, 3, 'r'), [2, 5]);
  const wings = attachWings(puppet, [4, 3, 0], PHOENIX_INNER, PHOENIX_OUTER, 2);
  const tails = [-2, -1, 0, 1, 2].map((fan) => {
    const links: Group[] = [];
    let parent: Object3D = root;
    for (let i = 0; i < TAIL_LENGTH; i++) {
      const at: Triple = i === 0 ? [fan * 0.8, -6, 0] : [0, -3, 0];
      const link = attach(puppet, parent, at, fromArt(TAIL_FEATHER, 1), [0.5, 0]);
      links.push(link);
      parent = link;
    }
    links.push(attach(puppet, parent, [0, -3, 0], fromArt(TAIL_EYE, 1), [1.5, 0]));
    return { fan, links };
  });
  return {
    puppets: [puppet],
    pose: (time) => {
      const beat = time * 2;
      root.position.y = -Math.sin(beat) * 0.8;
      head.rotation.z = 0.08 * Math.sin(time * 0.9);
      for (const { near, far } of wings) {
        near.rotation.z = 0.32 + 0.42 * Math.sin(beat);
        far.rotation.z = 0.15 + 0.45 * Math.sin(beat - 0.9);
      }
      // 尾羽は、付け根の揺れが遅れて先へ伝わる
      for (const { fan, links } of tails) {
        links.forEach((link, i) => {
          const lag = beat - i * 0.8 + fan * 0.5;
          link.rotation.z = (i === 0 ? fan * 0.3 : 0) + 0.17 * Math.sin(lag);
          link.rotation.x = 0.12 * Math.cos(lag);
        });
      }
    }
  };
};

type Leg = { upper: Group; lower: Group; phase: number };

/** 横向きの動物の、膝で曲がる4本の脚。前脚と後ろ脚は逆の拍子で動く */
const attachLegs = (
  puppet: Puppet,
  parent: Object3D,
  { front, hind, y, z }: { front: number; hind: number; y: number; z: number },
  upperArt: readonly string[],
  lowerArt: readonly string[],
  layers: number
): Leg[] =>
  [front, hind].flatMap((x, pair) =>
    [z, -z].map((side, index) => {
      const middle = (upperArt[0].length - 1) / 2;
      const upper = attach(puppet, parent, [x, y, side], fromArt(upperArt, layers), [middle, 0]);
      const lower = attach(puppet, upper, [0, -upperArt.length, 0], fromArt(lowerArt, layers), [middle, 0]);
      return { upper, lower, phase: pair * Math.PI + index * 0.6 };
    })
  );

/** 右へ駆ける足取り */
const gallop = (legs: readonly Leg[], beat: number) => {
  for (const { upper, lower, phase } of legs) {
    upper.rotation.z = 0.6 * Math.sin(beat + phase);
    // 脚を前へ運ぶ間だけ、膝を後ろへ曲げる
    lower.rotation.z = -0.55 - 0.55 * Math.cos(beat + phase);
  }
};

const HORSE_BODY = [
  'wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwww',
  'iwwwwwwwwwwwwwi',
  '.iiiiiiiiiiiii.'
];
const HORSE_NECK = ['iiwww', 'iiwww', 'iiwww', 'iiwww', 'iiwww', 'iiwww', 'iiwww'];
const HORSE_HEAD = ['i.w....', 'iwwww..', 'wwwewww', 'wwwwwww', '.wwwww.'];
const HORSE_TAIL = ['iii', 'iii'];
const HORSE_WING = [
  'ww..........',
  'wwww........',
  'iwwwww......',
  '.iwwwwww....',
  '.iiwwwwwww..',
  '..iiwwwwwwww',
  '...iiwwwwwww',
  '....iiwwwwww',
  '......iiwwww',
  '........wwww'
];

export const createPegasus = (): Cast => {
  const puppet = createPuppet();
  const { root } = puppet;
  const body = attach(puppet, root, [0, 0, 0], fromArt(HORSE_BODY, 5), [7, 3]);
  const neck = attach(puppet, body, [6, 3, 0], fromArt(HORSE_NECK, 3), [2, 6]);
  const head = attach(puppet, neck, [0, 7, 0], fromArt(HORSE_HEAD, 3), [1, 3]);
  const legs = attachLegs(
    puppet,
    body,
    { front: 5.5, hind: -5.5, y: -3, z: 1.5 },
    ['ww', 'ww', 'ww', 'ww', 'ww'],
    ['ww', 'ww', 'ww', 'ii', 'gg'],
    2
  );
  const tail: Group[] = [];
  let parent: Object3D = body;
  for (let i = 0; i < 4; i++) {
    const link = attach(puppet, parent, i === 0 ? [-8, 2, 0] : [-3, 0, 0], fromArt(HORSE_TAIL, 2), [2, 0]);
    tail.push(link);
    parent = link;
  }
  const wings = [1, -1].map((side) => ({
    side,
    wing: attach(puppet, body, [1, 4, side * 2.5], fromArt(HORSE_WING, 2), [10, 9])
  }));
  return {
    puppets: [puppet],
    pose: (time) => {
      const beat = time * 5;
      gallop(legs, beat);
      root.position.y = 0.6 * Math.sin(beat);
      body.rotation.z = 0.08 + 0.05 * Math.cos(beat);
      neck.rotation.z = -0.5 + 0.07 * Math.sin(beat);
      head.rotation.z = 0.12;
      tail.forEach((link, i) => {
        link.rotation.z = (i === 0 ? 0.1 : 0.16) + 0.16 * Math.sin(beat * 0.6 - i * 0.8);
      });
      for (const { side, wing } of wings) wing.rotation.x = side * (0.6 + 0.5 * Math.sin(time * 2.6));
    }
  };
};

const DEER_HEAD = ['bbb.', 'bebb', 'bbbb'];
const LEAD_HEAD = ['bbb.', 'bebr', 'bbbb'];
const ANTLER = ['g.g.g', 'g.g.g', '.ggg.', '..g..'];

const attachReindeer = (puppet: Puppet, parent: Object3D, headArt: readonly string[]) => {
  const body = attach(puppet, parent, [0, 0, 0], fromArt(['bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'wcccccc.'], 3), [4, 2]);
  const neck = attach(puppet, body, [3, 2, 0], fromArt(['bb', 'bb', 'cc', 'cc'], 2), [0.5, 3]);
  neck.rotation.z = -0.5;
  const head = attach(puppet, neck, [0, 4, 0], fromArt(headArt, 2), [0.5, 2]);
  head.rotation.z = 0.3;
  for (const side of [1, -1]) {
    attach(puppet, head, [0, 3, side], fromArt(ANTLER, 1), [2, 3]).rotation.x = side * 0.4;
  }
  const legs = attachLegs(
    puppet,
    body,
    { front: 2.5, hind: -3.5, y: -2, z: 1 },
    ['b', 'b', 'b'],
    ['b', 'b', 'c'],
    1
  );
  return { body, legs };
};

const SLEIGH = [
  'gg.............',
  'rgg..........gg',
  'rrrr........gg.',
  'rrrrrrrrrrrrrg.',
  'rrrrrrrrrrrrrr.',
  'rggggggggggggr.',
  '.rrrrrrrrrrrr..',
  '..g.......g...g',
  'ggggggggggggggg'
];
const SANTA = ['..ww.', '..rr.', '.rrrr', '.ssss', '.ssww', 'rrrww', 'rrrrr', 'rgggr'];

/** プレゼント箱の一辺と、ふたを除いた高さ */
const BOX = 9;
const BOX_DEPTH = 7;
const BOX_MIDDLE = (BOX - 1) / 2;
const giftColor = (column: number, layer: number) =>
  column === BOX_MIDDLE || layer === BOX_MIDDLE ? GOLD : RED;
/** ふたが開いたときに中が見えるよう、壁と底だけにする */
const GIFT: Block = {
  size: [BOX, BOX_DEPTH, BOX],
  cell: (column, row, layer) => {
    const isWall = column === 0 || layer === 0 || column === BOX - 1 || layer === BOX - 1;
    return isWall || row === BOX_DEPTH - 1 ? giftColor(column, layer) : null;
  }
};
/** 大きくなる途中の、ふたの閉じた箱。機体の間隔を保ったまま、機数を増やして大きく見せる */
const GROWING = [3, 5, 7] as const;
const closedGift = (side: number): Block => ({
  size: [side, side, side],
  cell: (column, _row, layer) => (column === (side - 1) / 2 || layer === (side - 1) / 2 ? GOLD : RED)
});
const LID: Block = { size: [BOX, 2, BOX], cell: (column, _row, layer) => giftColor(column, layer) };

/** 英字の太い字形。どの字も8段 */
const GLYPHS: ReadonlyMap<string, readonly string[]> = new Map([
  ['M', ['##....##', '###..###', '########', '##.##.##', '##.##.##', '##....##', '##....##', '##....##']],
  ['E', ['######', '######', '##....', '#####.', '#####.', '##....', '######', '######']],
  ['R', ['#####.', '######', '##..##', '##..##', '#####.', '####..', '##.##.', '##..##']],
  ['Y', ['##..##', '##..##', '##..##', '.####.', '..##..', '..##..', '..##..', '..##..']],
  ['C', ['.####.', '######', '##..##', '##....', '##....', '##..##', '######', '.####.']],
  ['H', ['##..##', '##..##', '##..##', '######', '######', '##..##', '##..##', '##..##']],
  ['I', ['##', '##', '##', '##', '##', '##', '##', '##']],
  ['S', ['.#####', '######', '##....', '#####.', '.#####', '....##', '######', '#####.']],
  ['T', ['######', '######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..']],
  ['A', ['.####.', '######', '##..##', '##..##', '######', '######', '##..##', '##..##']]
]);
/** 文字のドローンの間隔。形の部品より詰めて、字を読みやすくする */
const TYPE_SCALE = 0.8;
const LETTER_GAP = 2;
/** 2段の文字の、段ごとの中心の高さと色 */
const LINES = [
  { text: 'MERRY', y: 8.4, color: WHITE },
  { text: 'CHRISTMAS', y: -0.4, color: GOLD }
] as const;

/** 文字の周りに灯る小道具。雪の結晶・ベル・星・キャンディケイン */
const PROPS: readonly (readonly string[])[] = [
  ['...w...', '.w.w.w.', '..iwi..', 'wwwiwww', '..iwi..', '.w.w.w.', '...w...'],
  ['..g..', '.ggg.', '.ggg.', 'ggggg', 'ggggg', '..r..'],
  ['...y...', '...y...', 'yyyyyyy', '.yyyyy.', '..yyy..', '.yy.yy.', '.y...y.'],
  ['.wrr.', 'rr.ww', 'ww.rr', '...ww', '...rr', '...ww', '...rr']
];
const PROP_COUNT = 14;

/** ソリの飛ぶ道。左の遠くから現れ、ツリーの上空を2周して、手前で箱を落とし、右の空へ去る */
const ROUTE_STOPS: readonly Triple[] = [
  [-100, -4, -10],
  [-45, 0, 6],
  [0, 3, 14],
  [32, 7, 6],
  [42, 10, -12],
  [28, 13, -32],
  [0, 9, -38],
  [-30, 5, -32],
  [-42, 3, -12],
  [-30, 0, 8],
  [0, -1, 14],
  [32, 4, 6],
  [42, 9, -12],
  [26, 14, -28],
  [-4, 17, -22],
  [-32, 11, -28],
  [-44, 6, -12],
  [-32, 3, 8],
  [-10, 1, 12],
  [40, 8, 0],
  [140, 34, -10]
];
/** 箱を落とすのは、道の何番目の点か */
const DROP_STOP = 18;
/** 道の点と点の間を、長さを測るために刻む数 */
const FINENESS = 40;
const ROUTE = new CatmullRomCurve3(
  ROUTE_STOPS.map(([x, y, z]) => new Vector3(x, y, z)),
  false,
  'centripetal'
);
ROUTE.arcLengthDivisions = (ROUTE_STOPS.length - 1) * FINENESS;
const ROUTE_LENGTH = ROUTE.getLength();
/** ソリが1秒に進む道のり */
const SPEED = 26;
/** ソリから、後ろのトナカイと先頭のトナカイまでの道のり */
const HERD_AHEAD = [16, 30] as const;

/** 灯った瞬間からソリが見えるよう、道の途中から始める秒数 */
const HEAD_START = 1.5;
/** 箱がソリを離れる時刻。ここから先の場面は、離れてからの秒数で決める */
const DROP = ROUTE.getLengths()[DROP_STOP * FINENESS] / SPEED - HEAD_START;
/** 箱が離れた勢いのまま流れ、減速しながら中央に着くまでの秒数 */
const DRIFT = 2.8;

/** 曲がるときの傾きの上限（ラジアン） */
const MAX_BANK = 0.6;

/** 道のりの位置に置き、進む向きへ向けて、曲がる内側へ傾ける */
const ride = (rider: Object3D, distance: number) => {
  const headingAt = (at: number) => {
    const { x, y, z } = ROUTE.getTangentAt(Math.min(1, Math.max(0, at / ROUTE_LENGTH)));
    return { yaw: Math.atan2(-z, x), pitch: Math.atan2(y, Math.hypot(x, z)) };
  };
  ROUTE.getPointAt(Math.min(1, Math.max(0, distance / ROUTE_LENGTH)), rider.position);
  const { yaw, pitch } = headingAt(distance);
  const change = headingAt(distance + 4).yaw - headingAt(distance - 4).yaw;
  const turn = Math.atan2(Math.sin(change), Math.cos(change));
  const bank = Math.min(MAX_BANK, Math.max(-MAX_BANK, -turn * 1.4));
  rider.rotation.set(bank, yaw, pitch, 'YZX');
};

/**
 * 箱が離れてからの秒数で決めた、場面の節目。
 * 本物の編隊で飛ばせるよう、前の場面が消えてから次を灯し、同時に灯る数を1,200機までに収める
 */
const CUE = {
  /** 箱が大きくなり始める。以後 GROW_EVERY 秒おきに機数が増える */
  grow: 2.8,
  shake: 5.7,
  open: 7.5,
  /** 箱が消え始める時刻と、消えきる時刻 */
  hush: 11.5,
  dark: 11.8,
  /** 真っ暗になってから1秒後、最初の文字が灯る */
  text: 12.8,
  /** 文字がそろった後、小道具が周りに灯る */
  props: 15.8,
  /** 文字と小道具が一斉に消え始める時刻と、消えきる時刻 */
  end: 23.5,
  gone: 23.8
} as const;
const GROW_EVERY = 0.8;
/** 文字と小道具が、1つずつ灯る間隔 */
const LETTER_EVERY = 0.13;
const PROP_EVERY = 0.28;
/** すべて消えてから、最初に戻るまでの秒数 */
const PAUSE = 3;
/** 物語が一巡する秒数 */
const STORY = DROP + CUE.gone + PAUSE;

/** from から to にかけて、明かりを一斉に落とす */
const lightsOut = (after: number, from: number, to: number) =>
  curve(
    [
      [from, 1],
      [to, 0]
    ],
    after
  );
/** 灯った瞬間だけ強く光り、落ち着く */
const ignite = (since: number) => (since < 0 ? 0 : Math.min(1, since / 0.12) * (1.1 + 1.3 * Math.exp(-since * 4)));

/** 開いた箱から次々に昇る、光の輪の数と1つあたりの機数 */
const RING_COUNT = 8;
const RING_SIZE = 14;
const RING_EVERY = 0.35;
const RING_LIFE = 2.4;
const createRings = () =>
  Array.from({ length: RING_COUNT }, (_, i) => {
    const ring = createPuppet();
    for (let k = 0; k < RING_SIZE; k++) {
      const angle = ((k + (i % 2) * 0.5) / RING_SIZE) * TAU;
      const at = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      ring.drones.push({ joint: ring.root, at, color: i % 2 ? WHITE : GOLD });
    }
    return ring;
  });

const createLetters = () =>
  LINES.flatMap(({ text, y, color }) => {
    const arts = [...text].map((letter) => GLYPHS.get(letter) ?? ['#']);
    const width = arts.reduce((sum, art) => sum + art[0].length + LETTER_GAP, -LETTER_GAP);
    let left = -width / 2;
    return arts.map((art) => {
      const puppet = createPuppet();
      const block: Block = {
        size: [art[0].length, art.length, 1],
        cell: (column, row) => (art[row]?.[column] === '#' ? color : null)
      };
      attach(puppet, puppet.root, [0, 0, 0], block, [(art[0].length - 1) / 2, (art.length - 1) / 2]);
      puppet.root.position.set((left + art[0].length / 2) * TYPE_SCALE, y, 0);
      puppet.root.scale.setScalar(TYPE_SCALE);
      left += art[0].length + LETTER_GAP;
      return puppet;
    });
  });

/** 文字を囲む輪の上に並べる、小道具とその場所 */
const createProps = () =>
  Array.from({ length: PROP_COUNT }, (_, i) => {
    const puppet = createPuppet();
    const art = PROPS[i % PROPS.length];
    attach(puppet, puppet.root, [0, 0, 0], fromArt(art, 1), [(art[0].length - 1) / 2, (art.length - 1) / 2]);
    // 隣り合う小道具が続けて灯らないよう、輪の上の順番を飛ばす
    const angle = (((i * 5) % PROP_COUNT) / PROP_COUNT) * TAU;
    return { puppet, home: new Vector3(Math.cos(angle) * 36, 4 + Math.sin(angle) * 15, 5 * Math.cos(angle * 3)) };
  });

/** ソリが箱を落として走り去り、箱が開く。暗転の後に文字、続いて小道具が灯り、すべて消えて最初に戻る */
export const createChristmasStory = (): Cast => {
  const sleigh = createPuppet();
  const carriage = createJoint(sleigh.root, [0, 0, 0]);
  attach(sleigh, carriage, [0, -3, 0], fromArt(SLEIGH, 5), [7, 4]);
  attach(sleigh, carriage, [2.5, -1, 0], fromArt(SANTA, 3), [2, 7]);
  /** 荷台に載った箱の位置 */
  const seat = createJoint(carriage, [-3.5, -1, 0]);
  const herd = [DEER_HEAD, LEAD_HEAD].map((headArt, index) => {
    const rider = createJoint(sleigh.root, [0, 0, 0]);
    return { rider, ahead: HERD_AHEAD[index], ...attachReindeer(sleigh, rider, headArt) };
  });
  // 手綱は、曲がり道に沿ってしなるよう1機ずつ道に並べる
  const reins = Array.from({ length: 12 }, (_, i) => {
    const rider = createJoint(sleigh.root, [0, 0, 0]);
    attach(sleigh, rider, [0, -1, 2], fromArt(['g'], 1), [0, 0]);
    return { rider, ahead: 8 + i * 2 };
  });

  const gift = createPuppet();
  attach(gift, gift.root, [0, 0, 0], GIFT, [BOX_MIDDLE, 3]);
  // 奥の辺を軸に開く
  const lid = attach(gift, gift.root, [0, 4, -BOX_MIDDLE], LID, [BOX_MIDDLE, 1, BOX - 1]);
  attach(gift, lid, [0, 2, BOX_MIDDLE], fromArt(['gg.gg', '.ggg.'], 1), [2, 1]);

  const growing = GROWING.map((side) => {
    const puppet = createPuppet();
    const middle = (side - 1) / 2;
    attach(puppet, puppet.root, [0, 1, 0], closedGift(side), [middle, middle]);
    return puppet;
  });
  const rings = createRings();
  const letters = createLetters();
  const props = createProps();

  /** 飛び始めてからの秒数の位置に、ソリの列を置く */
  const placeSleigh = (flown: number) => {
    const distance = flown * SPEED;
    ride(carriage, distance);
    for (const { rider, ahead } of [...herd, ...reins]) ride(rider, distance + ahead);
    carriage.updateMatrix();
  };

  // 箱が離れる瞬間の位置と向きを、先に調べておく
  placeSleigh(DROP + HEAD_START);
  const dropPoint = seat.position.clone().applyMatrix4(carriage.matrix);
  const dropYaw = carriage.rotation.y;
  const dropMotion = ROUTE.getTangentAt((SPEED * (DROP + HEAD_START)) / ROUTE_LENGTH).multiplyScalar(SPEED);

  const poseSleigh = (at: number, time: number) => {
    const beat = time * 7;
    herd.forEach(({ body, legs }, index) => {
      gallop(legs, beat + index * 1.2);
      body.position.y = 0.5 * Math.sin(beat + index * 1.2);
    });
    const flown = at + HEAD_START;
    placeSleigh(flown);
    const appear = curve(
      [
        [0, 0],
        [0.4, 1]
      ],
      at
    );
    const vanish = curve(
      [
        [2.6, 1],
        [4.2, 0]
      ],
      at - DROP
    );
    sleigh.light = appear * vanish;
  };

  /** 初めの勢いを残した、2点の間の動き */
  const driftTo = (from: number, motion: number, to: number, t: number) => {
    const rest = 1 - t;
    return from * rest * rest * (1 + 2 * t) + motion * DRIFT * t * rest * rest + to * t * t * (3 - 2 * t);
  };

  const placeGift = (after: number) => {
    const { root } = gift;
    if (after < 0) {
      root.position.copy(seat.position).applyMatrix4(carriage.matrix);
      root.rotation.copy(carriage.rotation);
      root.scale.setScalar(1);
      return;
    }
    const t = Math.min(1, after / DRIFT);
    root.position.set(
      driftTo(dropPoint.x, dropMotion.x, 0, t),
      driftTo(dropPoint.y, dropMotion.y, -3, t) - 4 * Math.sin(t * Math.PI) ** 2,
      driftTo(dropPoint.z, dropMotion.z, 0, t)
    );
    root.scale.setScalar(
      curve(
        [
          [CUE.grow, 1],
          [CUE.grow + GROW_EVERY * 3, 1.9]
        ],
        after
      )
    );
    const spin = curve(
      [
        [0, dropYaw],
        [5.5, TAU + 0.55]
      ],
      after
    );
    const isShaking = after > CUE.shake && after < CUE.open;
    root.rotation.set(0, spin, isShaking ? 0.06 * Math.sin((after - CUE.shake) * TAU * 4) : 0, 'XYZ');
  };

  const poseGift = (after: number) => {
    placeGift(after);
    const { position, rotation, scale } = gift.root;
    const step = after < CUE.grow ? 0 : Math.floor((after - CUE.grow) / GROW_EVERY) + 1;
    growing.forEach((puppet, i) => {
      puppet.root.position.copy(position);
      puppet.root.rotation.copy(rotation);
      puppet.root.scale.copy(scale);
      puppet.light = i === step ? (after < 0 ? sleigh.light : 1) : 0;
    });
    // 開く前は、ふたが少し浮いて中の光が漏れる
    const isShaking = after > CUE.shake && after < CUE.open;
    const peek = isShaking ? 0.1 * Math.abs(Math.sin((after - CUE.shake) * TAU * 2)) : 0;
    lid.rotation.x =
      curve(
        [
          [CUE.open, 0],
          [CUE.open + 0.9, -2]
        ],
        after
      ) - peek;
    gift.light = step < GROWING.length ? 0 : (1 + peek * 6) * lightsOut(after, CUE.hush, CUE.dark);
  };

  const poseRings = (after: number) => {
    rings.forEach(({ root }, i) => {
      const t = (after - CUE.open - 0.4 - i * RING_EVERY) / RING_LIFE;
      const isFlying = t > 0 && t < 1;
      // 箱の口から昇りながら広がり、薄れて消える
      root.position.set(0, 5 + 21 * t, 0);
      root.scale.setScalar(4 + 13 * Math.max(0, t));
      root.rotation.y = 0.55 + t * 1.2;
      rings[i].light = isFlying ? Math.min(1, t * 6, (1 - t) * 3) * 1.3 * lightsOut(after, CUE.hush, CUE.dark) : 0;
    });
  };

  const poseGreeting = (after: number) => {
    const out = lightsOut(after, CUE.end, CUE.gone);
    letters.forEach((letter, i) => {
      letter.light = ignite(after - CUE.text - i * LETTER_EVERY) * out;
    });
    props.forEach(({ puppet, home }, i) => {
      const { root } = puppet;
      puppet.light = ignite(after - CUE.props - i * PROP_EVERY) * out;
      root.position.set(
        home.x + 0.9 * Math.cos(after * 0.8 + i),
        home.y + 0.9 * Math.sin(after * 1.1 + i * 2),
        home.z
      );
      root.rotation.y = 0.6 * Math.sin(after * 1.4 + i);
      root.rotation.z = 0.25 * Math.sin(after * 0.9 + i * 1.7);
    });
  };

  return {
    puppets: [sleigh, ...growing, gift, ...rings, ...letters, ...props.map(({ puppet }) => puppet)],
    pose: (time) => {
      const at = time % STORY;
      const after = at - DROP;
      poseSleigh(at, time);
      poseGift(after);
      poseRings(after);
      poseGreeting(after);
    }
  };
};
