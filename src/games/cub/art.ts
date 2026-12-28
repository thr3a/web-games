import * as THREE from 'three';
import { flowerPetals, RABBIT } from './rabbit';

type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void;

export const paint = (width: number, height: number, draw: Draw, color = true) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D 描画を使えません');
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
};

// 「HELLO KITTY」に必要な 8 文字だけを、丸い線で描く。フォントには頼らない。
const GLYPHS: Record<string, { width: number; path: string }> = {
  H: { width: 0.56, path: 'M0 0L0 1M0.56 0L0.56 1M0 0.5L0.56 0.5' },
  E: { width: 0.48, path: 'M0.48 0L0 0L0 1L0.48 1M0 0.5L0.4 0.5' },
  L: { width: 0.52, path: 'M0 0L0 1L0.52 1' },
  O: { width: 0.9, path: 'M0.45 0A0.45 0.5 0 1 1 0.449 0Z' },
  K: { width: 0.56, path: 'M0 0L0 1M0.54 0L0 0.62M0.2 0.48L0.56 1' },
  I: { width: 0, path: 'M0 0L0 1' },
  T: { width: 0.6, path: 'M0 0L0.6 0M0.3 0L0.3 1' },
  Y: { width: 0.66, path: 'M0 0L0.33 0.5L0.66 0M0.33 0.5L0.33 1' }
};
const SPACE = 0.42;

// 中心 (x, y) に、線の中心どうしの高さが height の文字を描く
export const drawName = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  weight: number,
  color: string,
  text = 'HELLO KITTY'
) => {
  const gap = weight / height + 0.13;
  const letters = [...text];
  const total = letters.reduce((sum, letter) => sum + (GLYPHS[letter]?.width ?? SPACE) + gap, -gap);
  context.save();
  context.translate(x - (total * height) / 2, y - height / 2);
  context.scale(height, height);
  context.lineWidth = weight / height;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = color;
  for (const letter of letters) {
    const glyph = GLYPHS[letter];
    if (glyph) context.stroke(new Path2D(glyph.path));
    context.translate((glyph?.width ?? SPACE) + gap, 0);
  }
  context.restore();
};

export const drawFlower = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  petal: string,
  heart: string
) => {
  const { petal: radius, ring, heart: middle } = RABBIT.flower;
  const scale = size / (ring + radius);
  context.fillStyle = petal;
  for (const [px, py] of flowerPetals) {
    context.beginPath();
    context.arc(x + px * ring * scale, y - py * ring * scale, radius * scale, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = heart;
  context.beginPath();
  context.arc(x, y, middle * scale, 0, Math.PI * 2);
  context.fill();
};

export type RabbitColors = { fur: string; ear: string; line: string; blush: string; petal: string; heart: string };

// レリーフと同じ寸法で、線と面のうさぎを描く。scale は設計単位 1 のピクセル数。
export const drawRabbit = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  colors: RabbitColors,
  angle = 0
) => {
  const { faces, ear, tuft, eye, blush, nose, mouth, tooth, flower } = RABBIT;
  const oval = (cx: number, cy: number, rx: number, ry: number, turn = 0) => {
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, turn, 0, Math.PI * 2);
    context.fill();
  };
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(scale, scale);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  // 縁取りを先に太く描き、その上へ少し小さく塗る
  for (const [color, grow] of [
    [colors.line, 0.035],
    [colors.fur, 0]
  ] as const) {
    context.fillStyle = color;
    for (const { x: tx, y: ty, angle: turn } of tuft) oval(tx, -ty, 0.055 + grow, 0.13 + grow, -turn);
    for (const face of faces) oval(0, -face.y, face.rx + grow, face.ry + grow);
  }
  for (const mirror of [-1, 1]) {
    for (const [color, grow] of [
      [colors.line, 0.035],
      [colors.ear, 0]
    ] as const) {
      context.fillStyle = color;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const at = (axis: number) =>
          (1 - t) ** 2 * ear.start[axis] + 2 * t * (1 - t) * ear.bend[axis] + t * t * ear.end[axis];
        const radius = ear.from + (ear.to - ear.from) * t + grow;
        oval(mirror * at(0), -at(1), radius, radius);
      }
    }
    context.fillStyle = colors.blush;
    oval(mirror * blush.x, -blush.y, blush.rx, blush.ry);
    context.strokeStyle = colors.line;
    context.lineWidth = 0.05;
    context.beginPath();
    context.arc(mirror * eye.x, -eye.y, eye.radius, Math.PI, 0);
    context.stroke();
    context.lineWidth = 0.035;
    context.beginPath();
    context.arc(mirror * mouth.radius, -mouth.y, mouth.radius, 0, Math.PI);
    context.stroke();
    context.fillStyle = '#fffdf6';
    context.fillRect(mirror > 0 ? 0.004 : -tooth.width - 0.004, -tooth.y - tooth.height / 2, tooth.width, tooth.height);
  }
  context.fillStyle = colors.line;
  oval(0, -nose.y, nose.rx, nose.ry);
  drawFlower(context, flower.x, -flower.y, flower.ring + flower.petal, colors.petal, colors.heart);
  context.restore();
};

// 同じ絵柄を毎回同じ並びにするための乱数
export const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};
