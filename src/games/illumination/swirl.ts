import { SNOW } from './palette';
import { PLAN } from './plan';

const { x0, x1, z, radius, wall } = PLAN.tunnel;
/** 帯がひと回りする間に進む長さと、回る速さ（ラジアン毎秒） */
const PITCH = 34;
const SPIN = 0.95;
const float = (value: number) => value.toFixed(4);

/** 青いトンネルの、らせんに回る3本の光の帯。電球と、床や人を照らす光で同じ帯を使う */
export const swirlChunk = /* glsl */ `
  uniform float swirl;
  // x は1本だけある白い帯、y は残りの青い帯の明るさ
  vec2 ribbons(vec3 spot) {
    float angle = atan(spot.z - ${float(z)}, spot.y - ${float(wall)});
    float turn = fract((angle - swirl * ${float(SPIN)}) / 6.28318 + spot.x / ${float(PITCH)}) * 3.0;
    float across = abs(fract(turn) - 0.5) * 2.0;
    // 1本だけ白く太くして、回る向きを目で追えるようにする
    return turn < 1.0 ? vec2(1.0 - smoothstep(0.15, 0.8, across), 0.0) : vec2(0.0, 1.0 - smoothstep(0.1, 0.66, across));
  }
  // 電球の色。depth は帯から外れたときに暗くなる深さ
  vec3 swirlBulb(vec3 color, vec3 spot, float depth) {
    if (swirl < 0.0) return color * (1.0 - depth * 0.5);
    vec2 band = ribbons(spot);
    float level = max(color.r, max(color.g, color.b));
    // 出口では藤棚の紫を残す
    float whiten = 0.8 - 0.45 * smoothstep(${float(x1 - 16)}, ${float(x1)}, spot.x);
    vec3 white = mix(color, vec3(${SNOW.map(float).join(', ')}) * level, whiten) * 1.3;
    return mix(color * (1.0 - depth * (1.0 - band.y)), white, band.x);
  }
  // 床や人を照らす光に掛ける倍率。トンネルの外では1
  vec3 swirlAt(vec3 spot) {
    if (swirl < 0.0) return vec3(1.0);
    float past = max(abs(spot.z - ${float(z)}) - ${float(radius)}, max(${float(x0)} - spot.x, spot.x - ${float(x1)}));
    past = max(past, spot.y - ${float(wall + radius)});
    if (past > 2.0) return vec3(1.0);
    vec2 band = ribbons(spot);
    vec3 lit = 0.4 + band.y * vec3(1.0) + band.x * vec3(3.4, 2.0, 1.3);
    return mix(lit, vec3(1.0), smoothstep(0.2, 2.0, past));
  }
`;
