import {
  BAY,
  CROWN_Y,
  END_CURVE,
  HALF_LENGTH,
  HALF_WIDTH,
  LUNETTE_TOP_Y,
  SPANDREL_TIP_X,
  SPRING_Y,
  TOE_HALF,
  type Vec3
} from './dims';
import { WARP_AFFINE, WARP_POINTS } from './photoWarp';

type Plan = [number, number];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

// 主ヴォールト。中央は楕円の断面、両端は壁に向かって丸く下りる。
export const barrelHeight = (x: number, z: number) => {
  const u = Math.abs(x) / HALF_WIDTH;
  const v = Math.max(0, Math.abs(z) - (HALF_LENGTH - END_CURVE)) / END_CURVE;
  return SPRING_Y + (CROWN_Y - SPRING_Y) * Math.sqrt(Math.max(0, 1 - u * u - v * v));
};

// 壁に沿った区間 [from, to] に載る半円アーチの高さ
export const archHeight = (from: number, to: number, at: number) => {
  const t = clamp01((at - from) / (to - from)) * 2 - 1;
  return SPRING_Y + (LUNETTE_TOP_Y - SPRING_Y) * Math.sqrt(Math.max(0, 1 - t * t));
};

export type Web = {
  // base の両端は壁の上、tip は天井側の頂点。四隅は base が 2 辺に折れて部屋の角を通る。
  a: Plan;
  b: Plan;
  tip: Plan;
  height: (x: number, z: number) => number;
};

type Edge = { from: Plan; to: Plan; height: (t: number) => number };

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

// 三角形の 3 辺の高さをなめらかにつなぐ曲面。辺の上では辺の高さに一致する。
const blendEdges = (edges: Edge[], bulge: number) => (x: number, z: number) => {
  let sum = 0;
  let weights = 0;
  let inside = 1;
  for (const edge of edges) {
    const dx = edge.to[0] - edge.from[0];
    const dz = edge.to[1] - edge.from[1];
    const t = clamp01(((x - edge.from[0]) * dx + (z - edge.from[1]) * dz) / (dx * dx + dz * dz));
    const distance = Math.hypot(x - lerp(edge.from[0], edge.to[0], t), z - lerp(edge.from[1], edge.to[1], t));
    if (distance < 1e-5) return edge.height(t);
    const weight = 1 / (distance * distance);
    sum += edge.height(t) * weight;
    weights += weight;
    inside *= distance;
  }
  return sum / weights + bulge * inside;
};

const barrelEdge = (from: Plan, to: Plan): Edge => ({
  from,
  to,
  height: (t) => barrelHeight(lerp(from[0], to[0], t), lerp(from[1], to[1], t))
});

const wallEdge = (from: Plan, to: Plan): Edge => ({ from, to, height: (t) => archHeight(0, 1, t) });

const createSideWeb = (side: number, centerZ: number): Web => {
  const half = BAY / 2 - TOE_HALF;
  const a: Plan = [side * HALF_WIDTH, centerZ - half];
  const b: Plan = [side * HALF_WIDTH, centerZ + half];
  const tip: Plan = [side * SPANDREL_TIP_X, centerZ];
  return { a, b, tip, height: blendEdges([wallEdge(a, b), barrelEdge(a, tip), barrelEdge(tip, b)], 0.16) };
};

export const CORNER_TOE_Z = HALF_LENGTH - BAY + TOE_HALF;

// 四隅のペンデンティブ。tip は部屋の角。
const createCornerWeb = (side: number, end: number): Web => {
  const a: Plan = [side * HALF_WIDTH, end * CORNER_TOE_Z];
  const b: Plan = [side * TOE_HALF, end * HALF_LENGTH];
  const tip: Plan = [side * HALF_WIDTH, end * HALF_LENGTH];
  return { a, b, tip, height: blendEdges([barrelEdge(a, b), wallEdge(a, tip), wallEdge(tip, b)], 0.05) };
};

export const SIDE_WEBS = [-1, 1].flatMap((side) =>
  [-1.5, -0.5, 0.5, 1.5].map((offset) => createSideWeb(side, offset * BAY))
);
export const CORNER_WEBS = [-1, 1].flatMap((side) => [-1, 1].map((end) => createCornerWeb(side, end)));

// ---------------- 天井画の写真への投影
// 写真は床の中央付近から見上げた 1 点透視で説明できる。上の辺が入口側、下の辺が祭壇側。
export const CEILING_PHOTO = { width: 1766, height: 4000 } as const;
const PHOTO = { cameraX: 0, cameraY: 1, cameraZ: 0.83, focal: 1793, centerX: 885, centerY: 1880 };

const WARP_SCALE = 1000;

// 描かれた枠と稜線が重なるように、投影した位置をわずかにずらす
const warpPhoto = (px: number, py: number): [number, number] => {
  const x = px / WARP_SCALE;
  const y = py / WARP_SCALE;
  let dx = WARP_AFFINE[0][0] + WARP_AFFINE[1][0] * x + WARP_AFFINE[2][0] * y;
  let dy = WARP_AFFINE[0][1] + WARP_AFFINE[1][1] * x + WARP_AFFINE[2][1] * y;
  for (const [cx, cy, wx, wy] of WARP_POINTS) {
    const squared = (x - cx) ** 2 + (y - cy) ** 2;
    if (squared < 1e-12) continue;
    const basis = squared * 0.5 * Math.log(squared);
    dx += basis * wx;
    dy += basis * wy;
  }
  return [px + dx, py + dy];
};

export const projectPhoto = ([x, y, z]: Vec3): [number, number] => {
  const k = PHOTO.focal / (y - PHOTO.cameraY);
  return warpPhoto(PHOTO.centerX + (x - PHOTO.cameraX) * k, PHOTO.centerY - (z - PHOTO.cameraZ) * k);
};
