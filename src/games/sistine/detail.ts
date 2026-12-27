// 絵の材質に、場面ごとの高解像度の画像と、寄ったときの漆喰の肌を足す
import * as THREE from 'three';
import { FRESCO_WIDTH, LEVELS } from './dims';
import { CLOSE_UPS, closeUpUv, isFresco, overlappingCloseUps, type UvRect } from './paintings';
import type { Sheet } from './sheet';

// closeUps は CLOSE_UPS と同じ順
export type DetailTextures = { closeUps: THREE.Texture[]; plaster: THREE.Texture };

// 1 枚の絵に同時に重ねられる場面の数。場面をすべて渡すと GPU のテクスチャ枠（通常 16）を超えるので、
// 引き寄せた絵に重なるものだけを選んで渡す。
export const CLOSE_UP_SLOTS = 8;
// どの点も中に入らない範囲。空いている枠に入れる。
const NOWHERE: UvRect = [2, 2, 1, 1];

export type CloseUpSlots = {
  uniforms: Record<'uCloseUps' | 'uCloseUpRects' | 'uCloseUpScales', THREE.IUniform>;
  // 引き寄せる絵に重なる場面を枠に入れる
  assign: (sheet: Sheet) => void;
};

export const createCloseUpSlots = (textures: DetailTextures): CloseUpSlots => {
  const slots = Array.from({ length: CLOSE_UP_SLOTS }, (_, i) => i);
  const maps: THREE.Texture[] = slots.map(() => textures.plaster);
  const rects = slots.map(() => new THREE.Vector4(...NOWHERE));
  const scales = slots.map(() => 1);
  return {
    uniforms: { uCloseUps: { value: maps }, uCloseUpRects: { value: rects }, uCloseUpScales: { value: scales } },
    assign: ({ uv, solid }) => {
      // 絵のない点の UV は 0 のままなので除く
      const chosen = overlappingCloseUps(uv.filter((_, i) => solid[i >> 1] === 1));
      for (const slot of slots) {
        const item = chosen.at(slot);
        maps[slot] = item ? textures.closeUps[CLOSE_UPS.indexOf(item)] : textures.plaster;
        const rect = item ? closeUpUv(item) : NOWHERE;
        rects[slot].set(...rect);
        scales[slot] = item?.scale ?? 1;
      }
    }
  };
};

// UV 1 あたりの長さ（m）と、元画像の大きさ（px）
type Extent = { meters: [number, number]; pixels: [number, number] };
const FRESCO: Extent = { meters: [FRESCO_WIDTH, LEVELS.frescoTop - LEVELS.frescoBottom], pixels: [2048, 1280] };
const EXTENTS: Record<string, Extent> = {
  ceiling: { meters: [19.4, 44], pixels: [1766, 4000] },
  judgment: { meters: [13.8, 15.18], pixels: [3991, 4395] },
  popes: { meters: [6.7, 3.96], pixels: [2560, 1536] }
};

const PARS = /* glsl */ `
uniform sampler2D uPlaster;
uniform vec2 uMeters;
uniform vec2 uPixels;
// 漆喰の画像には石積みの目地が描かれている。絵の上に格子が出ないよう、石 1 個の内側だけを折り返して使う。
const vec2 BLOCK_FROM = vec2( 310.0, 1334.0 ) / 1536.0;
const vec2 BLOCK_SIZE = vec2( 404.0, 150.0 ) / 1536.0;
float plasterGrain( vec2 p, vec2 px, vec2 py ) {
  vec2 at = BLOCK_FROM + abs( mod( p, 2.0 * BLOCK_SIZE ) - BLOCK_SIZE );
  return textureGrad( uPlaster, at, px, py ).g / max( 0.05, textureLod( uPlaster, at, 5.0 ).g );
}
#ifdef USE_CLOSE_UPS
  uniform sampler2D uCloseUps[ ${CLOSE_UP_SLOTS} ];
  uniform vec4 uCloseUpRects[ ${CLOSE_UP_SLOTS} ];
  uniform float uCloseUpScales[ ${CLOSE_UP_SLOTS} ];
#endif`;

// サンプラーの配列は定数でしか引けないので、枠の数だけ並べる。
// 場面の範囲は縁で重なる。後に書いたものが上になるので、重なりがいちばん大きい主役（0 番）を最後にする。
const CLOSE_UP_CHUNK = Array.from(
  { length: CLOSE_UP_SLOTS },
  (_, i) => /* glsl */ `
    {
      vec4 rect = uCloseUpRects[ ${i} ];
      vec2 at = ( vMapUv - rect.xy ) / rect.zw;
      if ( at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0 ) {
        sampledDiffuseColor = textureGrad( uCloseUps[ ${i} ], at, dx / rect.zw, dy / rect.zw );
        sharpness = uCloseUpScales[ ${i} ] * 2.0;
      }
    }`
)
  .reverse()
  .join('');

const MAP_CHUNK = /* glsl */ `
{
  vec2 dx = dFdx( vMapUv );
  vec2 dy = dFdy( vMapUv );
  float sharpness = 1.0;
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  #ifdef USE_CLOSE_UPS
    ${CLOSE_UP_CHUNK}
  #endif
  diffuseColor *= sampledDiffuseColor;
  // 画素が見え始める近さから、漆喰の細かい凹凸を足してぼけを目立たなくする
  float texelsPerPixel = length( vec2( length( dx * uPixels ), length( dy * uPixels ) ) ) * 0.7 * sharpness;
  float near = 1.0 - smoothstep( 0.25, 1.1, texelsPerPixel );
  if ( near > 0.0 ) {
    vec2 p = vMapUv * uMeters / 0.55;
    vec2 px = dx * uMeters / 0.55;
    vec2 py = dy * uMeters / 0.55;
    float grain = plasterGrain( p, px, py );
    float fine = plasterGrain( p * 3.7, px * 3.7, py * 3.7 );
    diffuseColor.rgb *= mix( 1.0, clamp( grain * fine, 0.6, 1.4 ), near * 0.55 );
  }
}`;

// closeUps を渡すと、場面ごとの高解像度の画像も重ねる
export const addDetail = (
  material: THREE.Material,
  name: string,
  { plaster }: DetailTextures,
  closeUps: CloseUpSlots | null = null
) => {
  const { meters, pixels } = isFresco(name) ? FRESCO : EXTENTS[name];
  const compile = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  if (closeUps) material.defines = { ...material.defines, USE_CLOSE_UPS: '' };
  material.customProgramCacheKey = () => `${cacheKey}-detail`;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.uPlaster = { value: plaster };
    shader.uniforms.uMeters = { value: new THREE.Vector2(...meters) };
    shader.uniforms.uPixels = { value: new THREE.Vector2(...pixels) };
    if (closeUps) Object.assign(shader.uniforms, closeUps.uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', MAP_CHUNK);
  };
};
