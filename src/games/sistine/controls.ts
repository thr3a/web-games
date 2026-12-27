// キーボードとマウスの入力。ドラッグで見回し、クリックとホイールで絵を引き寄せる。
import type { WalkInput } from './movement';

const MOVE_KEYS: Record<string, [forward: number, right: number]> = {
  KeyW: [1, 0],
  KeyS: [-1, 0],
  KeyA: [0, -1],
  KeyD: [0, 1]
};
const LOOK_KEYS: Record<string, [yaw: number, pitch: number]> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1]
};
// 押してから離すまでの動きがこれより小さければ、クリックとみなす（px）
const CLICK_SLOP = 5;
// ホイールをこれだけ回すと 2 倍（px）。1 回の入力で動く量にも上限を付ける。
const WHEEL_STEP = 260;
const MAX_WHEEL = 0.8;
const LINE_HEIGHT = 33;
// トラックパッドのピンチは、ctrl を伴う小さな値のホイールとして届く
const PINCH_GAIN = 5;

export type Pointer = { x: number; y: number };

// 座標はどれも要素の左上を原点とする px
export type ControlHandlers = {
  onDrag: (dx: number, dy: number) => void;
  onClick: (x: number, y: number) => void;
  onZoom: (amount: number, x: number, y: number) => void;
  onHover: (x: number, y: number) => void;
  onBack: () => void;
};

export type Controls = {
  read: () => WalkInput;
  // 要素の上にあるマウスの位置。外にあるときと、ドラッグしているときは null。
  pointer: () => Pointer | null;
  isDragging: () => boolean;
  destroy: () => void;
};

export const createControls = (element: HTMLElement, handlers: ControlHandlers): Controls => {
  const pressed = new Set<string>();
  const abort = new AbortController();
  const { signal } = abort;
  let last: Pointer | null = null;
  let drag: { id: number; from: Pointer; isMoving: boolean } | null = null;

  const locate = (event: MouseEvent): Pointer => {
    const box = element.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  element.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      element.setPointerCapture(event.pointerId);
      last = locate(event);
      drag = { id: event.pointerId, from: last, isMoving: false };
    },
    { signal }
  );
  element.addEventListener(
    'pointermove',
    (event) => {
      const at = locate(event);
      const before = last ?? at;
      last = at;
      handlers.onHover(at.x, at.y);
      if (!drag || drag.id !== event.pointerId) return;
      if (!drag.isMoving && Math.hypot(at.x - drag.from.x, at.y - drag.from.y) < CLICK_SLOP) return;
      // 動き始めの分も、まとめて動かす
      const origin = drag.isMoving ? before : drag.from;
      drag.isMoving = true;
      handlers.onDrag(at.x - origin.x, at.y - origin.y);
    },
    { signal }
  );
  element.addEventListener(
    'pointerup',
    (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const { isMoving } = drag;
      drag = null;
      const at = locate(event);
      if (!isMoving) handlers.onClick(at.x, at.y);
    },
    { signal }
  );
  element.addEventListener(
    'pointercancel',
    () => {
      drag = null;
    },
    { signal }
  );
  element.addEventListener(
    'pointerleave',
    () => {
      last = null;
    },
    { signal }
  );
  element.addEventListener(
    'wheel',
    (event) => {
      // ページの拡大やスクロールをさせない
      event.preventDefault();
      const at = locate(event);
      const pixels = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_HEIGHT : 1);
      const amount = (-pixels * (event.ctrlKey ? PINCH_GAIN : 1)) / WHEEL_STEP;
      handlers.onZoom(Math.min(MAX_WHEEL, Math.max(-MAX_WHEEL, amount)), at.x, at.y);
    },
    { signal, passive: false }
  );
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code in LOOK_KEYS) event.preventDefault();
      if (event.code === 'Escape' && !event.repeat) handlers.onBack();
      pressed.add(event.code);
    },
    { signal }
  );
  window.addEventListener('keyup', (event) => pressed.delete(event.code), { signal });
  // ほかの窓に移ると keyup が届かず、歩き続けてしまうのを防ぐ
  window.addEventListener('blur', () => pressed.clear(), { signal });
  document.addEventListener('visibilitychange', () => pressed.clear(), { signal });

  const total = (keys: Record<string, [number, number]>) =>
    Object.entries(keys).reduce((sum, [code, [a, b]]) => (pressed.has(code) ? [sum[0] + a, sum[1] + b] : sum), [0, 0]);

  return {
    read: () => {
      const [forward, right] = total(MOVE_KEYS);
      const [lookYaw, lookPitch] = total(LOOK_KEYS);
      return { forward, right, lookYaw, lookPitch };
    },
    pointer: () => (drag?.isMoving ? null : last),
    isDragging: () => drag?.isMoving ?? false,
    destroy: () => abort.abort()
  };
};
