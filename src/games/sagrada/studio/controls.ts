// マウスとキーボードの操作。ドラッグで見回し、クリックするとマウスを動かすだけで見回せる（Esc で解除）。

import { createMotion, type Motion, WALK_KEYS } from './motion';

const DRAG_TURN = 0.004;
const FREE_TURN = 0.0024;
// これより短い動きはクリックとみなす（px）
const CLICK_SLOP = 4;
const WHEEL_STEP = -0.005;
const TYPING = 'input,select,textarea,dialog,[contenteditable]';

export type ControlsOptions = {
  // 準備中や画像の書き出し中は true。操作を受け付けない
  isBusy: () => boolean;
  turn: (yaw: number, pitch: number) => void;
  // 歩く入力が変わるとき、変える処理を渡して呼ぶ
  onMotion: (change: () => void) => void;
  // マウスを動かすだけで見回せる状態に入ったら true、出たら false
  onLook: (looking: boolean) => void;
};

export type Controls = { motion: Motion; release: () => void; dispose: () => void };

export const createControls = (canvas: HTMLCanvasElement, options: ControlsOptions): Controls => {
  const motion = createMotion();
  const abort = new AbortController();
  const { signal } = abort;
  let drag: { pointerId: number; x: number; y: number } | undefined;
  let dragged = false;
  let touched = false;
  let looking = false;
  // ポインターロックを頼んでから、始まるまで
  let waitingForLock = false;
  let locked = false;

  const enter = (isLocked: boolean) => {
    waitingForLock = false;
    locked = isLocked;
    looking = true;
    options.onLook(true);
  };

  const release = () => {
    waitingForLock = false;
    locked = false;
    motion.reset();
    drag = undefined;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    if (!looking) return;
    looking = false;
    if (!signal.aborted) options.onLook(false);
  };

  // ポインターロックを使えないときも、カーソルが canvas の上にある間は同じように見回せる
  const enterWithoutLock = () => {
    if (waitingForLock && !signal.aborted) enter(false);
  };

  const startLooking = async () => {
    if (looking || waitingForLock || options.isBusy()) return;
    drag = undefined;
    waitingForLock = true;
    try {
      await canvas.requestPointerLock();
    } catch {
      enterWithoutLock();
    }
  };

  const endDrag = (event: PointerEvent) => {
    if (drag?.pointerId === event.pointerId) drag = undefined;
  };

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (looking || drag || event.button !== 0) return;
      touched = event.pointerType !== 'mouse';
      if (touched) event.preventDefault();
      else canvas.focus({ preventScroll: true });
      dragged = false;
      canvas.setPointerCapture(event.pointerId);
      drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    },
    { signal }
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (drag?.pointerId !== event.pointerId) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      if (!dragged && Math.hypot(x, y) < CLICK_SLOP) return;
      dragged = true;
      options.turn(x * DRAG_TURN, y * DRAG_TURN);
      drag.x = event.clientX;
      drag.y = event.clientY;
    },
    { signal }
  );
  canvas.addEventListener('pointerup', endDrag, { signal });
  canvas.addEventListener('pointercancel', endDrag, { signal });
  canvas.addEventListener('lostpointercapture', endDrag, { signal });
  canvas.addEventListener(
    'click',
    () => {
      if (!touched && !dragged) startLooking();
    },
    { signal }
  );
  canvas.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      startLooking();
    },
    { signal }
  );
  canvas.addEventListener(
    'mouseleave',
    () => {
      if (looking && document.pointerLockElement !== canvas) release();
    },
    { signal }
  );
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (options.isBusy()) return;
      event.preventDefault();
      options.onMotion(() => motion.scroll(event.deltaY * WHEEL_STEP));
    },
    { passive: false, signal }
  );

  document.addEventListener(
    'pointerlockchange',
    () => {
      if (document.pointerLockElement !== canvas) {
        if (locked) release();
        return;
      }
      if (!waitingForLock) {
        release();
        return;
      }
      enter(true);
    },
    { signal }
  );
  document.addEventListener('pointerlockerror', enterWithoutLock, { signal });
  document.addEventListener(
    'mousemove',
    (event) => {
      if (!looking || options.isBusy()) return;
      if (document.pointerLockElement !== canvas && event.target !== canvas) return;
      options.turn(-event.movementX * FREE_TURN, -event.movementY * FREE_TURN);
    },
    { signal }
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) release();
    },
    { signal }
  );

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return;
      if (!(looking || waitingForLock || document.pointerLockElement === canvas)) return;
      event.stopPropagation();
      release();
    },
    { signal, capture: true }
  );
  window.addEventListener(
    'keydown',
    (event) => {
      if (options.isBusy() || event.metaKey || event.altKey || event.ctrlKey) return;
      if (event.target instanceof Element && event.target.closest(TYPING)) return;
      const key = event.key.toLowerCase();
      if (key === 'shift') motion.setFast(true);
      if (!WALK_KEYS.includes(key)) return;
      event.preventDefault();
      motion.setFast(event.shiftKey);
      options.onMotion(() => motion.pressKey(key, true));
    },
    { signal }
  );
  window.addEventListener(
    'keyup',
    (event) => {
      if (event.key === 'Shift') {
        motion.setFast(event.shiftKey);
        return;
      }
      options.onMotion(() => motion.pressKey(event.key.toLowerCase(), false));
    },
    { signal }
  );
  window.addEventListener('blur', release, { signal });

  return {
    motion,
    release,
    dispose: () => {
      abort.abort();
      release();
    }
  };
};
