// 描画が遅すぎないかを見張る。1 秒ごとに区切り、24fps 未満が 2 回続いたら「遅い」とみなす。

const WINDOW = 1000;
const LONGEST_FRAME = 250;
const TOO_SLOW = 24;
const PATIENCE = 2;

export type FrameRate = {
  reset: () => void;
  // 描画のたびに時刻(ミリ秒)を渡す
  isSlow: (now: number) => boolean;
};

export const createFrameRate = (): FrameRate => {
  let last: number | undefined;
  let elapsed = 0;
  let frames = 0;
  let slowWindows = 0;

  const reset = () => {
    last = undefined;
    elapsed = frames = slowWindows = 0;
  };

  const isSlow = (now: number) => {
    const before = last;
    last = now;
    if (before === undefined) return false;
    elapsed += Math.min(now - before, LONGEST_FRAME);
    frames++;
    if (elapsed < WINDOW) return false;
    const rate = Math.round((1000 * frames) / elapsed);
    slowWindows = rate < TOO_SLOW ? slowWindows + 1 : 0;
    elapsed = frames = 0;
    return slowWindows >= PATIENCE;
  };

  return { reset, isSlow };
};
