// 時間平均。毎フレーム画素の中で少しずつ違う場所を描き、前のフレームと混ぜて、縁のギザギザとちらつきを消す。

import {
  DataTexture,
  type DepthTexture,
  HalfFloatType,
  Matrix4,
  NoBlending,
  type PerspectiveCamera,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderTarget
} from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

// 止まってから何フレーム重ねたら終わりにするか
const ENOUGH = 32;
// 動いている間に、新しいフレームを混ぜる割合
const MOVING_SHARE = 0.1;
// 1 フレームでこれ以上動いたら（m・ラジアン）、視点を移したとみなして重ね直す
const JUMP = 1;
const TURN = Math.cos(0.35);
const JITTER_CYCLE = 64;

// 0 を中心に、-0.5〜0.5 を偏りなく埋めていく数列（Halton 列）
const spread = (index: number, base: number) => {
  let fraction = 1;
  let result = 0;
  for (let rest = index; rest; rest = Math.floor(rest / base)) {
    fraction /= base;
    result += fraction * (rest % base);
  }
  return result - 0.5;
};

const DIM = `
vec3 dim(vec3 c) { c = clamp(c, 0., 1e4); return sqrt(c / (1. + c)); }
vec3 undim(vec3 c) { c = min(c * c, .9995); return c / (1. - c); }`;

const VERTEX = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;

const MIX_FRAGMENT = `${DIM}
varying vec2 vUv;
uniform sampler2D now, past, depth;
uniform mat4 here, before;
uniform vec2 texel;
uniform float share;
uniform bool still;

// A sharp enlargement of the frame before: plain filtering would blur it a little more every frame.
vec3 sharp(vec2 uv) {
  vec2 p = uv / texel, c = floor(p - .5) + .5, f = p - c;
  vec2 a = f * (-.5 + f * (1. - .5 * f)), b = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 d = f * (.5 + f * (2. - 1.5 * f)), e = f * f * (-.5 + .5 * f), m = b + d;
  vec2 u0 = (c - 1.) * texel, u1 = (c + d / m) * texel, u2 = (c + 2.) * texel;
  vec4 s = vec4(texture2D(past, u1).rgb, 1.) * m.x * m.y;
  s += vec4(texture2D(past, vec2(u1.x, u0.y)).rgb, 1.) * m.x * a.y;
  s += vec4(texture2D(past, vec2(u0.x, u1.y)).rgb, 1.) * a.x * m.y;
  s += vec4(texture2D(past, vec2(u2.x, u1.y)).rgb, 1.) * e.x * m.y;
  s += vec4(texture2D(past, vec2(u1.x, u2.y)).rgb, 1.) * m.x * e.y;
  return max(s.rgb / s.a, 0.);
}

void main() {
  vec3 fresh = dim(texture2D(now, vUv).rgb);
  if (share >= 1.) { gl_FragColor = vec4(fresh, 1.); return; }
  if (still) {
    gl_FragColor = vec4(mix(texture2D(past, vUv).rgb, fresh, share), 1.);
    return;
  }
  // The nearest surface around the pixel, so that edges move with what is in front.
  vec3 at = vec3(vUv, 1.);
  vec3 sum = vec3(0.), squares = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 uv = vUv + vec2(x, y) * texel;
    float d = texture2D(depth, uv).r;
    if (d < at.z) at = vec3(uv, d);
    vec3 c = dim(texture2D(now, uv).rgb);
    sum += c; squares += c * c;
  }
  vec4 p = vec4(at * 2. - 1., 1.);
  vec4 a = here * p, b = before * p;
  vec2 uv = vUv - (a.xy / a.w - b.xy / b.w) * .5;
  if (b.w <= 0. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) {
    gl_FragColor = vec4(fresh, 1.);
    return;
  }
  // Keep the older color only within what is around the pixel now. That drops anything
  // that has since come out from behind a pier, and old reflections.
  vec3 mean = sum / 9., spread = sqrt(max(squares / 9. - mean * mean, 0.)) * 1.25 + 1e-4;
  vec3 old = sharp(uv) - mean;
  vec3 over = abs(old) / spread;
  old = mean + old / max(1., max(over.r, max(over.g, over.b)));
  gl_FragColor = vec4(mix(old, fresh, share), 1.);
}`;

const COPY_FRAGMENT = `${DIM}
varying vec2 vUv;
uniform sampler2D map;
void main() { gl_FragColor = vec4(undim(texture2D(map, vUv).rgb), 1.); }`;

const FLAT = { vertexShader: VERTEX, depthTest: false, depthWrite: false, blending: NoBlending };

export type Accumulation = Pass & {
  // 十分に重ねて、これ以上描いても変わらない
  isSettled: () => boolean;
  // 次のフレームから重ね直す
  forget: () => void;
  // カメラを画素の中で少しずらした状態で draw を呼ぶ
  frame: (draw: () => void) => void;
};

export const createAccumulation = (
  camera: PerspectiveCamera,
  depth: DepthTexture,
  width: number,
  height: number
): Accumulation => {
  let past = new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false });
  let next = past.clone();
  // フレーム数と、そのうち止まってから描いた数
  let count = 0;
  let rested = 0;
  const view = new Matrix4();
  const projection = new Matrix4();
  const eye = new Vector3();
  const facing = new Vector3();

  const blank: Texture = new DataTexture();
  const uniforms = {
    now: { value: blank },
    past: { value: blank },
    depth: { value: depth },
    // 画面上の位置を、今のフレームと前のフレームの画面へ移す行列
    here: { value: new Matrix4() },
    before: { value: new Matrix4() },
    texel: { value: new Vector2(1 / width, 1 / height) },
    share: { value: 1 },
    still: { value: false }
  };
  const copied = { map: { value: blank } };
  const mixMaterial = new ShaderMaterial({ ...FLAT, uniforms, fragmentShader: MIX_FRAGMENT });
  const copyMaterial = new ShaderMaterial({ ...FLAT, uniforms: copied, fragmentShader: COPY_FRAGMENT });
  const mix = new FullScreenQuad(mixMaterial);
  const copy = new FullScreenQuad(copyMaterial);

  const forget = () => {
    count = rested = 0;
  };

  const shareOfNew = (still: boolean) => {
    if (!count) return 1;
    if (!still) return Math.max(MOVING_SHARE, 1 / (count + 1));
    return 1 / (Math.min(count - rested + 1, 2) + rested);
  };

  const frame = (draw: () => void) => {
    camera.updateMatrixWorld();
    const position = new Vector3().setFromMatrixPosition(camera.matrixWorld);
    const direction = camera.getWorldDirection(new Vector3());
    if (position.distanceTo(eye) > JUMP || direction.dot(facing) < TURN) forget();
    const still = count > 0 && view.equals(camera.matrixWorldInverse) && projection.equals(camera.projectionMatrix);
    rested = still ? rested + 1 : 0;
    uniforms.share.value = shareOfNew(still);
    uniforms.still.value = still;

    const steady = camera.projectionMatrix.clone();
    const { x, y } = uniforms.texel.value;
    const step = count % JITTER_CYCLE;
    if (step) {
      camera.projectionMatrix.elements[8] += 2 * x * spread(step, 2);
      camera.projectionMatrix.elements[9] += 2 * y * spread(step, 3);
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const unproject = camera.projectionMatrixInverse;
    uniforms.here.value.multiplyMatrices(steady, unproject);
    uniforms.before.value.multiplyMatrices(projection, view).multiply(camera.matrixWorld).multiply(unproject);
    try {
      draw();
    } finally {
      camera.projectionMatrix.copy(steady);
      camera.projectionMatrixInverse.copy(steady).invert();
    }
    view.copy(camera.matrixWorldInverse);
    projection.copy(steady);
    eye.copy(position);
    facing.copy(direction);
    count++;
  };

  const pass = new Pass();

  pass.render = (renderer, writeBuffer, readBuffer) => {
    uniforms.now.value = readBuffer.texture;
    uniforms.past.value = past.texture;
    renderer.setRenderTarget(next);
    mix.render(renderer);
    [past, next] = [next, past];
    copied.map.value = past.texture;
    renderer.setRenderTarget(pass.renderToScreen ? null : writeBuffer);
    copy.render(renderer);
  };

  pass.setSize = (newWidth, newHeight) => {
    past.setSize(newWidth, newHeight);
    next.setSize(newWidth, newHeight);
    uniforms.texel.value.set(1 / newWidth, 1 / newHeight);
    forget();
  };

  pass.dispose = () => {
    for (const item of [past, next, mixMaterial, copyMaterial, mix, copy]) item.dispose();
  };

  return Object.assign(pass, { isSettled: () => rested >= ENOUGH, forget, frame });
};
