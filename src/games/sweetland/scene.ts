import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createDebugGui } from './debug';
import { clearSavedParams, defaultParams, loadParams, loadTotal, PARAM_KEYS, saveParams, saveTotal } from './params';
import { createSim, type ShovelPhase, type Sim } from './physics';
import { createMachineView } from './view';

export type ButtonMode = 'scoop' | 'busy' | 'drop';

export type GameSnapshot = {
  ready: boolean;
  phase: ShovelPhase;
  button: ButtonMode;
  // 獲得口の残り秒数（0 なら閉じている）
  openRemain: number;
  sessionCount: number;
  total: number;
  autoDropRemain: number;
  // すくった個数の表示。表示するたびに seq が増える。
  scoop: { count: number; seq: number } | null;
  collectSeq: number;
};

export type GameController = {
  press: () => void;
  destroy: () => void;
};

const SETTLE_SEC = 1.2;
// 処理が追いつかないときは、1 フレームでこれ以上進めずにスローにする
const MAX_FRAME_SEC = 1 / 20;

const buttonMode = (phase: ShovelPhase): ButtonMode => {
  if (phase === 'idle') return 'scoop';
  if (phase === 'hold') return 'drop';
  return 'busy';
};

export const createSweetland = (parent: HTMLElement, onSnapshot: (snapshot: GameSnapshot) => void): GameController => {
  let disposed = false;
  let started = false;
  let frame = 0;
  const cleanups: (() => void)[] = [];
  let pendingPress = 0;
  let pressImpl: () => void = () => {
    pendingPress++;
  };

  const start = async () => {
    await RAPIER.init();
    // 初期化を待っている間に破棄された（StrictMode の二重マウントなど）
    if (disposed) return;
    started = true;

    const debug = new URLSearchParams(window.location.search).has('debug');
    // デバッグで調整した値は、?debug を外しても使う
    const params = loadParams();
    let seed = 1;
    let sim: Sim = createSim(RAPIER, params, seed);
    const settle = () => {
      const h = 1 / (60 * params.substeps);
      for (let t = 0; t < SETTLE_SEC; t += h) sim.step(h);
      sim.drainEvents();
    };
    settle();

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    parent.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';

    const view = createMachineView(params, sim.initialCount());
    const camera = new THREE.PerspectiveCamera(50, 1, 1, 1200);
    // プレイヤー側の斜め上から覗き込む
    camera.position.set(0, 128, 108);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 8, 24);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.minDistance = 35;
    controls.maxDistance = 320;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
    controls.update();

    const resize = () => {
      const width = parent.clientWidth || 1;
      const height = parent.clientHeight || 1;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      // 縦長の画面では横がはみ出しやすいので、少し広角にする
      camera.fov = camera.aspect < 0.75 ? 58 : 46;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);

    let total = loadTotal();
    let scoop: GameSnapshot['scoop'] = null;
    let scoopSeq = 0;
    let collectSeq = 0;
    let lastKey = '';

    const emit = (force = false) => {
      const snapshot: GameSnapshot = {
        ready: true,
        phase: sim.phase(),
        button: buttonMode(sim.phase()),
        openRemain: Math.ceil(sim.openRemain()),
        sessionCount: sim.sessionCount(),
        total,
        autoDropRemain: Math.ceil(sim.autoDropRemain()),
        scoop,
        collectSeq
      };
      // 毎フレーム setState しないよう、表示が変わるときだけ送る
      const key = JSON.stringify(snapshot);
      if (!force && key === lastKey) return;
      lastKey = key;
      onSnapshot(snapshot);
    };

    const handleEvents = () => {
      for (const event of sim.drainEvents()) {
        if (event.type === 'collect') {
          total++;
          collectSeq++;
          saveTotal(total);
        }
        if (event.type === 'scooped') {
          scoopSeq++;
          scoop = { count: event.count, seq: scoopSeq };
        }
      }
    };

    const rebuild = () => {
      sim.dispose();
      seed++;
      sim = createSim(RAPIER, params, seed);
      settle();
      view.rebuild(params, sim.initialCount());
      scoop = null;
      emit(true);
    };

    pressImpl = () => {
      sim.press();
      emit();
    };
    for (; pendingPress > 0; pendingPress--) pressImpl();

    let gui: { refresh: () => void; destroy: () => void } | null = null;
    if (debug) {
      const save = () => saveParams(params);
      createDebugGui(params, {
        onLiveChange: () => {
          save();
          sim.applyLiveParams();
        },
        onRebuildChange: () => {
          save();
          rebuild();
        },
        onReset: rebuild,
        onDefaults: () => {
          const defaults = defaultParams();
          for (const key of PARAM_KEYS) params[key] = defaults[key];
          clearSavedParams();
          gui?.refresh();
          rebuild();
        }
      }).then((created) => {
        if (disposed) {
          created.destroy();
          return;
        }
        gui = created;
      });
      // 動作確認用の読み取りフック（?debug のときだけ）
      Reflect.set(window, '__sweetland', {
        zones: () => sim.zoneCounts(),
        time: () => sim.time(),
        phase: () => sim.phase(),
        collected: () => sim.collected(),
        rescued: () => sim.rescued(),
        initial: () => sim.initialCount(),
        openRemain: () => sim.openRemain(),
        pose: () => sim.pose(),
        press: () => pressImpl(),
        // 描画を待たずにシミュレーションだけ進める
        advance: (sec: number) => {
          const h = 1 / (60 * params.substeps);
          for (let t = 0; t < sec; t += h) sim.step(h);
          handleEvents();
          emit();
        },
        reset: rebuild,
        camera: (position: [number, number, number], target: [number, number, number]) => {
          camera.position.set(...position);
          controls.target.set(...target);
          controls.update();
        }
      });
    }

    let last = performance.now();
    let acc = 0;
    let blink = 0;
    const loop = () => {
      if (disposed) return;
      frame = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const h = 1 / (60 * params.substeps);
      acc = Math.min(acc + dt, MAX_FRAME_SEC);
      while (acc >= h) {
        sim.step(h);
        acc -= h;
      }
      handleEvents();

      view.setPool(sim.poolAngle());
      view.setPusher(sim.pusherOffset());
      view.setShovel(sim.pose());
      blink += dt;
      const remain = sim.openRemain();
      view.setOpen(remain > 0, remain > 0 && remain < 10 && Math.floor(blink * 4) % 2 === 0);
      view.setCandies(sim.candies);
      controls.update();
      renderer.render(view.scene, camera);
      emit();
    };
    loop();

    cleanups.push(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      gui?.destroy();
      if (debug) Reflect.deleteProperty(window, '__sweetland');
      view.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sim.dispose();
    });
  };

  start();

  return {
    press: () => pressImpl(),
    destroy: () => {
      disposed = true;
      if (!started) return;
      for (const cleanup of cleanups) cleanup();
    }
  };
};
