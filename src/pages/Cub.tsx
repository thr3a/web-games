import { useEffect, useRef, useState } from 'react';
import { type CubController, createCub, type ViewName } from '../games/cub/scene';
import './Cub.css';

type Status = 'loading' | 'ready' | 'error';

const VIEW_BUTTONS: [ViewName, string][] = [
  ['diagonal', '斜め'],
  ['front', '正面'],
  ['right', '右'],
  ['left', '左'],
  ['back', '後ろ'],
  ['rabbit', 'うさぎ'],
  ['emblem', 'エンブレム'],
  ['meter', 'メーター']
];

const Cub = () => {
  const canvasParent = useRef<HTMLDivElement>(null);
  const controller = useRef<CubController>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [light, setLight] = useState(false);
  const [blinker, setBlinker] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const parent = canvasParent.current;
    if (!parent) return;
    const previousTitle = document.title;
    document.title = 'HELLO KITTY';
    // 形の計算で画面が固まる前に、読み込み中の表示を出しておく。
    // StrictMode の初回クリーンアップで取り消されるので、Canvas は二重に作られない。
    const wait = window.setTimeout(() => {
      try {
        controller.current = createCub(parent);
        setStatus('ready');
      } catch (error) {
        // WebGL を使えない環境では、描画の準備そのものが例外になる
        console.error(error);
        setStatus('error');
      }
    }, 50);
    return () => {
      window.clearTimeout(wait);
      controller.current?.destroy();
      controller.current = null;
      document.title = previousTitle;
    };
  }, []);

  const toggleLight = () => {
    controller.current?.setLight(!light);
    setLight(!light);
  };
  const toggleBlinker = () => {
    controller.current?.setBlinker(!blinker);
    setBlinker(!blinker);
  };
  const toggleRunning = () => {
    controller.current?.setRunning(!running);
    setRunning(!running);
  };

  return (
    <main className='cub-page'>
      <div className='cub-canvas' ref={canvasParent} />
      {status === 'loading' && (
        <p className='cub-message' role='status'>
          車体を組み立てています…
        </p>
      )}
      {status === 'error' && (
        <p className='cub-message' role='alert'>
          このブラウザでは 3D 表示（WebGL）を使えません。ハードウェアアクセラレーションが有効か確認してください。
        </p>
      )}
      {status === 'ready' && (
        <div className='cub-controls'>
          <fieldset>
            <legend>視点</legend>
            {VIEW_BUTTONS.map(([view, label]) => (
              <button key={view} type='button' onClick={() => controller.current?.moveTo(view)}>
                {label}
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>灯火</legend>
            <button type='button' aria-pressed={light} onClick={toggleLight}>
              ライト
            </button>
            <button type='button' aria-pressed={blinker} onClick={toggleBlinker}>
              ウインカー
            </button>
          </fieldset>
          <fieldset>
            <legend>走行</legend>
            <button type='button' aria-pressed={running} onClick={toggleRunning}>
              走る
            </button>
          </fieldset>
        </div>
      )}
    </main>
  );
};

export default Cub;
