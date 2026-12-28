import * as THREE from 'three';
import { COVER_OUTLINE, COVER_Z, RABBIT_CENTER, RABBIT_SCALE } from './dims';
import { clamp, ellipse, lerp, type Point2, polygonTable, segment, smoothstep, smoothUnion, tabulate } from './sdf';

// オリジナルキャラクター「MIMI LOP」。
// 頬のふくらんだ顔、横に張ってから垂れる長い耳、額の毛束、閉じて笑った目、前歯、耳の付け根の小花。
// 単位は顔の半幅をおよそ 0.65 とした設計単位で、y は上向き。レリーフと絵の両方がこの値を使う。
export const RABBIT = {
  faces: [
    { y: -0.04, rx: 0.55, ry: 0.5 },
    { y: -0.24, rx: 0.65, ry: 0.36 }
  ],
  ear: { start: [0.2, 0.36], bend: [0.98, 0.72], end: [0.86, -0.46], from: 0.12, to: 0.215 },
  tuft: [
    { x: -0.085, y: 0.45, angle: 0.5 },
    { x: 0.0, y: 0.49, angle: 0 },
    { x: 0.085, y: 0.45, angle: -0.5 }
  ],
  eye: { x: 0.27, y: -0.1, radius: 0.095 },
  blush: { x: 0.44, y: -0.3, rx: 0.1, ry: 0.065 },
  nose: { y: -0.21, rx: 0.06, ry: 0.042 },
  mouth: { y: -0.29, radius: 0.09 },
  tooth: { y: -0.352, width: 0.058, height: 0.1 },
  flower: { x: -0.4, y: 0.42, petal: 0.095, ring: 0.115, heart: 0.07 }
};

export const flowerPetals = Array.from({ length: 5 }, (_, i) => {
  const angle = Math.PI / 2 + (i * Math.PI * 2) / 5;
  return [Math.cos(angle), Math.sin(angle)];
});

const EAR_STEPS = 24;
const earLine = Array.from({ length: EAR_STEPS + 1 }, (_, i): Point2 => {
  const { start, bend, end } = RABBIT.ear;
  const t = i / EAR_STEPS;
  const at = (axis: number) => (1 - t) ** 2 * start[axis] + 2 * t * (1 - t) * bend[axis] + t * t * end[axis];
  return [at(0), at(1)];
});

const earDistance = (x: number, y: number) => {
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < EAR_STEPS; i++) {
    const { distance, t } = segment(Math.abs(x), y, earLine[i], earLine[i + 1]);
    nearest = Math.min(nearest, distance - lerp(RABBIT.ear.from, RABBIT.ear.to, (i + t) / EAR_STEPS));
  }
  return nearest;
};

const faceDistance = (x: number, y: number) => {
  const [top, cheeks] = RABBIT.faces;
  return smoothUnion(ellipse(x, y - top.y, top.rx, top.ry), ellipse(x, y - cheeks.y, cheeks.rx, cheeks.ry), 0.12);
};

const flowerDistance = (x: number, y: number) => {
  const { petal, ring } = RABBIT.flower;
  return Math.min(...flowerPetals.map(([px, py]) => Math.hypot(x - px * ring, y - py * ring) - petal));
};

// 縁から radius の幅で丸く立ち上がる 0〜1 の高さ
const dome = (distance: number, radius: number) => {
  const t = clamp(-distance / radius, 0, 1);
  return t * (2 - t);
};
// 線を彫る・盛るための 0〜1 の高さ
const line = (distance: number, half: number) => 1 - smoothstep(half * 0.45, half * 1.25, distance);

// 設計単位で表した、レリーフの高さ
const reliefHeight = (x: number, y: number) => {
  const face = faceDistance(x, y);
  const ear = earDistance(x, y);
  let height = dome(face, 0.2) * 0.075;
  for (const { x: tx, y: ty, angle } of RABBIT.tuft) {
    const [dx, dy] = [x - tx, y - ty];
    const u = dx * Math.cos(angle) + dy * Math.sin(angle);
    const v = -dx * Math.sin(angle) + dy * Math.cos(angle);
    height = Math.max(height, dome(ellipse(u, v, 0.055, 0.13), 0.05) * 0.085);
  }
  // 耳は顔の上に重ね、境目に細い溝を入れて重なりを見せる
  height -= line(Math.abs(ear), 0.03) * 0.02 * smoothstep(0.02, -0.04, face);
  height = Math.max(height, dome(ear, 0.15) * 0.115 - smoothstep(-0.07, -0.17, ear) * 0.022);

  const { eye, nose, mouth, tooth, blush, flower } = RABBIT;
  const ax = Math.abs(x);
  height += dome(ellipse(ax - blush.x, y - blush.y, blush.rx, blush.ry), 0.06) * 0.014;
  const eyeArc = Math.abs(Math.hypot(ax - eye.x, y - eye.y) - eye.radius) + Math.max(0, eye.y - y) * 2;
  height -= line(eyeArc, 0.03) * 0.042;
  height += dome(ellipse(x, y - nose.y, nose.rx, nose.ry), 0.035) * 0.026;
  const mouthArc = Math.abs(Math.hypot(ax - mouth.radius, y - mouth.y) - mouth.radius) + Math.max(0, y - mouth.y) * 2;
  const toothGap = Math.max(
    Math.abs(ax - tooth.width / 2 - 0.004) - tooth.width / 2,
    Math.abs(y - tooth.y) - tooth.height / 2
  );
  // 前歯の部分では口の溝を止め、平らな四角を浮かせる
  const teeth = smoothstep(0.008, -0.008, toothGap);
  height += teeth * 0.022 - line(mouthArc, 0.026) * 0.036 * (1 - teeth);

  const [fx, fy] = [x - flower.x, y - flower.y];
  const petals = flowerDistance(fx, fy);
  height -= line(Math.abs(petals), 0.022) * 0.018;
  if (petals < 0) height = Math.max(height, 0.115 + dome(petals, 0.06) * 0.05);
  const heart = Math.hypot(fx, fy) - flower.heart;
  height -= line(Math.abs(heart), 0.018) * 0.03;
  return height + dome(heart, 0.05) * 0.022;
};

// 絵のある範囲。この外側は平らなので計算しない。
const RELIEF = { left: -1.12, right: 1.12, low: -0.74, high: 0.72 };

// 輪郭の角を丸めた閉曲線
export const coverCurve = () =>
  new THREE.CatmullRomCurve3(
    COVER_OUTLINE.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'centripetal'
  );

const RINGS = 190;
const SPOKES = 760;

// うさぎの顔が浮き出たサイドカバー。左右とも同じ向きの絵になるよう、別々に計算する。
export const createCovers = () => {
  // 左右で同じ絵を使うので、高さの表は一度だけ作る
  const relief = tabulate(reliefHeight, [RELIEF.left, RELIEF.low], [RELIEF.right, RELIEF.high], 0.0065);
  return { right: createCover(1, relief), left: createCover(-1, relief) };
};

const createCover = (side: 1 | -1, relief: (x: number, y: number) => number) => {
  const outline = coverCurve().getSpacedPoints(SPOKES);
  const center = { x: -0.255, y: 0.42 };
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const edgeFlat = polygonTable(
    outline.slice(0, -1).map(({ x, y }) => [x, y]),
    0.002,
    0.01
  );
  const heightAt = (x: number, y: number) => {
    // 縁は丸く落とし、内側に一段くぼんだ面を作ってそこから顔を浮かせる
    const rim = Math.max(0, -edgeFlat(x, y));
    const edge = Math.sqrt(1 - (1 - clamp(rim / 0.007, 0, 1)) ** 2) * 0.007;
    const recess = smoothstep(0.009, 0.015, rim) * 0.0022;
    const u = ((x - RABBIT_CENTER.x) * side) / RABBIT_SCALE;
    const v = (y - RABBIT_CENTER.y) / RABBIT_SCALE;
    const drawn = u > RELIEF.left && u < RELIEF.right && v > RELIEF.low && v < RELIEF.high;
    return COVER_Z + edge - recess + (drawn ? relief(u, v) * RABBIT_SCALE : 0);
  };
  const step = 0.0003;
  for (let ring = 0; ring <= RINGS; ring++) {
    const t = ring / RINGS;
    for (let spoke = 0; spoke < SPOKES; spoke++) {
      const x = lerp(center.x, outline[spoke].x, t);
      const y = lerp(center.y, outline[spoke].y, t);
      positions.push(x, y, heightAt(x, y) * side);
      const slopeX = (heightAt(x + step, y) - heightAt(x - step, y)) / (2 * step);
      const slopeY = (heightAt(x, y + step) - heightAt(x, y - step)) / (2 * step);
      const length = Math.hypot(slopeX, slopeY, 1);
      normals.push(-slopeX / length, -slopeY / length, side / length);
    }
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
  geometry.setIndex(index);
  return geometry;
};
