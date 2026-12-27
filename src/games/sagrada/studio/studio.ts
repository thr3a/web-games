// 堂内を描いて、その中を歩けるようにする。

import {
  ACESFilmicToneMapping,
  Color,
  type Group,
  InstancedMesh,
  type Material,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Texture,
  WebGLRenderer
} from 'three';
import type { Church, ViewName } from '../sagrada';
import type { Lighting } from '../types';
import { createControls } from './controls';
import { createFrameRate } from './frameRate';
import type { Quality } from './quality';
import { collectPrograms, waitForGpu } from './warmUp';

const EXPOSURE: Record<Lighting, number> = { daylight: 1.02, golden: 1.06, evening: 1 };
const EYE_HEIGHT = 1.61;
const STEEPEST = 1.36;
// 壁をすり抜けないように、歩いた距離をこの長さごとに分けて確かめる（m）
const STRIDE = 0.14;
// 歩く 1 コマで進める、いちばん長い時間（秒）
const LONGEST_STEP = 0.1;
// 画像を書き出すとき、時間平均が落ち着くまで重ねる回数
const EXPORT_PASSES = 15;

export type StudioOptions = {
  onLook: (looking: boolean) => void;
};

export type Studio = {
  open: (lighting: Lighting) => Promise<void>;
  setLighting: (lighting: Lighting) => void;
  // onSlow は、重すぎて標準画質に戻したときに 1 度だけ呼ぶ
  setQuality: (high: boolean, onSlow?: () => void) => Promise<void>;
  visit: (view: ViewName) => void;
  exportImage: (width: number, signal: AbortSignal) => Promise<Blob>;
  dispose: () => void;
};

const disposeAll = (root: Object3D) => {
  root.removeFromParent();
  const disposables = new Set<{ dispose: () => void }>();
  root.traverse((object) => {
    if (object instanceof InstancedMesh) disposables.add(object);
    if (!(object instanceof Mesh)) return;
    disposables.add(object.geometry);
    const materials: Material[] = [object.material].flat();
    for (const material of materials) {
      disposables.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture && !value.isRenderTargetTexture) disposables.add(value);
      }
    }
  });
  for (const item of disposables) item.dispose();
};

export const createStudio = (canvas: HTMLCanvasElement, church: Church, { onLook }: StudioOptions): Studio => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  scene.background = new Color('#ecdac5');
  const camera = new PerspectiveCamera(60, 1, 0.045, 300);
  camera.rotation.order = 'YXZ';
  const frameRate = createFrameRate();
  let quality: Quality | undefined;
  let room: Group | undefined;
  let lighting: Lighting | undefined;
  let whenSlow: (() => void) | undefined;
  let pending = 0;
  let lastFrame = 0;
  let dirty = true;
  let busy = false;
  let disposed = false;

  const invalidate = () => {
    dirty = true;
    if (busy || disposed || document.hidden || pending) return;
    pending = requestAnimationFrame(drawFrame);
  };

  const controls = createControls(canvas, {
    isBusy: () => busy,
    turn: (yaw, pitch) => {
      const { rotation } = camera;
      rotation.y += yaw;
      rotation.x = Math.max(-STEEPEST, Math.min(STEEPEST, rotation.x + pitch));
      invalidate();
    },
    onMotion: (change) => {
      if (busy) return;
      if (!controls.motion.isActive()) lastFrame = performance.now();
      change();
      invalidate();
    },
    onLook
  });

  const checkGraphics = () => {
    if (renderer.getContext().isContextLost()) {
      throw Error('Graphics connection lost. Reload and try Standard detail.');
    }
  };

  const draw = () => {
    if (disposed) return;
    if (busy) checkGraphics();
    if (quality) quality.render();
    else renderer.render(scene, camera);
  };

  // 画面の外にある物も含めて 1 度描き、GPU へ送っておく。見回したときに引っかからない
  const warmUp = () => {
    const culled: Object3D[] = [];
    scene.traverse((object) => {
      if (object.frustumCulled) culled.push(object);
    });
    for (const object of culled) object.frustumCulled = false;
    try {
      draw();
    } finally {
      for (const object of culled) object.frustumCulled = true;
    }
  };

  // 端数が出ると three.js がキャンバスより 1px 大きく描いて絵がずれるので、倍率を掛けて切り捨ててから渡す
  const setDrawingSize = (width: number, height: number, ratio: number) => {
    renderer.setSize(Math.floor(width * ratio), Math.floor(height * ratio), false);
    quality?.resize();
  };

  const resize = () => {
    frameRate.reset();
    const { clientWidth: width, clientHeight: height } = canvas;
    if (disposed || busy || !width || !height) return;
    const ratio = quality ? Math.min(2, Math.max(1.35, devicePixelRatio)) : Math.min(devicePixelRatio, 1.65);
    const mostPixels = quality ? 2_900_000 : 2_500_000;
    setDrawingSize(width, height, Math.min(ratio, Math.sqrt(mostPixels / (width * height))));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    invalidate();
  };

  const rebuildRoom = (time: Lighting) => {
    const next = church.build(time, !!quality);
    if (room) disposeAll(room);
    room = next;
    scene.add(room);
    quality?.forget();
  };

  // 光が変わったときだけ、部屋を作り直す
  const relight = (time: Lighting) => {
    frameRate.reset();
    if (lighting === time) return false;
    lighting = time;
    rebuildRoom(time);
    renderer.toneMappingExposure = EXPOSURE[time];
    return true;
  };

  const applyQuality = (next: Quality | undefined) => {
    quality?.dispose();
    quality = next;
    if (lighting) rebuildRoom(lighting);
    resize();
    if (lighting && !busy) warmUp();
  };

  const walk = (right: number, forward: number) => {
    const { position, rotation } = camera;
    const x = right * Math.cos(rotation.y) - forward * Math.sin(rotation.y);
    const z = -right * Math.sin(rotation.y) - forward * Math.cos(rotation.y);
    const strides = Math.ceil(Math.hypot(x, z) / STRIDE);
    // x と z を別々に確かめて、壁に沿って滑れるようにする
    for (let stride = 0; stride < strides; stride++) {
      if (church.walk(position.x + x / strides, position.z)) position.x += x / strides;
      if (church.walk(position.x, position.z + z / strides)) position.z += z / strides;
    }
    position.y = EYE_HEIGHT + church.rise(position.x, position.z);
  };

  const checkFrameRate = (now: number) => {
    if (!whenSlow || !quality || !frameRate.isSlow(now)) return;
    const notify = whenSlow;
    whenSlow = undefined;
    applyQuality(undefined);
    notify();
  };

  const drawFrame = (now: number) => {
    pending = 0;
    if (busy || document.hidden) return;
    const { motion } = controls;
    const moving = motion.isActive();
    if (!dirty && !moving && (quality?.isSettled() ?? true)) {
      frameRate.reset();
      return;
    }
    if (moving) motion.update(Math.max(0, Math.min(LONGEST_STEP, (now - lastFrame) / 1000)), walk);
    lastFrame = now;
    const changed = dirty || moving;
    draw();
    dirty = false;
    // 止まっている間の時間平均は遅くてもよいので、動いているときだけ速さを見る
    if (changed) checkFrameRate(now);
    else frameRate.reset();
    if (!pending && (motion.isActive() || quality)) pending = requestAnimationFrame(drawFrame);
  };

  const visit = (view: ViewName) => {
    controls.release();
    const [x, z, lookX, lookY, lookZ, fov] = church.views[view];
    camera.position.set(x, EYE_HEIGHT + church.rise(x, z), z);
    camera.fov = fov + (camera.aspect < 0.85 ? 13 : 0);
    camera.lookAt(lookX, lookY, lookZ);
    camera.updateProjectionMatrix();
    invalidate();
  };

  const open = async (time: Lighting) => {
    const check = () => {
      if (disposed) throw Error('The church was closed.');
      checkGraphics();
    };
    busy = true;
    try {
      // 後処理のシェーダーは、部屋を組み立てている間にも作っておける
      if (quality) collectPrograms(renderer, scene, quality.render).release();
      relight(time);
      visit('Nave');
      const programs = collectPrograms(renderer, scene, warmUp);
      await programs.compiled(check);
      warmUp();
      programs.release();
      await waitForGpu(renderer, check);
    } finally {
      busy = false;
      resize();
    }
  };

  const setLighting = (time: Lighting) => {
    if (relight(time)) warmUp();
    invalidate();
  };

  const setQuality = async (high: boolean, onSlow?: () => void) => {
    if (disposed || high === !!quality) return;
    if (high) {
      const { createQuality } = await import('./quality');
      if (disposed) return;
      applyQuality(createQuality(renderer, scene, camera));
    } else {
      applyQuality(undefined);
    }
    whenSlow = high ? onSlow : undefined;
  };

  const toPng = () =>
    new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error('Could not encode image.'))), 'image/png');
    });

  // 長い辺を width にして描き直し、PNG にする
  const exportImage = async (width: number, signal: AbortSignal) => {
    if (busy) throw Error('Another render is in progress.');
    busy = true;
    controls.release();
    cancelAnimationFrame(pending);
    pending = 0;
    try {
      const { aspect } = camera;
      setDrawingSize(
        aspect >= 1 ? width : Math.round(width * aspect),
        aspect >= 1 ? Math.round(width / aspect) : width,
        1
      );
      draw();
      if (quality) {
        for (let pass = 0; pass < EXPORT_PASSES; pass++) draw();
      }
      const image = await toPng();
      signal.throwIfAborted();
      checkGraphics();
      return image;
    } finally {
      busy = false;
      resize();
    }
  };

  const onVisibility = () => {
    frameRate.reset();
    invalidate();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const dispose = () => {
    disposed = true;
    controls.dispose();
    cancelAnimationFrame(pending);
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    quality?.dispose();
    disposeAll(scene);
    renderer.dispose();
  };

  return { open, setLighting, setQuality, visit, exportImage, dispose };
};
