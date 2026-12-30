/** label は、今していることを画面に出す文 */
export type LoadProgress = { percent: number; label: string };
export type Loading = { signal: AbortSignal; onProgress: (progress: LoadProgress) => void };

// 計算の合間に呼ぶ。ratio は、呼び出し側の担当分がどこまで終わったか（0〜1）。
// 続けて計算した時間が長いときだけ画面に順番を譲るので、細かく呼んでもよい。
export type Rest = (ratio: number) => Promise<void>;

export const noRest: Rest = async () => {};

/** 担当分のうち from から to までを、別の計算に割り当てる */
export const portion =
  (rest: Rest, from: number, to: number): Rest =>
  (ratio) =>
    rest(from + (to - from) * ratio);

// これより長く計算を続けない（ミリ秒）。短くするほど滑らかになるが、譲る回数が増えて全体は遅くなる。
const SLICE_TIME = 30;

/** 工程ごとの Rest を配る。weight は工程にかかる時間の割合で、合計を 100 にする */
export const createPacer = ({ signal, onProgress }: Loading) => {
  let start = 0;
  let last = performance.now();
  return (label: string, weight: number): Rest => {
    const from = start;
    start += weight;
    return async (ratio) => {
      // 裏のタブではタイマーが間引かれて極端に遅くなるので、譲らずに最後まで計算する
      if (document.hidden || performance.now() - last < SLICE_TIME) return;
      onProgress({ percent: Math.round(from + weight * ratio), label });
      await new Promise((resolve) => window.setTimeout(resolve));
      signal.throwIfAborted();
      last = performance.now();
    };
  };
};
