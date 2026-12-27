// 床の映り込み。床を鏡に見立てた視点で堂内を描き、ぼかして床に重ねる。
import * as THREE from 'three';

export type FloorReflection = {
  uniforms: { uReflection: { value: THREE.Texture }; uReflectionMatrix: { value: THREE.Matrix4 } };
  render: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
};

export const createFloorReflection = (hidden: THREE.Object3D): FloorReflection => {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter
  });
  const mirror = new THREE.PerspectiveCamera();
  mirror.matrixAutoUpdate = false;
  const flip = new THREE.Matrix4().makeScale(1, -1, 1);
  // 画面の座標（-1〜1）を画像の座標（0〜1）に直す
  const toTexture = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const matrix = new THREE.Matrix4();
  // カメラ側の上下も反転し、面の裏表が入れ替わらないようにする
  const flipView = new THREE.Matrix4().makeScale(1, -1, 1);

  return {
    uniforms: { uReflection: { value: target.texture }, uReflectionMatrix: { value: matrix } },
    render: (renderer, scene, camera) => {
      camera.updateMatrixWorld();
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      mirror.matrix.copy(flip).multiply(camera.matrixWorld).multiply(flipView);
      mirror.matrix.decompose(mirror.position, mirror.quaternion, mirror.scale);
      mirror.updateMatrixWorld(true);
      matrix.copy(toTexture).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
      const wasVisible = hidden.visible;
      const previous = renderer.getRenderTarget();
      hidden.visible = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, mirror);
      renderer.setRenderTarget(previous);
      hidden.visible = wasVisible;
    },
    resize: (width, height) => target.setSize(Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2))),
    dispose: () => target.dispose()
  };
};
