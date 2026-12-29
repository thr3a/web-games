import { SNOW } from './palette';
import { PLAN } from './plan';
import { TAU } from './shapes';

const { x, z, rx, rz } = PLAN.wisteria;
/** 波が進む速さ（m 毎秒）と、次の波までの道のり。割ると、ひと呼吸の8秒になる */
const SPEED = 5.5;
const SPACING = 44;
/** 花房の中では道のりを長く数え、流れ落ちるのを目で追える速さに落とす */
const FALL = 2.4;
/** 幹の根元から、花の先を経て床に届くまでに、幹からの距離のほかに進む道のり */
const LANDING = 20;
const float = (value: number) => value.toFixed(4);

/** 古木の根元から枝を伝って、その点へ光が届くまでの道のり。dx・dz は幹からの距離、drop は棚から垂れた長さ */
export const pathTo = (dx: number, y: number, dz: number, drop = 0) => y + Math.hypot(dx, dz) + drop * FALL;

/** 床に散った花びらへ、光が届くまでの道のり */
export const pathToFloor = (dx: number, dz: number) => pathTo(dx, LANDING, dz);

/** 大藤棚の、根元から花の先へ静かに渡る光の波。電球と、床や人を照らす光で同じ波を使う */
export const pulseChunk = /* glsl */ `
  // 立ち上がりも引き際もなだらかにして、点滅に見せない
  float swell(float path) {
    float wave = 0.5 + 0.5 * cos((path - clock * ${float(SPEED)}) * ${float(TAU / SPACING)});
    return wave * wave;
  }
  // 電球の色。波の来ていない所も、花の色が分かる明るさを保つ
  vec3 pulseBulb(vec3 color, float path) {
    float lift = swell(path);
    float level = max(color.r, max(color.g, color.b));
    vec3 white = vec3(${SNOW.map(float).join(', ')}) * level;
    // 紫の花は明るいと白っぽく見えるので、桃色の花より色を濃く、少し暗くする
    float violet = smoothstep(0.0, 0.5, (color.b - color.r) / max(level, 0.0001));
    vec3 deep = color * mix(vec3(1.0), vec3(0.82, 0.45, 0.8), violet);
    return mix(deep, white, lift * 0.16 * (1.0 - violet)) * (0.58 + 0.72 * lift);
  }
  // 床や人を照らす光に掛ける倍率。藤棚の外では1
  float pulseAt(vec2 spot) {
    vec2 away = spot - vec2(${float(x)}, ${float(z)});
    float edge = length(away / vec2(${float(rx)}, ${float(rz)}));
    if (edge > 1.15) return 1.0;
    float lit = 0.76 + 0.64 * swell(length(away) + ${float(LANDING)});
    return mix(lit, 1.0, smoothstep(0.95, 1.15, edge));
  }
`;
