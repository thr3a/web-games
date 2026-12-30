import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CONTROL_PLANS, ControlStage } from './CubControlPlans';
import { type Pace, useFakeLoad } from './CubDummy';
import { LOAD_PLANS, type LoadPlan } from './CubLoadPlans';
import './CubDebug.css';

type Kind = 'load' | 'control';
type Frame = 'portrait' | 'landscape' | 'full';

const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'load', label: 'ロード' },
  { kind: 'control', label: '操作' }
];
const FRAMES: { frame: Frame; label: string }[] = [
  { frame: 'portrait', label: 'スマホ縦' },
  { frame: 'landscape', label: 'スマホ横' },
  { frame: 'full', label: 'PC' }
];
const PACES: { pace: Pace; label: string }[] = [
  { pace: 'even', label: '均等に進む' },
  { pace: 'measured', label: '部品ごとの実測の配分' }
];

const pathOf = (kind: Kind, number: number) => `/cub-debug/${kind}/${number}`;

const LoadStage = ({ plan, pace }: { plan: LoadPlan; pace: Pace }) => {
  const progress = useFakeLoad(pace);
  return <plan.Component progress={progress} />;
};

const Viewer = ({ kind, number }: { kind: Kind; number: number }) => {
  const navigate = useNavigate();
  const [frame, setFrame] = useState<Frame>('portrait');
  const [pace, setPace] = useState<Pace>('even');
  const [round, setRound] = useState(0);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const loadPlan = LOAD_PLANS[number - 1];
  const controlPlan = CONTROL_PLANS[number - 1];
  const plan = kind === 'load' ? loadPlan : controlPlan;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const picked = LOAD_PLANS.findIndex((_, i) => event.key === String(i + 1));
      if (picked >= 0) navigate(pathOf(kind, picked + 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [kind, navigate]);

  return (
    <main className='cub-debug'>
      <header className='cub-debug__head'>
        <nav className='cub-debug__nav' aria-label='案の切り替え'>
          <div className='cub-debug__kinds'>
            {KINDS.map((item) => (
              <Link key={item.kind} to={pathOf(item.kind, 1)} aria-current={item.kind === kind ? 'page' : undefined}>
                {item.label}
              </Link>
            ))}
          </div>
          <div className='cub-debug__numbers'>
            {LOAD_PLANS.map((_, i) => (
              <Link
                key={i}
                to={pathOf(kind, i + 1)}
                aria-label={`案 ${i + 1}`}
                aria-current={i + 1 === number ? 'page' : undefined}
              >
                {i + 1}
              </Link>
            ))}
          </div>
        </nav>
        <div className='cub-debug__title'>
          <h1>{plan.name}</h1>
          {kind === 'load' && (
            <button type='button' onClick={() => setRound(round + 1)}>
              もう一度
            </button>
          )}
          <button
            type='button'
            className='cub-debug__note-button'
            aria-expanded={isNoteOpen}
            onClick={() => setIsNoteOpen(!isNoteOpen)}
          >
            説明
          </button>
        </div>
        <div className={isNoteOpen ? 'cub-debug__note is-open' : 'cub-debug__note'}>
          <p>{plan.summary}</p>
          <dl>
            <dt>良い点</dt>
            <dd>{plan.good}</dd>
            <dt>気になる点</dt>
            <dd>{plan.bad}</dd>
          </dl>
          {kind === 'load' && (
            <fieldset>
              <legend>進み方</legend>
              {PACES.map((item) => (
                <button
                  key={item.pace}
                  type='button'
                  aria-pressed={item.pace === pace}
                  onClick={() => setPace(item.pace)}
                >
                  {item.label}
                </button>
              ))}
            </fieldset>
          )}
          <fieldset className='cub-debug__frames'>
            <legend>画面の形</legend>
            {FRAMES.map((item) => (
              <button
                key={item.frame}
                type='button'
                aria-pressed={item.frame === frame}
                onClick={() => setFrame(item.frame)}
              >
                {item.label}
              </button>
            ))}
          </fieldset>
        </div>
      </header>
      <div className={`cub-debug__area cub-debug__area--${frame}`}>
        <div className='cub-debug__stage'>
          {kind === 'load' ? (
            <LoadStage key={`${number}-${pace}-${round}`} plan={loadPlan} pace={pace} />
          ) : (
            <ControlStage key={number} plan={controlPlan} />
          )}
        </div>
      </div>
    </main>
  );
};

/** カブのロード画面と操作ボタンの案を、ダミーのバイクで 1 案ずつ切り替えて見比べるページ */
const CubDebug = () => {
  const { kind, number } = useParams();
  const found = KINDS.find((item) => item.kind === kind);
  const index = LOAD_PLANS.findIndex((_, i) => String(i + 1) === number);
  if (!found || index < 0) return <Navigate to={pathOf('load', 1)} replace />;
  return <Viewer kind={found.kind} number={index + 1} />;
};

export default CubDebug;
