import { TAU } from './shapes';
import type { Paint } from './signs';

// 外部フォントは読み込まず、OS に入っている明朝・教科書体・ローマン体から選ぶ
const MINCHO =
  '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "BIZ UDPMincho", "Noto Serif CJK JP", "Noto Serif JP", "MS PMincho", serif';
const TEXTBOOK = `"Klee", "YuKyokasho", "UD Digi Kyokasho NP-R", "UD Digi Kyokasho NP", ${MINCHO}`;
const ROMAN = '"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", P052, "Noto Serif", Georgia, serif';

export type MenuItem = readonly [name: string, price: number];

type Line = {
  text: string;
  x: number;
  /** 字の上下の中央 */
  y: number;
  size: number;
  /** これより長くなるなら、字を縮めて収める */
  width: number;
  font: string;
  /** 字の大きさに対する字間 */
  spacing?: number;
  align?: 'left' | 'center' | 'right';
};

/** 1行を、見た目の中央と端がそろう位置に置く。実際の塗り方は draw で決める。戻り値は行の左端と右端 */
const setLine = (
  context: CanvasRenderingContext2D,
  { text, x, y, size, width, font, spacing = 0, align = 'center' }: Line,
  draw: (x: number, y: number) => void
): readonly [number, number] => {
  const choose = (pixels: number) => {
    context.font = font.replace('$', `${pixels}px`);
    context.letterSpacing = `${pixels * spacing}px`;
  };
  choose(size);
  const fitted = size * Math.min(1, width / context.measureText(text).width);
  choose(fitted);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  // 最後の字の後ろに付く字間は、幅に数えない
  const length = context.measureText(text).width - fitted * spacing;
  const left = align === 'left' ? x : align === 'right' ? x - length : x - length / 2;
  // 小さい字の有無で行の高さがずれないよう、決まった字を基準にする
  const gauge = context.measureText(/^[ -ÿ]+$/.test(text) ? 'H' : '国');
  draw(left, y + (gauge.actualBoundingBoxAscent - gauge.actualBoundingBoxDescent) / 2);
  return [left, left + length];
};

const drawStar = (context: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * TAU - TAU / 4;
    const reach = i % 2 === 0 ? radius : radius * 0.42;
    context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  context.closePath();
  context.fill();
};

/** 黒板に白墨で書いた品書き */
export const paintMenu =
  (items: readonly MenuItem[]): Paint =>
  (context, width, height) => {
    context.fillStyle = '#1d2823';
    context.fillRect(0, 0, width, height);
    // 拭き残した白墨の跡
    for (let i = 0; i < 26; i++) {
      context.save();
      context.translate(((i * 0.618) % 1) * width, ((i * 0.377) % 1) * height);
      context.rotate(-0.5 + ((i * 0.21) % 1) * 0.5);
      context.fillStyle = 'rgba(230, 240, 230, 0.022)';
      context.fillRect(-width * 0.25, -height * 0.02, width * 0.5, height * 0.045);
      context.restore();
    }
    const title: Line = {
      text: 'おしながき',
      x: width / 2,
      y: height * 0.14,
      size: width * 0.125,
      width: width * 0.8,
      font: `600 $ ${TEXTBOOK}`,
      spacing: 0.12
    };
    context.fillStyle = '#ffd98a';
    setLine(context, title, (x, y) => context.fillText(title.text, x, y));
    context.fillRect(width * 0.12, height * 0.225, width * 0.32, height * 0.004);
    context.fillRect(width * 0.56, height * 0.225, width * 0.32, height * 0.004);
    drawStar(context, width / 2, height * 0.227, width * 0.028);

    items.forEach(([name, price], index) => {
      const y = height * (0.35 + index * 0.155);
      const row = { y, size: width * 0.092, font: `600 $ ${TEXTBOOK}` };
      context.fillStyle = '#f6f2e6';
      const [, end] = setLine(
        context,
        { ...row, text: name, x: width * 0.09, width: width * 0.62, align: 'left' },
        (x, base) => context.fillText(name, x, base)
      );
      const [start] = setLine(
        context,
        { ...row, text: `${price}`, x: width * 0.91, width: width * 0.24, align: 'right' },
        (x, base) => context.fillText(`${price}`, x, base)
      );
      context.fillStyle = 'rgba(246, 242, 230, 0.55)';
      for (let x = end + width * 0.03; x < start - width * 0.02; x += width * 0.026) {
        context.fillRect(x, y + height * 0.012, width * 0.008, width * 0.008);
      }
    });

    const foot: Line = {
      text: 'Frohe Weihnachten',
      x: width / 2,
      y: height * 0.87,
      size: width * 0.085,
      width: width * 0.8,
      font: `italic 500 $ ${ROMAN}`
    };
    context.fillStyle = '#f0a9a0';
    setLine(context, foot, (x, y) => context.fillText(foot.text, x, y));
  };
