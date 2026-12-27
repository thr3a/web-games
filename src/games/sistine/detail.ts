// 絵の材質に、場面ごとの高解像度の画像と、寄ったときの漆喰の肌を足す
import * as THREE from 'three';
import { FRESCO_WIDTH, LEVELS } from './dims';
import { CLOSE_UPS, closeUpUv, isFresco } from './paintings';

export type DetailTextures = { closeUps: THREE.Texture[]; plaster: THREE.Texture };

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
#ifdef USE_CLOSE_UPS
  uniform sampler2D uCloseUps[ ${CLOSE_UPS.length} ];
  uniform vec4 uCloseUpRects[ ${CLOSE_UPS.length} ];
#endif`;

// サンプラーの配列は定数でしか引けないので、場面の数だけ並べる
const CLOSE_UP_CHUNK = CLOSE_UPS.map(
  ({ scale }, i) => /* glsl */ `
    {
      vec4 rect = uCloseUpRects[ ${i} ];
      vec2 at = ( vMapUv - rect.xy ) / rect.zw;
      if ( at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0 ) {
        sampledDiffuseColor = textureGrad( uCloseUps[ ${i} ], at, dx / rect.zw, dy / rect.zw );
        sharpness = ${(scale * 2).toFixed(1)};
      }
    }`
).join('');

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
    float grain = textureGrad( uPlaster, p, px, py ).g / max( 0.05, textureLod( uPlaster, p, 7.0 ).g );
    float fine = textureGrad( uPlaster, p * 3.7, px * 3.7, py * 3.7 ).g / max( 0.05, textureLod( uPlaster, p * 3.7, 7.0 ).g );
    diffuseColor.rgb *= mix( 1.0, clamp( grain * fine, 0.6, 1.4 ), near * 0.55 );
  }
}`;

export const addDetail = (material: THREE.Material, name: string, textures: DetailTextures) => {
  const { meters, pixels } = isFresco(name) ? FRESCO : EXTENTS[name];
  const isCeiling = name === 'ceiling';
  const compile = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  if (isCeiling) material.defines = { ...material.defines, USE_CLOSE_UPS: '' };
  material.customProgramCacheKey = () => `${cacheKey}-detail`;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.uPlaster = { value: textures.plaster };
    shader.uniforms.uMeters = { value: new THREE.Vector2(...meters) };
    shader.uniforms.uPixels = { value: new THREE.Vector2(...pixels) };
    if (isCeiling) {
      shader.uniforms.uCloseUps = { value: textures.closeUps };
      shader.uniforms.uCloseUpRects = { value: CLOSE_UPS.map((item) => new THREE.Vector4(...closeUpUv(item))) };
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', MAP_CHUNK);
  };
};
