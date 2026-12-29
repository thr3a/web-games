/** 押されているキーと、マウスで動かした量を集める */
export type Controls = {
  /** 前後・左右の入力。-1〜1 */
  walk: () => { forward: number; right: number };
  isHurrying: () => boolean;
  /** 前回呼んだときからの視点の移動量（ラジアン） */
  takeLook: (delta: number) => { yaw: number; pitch: number };
  dispose: () => void;
};

const KEY_LOOK_SPEED = 1.7;
const MOUSE_SPEED = 0.0022;
const HANDLED = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight'
]);

export const createControls = (
  canvas: HTMLCanvasElement,
  canLock: () => boolean,
  onLockChange: (isLocked: boolean) => void
): Controls => {
  const pressed = new Set<string>();
  let mouseX = 0;
  let mouseY = 0;

  const isLocked = () => document.pointerLockElement === canvas;
  const axis = (plus: string, minus: string) => Number(pressed.has(plus)) - Number(pressed.has(minus));

  const onKeyDown = (event: KeyboardEvent) => {
    if (!HANDLED.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    pressed.add(event.code);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    pressed.delete(event.code);
  };
  const release = () => pressed.clear();
  const onMouseMove = (event: MouseEvent) => {
    if (!isLocked()) return;
    mouseX += event.movementX;
    mouseY += event.movementY;
  };
  const onClick = () => {
    if (isLocked() || !canLock()) return;
    // Esc 直後の再ロックはブラウザに断られることがある。もう一度クリックすれば済むので無視する
    Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
  };
  const onLock = () => onLockChange(isLocked());

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', release);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onLock);
  canvas.addEventListener('click', onClick);

  return {
    walk: () => ({ forward: axis('KeyW', 'KeyS'), right: axis('KeyD', 'KeyA') }),
    isHurrying: () => pressed.has('ShiftLeft') || pressed.has('ShiftRight'),
    takeLook: (delta) => {
      const yaw = axis('ArrowRight', 'ArrowLeft') * KEY_LOOK_SPEED * delta + mouseX * MOUSE_SPEED;
      const pitch = axis('ArrowUp', 'ArrowDown') * KEY_LOOK_SPEED * 0.7 * delta - mouseY * MOUSE_SPEED;
      mouseX = 0;
      mouseY = 0;
      return { yaw, pitch };
    },
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLock);
      canvas.removeEventListener('click', onClick);
      if (isLocked()) document.exitPointerLock();
    }
  };
};
