import { pulseChunk } from './pulse';
import { ACT } from './show';
import { swirlChunk } from './swirl';

/** 場所ごとの光の流れをまとめたもの。電球の色と、床や人を照らす光の倍率を決める */
export const flowChunk = /* glsl */ `
  uniform float clock;
  ${swirlChunk}
  ${pulseChunk}
  vec3 flowBulb(vec3 color, vec3 spot, vec4 blink) {
    if (blink.w > ${(ACT.pulse - 0.5).toFixed(1)}) return pulseBulb(color, blink.x);
    return swirlBulb(color, spot, blink.z);
  }
  vec3 flowAt(vec3 spot) {
    if (clock < 0.0) return vec3(1.0);
    return swirlAt(spot) * pulseAt(spot.xz);
  }
`;
