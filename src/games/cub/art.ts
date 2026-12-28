import * as THREE from 'three';
import { KITTY } from './rabbit';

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
  H: { width: 0.72, path: 'M0 0L0 1M0.72 0L0.72 1M0 0.5L0.72 0.5' },
  E: { width: 0.57, path: 'M0.57 0L0 0L0 1L0.57 1M0 0.5L0.42 0.5' },
  L: { width: 0.52, path: 'M0 0L0 1L0.52 1' },
  O: { width: 0.9, path: 'M0.45 0A0.45 0.5 0 1 1 0.45 1A0.45 0.5 0 1 1 0.45 0Z' },
  K: { width: 0.69, path: 'M0 0L0 1M0.66 0L0 0.62M0.23 0.42L0.69 1' },
  I: { width: 0, path: 'M0 0L0 1' },
  T: { width: 0.6, path: 'M0 0L0.6 0M0.3 0L0.3 1' },
  Y: { width: 0.66, path: 'M0 0L0.33 0.5L0.66 0M0.33 0.5L0.33 1' }
};
const SPACE = 0.14;

// 中心 (x, y) に、線の中心どうしの高さが height の文字を描く
export const drawName = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string
) => {
  const text = 'HELLO KITTY';
  const weight = 0.48;
  const gap = weight + 0.19;
  const letters = [...text];
  const total = letters.reduce((sum, letter) => sum + (GLYPHS[letter]?.width ?? SPACE) + gap, -gap);
  context.save();
  context.translate(x, y);
  context.scale(width / (total + weight), height / (1 + weight));
  context.translate(-total / 2, -0.5);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = color;
  for (const letter of letters) {
    const glyph = GLYPHS[letter];
    context.lineWidth = letter === 'E' ? 0.415 : weight;
    if (glyph) context.stroke(new Path2D(glyph.path));
    context.translate((glyph?.width ?? SPACE) + gap, 0);
  }
  context.restore();
};

export const drawBow = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  fill: string,
  edge: string | CanvasGradient,
  weight = 0.052
) => {
  const { loop, knot, fold } = KITTY.bow;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(scale, scale);
  context.fillStyle = fill;
  context.strokeStyle = edge;
  context.lineWidth = weight;
  context.lineJoin = 'round';
  for (const side of [1, -1]) {
    context.save();
    context.scale(side, 1);
    context.beginPath();
    loop(context);
    context.fill();
    context.stroke();
    context.beginPath();
    context.arc(fold, 0, 0.105, 0, 2 * Math.PI);
    context.stroke();
    context.restore();
  }
  context.beginPath();
  context.arc(0, 0, knot, 0, 2 * Math.PI);
  context.fill();
  context.stroke();
  context.restore();
};

export const drawKitty = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  ink: string,
  ground: string,
  style: 'print' | 'front' | 'back'
) => {
  const { face, eye, nose, bow, whiskers } = KITTY;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(scale, scale);
  context.strokeStyle = ink;
  context.lineWidth = 0.04;
  context.lineCap = 'round';

  if (style !== 'print') {
    context.fillStyle = ground;
    context.beginPath();
    face(context);
    context.fill();
    context.stroke();
  }
  const oval = (cx: number, cy: number, rx: number, ry: number, turn = 0) => {
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, turn, 0, Math.PI * 2);
    context.fill();
  };
  context.fillStyle = ink;
  for (const side of [1, -1]) {
    for (const [[x1, y1], [x2, y2]] of whiskers) {
      oval(
        (side * (x1 + x2)) / 2,
        (y1 + y2) / 2,
        Math.hypot(x2 - x1, y2 - y1) / 2,
        0.022,
        side * Math.atan2(y2 - y1, x2 - x1)
      );
    }
    if (style !== 'back') oval(side * eye.x, eye.y, eye.rx, eye.ry);
  }
  if (style !== 'back') {
    oval(0, nose.y, nose.rx, nose.ry);
    drawBow(context, bow.x, bow.y, 1, bow.angle, ink, ground);
  }
  context.restore();
};

// HONDA のセリフと Super Cub の斜体は前面・側面とも共通の輪郭。
export const drawHonda = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string | CanvasGradient
) => {
  context.save();
  context.translate(x - width / 2, y - width * 0.057);
  context.scale(width / 370, width / 370);
  context.fillStyle = color;
  context.fill(
    new Path2D(
      'M0 0H34V6L26 7V17H49V7L41 6V0H75V6L67 7V35L75 36V42H41V36L49 35V25H26V35L34 36V42H0V36L8 35V7L0 6Z ' +
        'M111 0C88 0 76 7 76 21S88 43 111 43S146 35 146 21S134 0 111 0ZM111 7C122 7 126 12 126 21S122 36 111 36S96 30 96 21S100 7 111 7Z ' +
        'M148 0H180L204 31V7L196 6V0H223V6L216 7V42H191L167 11V35L175 36V42H148V36L155 35V7L148 6Z ' +
        'M225 0H265C285 0 296 7 296 21S285 42 265 42H225V36L233 35V7L225 6ZM251 7V35H261Q277 35 277 21T261 7Z ' +
        'M308 0H342L362 35L370 36V42H333V36L341 35L338 29H311L308 35L316 36V42H289V36L296 35L313 7L308 6ZM324 7L315 22H334Z'
    ),
    'evenodd'
  );
  context.restore();
};

export const drawSuper = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string | CanvasGradient
) => {
  context.save();
  context.translate(x, y);
  context.scale(width / 180, width / 180);
  context.fillStyle = color;
  context.fill(
    new Path2D(
      'M62 0L57 7H35Q26 7 32 12L48 22C57 29 51 36 37 36H0L5 29H30Q40 29 34 25L18 15C8 8 17 0 34 0Z ' +
        'M63 16H74L66 29Q64 35 74 30L82 16H93L81 36H71L72 34C59 40 51 36 56 28Z ' +
        'M98 16H112C125 16 118 37 98 36L101 31Q114 19 106 20L91 45H80Z ' +
        'M147 28H132L135 24Q142 19 136 19C130 19 123 32 131 32H143L140 36H126C108 36 119 15 137 15Q156 15 147 28Z ' +
        'M155 16H166L165 18Q170 15 180 16L175 23Q164 21 160 26L154 36H143Z'
    )
  );
  context.restore();
};

export const drawCub = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string | CanvasGradient
) => {
  context.save();
  context.translate(x, y);
  context.scale(width / 230, width / 230);
  context.fillStyle = color;
  context.fill(
    new Path2D(
      'M111 4L96 14C33 5 19 60 90 40L86 47C-33 85 -21 -17 111 4Z ' +
        'M98 23H123L111 41Q106 50 124 40L135 23H159L147 41Q143 48 158 40L183 2H207L192 24C245 15 239 58 181 54L185 48C215 49 213 24 188 30L178 45Q166 60 150 51Q146 50 151 45Q121 61 119 46Q82 63 87 42Z'
    )
  );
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
