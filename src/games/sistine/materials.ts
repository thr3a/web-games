// 材質の定義（surfaces.ts）を three.js のマテリアルにする。
import * as THREE from 'three';
import type { FloorReflection } from './reflection';
import { LIGHT, type Surface } from './surfaces';

// 環境マップは映り込みだけに使う。拡散光はライトマップに入っているので、二重に足さない。
// 暗い隅まで明るい映り込みが出ないよう、その場所の明るさに合わせて弱める。
const INDIRECT_CHUNK = `${THREE.ShaderChunk.lights_fragment_maps.replace(
  'irradiance += getIBLIrradiance( geometryNormal );',
  ''
)}
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && defined( USE_LIGHTMAP )
  radiance *= uReflect * smoothstep( 0.0, 0.7, dot( lightMapIrradiance, vec3( 0.2126, 0.7152, 0.0722 ) ) );
#endif`;

const FLOOR_PARS = /* glsl */ `
uniform sampler2D uReflection;
varying vec4 vReflectionPosition;
vec3 floorReflection( float roughness, float distanceToEye ) {
  vec2 at = vReflectionPosition.xy / vReflectionPosition.w;
  vec2 texel = 1.0 / vec2( textureSize( uReflection, 0 ) );
  float lod = 1.2 + roughness * 6.0;
  // 磨いた石の細かいうねりで、縦方向に長くにじむ
  vec2 spread = texel * exp2( lod ) * vec2( 0.55, 1.1 );
  vec3 sum = vec3( 0.0 );
  float total = 0.0;
  for ( int i = -2; i <= 2; i ++ ) {
    for ( int j = -2; j <= 2; j ++ ) {
      float weight = exp( - 0.4 * float( i * i + j * j ) );
      sum += min( textureLod( uReflection, at + vec2( float( i ), float( j ) ) * spread, lod ).rgb, vec3( 6.0 ) ) * weight;
      total += weight;
    }
  }
  return sum / total;
}`;

export const createSurfaceMaterial = (
  name: string,
  surface: Surface,
  texture: THREE.Texture | null,
  lightMap: THREE.Texture,
  reflection: FloorReflection
): THREE.Material => {
  const color = new THREE.Color().setRGB(...(surface.color ?? [1, 1, 1]));
  if (name === 'glass') {
    // 窓は自分で光る面。ベイクと同じ明るさにする。
    const [r, g, b] = LIGHT.window;
    return new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color().setRGB(r, g, b), toneMapped: false });
  }
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color,
    lightMap,
    roughness: surface.roughness,
    metalness: surface.metalness ?? 0,
    // 壁は 1 枚の面なので、外から来る太陽を裏側でも遮る
    shadowSide: THREE.DoubleSide
  });
  const isFloor = name === 'floor';
  material.customProgramCacheKey = () => (isFloor ? 'sistine-floor' : 'sistine');
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uReflect = { value: surface.reflection ?? 1 };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uReflect;\n${isFloor ? FLOOR_PARS : ''}`)
      .replace('#include <lights_fragment_maps>', INDIRECT_CHUNK);
    if (!isFloor) return;
    Object.assign(shader.uniforms, reflection.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform mat4 uReflectionMatrix;\nvarying vec4 vReflectionPosition;'
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvReflectionPosition = uReflectionMatrix * modelMatrix * vec4( transformed, 1.0 );'
      );
    shader.fragmentShader = shader.fragmentShader
      // 石ごとに磨きの残り方が違う
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + ( 0.3 - diffuseColor.g ) * 0.25, 0.16, 0.5 );'
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          float facing = saturate( dot( normal, normalize( vViewPosition ) ) );
          float gloss = 1.0 - roughnessFactor;
          float fresnel = 0.04 + ( max( gloss, 0.04 ) - 0.04 ) * pow( 1.0 - facing, 5.0 );
          outgoingLight += floorReflection( roughnessFactor, length( vViewPosition ) ) * fresnel;
        }
        #include <opaque_fragment>`
      );
  };
  return material;
};
