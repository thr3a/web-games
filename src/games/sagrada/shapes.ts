// 複数のモジュールで受け渡しする形の型
import type { Matrix4 } from 'three';
import type { Mesh } from './mesh';
import type { Vec2, Vec3, Vec4 } from './types';

// 材質や役割の名前ごとに分けたメッシュ
export type Meshes = Record<string, Mesh>;

// 円い穴。glass はガラスまでのずれ
export type Hole = { at: Vec3; r: number; glass?: Vec3 };
export type LampHole = { at: Vec2; r: number; top: number };

// ヴォールトの頂にある円い穴。まわりの曲面は、ここから双曲線を描いて下がる
export type VaultEye = {
  at: Vec2;
  r: number;
  top: number;
  fall?: number;
  rays?: number;
  // 向き(度)ごとの下がり方
  to?: Vec2[];
  rim?: (angle: number) => number;
};

type OnSeam = (along: number, across: number, eye: VaultEye) => Vec3;
export type FoldedSeamPlan = { at: OnSeam; long: number; sides: [VaultEye, VaultEye]; over: Vec4; hang?: Vec2 };
export type ZigzagSeamPlan = {
  at: OnSeam;
  long: number;
  sides: [VaultEye, VaultEye];
  every: number;
  seam: Vec2;
  pits: (number | undefined)[];
};
// 継ぎ目の線。両側の曲面がそれぞれこの線まで届く
export type Seam = { near: Vec3[]; away: Vec3[] };

// 枝の先。ヴォールトに届く位置と向き
export type LimbTip = { name: string; vault: string; column: Vec2; at: Vec3; along: Vec3; r: number };

// 柱の節にある、まぶたとまつ毛の付いた目のような照明
export type EyeKnot = {
  at: Vec3;
  look: number;
  down: number;
  roll: number;
  a: number;
  b: number;
  lash: Vec2;
  cut: number;
  hood: number;
  swell: number;
};

export type WindowOpening = { row: string; outline: Vec2[]; at: Matrix4; bars: number[][] };
// 傾いた長円の窓ガラス。wide の 2 つ目が 0 なら楕円
export type PaneShape = { mid: Vec2; long: number; wide: Vec2; way: number };

export type Standing = { at: Vec2; turn: number };
export type RailingOptions = { bars?: number; gap?: number; first?: number; thick?: number; sides?: number };
export type FlightPlan = {
  x: number;
  z: number;
  r: number;
  from: number;
  to: number;
  low: number;
  high: number;
  steps: number;
};
export type Doorway = {
  x?: number;
  at?: number;
  half: number;
  foot?: number;
  light: number;
  spring: number;
  top: number;
};

export type Pipe = { x: number; z: number; tip: number; foot: number; r: number };
export type CanopyRing = { r: number; n: number };

// 粘土を細かく面にする範囲
export type DetailBox = { lo: Vec3; hi: Vec3; cell: number };
// 体に巻く布
export type Drape = {
  turns: (y: number) => number[];
  low: (turn: number) => number;
  top: number;
  rows: number;
  lip: Vec2[];
  side?: number;
};

export type RimLine = { at: Vec3[]; bow: Vec2[] };
export type CeilingPlan = { rims: RimLine[]; holes: LampHole[]; fall: number; edge: Vec2[] };
export type StarShape = { points: number; r: number; glass: number; look: Vec2; turn?: number };
export type BellPlan = { ribs: number; r: Vec3; throat: Vec2; y: Vec4; crown: number; turn: number; slant: number };
// 上へ行くほど溝が増える、ねじれた柱
export type ShaftPlan = {
  ribs: number;
  deep: number;
  r: (height: number) => number;
  rows: number[];
  step: number;
  fade?: (height: number) => number;
  turn?: number;
  pace?: number;
  base?: number;
};
