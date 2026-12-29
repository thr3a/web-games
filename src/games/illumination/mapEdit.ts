import { type Layout, type Line, PLACES, type Place, type PlaceId, type Point } from './mapPlans';
import { PLAN } from './plan';

export type Selection =
  | { type: 'place'; id: PlaceId }
  | { type: 'prop'; index: number }
  /** point は曲がり角の番号。線全体をつかんだときは null */
  | { type: 'line'; index: number; point: number | null };

export type Rect = { x0: number; z0: number; x1: number; z1: number };

/** 丘の縁からこの距離までの回廊を、花畑を見下ろせる所と数える */
const LOOKOUT_REACH = 15;
/** トンネルが場所の縁に触れるのは出入り口なので、これより深く入ったときだけ重なりとみなす */
const TUNNEL_BITE = 4;

/** 組み替えても動かない床。南側の通りと藤の広場への道は、線として動かせるので含めない */
export const FIXED_AREAS = PLAN.areas.filter(({ kind, z0 }) => {
  if (kind === 'street' || kind === 'stairs') return z0 < 30;
  return kind === 'station' || kind === 'avenue' || kind === 'plaza' || kind === 'river';
});
export const FIXED_DECKS = PLAN.decks.filter(({ z0 }) => z0 < 50);

const FIXED_BLOCKS: readonly { name: string; rect: Rect }[] = [
  { name: '駅前', rect: { x0: -150, z0: -30, x1: -118, z1: 30 } },
  { name: '並木道', rect: { x0: -118, z0: -12, x1: -30, z1: 12 } },
  { name: '広場', rect: PLAN.square },
  { name: '川沿い', rect: { x0: -118, z0: -104, x1: 74, z1: -72 } }
];

export const rectOf = ({ id, x, z, turn }: Place): Rect => {
  const { width, depth } = PLACES[id];
  const [w, d] = turn % 2 === 0 ? [width, depth] : [depth, width];
  return { x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2 };
};

const updateLine = (layout: Layout, index: number, update: (line: Line) => Line): Layout => ({
  ...layout,
  lines: layout.lines.map((line, i) => (i === index ? update(line) : line))
});

export const moveItem = (layout: Layout, selection: Selection, dx: number, dz: number): Layout => {
  const shift = <T extends { x: number; z: number }>(item: T): T => ({ ...item, x: item.x + dx, z: item.z + dz });
  if (selection.type === 'place') {
    return { ...layout, places: layout.places.map((item) => (item.id === selection.id ? shift(item) : item)) };
  }
  if (selection.type === 'prop') {
    return { ...layout, props: layout.props.map((item, i) => (i === selection.index ? shift(item) : item)) };
  }
  return updateLine(layout, selection.index, (line) => ({
    ...line,
    points: line.points.map(
      ([x, z], i): Point => (selection.point === null || selection.point === i ? [x + dx, z + dz] : [x, z])
    )
  }));
};

export const turnPlace = (layout: Layout, id: PlaceId): Layout => ({
  ...layout,
  places: layout.places.map((item) => (item.id === id ? { ...item, turn: (item.turn + 1) % 4 } : item))
});

const middle = ([ax, az]: Point, [bx, bz]: Point): Point => [Math.round((ax + bx) / 2), Math.round((az + bz) / 2)];

/** 一番長い区間の真ん中に、曲がり角を足す */
export const addCorner = (layout: Layout, index: number): Layout =>
  updateLine(layout, index, (line) => {
    const { points } = line;
    const lengths = points.slice(1).map(([x, z], i) => Math.hypot(x - points[i][0], z - points[i][1]));
    const at = lengths.indexOf(Math.max(...lengths));
    return { ...line, points: points.toSpliced(at + 1, 0, middle(points[at], points[at + 1])) };
  });

export const removeCorner = (layout: Layout, index: number, point: number): Layout =>
  updateLine(layout, index, (line) =>
    line.points.length <= 2 ? line : { ...line, points: line.points.toSpliced(point, 1) }
  );

/** 選んだ角から、同じ種類の枝を伸ばす。角を選んでいなければ真ん中の角から伸ばす */
export const addBranch = (layout: Layout, index: number, point: number | null): Layout => {
  const line = layout.lines[index];
  const [x, z] = line.points[point ?? Math.floor(line.points.length / 2)];
  const branch: Line = {
    ...line,
    points: [
      [x, z],
      [x + 14, z + 14],
      [x + 34, z + 14]
    ]
  };
  return { ...layout, lines: [...layout.lines, branch] };
};

export const removeLine = (layout: Layout, index: number): Layout => ({
  ...layout,
  lines: layout.lines.toSpliced(index, 1)
});

/** 線の上を約1mおきにたどった点 */
const walkAlong = (points: readonly Point[]) =>
  points.slice(1).flatMap(([x, z], i) => {
    const [fromX, fromZ] = points[i];
    const steps = Math.max(1, Math.round(Math.hypot(x - fromX, z - fromZ)));
    return Array.from({ length: steps }, (_, step): Point => {
      const t = (step + 0.5) / steps;
      return [fromX + (x - fromX) * t, fromZ + (z - fromZ) * t];
    });
  });

const distanceTo = ({ x0, z0, x1, z1 }: Rect, [x, z]: Point) =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

/** 花のトンネル（大聖堂へ続く門の列）の入口。回す前は東の端にある */
const gateEntrance = ({ id, x, z, turn }: Place): Point => {
  const reach = PLACES[id].width / 2;
  const angle = (turn * Math.PI) / 2;
  return [x + Math.cos(angle) * reach, z + Math.sin(angle) * reach];
};

const isOverlapping = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

const centerLine = ({ x0, z0, x1, z1 }: Rect): readonly Point[] => {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  if (x1 - x0 > z1 - z0) {
    return [
      [x0, z],
      [x1, z]
    ];
  }
  return [
    [x, z0],
    [x, z1]
  ];
};

const findOverlaps = ({ places, lines }: Layout) => {
  const blocks = [...places.map((item) => ({ name: PLACES[item.id].name, rect: rectOf(item) })), ...FIXED_BLOCKS];
  const pairs = places.flatMap((_, i) =>
    blocks
      .slice(i + 1)
      .filter(({ rect }) => isOverlapping(blocks[i].rect, rect))
      .map(({ name }) => `${blocks[i].name}と${name}`)
  );
  const steps = lines.filter(({ kind }) => kind === 'tunnel').flatMap(({ points }) => walkAlong(points));
  const bitten = blocks.filter(({ rect: { x0, z0, x1, z1 } }) =>
    steps.some(
      ([x, z]) => x > x0 + TUNNEL_BITE && x < x1 - TUNNEL_BITE && z > z0 + TUNNEL_BITE && z < z1 - TUNNEL_BITE
    )
  );
  return [...pairs, ...bitten.map(({ name }) => `トンネルと${name}`)];
};

/** 導線の良し悪しを比べるための目安。距離はすべて直線で測る */
export const measure = (layout: Layout) => {
  const { start } = PLAN;
  const hills = layout.places.filter(({ id }) => id === 'hill').map(rectOf);
  const fromStart = ([x, z]: Point) => Math.hypot(x - start.x, z - start.z);
  const mouths = layout.lines
    .filter(({ kind }) => kind === 'tunnel')
    .flatMap(({ points }) => [points[0], points[points.length - 1]])
    .map(fromStart);
  const deckSteps = [
    ...FIXED_DECKS.map(centerLine),
    ...layout.lines.filter(({ kind }) => kind === 'deck').map(({ points }) => points)
  ].flatMap(walkAlong);
  const gates = layout.places.filter(({ id }) => id === 'cathedral').map(gateEntrance);
  return {
    /** トンネルをすべて消したときは null */
    toTunnel: mouths.length === 0 ? null : Math.round(Math.min(...mouths)),
    overlook: deckSteps.filter((step) => hills.some((hill) => distanceTo(hill, step) <= LOOKOUT_REACH)).length,
    toGates: Math.round(Math.min(...gates.map(fromStart))),
    overlaps: findOverlaps(layout)
  };
};
