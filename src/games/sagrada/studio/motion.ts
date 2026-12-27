// キーとホイールの入力を、歩く距離に変える。

const WALK_SPEED = 1.8;
const LONGEST_SCROLL = 0.45;

export const WALK_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

export type Motion = {
  isActive: () => boolean;
  setFast: (fast: boolean) => void;
  pressKey: (key: string, down: boolean) => void;
  scroll: (distance: number) => void;
  reset: () => void;
  // 経過した秒数ぶん歩く。walk には右と前へ進む距離を渡す
  update: (seconds: number, walk: (right: number, forward: number) => void) => void;
};

export const createMotion = (): Motion => {
  const held = new Set<string>();
  let fast = false;
  let wheel = 0;

  const isActive = () => held.size > 0 || wheel !== 0;

  const setFast = (value: boolean) => {
    fast = value;
  };

  const pressKey = (key: string, down: boolean) => {
    if (!down) {
      held.delete(key);
      return;
    }
    wheel = 0;
    held.add(key);
  };

  const scroll = (distance: number) => {
    if (held.size) return;
    // 逆に回したら、残りの距離は捨ててすぐに向きを変える
    if (distance * wheel < 0) wheel = 0;
    wheel = Math.max(-LONGEST_SCROLL, Math.min(LONGEST_SCROLL, wheel + distance));
  };

  const reset = () => {
    fast = false;
    held.clear();
    wheel = 0;
  };

  const axis = (positive: string[], negative: string[]) =>
    Number(positive.some((key) => held.has(key))) - Number(negative.some((key) => held.has(key)));

  const update = (seconds: number, walk: (right: number, forward: number) => void) => {
    if (seconds <= 0) return;
    const step = WALK_SPEED * seconds;
    if (held.size) {
      const right = axis(['d', 'arrowright'], ['a', 'arrowleft']);
      const forward = axis(['w', 'arrowup'], ['s', 'arrowdown']);
      const length = Math.hypot(right, forward);
      const distance = fast ? 2 * step : step;
      if (length) walk((right / length) * distance, (forward / length) * distance);
      return;
    }
    if (wheel) {
      const distance = Math.sign(wheel) * Math.min(Math.abs(wheel), step);
      wheel -= distance;
      walk(0, distance);
    }
  };

  return { isActive, setFast, pressKey, scroll, reset, update };
};
