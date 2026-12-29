import {
  type Box3,
  CubeCamera,
  Frustum,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  PerspectiveCamera,
  type Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLCubeRenderTarget,
  type WebGLRenderer,
  WebGLRenderTarget
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { FloorMirror, Surroundings } from './surfaces';

/** 映り込みはぼかして使うので、画面よりずっと粗く描く */
const MIRROR_SCALE = 0.36;

const createBlurMaterial = () =>
  new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { source: { value: null }, reach: { value: new Vector2() } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D source;
      uniform vec2 reach;
      varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.0);
        float total = 0.0;
        for (int i = -7; i <= 7; i++) {
          float t = float(i) / 7.0;
          float weight = exp(-t * t * 3.0);
          // 縦に伸ばしながら、左右にも少しだけ散らす
          vec2 shift = vec2((mod(float(i + 7), 3.0) - 1.0) * reach.x, t * reach.y);
          sum += texture2D(source, vUv + shift).rgb * weight;
          total += weight;
        }
        gl_FragColor = vec4(sum / total, 1.0);
      }
    `
  });

/** 高さ0の磨いた床に映る景色を、毎フレーム描く。area は磨いた床の範囲 */
export const createFloorReflection = (area: Box3) => {
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  const scene = target();
  scene.depthBuffer = true;
  const sharp = target();
  const wide = target();
  const blur = createBlurMaterial();
  const quad = new FullScreenQuad(blur);
  const eye = new PerspectiveCamera();
  const mirror: FloorMirror = {
    sharp: { value: sharp.texture },
    wide: { value: wide.texture },
    matrix: { value: new Matrix4() }
  };

  const size = new Vector2();
  const frustum = new Frustum();
  const combined = new Matrix4();
  const forward = new Vector3();
  const up = new Vector3();
  const plane = new Vector4();
  const corner = new Vector4();

  /** 床より下の物が映らないよう、手前の切り取り面を床に合わせる */
  const clipToFloor = () => {
    const view = eye.matrixWorldInverse.elements;
    // 床の面（上向き・高さ0）を、反転したカメラから見た式に直す
    plane.set(view[4], view[5], view[6], 0);
    plane.w = -(plane.x * view[12] + plane.y * view[13] + plane.z * view[14]);
    const projection = eye.projectionMatrix.elements;
    corner.set(
      (Math.sign(plane.x) + projection[8]) / projection[0],
      (Math.sign(plane.y) + projection[9]) / projection[5],
      -1,
      (1 + projection[10]) / projection[14]
    );
    plane.multiplyScalar(2 / plane.dot(corner));
    projection[2] = plane.x;
    projection[6] = plane.y;
    projection[10] = plane.z + 1;
    projection[14] = plane.w;
  };

  const smear = (renderer: WebGLRenderer, from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number) => {
    blur.uniforms.source.value = from.texture;
    blur.uniforms.reach.value.set(x, y);
    renderer.setRenderTarget(to);
    quad.render(renderer);
  };

  return {
    mirror,
    /** 床が見えていなければ何もしない。draw は、反転したカメラで景色を描く処理 */
    render: (renderer: WebGLRenderer, camera: PerspectiveCamera, draw: (eye: PerspectiveCamera) => void) => {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(combined.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (camera.position.y <= 0 || !frustum.intersectsBox(area)) return;

      renderer.getDrawingBufferSize(size).multiplyScalar(MIRROR_SCALE).ceil();
      if (scene.width !== size.x || scene.height !== size.y) {
        for (const item of [scene, sharp, wide]) item.setSize(size.x, size.y);
      }
      camera.getWorldDirection(forward);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      eye.position.set(camera.position.x, -camera.position.y, camera.position.z);
      eye.up.set(-up.x, up.y, -up.z);
      eye.lookAt(eye.position.x + forward.x, eye.position.y - forward.y, eye.position.z + forward.z);
      eye.updateMatrixWorld();
      eye.projectionMatrix.copy(camera.projectionMatrix);
      mirror.matrix.value
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(eye.projectionMatrix)
        .multiply(eye.matrixWorldInverse);
      clipToFloor();

      const kept = renderer.getRenderTarget();
      renderer.setRenderTarget(scene);
      renderer.clear();
      draw(eye);
      smear(renderer, scene, sharp, 0.0006, 0.03);
      smear(renderer, sharp, wide, 0.003, 0.13);
      renderer.setRenderTarget(kept);
    },
    dispose: () => {
      for (const item of [scene, sharp, wide]) item.dispose();
      blur.dispose();
      quad.dispose();
    }
  };
};

/** ガラスと金属に映す景色を、最初に一度だけ撮る */
export const createProbe = (around: Surroundings, at: Vector3, box: Box3, size: number) => {
  const target = new WebGLCubeRenderTarget(size, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter
  });
  around.probe.value.copy(at);
  around.boxMin.value.copy(box.min);
  around.boxMax.value.copy(box.max);
  return {
    capture: (renderer: WebGLRenderer, scene: Scene) => {
      const camera = new CubeCamera(0.1, 400, target);
      camera.position.copy(at);
      around.env.value = null;
      camera.update(renderer, scene);
      around.env.value = target.texture;
    },
    dispose: () => {
      around.env.value = null;
      target.dispose();
    }
  };
};
