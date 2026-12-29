import { Vector3, Vector4 } from 'three';
import { PLAN } from './plan';

/** ショーでの電球の役割。0 はショーに加わらない */
export const ACT = { none: 0, floor: 1, tree: 2, whale: 3, square: 4 } as const;
export type Act = (typeof ACT)[keyof typeof ACT];

/** 最初の開演までの秒数と、開演から次の開演までの秒数 */
const FIRST = 70;
const EVERY = 200;
const LENGTH = 62;

/** 床や壁を照らす光の強さと色の移り変わり */
const HUSH: readonly { at: number; light: Vector3 }[] = [
  { at: 0, light: new Vector3(1, 1, 1) },
  { at: 4, light: new Vector3(0.12, 0.13, 0.2) },
  { at: 14, light: new Vector3(0.2, 0.3, 0.55) },
  { at: 28, light: new Vector3(0.5, 0.65, 0.95) },
  { at: 40, light: new Vector3(0.55, 0.6, 1) },
  { at: 44, light: new Vector3(1.05, 0.95, 1.05) },
  { at: 52, light: new Vector3(1.25, 1, 0.9) },
  { at: 54, light: new Vector3(1.7, 1.35, 0.95) },
  { at: LENGTH, light: new Vector3(1, 1, 1) }
];

export type Show = {
  uniforms: {
    /** 開演からの秒数。ショーの間でなければ負 */
    show: { value: number };
    hush: { value: Vector3 };
    /** ショーに合わせて明るさを変える範囲 */
    hushArea: { value: Vector4 };
  };
  update: (time: number) => void;
};

/** 数分おきに広場で始まる、約1分の光のショー */
export const createShow = (): Show => {
  const { x0, z0, x1, z1 } = PLAN.square;
  const show = { value: -1 };
  const hush = { value: new Vector3(1, 1, 1) };
  return {
    uniforms: { show, hush, hushArea: { value: new Vector4(x0, z0, x1, z1) } },
    update: (time) => {
      const since = time < FIRST ? -1 : (time - FIRST) % EVERY;
      show.value = since > LENGTH ? -1 : since;
      if (show.value < 0) {
        hush.value.set(1, 1, 1);
        return;
      }
      const next = Math.max(
        1,
        HUSH.findIndex(({ at }) => at >= show.value)
      );
      const from = HUSH[next - 1];
      const to = HUSH[next];
      const t = (show.value - from.at) / (to.at - from.at);
      hush.value.lerpVectors(from.light, to.light, t * t * (3 - 2 * t));
    }
  };
};

/** ショーの間、広場の中だけ、照らす光の強さと色を変える */
export const hushChunk = /* glsl */ `
  uniform vec3 hush;
  uniform vec4 hushArea;
  vec3 hushAt(vec2 spot) {
    vec2 past = max(hushArea.xy - spot, spot - hushArea.zw);
    return mix(hush, vec3(1.0), smoothstep(-2.0, 6.0, max(past.x, past.y)));
  }
`;

const { x, z } = PLAN.plaza;

/** 電球の色を、役割と場所とショーの時刻から決める */
export const performChunk = /* glsl */ `
  uniform float show;
  vec3 rainbow(float t) {
    vec3 wave = 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.67, 0.33)));
    return wave * wave;
  }
  float bell(float distance, float width) {
    return exp(-(distance * distance) / (width * width));
  }
  vec3 perform(vec3 color, vec3 spot, float act, float seed) {
    if (show < 0.0 || act < 0.5) return color;
    vec2 away = spot.xz - vec2(${x.toFixed(1)}, ${z.toFixed(1)});
    float radius = length(away);
    float angle = atan(away.y, away.x);
    float level = max(color.r, max(color.g, color.b));
    vec3 ice = vec3(0.3, 0.6, 1.0) * level;
    vec3 gold = vec3(1.0, 0.58, 0.18) * level;
    float finale = smoothstep(42.0, 45.0, show);
    float sparkle = pow(0.5 + 0.5 * sin(show * 5.0 + seed), 14.0);
    vec3 lit = color * 0.05;
    if (act < 1.5) {
      // 床の結晶は、外の輪から中心へ向かって灯る
      float front = 46.0 - (show - 4.0) * 3.0;
      float on = smoothstep(front - 1.0, front + 2.0, radius) * step(4.0, show);
      lit += mix(ice, color, 0.35) * on * (0.55 + 0.45 * sin(radius * 0.55 + show * 1.6));
      lit += ice * 2.2 * bell(radius - front, 1.6) * step(4.0, show);
      vec3 rings = rainbow(radius * 0.035 - show * 0.22) * level * (0.35 + 1.1 * pow(0.5 + 0.5 * sin(radius * 0.5 - show * 3.0), 2.0));
      lit = mix(lit, rings, finale);
    } else if (act < 2.5) {
      // ツリーは、足元から頂へ光が駆け上がる
      float front = (show - 15.0) * 3.7;
      float on = 1.0 - smoothstep(front - 5.0, front, spot.y);
      lit += ice * on * (0.55 + 0.3 * sin(spot.y * 0.5 - show * 1.4) + 1.4 * sparkle);
      lit += vec3(0.8, 0.92, 1.0) * level * 1.8 * bell(spot.y - front, 2.2);
      float turn = angle / 6.28318;
      vec3 spiral = rainbow(turn + spot.y * 0.03 - show * 0.16) * level * (0.5 + 1.0 * pow(0.5 + 0.5 * sin(6.28318 * (turn * 2.0 + spot.y * 0.06 - show * 0.3)), 2.0));
      lit = mix(lit, spiral + color * sparkle, finale);
    } else if (act < 3.5) {
      // クジラは、頭から尾、そして航跡へと色が流れる
      float along = fract((angle + ${(Math.PI / 2 + 0.75).toFixed(4)}) / 6.28318);
      float front = (show - 28.0) * 0.1;
      float on = 1.0 - smoothstep(front - 0.05, front, along);
      vec3 flow = mix(vec3(0.1, 0.5, 1.0), vec3(0.75, 0.16, 1.0), 0.5 + 0.5 * sin(along * 26.0 - show * 1.3));
      lit += flow * level * on * 1.2 + vec3(0.8, 0.9, 1.0) * level * bell(along - front, 0.012) * 1.6;
      vec3 party = rainbow(along * 2.2 - show * 0.2) * level * 1.3;
      lit = mix(lit, party, finale);
    } else {
      // 回廊や軒の明かりは最後まで控え、締めくくりで一斉に灯る
      lit = mix(color * 0.1 + color * sparkle * 0.5 * step(28.0, show), color * (0.8 + 0.8 * sparkle), finale);
    }
    // 最後は、広場じゅうが金色に輝く
    float shine = smoothstep(51.5, 53.5, show) * (1.0 - smoothstep(55.0, 60.0, show));
    lit = mix(lit, gold * (1.35 + 1.2 * sparkle), shine);
    float usual = max(1.0 - smoothstep(0.0, 3.5, show), smoothstep(57.0, 62.0, show));
    return mix(lit, color, usual);
  }
`;
