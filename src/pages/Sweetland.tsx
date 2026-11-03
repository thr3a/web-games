import { useEffect, useRef, useState } from 'react';
import { createSweetland, type GameController, type GameSnapshot } from '../games/sweetland/scene';
import './Sweetland.css';

const INITIAL: GameSnapshot = {
  ready: false,
  phase: 'idle',
  button: 'scoop',
  openRemain: 0,
  sessionCount: 0,
  total: 0,
  autoDropRemain: 0,
  scoop: null,
  collectSeq: 0
};

const BUTTON_LABELS: Record<GameSnapshot['button'], string> = {
  scoop: 'すくう',
  busy: 'ウィーン…',
  drop: 'おとす'
};

const SCOOP_SHOW_MS = 2600;

const formatRemain = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

const scoopMessage = (count: number) => {
  if (count >= 10) return `はい大量！ ${count}こ`;
  if (count === 0) return 'すくえず… 0こ';
  return `${count}こ すくった！`;
};

const Sweetland = () => {
  const canvasParent = useRef<HTMLDivElement>(null);
  const controller = useRef<GameController | null>(null);
  const [state, setState] = useState<GameSnapshot>(INITIAL);
  const [scoopText, setScoopText] = useState<string | null>(null);
  const [collectPop, setCollectPop] = useState(0);

  useEffect(() => {
    const parent = canvasParent.current;
    if (!parent) return;
    let disposed = false;
    let game: GameController | null = null;
    const previousTitle = document.title;
    document.title = 'スウィートランド シミュレーター';
    // StrictMode の初回クリーンアップ後に生成し、Canvas の二重生成を避ける
    queueMicrotask(() => {
      if (disposed) return;
      game = createSweetland(parent, (next) => {
        if (disposed) return;
        setState(next);
      });
      controller.current = game;
    });
    return () => {
      disposed = true;
      game?.destroy();
      controller.current = null;
      document.title = previousTitle;
    };
  }, []);

  // すくった個数は少しのあいだだけ出す
  const scoopSeq = state.scoop?.seq ?? 0;
  const scoopCount = state.scoop?.count ?? 0;
  useEffect(() => {
    if (scoopSeq === 0) return;
    setScoopText(scoopMessage(scoopCount));
    const timer = window.setTimeout(() => setScoopText(null), SCOOP_SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [scoopSeq, scoopCount]);

  useEffect(() => {
    if (state.collectSeq === 0) return;
    setCollectPop(state.collectSeq);
  }, [state.collectSeq]);

  const open = state.openRemain > 0;
  const busy = state.button === 'busy';

  return (
    <main className='sweetland-page'>
      <div className='sweetland-canvas' ref={canvasParent} />

      <header className='sweetland-hud'>
        <div className={open ? 'sweetland-gate sweetland-gate-open' : 'sweetland-gate'} aria-live='polite'>
          <span className='sweetland-gate-label'>獲得口</span>
          <span className='sweetland-gate-value'>{open ? formatRemain(state.openRemain) : 'CLOSE'}</span>
        </div>
        <dl className='sweetland-counts'>
          <div className='sweetland-count'>
            <dt>今回</dt>
            <dd>
              {/* key を変えて、獲得のたびにアニメーションをやり直す */}
              <span
                key={collectPop}
                className={collectPop > 0 ? 'sweetland-count-value sweetland-pop' : 'sweetland-count-value'}
              >
                {state.sessionCount}
              </span>
              <small>こ</small>
            </dd>
          </div>
          <div className='sweetland-count'>
            <dt>累計</dt>
            <dd>
              <span className='sweetland-count-value'>{state.total}</span>
              <small>こ</small>
            </dd>
          </div>
        </dl>
      </header>

      {scoopText && (
        <p className='sweetland-scoop' role='status' key={scoopSeq}>
          {scoopText}
        </p>
      )}

      {!state.ready && (
        <p className='sweetland-loading' role='status'>
          お菓子を並べています…
        </p>
      )}

      <footer className='sweetland-controls'>
        <p className='sweetland-hint'>
          {state.button === 'drop' && `あと ${state.autoDropRemain} 秒で自動でおとす`}
          {state.button === 'scoop' && !open && 'すくうと獲得口が 1 分ひらく'}
          {state.button === 'scoop' && open && 'プールの溜まりを狙ってすくう'}
        </p>
        <button
          type='button'
          className={`sweetland-button sweetland-button-${state.button}`}
          disabled={!state.ready || busy}
          onClick={() => controller.current?.press()}
        >
          {BUTTON_LABELS[state.button]}
        </button>
      </footer>
    </main>
  );
};

export default Sweetland;
