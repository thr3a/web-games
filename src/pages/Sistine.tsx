import { Fragment, useEffect, useRef, useState } from 'react';
import { createSistine, type SistineController } from '../games/sistine/scene';
import './Sistine.css';

type Status = { kind: 'loading'; ratio: number } | { kind: 'ready' } | { kind: 'error'; message: string };

const NO_WEBGL =
  'このブラウザでは 3D 表示（WebGL）を使えません。ハードウェアアクセラレーションが有効か確認してください。';

// 堂内では何も表示しないので、操作は読み込みの間に伝える
const GUIDE = [
  ['WASD', '歩く'],
  ['ドラッグ・矢印キー', '見回す'],
  ['絵をクリック', '手元に引き寄せる'],
  ['ホイール', '拡大・縮小'],
  ['Esc・絵の外をクリック', '壁に戻す']
];

const Sistine = () => {
  const canvasParent = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>({ kind: 'loading', ratio: 0 });

  useEffect(() => {
    const parent = canvasParent.current;
    if (!parent) return;
    let disposed = false;
    let controller: SistineController | null = null;
    const previousTitle = document.title;
    document.title = 'システィーナ礼拝堂';
    // StrictMode の初回クリーンアップ後に生成し、Canvas の二重生成を避ける。
    queueMicrotask(() => {
      if (disposed) return;
      try {
        controller = createSistine(parent, {
          onProgress: (ratio) => setStatus({ kind: 'loading', ratio }),
          onReady: () => setStatus({ kind: 'ready' }),
          onError: (message) => setStatus({ kind: 'error', message })
        });
      } catch (error) {
        // WebGL を使えない環境では、描画の準備そのものが例外になる
        console.error(error);
        setStatus({ kind: 'error', message: NO_WEBGL });
      }
    });
    return () => {
      disposed = true;
      controller?.destroy();
      document.title = previousTitle;
    };
  }, []);

  return (
    <main className='sistine-page'>
      <div className='sistine-canvas' ref={canvasParent} />

      {status.kind !== 'ready' && (
        <section className='sistine-loading'>
          <h1 className='sistine-title'>システィーナ礼拝堂</h1>
          {status.kind === 'loading' ? (
            <>
              <progress className='sistine-progress' max={1} value={status.ratio} aria-label='読み込みの進み具合' />
              <p role='status'>壁画と光を読み込んでいます… {Math.round(status.ratio * 100)}%</p>
              <dl className='sistine-guide'>
                {GUIDE.map(([input, action]) => (
                  <Fragment key={input}>
                    <dt>{input}</dt>
                    <dd>{action}</dd>
                  </Fragment>
                ))}
              </dl>
            </>
          ) : (
            <p role='alert'>{status.message}</p>
          )}
        </section>
      )}
    </main>
  );
};

export default Sistine;
