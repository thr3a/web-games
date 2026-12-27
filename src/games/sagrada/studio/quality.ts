// High detail のときの後処理。描画 → 陰 → 時間平均 → 光のにじみ → 仕上げ の順に重ねる。

import {
  DepthTexture,
  HalfFloatType,
  type PerspectiveCamera,
  type Scene,
  UnsignedIntType,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createAccumulation } from './accumulation';
import { createAmbientOcclusion } from './ambientOcclusion';

const BLOOM = { strength: 0.155, radius: 0.41, threshold: 1.04 };

export type Quality = {
  isSettled: () => boolean;
  forget: () => void;
  render: () => void;
  resize: () => void;
  dispose: () => void;
};

// 奥行きも後のパスで使えるように、専用の描画先へ描く
const createScenePass = (drawn: WebGLRenderTarget, scene: Scene, camera: PerspectiveCamera) => {
  const pass = new Pass();
  pass.needsSwap = false;
  pass.setSize = (width, height) => drawn.setSize(width, height);
  pass.render = (renderer) => {
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.setRenderTarget(drawn);
    renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil);
    renderer.render(scene, camera);
    renderer.autoClear = autoClear;
  };
  pass.dispose = () => drawn.dispose();
  return pass;
};

// トーンマッピングの前後に、周辺減光・彩度・ごく弱いノイズを足す
const createFinishPass = () => {
  const pass = new OutputPass();
  pass.material.fragmentShader = pass.material.fragmentShader
    .replace(
      '// tone mapping',
      `
      vec2 lens = vUv-0.5;
      gl_FragColor.rgb *= 1.02-0.51*dot(lens,lens);
      `
    )
    .replace(
      '// color space',
      `
      float y=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
      gl_FragColor.rgb = mix(vec3(y), gl_FragColor.rgb,.923) + .0022;
      float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb += noise*min(.019,.005+y*.041);
      `
    );
  return pass;
};

export const createQuality = (renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): Quality => {
  if (!renderer.extensions.has('EXT_color_buffer_float')) {
    throw Error('This device does not support high-detail lighting.');
  }
  const size = renderer.getDrawingBufferSize(new Vector2());
  const depthTexture = new DepthTexture(size.x, size.y, UnsignedIntType);
  const drawn = new WebGLRenderTarget(size.x, size.y, {
    type: HalfFloatType,
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture
  });
  const composer = new EffectComposer(
    renderer,
    new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, depthBuffer: false })
  );
  composer.setPixelRatio(1);
  const accumulation = createAccumulation(camera, depthTexture, size.x, size.y);
  // 以前の three.js は光のにじみを足すときに強さを 2 回掛けていたので、同じ明るさになるように 2 乗しておく
  const bloom = new UnrealBloomPass(size, BLOOM.strength ** 2, BLOOM.radius, BLOOM.threshold);
  const passes = [
    createScenePass(drawn, scene, camera),
    createAmbientOcclusion(drawn, scene, camera),
    accumulation,
    bloom,
    createFinishPass()
  ];
  for (const pass of passes) composer.addPass(pass);

  return {
    isSettled: accumulation.isSettled,
    forget: accumulation.forget,
    render: () => accumulation.frame(() => composer.render(0)),
    resize: () => {
      renderer.getDrawingBufferSize(size);
      composer.setSize(size.x, size.y);
    },
    dispose: () => {
      for (const pass of passes) pass.dispose();
      composer.dispose();
    }
  };
};
