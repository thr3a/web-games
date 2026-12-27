// 部屋の隅や彫りの奥を暗くする（GTAO: Ground Truth Ambient Occlusion）。
// three.js の GTAOPass をもとに、この堂内で使う機能だけにしてある。GTAOPass は r188 には入っていない。
//   1. 半分の解像度で法線と奥行きを描く
//   2. 各画素から 3 方向に光をさえぎる物を探し、暗さを求める
//   3. ざらつきをならす
//   4. 元の絵に掛け合わせる

import {
  AddEquation,
  Color,
  CustomBlending,
  DataTexture,
  DepthStencilFormat,
  DepthTexture,
  DstAlphaFactor,
  DstColorFactor,
  HalfFloatType,
  Matrix4,
  Mesh,
  MeshNormalMaterial,
  NearestFilter,
  NoBlending,
  type PerspectiveCamera,
  RepeatWrapping,
  type Scene,
  ShaderMaterial,
  Sprite,
  UnsignedInt248Type,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
  ZeroFactor
} from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

// 光をさえぎる物を探す範囲と、暗さの出し方
const SEARCH = { radius: 0.54, distanceExponent: 1.6, distanceFallOff: 0.85, scale: 1.25, samples: 16 };
// これより奥にある物は、手前の物と無関係とみなす（m）
const THICKNESS = 0.48;
const STRENGTH = 0.87;
const DENOISE = { radius: 5, samples: 12, rings: 3, radiusExponent: 2, lumaPhi: 10, depthPhi: 2, normalPhi: 3 };

const PLAIN_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

const VIEW_SPACE = `
uniform highp sampler2D tNormal;
uniform highp sampler2D tDepth;
uniform mat4 cameraProjectionMatrixInverse;

vec3 getViewPosition(const in vec2 screenPosition, const in float depth) {
  vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2. - 1., 1.);
  vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
  return viewSpacePosition.xyz / viewSpacePosition.w;
}
float getDepth(const vec2 uv) {
  return textureLod(tDepth, uv, 0.).x;
}
vec3 getViewNormal(const vec2 uv) {
  return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
}`;

const SEARCH_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D tNoise;
uniform vec2 resolution;
uniform mat4 cameraProjectionMatrix;
uniform float radius;
uniform float distanceExponent;
uniform float thickness;
uniform float distanceFallOff;
uniform float scale;

#include <common>
#include <packing>
${VIEW_SPACE}

vec3 getSceneUvAndDepth(vec3 sampleViewPos) {
  vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
  vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * .5 + .5;
  return vec3(sampleUv, getDepth(sampleUv));
}

void main() {
  float depth = getDepth(vUv);
  if (depth >= 1.) {
    discard;
    return;
  }
  vec3 viewPos = getViewPosition(vUv, depth);
  vec3 viewNormal = getViewNormal(vUv);

  vec2 noiseUv = vUv * resolution / vec2(textureSize(tNoise, 0));
  vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.);
  vec3 randomVec = noiseTexel.xyz * 2. - 1.;
  vec3 tangent = normalize(vec3(randomVec.xy, 0.));
  vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);
  mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));

  const int DIRECTIONS = 3;
  const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;
  float ao = 0.;
  for (int i = 0; i < DIRECTIONS; ++i) {
    float angle = float(i) / float(DIRECTIONS) * PI;
    vec4 sampleDir = vec4(cos(angle), sin(angle), 0., .5 + .5 * noiseTexel.w);
    sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);

    vec3 viewDir = normalize(-viewPos.xyz);
    vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));
    vec3 sliceTangent = cross(sliceBitangent, viewDir);
    vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));

    vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);
    vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));

    for (int j = 0; j < STEPS; ++j) {
      vec3 sampleViewOffset = sampleDir.xyz * radius * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);

      vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);
      vec3 viewDelta = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z) - viewPos;
      if (abs(viewDelta.z) < thickness) {
        float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
        cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));
      }

      sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);
      viewDelta = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z) - viewPos;
      if (abs(viewDelta.z) < thickness) {
        float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
        cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));
      }
    }

    vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);
    float nx = dot(normalInSlice, sliceTangent);
    float ny = dot(normalInSlice, viewDir);
    float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);
    float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);
    ao += nx * nxb + ny * nyb;
  }

  ao = pow(clamp(ao / float(DIRECTIONS), 0., 1.), scale);
  gl_FragColor = vec4(vec3(ao), 1.);
}`;

const DENOISE_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform sampler2D tNoise;
uniform vec2 resolution;
uniform float lumaPhi;
uniform float depthPhi;
uniform float normalPhi;
uniform float radius;

#include <common>
#include <packing>
${VIEW_SPACE}

float getLuminance(const in vec3 a) {
  return dot(vec3(.2125, .7154, .0721), a);
}

const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;

void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {
  vec3 neighborColor = textureLod(tDiffuse, sampleUv, 0.).rgb;
  float sampleDepth = getDepth(sampleUv);
  vec3 sampleNormal = getViewNormal(sampleUv);
  vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);

  float normalSimilarity = pow(max(dot(viewNormal, sampleNormal), 0.), normalPhi);
  float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));
  float lumaSimilarity = max(1. - lumaDiff / lumaPhi, 0.);
  float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));
  float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);
  float w = lumaSimilarity * depthSimilarity * normalSimilarity;

  denoised += w * neighborColor;
  totalWeight += w;
}

void main() {
  float depth = getDepth(vUv);
  vec3 viewNormal = getViewNormal(vUv);
  if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {
    discard;
    return;
  }
  vec3 center = textureLod(tDiffuse, vUv, 0.).rgb;
  vec3 viewPos = getViewPosition(vUv, depth);

  vec2 noiseUv = vUv * resolution / vec2(textureSize(tNoise, 0));
  float turn = textureLod(tNoise, noiseUv, 0.).x * 2. * PI;
  vec2 noiseVec = vec2(sin(turn), cos(turn));
  mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);

  float totalWeight = 1.;
  vec3 denoised = center;
  for (int i = 0; i < SAMPLES; i++) {
    vec3 sampleDir = poissonDisk[i];
    vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);
    denoiseSample(center, viewNormal, viewPos, vUv + offset, denoised, totalWeight);
  }
  gl_FragColor = vec4(denoised / totalWeight, 1.);
}`;

const COPY_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D tDiffuse;
void main() { gl_FragColor = texture2D(tDiffuse, vUv); }`;

const BLEND_FRAGMENT = `
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform float intensity;
void main() {
  vec4 texel = texture2D(tDiffuse, vUv);
  gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);
}`;

// 縦・横・斜めの和がそろう魔方陣。向きを偏りなく散らすのに使う
const magicSquare = (size: number) => {
  const total = size * size;
  const square: number[] = Array(total).fill(0);
  let row = Math.floor(size / 2);
  let column = size - 1;
  for (let value = 1; value <= total; ) {
    if (row === -1 && column === size) {
      column = size - 2;
      row = 0;
    } else {
      if (column === size) column = 0;
      if (row < 0) row = size - 1;
    }
    if (square[row * size + column] !== 0) {
      column -= 2;
      row++;
      continue;
    }
    square[row * size + column] = value++;
    column++;
    row--;
  }
  return square;
};

const repeating = (texture: DataTexture) => {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
};

const directionNoise = (size = 5) => {
  const square = magicSquare(size);
  const data = new Uint8Array(square.length * 4);
  square.forEach((value, index) => {
    const angle = (2 * Math.PI * value) / square.length;
    data.set([(Math.cos(angle) * 0.5 + 0.5) * 255, (Math.sin(angle) * 0.5 + 0.5) * 255, 127, 255], index * 4);
  });
  return repeating(new DataTexture(data, size, size));
};

const denoiseNoise = (size = 64) => {
  const simplex = new SimplexNoise();
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => (simplex.noise(x, y) * 0.5 + 0.5) * 255;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      data.set(
        [
          sample(row, column),
          sample(row + size, column),
          sample(row, column + size),
          sample(row + size, column + size)
        ],
        (row * size + column) * 4
      );
    }
  }
  return repeating(new DataTexture(data, size, size));
};

// 渦を巻くように並べた、ならすときに見る点
const spiralSamples = (samples: number, rings: number, radiusExponent: number) => {
  const points = Array.from({ length: samples }, (_, index) => {
    const angle = (2 * Math.PI * rings * index) / samples;
    const radius = (index / (samples - 1)) ** radiusExponent;
    return `vec3(${Math.cos(angle)}, ${Math.sin(angle)}, ${radius})`;
  });
  return `vec3[SAMPLES](${points.join(',')})`;
};

/** drawn に描かれた絵に陰を付けて、次のパスへ渡す。 */
export const createAmbientOcclusion = (drawn: WebGLRenderTarget, scene: Scene, camera: PerspectiveCamera): Pass => {
  const size = (length: number) => Math.ceil(length / 2);
  const width = size(drawn.width);
  const height = size(drawn.height);
  const depthTexture = new DepthTexture(width, height, UnsignedInt248Type);
  depthTexture.format = DepthStencilFormat;
  const surface = new WebGLRenderTarget(width, height, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    type: HalfFloatType,
    depthTexture
  });
  const occlusion = new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false });
  const smoothed = occlusion.clone();
  const searchNoise = directionNoise();
  const smoothNoise = denoiseNoise();
  const resolution = new Vector2(width, height);
  const projection = new Matrix4();
  const projectionInverse = new Matrix4();
  const shared = {
    tNormal: { value: surface.texture },
    tDepth: { value: depthTexture },
    resolution: { value: resolution },
    cameraProjectionMatrixInverse: { value: projectionInverse }
  };

  const normalMaterial = new MeshNormalMaterial({ blending: NoBlending });
  const searchMaterial = new ShaderMaterial({
    defines: { SAMPLES: SEARCH.samples },
    uniforms: {
      ...shared,
      tNoise: { value: searchNoise },
      cameraProjectionMatrix: { value: projection },
      radius: { value: SEARCH.radius },
      distanceExponent: { value: SEARCH.distanceExponent },
      distanceFallOff: { value: SEARCH.distanceFallOff },
      scale: { value: SEARCH.scale },
      thickness: { value: THICKNESS }
    },
    vertexShader: PLAIN_VERTEX,
    fragmentShader: SEARCH_FRAGMENT,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false
  });
  const denoiseMaterial = new ShaderMaterial({
    defines: {
      SAMPLES: DENOISE.samples,
      SAMPLE_VECTORS: spiralSamples(DENOISE.samples, DENOISE.rings, DENOISE.radiusExponent)
    },
    uniforms: {
      ...shared,
      tDiffuse: { value: occlusion.texture },
      tNoise: { value: smoothNoise },
      radius: { value: DENOISE.radius },
      lumaPhi: { value: DENOISE.lumaPhi },
      depthPhi: { value: DENOISE.depthPhi },
      normalPhi: { value: DENOISE.normalPhi }
    },
    vertexShader: PLAIN_VERTEX,
    fragmentShader: DENOISE_FRAGMENT,
    depthTest: false,
    depthWrite: false
  });
  const copyMaterial = new ShaderMaterial({
    uniforms: { tDiffuse: { value: drawn.texture } },
    vertexShader: PLAIN_VERTEX,
    fragmentShader: COPY_FRAGMENT,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false
  });
  const blendMaterial = new ShaderMaterial({
    uniforms: { tDiffuse: { value: smoothed.texture }, intensity: { value: STRENGTH } },
    vertexShader: PLAIN_VERTEX,
    fragmentShader: BLEND_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // 元の色に掛け算する
    blending: CustomBlending,
    blendSrc: DstColorFactor,
    blendDst: ZeroFactor,
    blendEquation: AddEquation,
    blendSrcAlpha: DstAlphaFactor,
    blendDstAlpha: ZeroFactor,
    blendEquationAlpha: AddEquation
  });
  const quad = new FullScreenQuad(copyMaterial);
  const clearColor = new Color();

  // clear を渡すと、その色で消してから描く。終わったら renderer の設定を元に戻す
  const drawTo = (renderer: WebGLRenderer, target: WebGLRenderTarget | null, draw: () => void, clear?: number) => {
    renderer.getClearColor(clearColor);
    const clearAlpha = renderer.getClearAlpha();
    const { autoClear } = renderer;
    renderer.setRenderTarget(target);
    renderer.autoClear = false;
    if (clear !== undefined) {
      renderer.setClearColor(clear, 1);
      renderer.clear();
    }
    draw();
    renderer.autoClear = autoClear;
    renderer.setClearColor(clearColor, clearAlpha);
  };

  const fill = (
    renderer: WebGLRenderer,
    material: ShaderMaterial,
    target: WebGLRenderTarget | null,
    clear?: number
  ) => {
    quad.material = material;
    drawTo(renderer, target, () => quad.render(renderer), clear);
  };

  // 透ける物は陰を落とさないので、法線を描く間だけ隠す
  const withoutTransparent = (draw: () => void) => {
    const hidden: (Sprite | Mesh)[] = [];
    scene.traverseVisible((object) => {
      if (object instanceof Sprite) {
        hidden.push(object);
        return;
      }
      if (!(object instanceof Mesh)) return;
      const { material } = object;
      if (Array.isArray(material) || !(material.transparent || material.alphaTest > 0)) return;
      hidden.push(object);
    });
    for (const object of hidden) object.visible = false;
    try {
      draw();
    } finally {
      for (const object of hidden) object.visible = true;
    }
  };

  const drawSurface = (renderer: WebGLRenderer) => {
    withoutTransparent(() => {
      scene.overrideMaterial = normalMaterial;
      drawTo(renderer, surface, () => renderer.render(scene, camera), 0x7777ff);
      scene.overrideMaterial = null;
    });
  };

  const pass = new Pass();

  pass.setSize = (fullWidth, fullHeight) => {
    resolution.set(size(fullWidth), size(fullHeight));
    for (const target of [surface, occlusion, smoothed]) target.setSize(resolution.x, resolution.y);
  };

  pass.render = (renderer, writeBuffer) => {
    const output = pass.renderToScreen ? null : writeBuffer;
    drawSurface(renderer);
    projection.copy(camera.projectionMatrix);
    projectionInverse.copy(camera.projectionMatrixInverse);
    fill(renderer, searchMaterial, occlusion, 0xffffff);
    fill(renderer, denoiseMaterial, smoothed, 0xffffff);
    fill(renderer, copyMaterial, output);
    fill(renderer, blendMaterial, output);
  };

  pass.dispose = () => {
    const materials = [normalMaterial, searchMaterial, denoiseMaterial, copyMaterial, blendMaterial];
    for (const item of [searchNoise, smoothNoise, surface, occlusion, smoothed, ...materials, quad]) item.dispose();
  };

  return pass;
};
