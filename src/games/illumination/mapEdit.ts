import { type Layout, type Line, type LineKind, PLACES, type Place, type PlaceId, type Point } from './mapPlans';
import { PLAN } from './plan';

export type Selection =
  | { type: 'place'; id: PlaceId }
  | { type: 'prop'; index: number }
  /** point は曲がり角の番号。線全体をつかんだときは null */
  | { type: 'line'; index: number; point: number | null };

export type Rect = { x0: number; z0: number; x1: number; z1: number };

/** 場所の縁からこの距離までの回廊を、見下ろせる所と数える */
const LOOKOUT_REACH = 15;
/** トンネルなどが場所の縁に触れるのは出入り口なので、これより深く入ったときだけ重なりとみなす */
const BITE = 4;
/** 場所の上を通せない線。道・階段・回廊は重なってよい */
const SOLID_LINES: Partial<Record<LineKind, string>> = { tunnel: 'トンネル', avenue: '並木道', river: '川' };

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

/** 一番長い区間が、何番目の角から始まるか */
const longestAt = (points: readonly Point[]) => {
  const lengths = points.slice(1).map(([x, z], i) => Math.hypot(x - points[i][0], z - points[i][1]));
  return lengths.indexOf(Math.max(...lengths));
};

/** 線の名前を書く位置 */
export const labelAt = ({ points }: Line): Point => {
  const at = longestAt(points);
  return middle(points[at], points[at + 1]);
};

/** 一番長い区間の真ん中に、曲がり角を足す */
export const addCorner = (layout: Layout, index: number): Layout =>
  updateLine(layout, index, (line) => {
    const { points } = line;
    const at = longestAt(points);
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
    isLoop: false,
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
const walkAlong = ({ points, isLoop }: Line) => {
  const stops = isLoop ? [...points, points[0]] : points;
  return stops.slice(1).flatMap(([x, z], i) => {
    const [fromX, fromZ] = stops[i];
    const steps = Math.max(1, Math.round(Math.hypot(x - fromX, z - fromZ)));
    return Array.from({ length: steps }, (_, step): Point => {
      const t = (step + 0.5) / steps;
      return [fromX + (x - fromX) * t, fromZ + (z - fromZ) * t];
    });
  });
};

const distanceTo = ({ x0, z0, x1, z1 }: Rect, [x, z]: Point) =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

/** 花のトンネル（大聖堂へ続く門の列）の入口。回す前は東の端にある */
const gateEntrance = ({ id, x, z, turn }: Place): Point => {
  const reach = PLACES[id].width / 2;
  const angle = (turn * Math.PI) / 2;
  return [x + Math.cos(angle) * reach, z + Math.sin(angle) * reach];
};

const isOverlapping = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

const findOverlaps = ({ places, lines }: Layout) => {
  const blocks = places.map((item) => ({ name: PLACES[item.id].name, rect: rectOf(item) }));
  const pairs = blocks.flatMap((block, i) =>
    blocks
      .slice(i + 1)
      .filter(({ rect }) => isOverlapping(block.rect, rect))
      .map(({ name }) => `${block.name}と${name}`)
  );
  const bitten = lines.flatMap((line) => {
    const lineName = SOLID_LINES[line.kind];
    if (!lineName) return [];
    const steps = walkAlong(line);
    return blocks
      .filter(({ rect: { x0, z0, x1, z1 } }) =>
        steps.some(([x, z]) => x > x0 + BITE && x < x1 - BITE && z > z0 + BITE && z < z1 - BITE)
      )
      .map(({ name }) => `${lineName}と${name}`);
  });
  return [...new Set([...pairs, ...bitten])];
};

/** 四角の間の、いちばん近い距離 */
const gapBetween = (a: Rect, b: Rect) =>
  Math.hypot(Math.max(a.x0 - b.x1, b.x0 - a.x1, 0), Math.max(a.z0 - b.z1, b.z0 - a.z1, 0));

/** 回廊から見下ろせないか、行き止まりになっている見どころ */
const findStranded = ({ places, lines }: Layout, deckSteps: readonly Point[]) => {
  const ways = lines
    .filter(({ kind }) => kind !== 'deck' && kind !== 'stairs')
    .map((line) => ({ ...line, steps: walkAlong(line) }));
  const lonelyPlaces = places.filter((item) => {
    if (item.id === 'station') return false;
    const rect = rectOf(item);
    const neighbors = places.filter((other) => other.id !== item.id && gapBetween(rect, rectOf(other)) <= 1);
    const touching = ways.filter(({ steps, width }) => steps.some((step) => distanceTo(rect, step) <= width / 2 + 1));
    const isSeen = deckSteps.some((step) => distanceTo(rect, step) <= LOOKOUT_REACH);
    return !isSeen || neighbors.length + touching.length < 2;
  });
  const lonelyLines = ways.filter(
    ({ kind, steps, width }) =>
      SOLID_LINES[kind] &&
      !steps.some(([x, z]) => deckSteps.some(([dx, dz]) => Math.hypot(x - dx, z - dz) <= width / 2 + LOOKOUT_REACH))
  );
  const lineNames = new Set(lonelyLines.map(({ kind }) => SOLID_LINES[kind]));
  return [...lonelyPlaces.map(({ id }) => PLACES[id].name), ...lineNames];
};

/** スタート地点。駅前の真ん中 */
export const startOf = ({ places }: Layout): { x: number; z: number } =>
  places.find(({ id }) => id === 'station') ?? PLAN.start;

/** 導線の良し悪しを比べるための目安。距離はすべて直線で測る */
export const measure = (layout: Layout) => {
  const start = startOf(layout);
  const fromStart = ([x, z]: Point) => Math.hypot(x - start.x, z - start.z);
  const mouths = layout.lines
    .filter(({ kind }) => kind === 'tunnel')
    .flatMap(({ points }) => [points[0], points[points.length - 1]])
    .map(fromStart);
  const deckSteps = layout.lines.filter(({ kind }) => kind === 'deck').flatMap(walkAlong);
  const gates = layout.places.filter(({ id }) => id === 'cathedral').map(gateEntrance);
  const overlooked = layout.places
    .filter(({ id }) => id !== 'station')
    .map((item) => {
      const rect = rectOf(item);
      return { ...item, length: deckSteps.filter((step) => distanceTo(rect, step) <= LOOKOUT_REACH).length };
    });
  return {
    /** トンネルをすべて消したときは null */
    toTunnel: mouths.length === 0 ? null : Math.round(Math.min(...mouths)),
    toGates: Math.round(Math.min(...gates.map(fromStart))),
    deckLength: deckSteps.length,
    hillOverlook: overlooked.find(({ id }) => id === 'hill')?.length ?? 0,
    views: overlooked.filter(({ length }) => length > 0).map(({ id }) => PLACES[id].name),
    stranded: findStranded(layout, deckSteps),
    overlaps: findOverlaps(layout)
  };
};
