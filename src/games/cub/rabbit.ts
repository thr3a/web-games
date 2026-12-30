import * as THREE from 'three';
import { COVER_OUTLINE, COVER_Z, KITTY_CENTER, KITTY_SCALE } from './dims';
import { portion, type Rest } from './load';
import {
  clamp,
  ellipse,
  hypot2,
  hypot3,
  lerp,
  type Point2,
  polygon,
  polygonTable,
  segment,
  smoothstep,
  tabulate
} from './sdf';

// 顔の半幅を 1 とし、印刷と浮き彫りで同じ輪郭を使う。絵の座標は下が正。
type Pen = THREE.Path | CanvasRenderingContext2D;
export const KITTY = {
  tilt: 0.28,
  printWidth: 0.28,
  face: (pen: Pen) => {
    pen.moveTo(0, -0.69);
    pen.bezierCurveTo(0.28, -0.69, 0.25, -0.69, 0.49, -0.79);
    pen.bezierCurveTo(0.76, -0.91, 0.96, -0.92, 0.89, -0.28);
    pen.bezierCurveTo(0.98, -0.11, 1, 0, 1, 0.16);
    pen.bezierCurveTo(1, 0.64, 0.65, 0.81, 0, 0.81);
    pen.bezierCurveTo(-0.65, 0.81, -1, 0.64, -1, 0.16);
    pen.bezierCurveTo(-1, 0, -0.98, -0.11, -0.89, -0.28);
    pen.bezierCurveTo(-0.96, -0.92, -0.76, -0.91, -0.49, -0.79);
    pen.bezierCurveTo(-0.25, -0.69, -0.28, -0.69, 0, -0.69);
  },
  eye: { x: 0.5, y: 0.24, rx: 0.076, ry: 0.096 },
  nose: { y: 0.39, rx: 0.097, ry: 0.069 },
  whiskers: [
    [
      [0.83, 0.12],
      [1.21, 0.09]
    ],
    [
      [0.87, 0.31],
      [1.18, 0.36]
    ],
    [
      [0.78, 0.46],
      [1.11, 0.62]
    ]
  ] satisfies [Point2, Point2][],
  bow: {
    x: 0.54,
    y: -0.47,
    angle: 0.35,
    knot: 0.197,
    fold: 0.25,
    loop: (pen: Pen) => {
      pen.moveTo(0.05, -0.17);
      pen.bezierCurveTo(0.39, -0.54, 0.58, -0.3, 0.58, 0);
      pen.bezierCurveTo(0.58, 0.3, 0.39, 0.54, 0.05, 0.17);
      pen.lineTo(0.05, -0.17);
    }
  }
};

const contour = (trace: (pen: Pen) => void) => {
  const path = new THREE.Path();
  trace(path);
  // 閉曲線の末尾は始点と同じなので、長さゼロの辺を作らないよう除く。
  return polygon(
    path
      .getPoints(12)
      .slice(0, -1)
      .map(({ x, y }) => [x, y])
  );
};

const loopDistance = contour(KITTY.bow.loop);
const faceDistance = contour(KITTY.face);

// 縁から radius の幅で丸く立ち上がる 0〜1 の高さ
const dome = (distance: number, radius: number) => {
  const t = clamp(-distance / radius, 0, 1);
  return t * (2 - t);
};
// 線を彫る・盛るための 0〜1 の高さ
const line = (distance: number, half: number) => 1 - smoothstep(half * 0.45, half * 1.25, distance);

// 設計単位で表した、レリーフの高さ
const reliefHeight = (u: number, v: number) => {
  const { tilt, eye, nose, bow, whiskers } = KITTY;
  const x = u * Math.cos(tilt) - v * Math.sin(tilt);
  const y = -u * Math.sin(tilt) - v * Math.cos(tilt);
  const ax = Math.abs(x);
  const face = faceDistance(x, y);
  const base = dome(face, 0.19) * 0.09 + dome(face, 0.75) * 0.036;
  let height = base;
  height -= dome(ellipse(ax - eye.x, y - eye.y, eye.rx, eye.ry), 0.044) * 0.039;
  height -= dome(ellipse(x, y - nose.y, nose.rx, nose.ry), 0.045) * 0.027;
  if (ax > 0.74 && face < 0) {
    for (const [a, b] of whiskers) height -= line(segment(ax, y, a, b).distance, 0.019) * 0.022 * dome(face, 0.04);
  }

  const dx = x - bow.x;
  const dy = y - bow.y;
  const bx = Math.abs(dx * Math.cos(bow.angle) + dy * Math.sin(bow.angle));
  const by = -dx * Math.sin(bow.angle) + dy * Math.cos(bow.angle);
  const loop = loopDistance(bx, by);
  const knot = hypot2(bx, by) - bow.knot;
  const ribbon = Math.min(loop, knot);
  if (ribbon >= 0) return height;
  const fold = hypot2(bx - bow.fold, by) - 0.104;
  const raised = 0.166 + dome(loop, 0.17) * 0.03 - dome(fold, 0.055) * 0.045;
  const crest = Math.max(raised, 0.16 + dome(knot, 0.068) * 0.077);
  return lerp(height, crest, dome(ribbon, 0.064));
};

// 絵のある範囲。この外側は平らなので計算しない。
const RELIEF = { left: -1.22, right: 1.28, low: -1, high: 1.18 };

// 輪郭の角を丸めた閉曲線
export const coverCurve = () =>
  new THREE.CatmullRomCurve3(
    COVER_OUTLINE.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'centripetal'
  );

const RINGS = 190;
const SPOKES = 760;

// 右は浮き彫り、左は平らな面に顔を印刷する。
export const createCovers = async (rest: Rest) => {
  const relief = tabulate(reliefHeight, [RELIEF.left, RELIEF.low], [RELIEF.right, RELIEF.high], 0.0065);
  await rest(0.1);
  const plate = await createPlate(portion(rest, 0.1, 0.6));
  const right = createCover(1, plate, relief);
  await rest(0.8);
  return { right, left: createCover(-1, plate) };
};

// 傾きを求めるために調べる、頂点とその前後上下の点
const SLOPE_STEP = 0.0003;
const AROUND = [
  [0, 0],
  [SLOPE_STEP, 0],
  [-SLOPE_STEP, 0],
  [0, SLOPE_STEP],
  [0, -SLOPE_STEP]
];

// 顔を載せる前の板。左右で同じ形なので、一度だけ計算して使い回す。
const createPlate = async (rest: Rest) => {
  const outline = coverCurve().getSpacedPoints(SPOKES);
  const center = { x: -0.255, y: 0.42 };
  const edgeFlat = polygonTable(
    outline.slice(0, -1).map(({ x, y }) => [x, y]),
    0.002,
    0.01
  );
  const surfaceAt = (x: number, y: number) => {
    // 縁は丸く落とし、内側に一段くぼんだ面を作ってそこから顔を浮かせる
    const rim = Math.max(0, -edgeFlat(x, y));
    const edge = Math.sqrt(1 - (1 - clamp(rim / 0.007, 0, 1)) ** 2) * 0.007;
    const recess = smoothstep(0.009, 0.015, rim) * 0.0022;
    return COVER_Z + edge - recess;
  };
  const count = (RINGS + 1) * SPOKES;
  const xs = new Float64Array(count);
  const ys = new Float64Array(count);
  const heights = new Float64Array(count * AROUND.length);
  for (let id = 0; id < count; id++) {
    const t = Math.floor(id / SPOKES) / RINGS;
    if (id % SPOKES === 0) await rest(t);
    const { x, y } = outline[id % SPOKES];
    xs[id] = lerp(center.x, x, t);
    ys[id] = lerp(center.y, y, t);
    for (let i = 0; i < AROUND.length; i++) {
      heights[id * AROUND.length + i] = surfaceAt(xs[id] + AROUND[i][0], ys[id] + AROUND[i][1]);
    }
  }
  return { outline, xs, ys, heights };
};

const createCover = (
  side: 1 | -1,
  { outline, xs, ys, heights }: Awaited<ReturnType<typeof createPlate>>,
  relief?: (x: number, y: number) => number
) => {
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const reliefAt = (x: number, y: number) => {
    const u = ((x - KITTY_CENTER.x) * side) / KITTY_SCALE;
    const v = (y - KITTY_CENTER.y) / KITTY_SCALE;
    const drawn = u > RELIEF.left && u < RELIEF.right && v > RELIEF.low && v < RELIEF.high;
    return drawn && relief ? relief(u, v) * KITTY_SCALE : 0;
  };
  for (let id = 0; id < xs.length; id++) {
    const x = xs[id];
    const y = ys[id];
    const heightAt = (i: number) => heights[id * AROUND.length + i] + reliefAt(x + AROUND[i][0], y + AROUND[i][1]);
    positions.push(x, y, heightAt(0) * side);
    const slopeX = (heightAt(1) - heightAt(2)) / (2 * SLOPE_STEP);
    const slopeY = (heightAt(3) - heightAt(4)) / (2 * SLOPE_STEP);
    const length = hypot3(slopeX, slopeY, 1);
    normals.push(-slopeX / length, -slopeY / length, side / length);
  }
  // 車体との隙間をふさぐ側面
  for (let spoke = 0; spoke < SPOKES; spoke++) {
    positions.push(outline[spoke].x, outline[spoke].y, (COVER_Z - 0.03) * side);
    normals.push(...normals.slice(-SPOKES * 3, -SPOKES * 3 + 3));
  }
  for (let ring = 0; ring <= RINGS; ring++) {
    for (let spoke = 0; spoke < SPOKES; spoke++) {
      const a = ring * SPOKES + spoke;
      const b = ring * SPOKES + ((spoke + 1) % SPOKES);
      // 輪郭は時計回りに並んでいる
      if (side === 1) index.push(a, b, b + SPOKES, a, b + SPOKES, a + SPOKES);
      else index.push(a, b + SPOKES, b, a, a + SPOKES, b + SPOKES);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (side === -1) {
    const uv = [];
    for (let i = 0; i < positions.length; i += 3) {
      uv.push(
        0.5 - (positions[i] - KITTY_CENTER.x) / KITTY.printWidth,
        0.5 + (positions[i + 1] - KITTY_CENTER.y) / KITTY.printWidth
      );
    }
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  geometry.setIndex(index);
  return geometry;
};
