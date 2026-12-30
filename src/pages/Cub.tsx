import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { LoadProgress } from '../games/cub/load';
import { type CubController, createCub, type ViewName } from '../games/cub/scene';
import CubMeter from './CubMeter';
import CubViews from './CubViews';
import './Cub.css';

type Status = 'loading' | 'ready' | 'error';

type SwitchProps = { label: string; isOn: boolean; onToggle: () => void; children: ReactNode };

const Switch = ({ label, isOn, onToggle, children }: SwitchProps) => (
  <button type='button' aria-pressed={isOn} onClick={onToggle}>
    <svg viewBox='0 0 26 24' aria-hidden='true'>
      {children}
    </svg>
    {label}
  </button>
);

const Cub = () => {
  const canvasParent = useRef<HTMLDivElement>(null);
  const controller = useRef<CubController>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [progress, setProgress] = useState<LoadProgress>({ percent: 0, label: '部品を運んでいます' });
  const [view, setView] = useState<ViewName | null>('diagonal');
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
    const loading = new AbortController();
    const wait = window.setTimeout(async () => {
      try {
        controller.current = await createCub(parent, { signal: loading.signal, onProgress: setProgress });
        setStatus('ready');
      } catch (error) {
        if (loading.signal.aborted) return;
        // WebGL を使えない環境では、描画の準備そのものが例外になる
        console.error(error);
        setStatus('error');
      }
    }, 50);
    return () => {
      window.clearTimeout(wait);
      loading.abort();
      controller.current?.destroy();
      controller.current = null;
      document.title = previousTitle;
    };
  }, []);

  const selectView = (next: ViewName) => {
    controller.current?.moveTo(next);
    setView(next);
  };
  // 手で動かすと選んだ視点からずれるので、選択中の印を外す
  const clearView = () => setView(null);
  const toggleLight = () => {
    controller.current?.setLight(!light);
    setLight(!light);
  };
  const toggleBlinker = () => {
    controller.current?.setBlinker(!blinker);
    setBlinker(!blinker);
  };
  const toggleRunning = () => {
    // 発進も停止も、破線の流れとスタンドの動きがよく見える斜めに向ける。
    // 向き終わってから始めさせるため、走る・止まる指示より先に視点を動かす
    selectView('diagonal');
    controller.current?.setRunning(!running);
    setRunning(!running);
  };

  return (
    <main className='cub-page'>
      <div className='cub-canvas' ref={canvasParent} onPointerDown={clearView} onWheel={clearView} />
      {status === 'error' && (
        <p className='cub-message' role='alert'>
          このブラウザでは 3D 表示（WebGL）を使えません。ハードウェアアクセラレーションが有効か確認してください。
        </p>
      )}
      {/* バイクの表示範囲が途中で変わらないよう、読み込み中から場所を取っておく */}
      {status !== 'error' && (
        <div className={status === 'ready' ? 'cub-panel is-ready' : 'cub-panel'} inert={status !== 'ready'}>
          <CubViews selected={view} onSelect={selectView} />
          <fieldset className='cub-switches' aria-label='灯火と走行'>
            <Switch label='ライト' isOn={light} onToggle={toggleLight}>
              <path d='M10 5a7 7 0 0 1 0 14c-3 0-4-3-4-7s1-7 4-7zM20 7l3-1M20.5 12H24M20 17l3 1' />
            </Switch>
            <Switch label='ウインカー' isOn={blinker} onToggle={toggleBlinker}>
              <path d='M10 6l-7 6 7 6v-4h1v-4h-1zM16 6l7 6-7 6v-4h-1v-4h1z' />
            </Switch>
            {/* 文字のほうが切り替わるので、aria-pressed は付けない */}
            <button type='button' className={running ? 'cub-run is-running' : 'cub-run'} onClick={toggleRunning}>
              <svg viewBox='0 0 26 24' aria-hidden='true'>
                <path d={running ? 'M7 6h12v12H7z' : 'M8 5l11 7-11 7z'} />
              </svg>
              {running ? '停止' : '走る'}
            </button>
          </fieldset>
        </div>
      )}
      {/* 終わった後もすぐには消さず、メーターへ飛び込む動きを見せる */}
      {status !== 'error' && <CubMeter {...progress} isFinished={status === 'ready'} />}
    </main>
  );
};

export default Cub;
