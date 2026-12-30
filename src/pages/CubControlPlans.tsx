import { type ComponentType, type ReactNode, useRef, useState } from 'react';
import type { ViewName } from '../games/cub/scene';
import { type CubState, DUMMY_HEIGHT, DUMMY_WIDTH, DummyCub, labelOf, useSize, VIEW_LABELS } from './CubDummy';
import './CubControlPlans.css';

// 読み込み後の操作ボタンの案。CubDebug で 1 案ずつ見比べる。
// どの案も、バイクの表示範囲を操作部品の手前で終わらせて、重ならないようにしている。

type SwitchName = 'light' | 'blinker' | 'running';
type PlanProps = {
  state: CubState;
  onView: (view: ViewName) => void;
  onSwitch: (name: SwitchName) => void;
};

const ICONS: Record<SwitchName, ReactNode> = {
  light: <path d='M10 5a7 7 0 0 1 0 14c-3 0-4-3-4-7s1-7 4-7zM20 7l3-1M20.5 12H24M20 17l3 1' />,
  blinker: <path d='M10 6l-7 6 7 6v-4h1v-4h-1zM16 6l7 6-7 6v-4h-1v-4h1z' />,
  running: <path d='M8 5l11 7-11 7z' />
};

const SWITCHES: { name: SwitchName; label: string }[] = [
  { name: 'light', label: 'ライト' },
  { name: 'blinker', label: 'ウインカー' },
  { name: 'running', label: '走る' }
];

const Icon = ({ name }: { name: SwitchName }) => (
  <svg className='cub-icon' viewBox='0 0 26 24' aria-hidden='true'>
    {ICONS[name]}
  </svg>
);

const SwitchButton = ({
  name,
  label,
  state,
  onSwitch
}: { name: SwitchName; label: string } & Omit<PlanProps, 'onView'>) => (
  <button type='button' className='cub-switch' aria-pressed={state[name]} onClick={() => onSwitch(name)}>
    <Icon name={name} />
    <span>{label}</span>
  </button>
);

const Dock = ({ state, onView, onSwitch }: PlanProps) => {
  const list = useRef<HTMLFieldSetElement>(null);
  const showView = (view: ViewName, button: HTMLButtonElement) => {
    onView(view);
    // 選んだものを中央へ寄せて、隣の候補も見えるようにする
    const parent = list.current;
    if (!parent) return;
    parent.scrollTo({ left: button.offsetLeft - (parent.clientWidth - button.clientWidth) / 2, behavior: 'smooth' });
  };
  return (
    <div className='cub-plan cub-dock'>
      <div className='cub-plan__view'>
        <DummyCub {...state} />
      </div>
      <div className='cub-dock__panel'>
        <fieldset ref={list} className='cub-dock__views' aria-label='視点'>
          {VIEW_LABELS.map(({ view, label }) => (
            <button
              key={view}
              type='button'
              aria-pressed={view === state.view}
              onClick={(event) => showView(view, event.currentTarget)}
            >
              {label}
            </button>
          ))}
        </fieldset>
        <fieldset className='cub-dock__switches' aria-label='灯火と走行'>
          {SWITCHES.map((item) => (
            <SwitchButton key={item.name} {...item} state={state} onSwitch={onSwitch} />
          ))}
        </fieldset>
      </div>
    </div>
  );
};

const Sheet = ({ state, onView, onSwitch }: PlanProps) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className='cub-plan cub-sheet'>
      <div className='cub-plan__view' onPointerDown={() => setIsOpen(false)}>
        <DummyCub {...state} />
      </div>
      <div className='cub-sheet__panel'>
        <div className='cub-sheet__bar'>
          <button type='button' className='cub-sheet__open' aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
            <small>視点</small>
            <strong>{labelOf(state.view)}</strong>
            <svg viewBox='0 0 24 24' aria-hidden='true'>
              <path d='M6 15l6-6 6 6' />
            </svg>
          </button>
          {SWITCHES.map((item) => (
            <SwitchButton key={item.name} {...item} state={state} onSwitch={onSwitch} />
          ))}
        </div>
        <div className={isOpen ? 'cub-sheet__body is-open' : 'cub-sheet__body'} inert={!isOpen}>
          <div className='cub-sheet__grid'>
            {VIEW_LABELS.map(({ view, label }) => (
              <button key={view} type='button' aria-pressed={view === state.view} onClick={() => onView(view)}>
                <span className='cub-sheet__thumb'>
                  <DummyCub view={view} />
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const Handlebar = ({ state, onView, onSwitch }: PlanProps) => {
  const index = VIEW_LABELS.findIndex((item) => item.view === state.view);
  const step = (offset: number) => onView(VIEW_LABELS[(index + offset + VIEW_LABELS.length) % VIEW_LABELS.length].view);
  return (
    <div className='cub-plan cub-bar'>
      <div className='cub-plan__view'>
        <DummyCub {...state} />
      </div>
      <div className='cub-bar__panel'>
        <div className='cub-bar__left'>
          <SwitchButton name='light' label='ライト' state={state} onSwitch={onSwitch} />
          <SwitchButton name='blinker' label='ウインカー' state={state} onSwitch={onSwitch} />
        </div>
        <div className='cub-bar__views'>
          <strong aria-live='polite'>{labelOf(state.view)}</strong>
          <div>
            <button type='button' aria-label='前の視点' onClick={() => step(-1)}>
              <svg viewBox='0 0 24 24' aria-hidden='true'>
                <path d='M15 5l-7 7 7 7' />
              </svg>
            </button>
            <button type='button' aria-label='次の視点' onClick={() => step(1)}>
              <svg viewBox='0 0 24 24' aria-hidden='true'>
                <path d='M9 5l7 7-7 7' />
              </svg>
            </button>
          </div>
          <span className='cub-bar__dots' aria-hidden='true'>
            {VIEW_LABELS.map(({ view }) => (
              <i key={view} className={view === state.view ? 'is-on' : ''} />
            ))}
          </span>
        </div>
        <button
          type='button'
          className='cub-bar__start'
          aria-pressed={state.running}
          onClick={() => onSwitch('running')}
        >
          {state.running ? '止める' : '走る'}
        </button>
      </div>
    </div>
  );
};

type Spot = { label: string; x: number; y: number; row: 'top' | 'bottom' } & (
  | { view: ViewName }
  | { name: SwitchName }
);

// x と y はダミーの絵の中の座標。本番では部品の 3D 座標を画面の座標に直して使う
const SIDE_SPOTS: Spot[] = [
  { label: 'メーター', x: 300, y: 64, row: 'top', view: 'meter' },
  { label: 'ウインカー', x: 320, y: 78, row: 'top', name: 'blinker' },
  { label: 'ライト', x: 340, y: 80, row: 'top', name: 'light' },
  { label: 'キティ', x: 178, y: 213, row: 'bottom', view: 'kitty' },
  { label: 'エンブレム', x: 326, y: 138, row: 'bottom', view: 'emblem' },
  { label: '走る', x: 388, y: 253, row: 'bottom', name: 'running' }
];
const FRONT_SPOTS: Spot[] = [
  { label: 'ウインカー', x: 196, y: 78, row: 'top', name: 'blinker' },
  { label: 'メーター', x: 235, y: 54, row: 'top', view: 'meter' },
  { label: 'ライト', x: 246, y: 74, row: 'top', name: 'light' },
  { label: 'キティ', x: 200, y: 200, row: 'bottom', view: 'kitty' },
  { label: 'エンブレム', x: 235, y: 138, row: 'bottom', view: 'emblem' },
  { label: '走る', x: 246, y: 296, row: 'bottom', name: 'running' }
];
const ANGLES: ViewName[] = ['diagonal', 'front', 'right', 'left', 'back'];

const spotsOf = (view: ViewName): Spot[] => {
  if (view === 'right') return SIDE_SPOTS;
  if (view === 'diagonal') return SIDE_SPOTS.map((spot) => ({ ...spot, x: 235 + (spot.x - 235) * 0.86 }));
  if (view === 'left') return SIDE_SPOTS.map((spot) => ({ ...spot, x: DUMMY_WIDTH - spot.x }));
  return FRONT_SPOTS;
};

const Callouts = ({ state, onView, onSwitch }: PlanProps) => {
  const area = useRef<HTMLDivElement>(null);
  const { width, height } = useSize(area);
  const isClose = !ANGLES.includes(state.view);
  const spots = isClose ? [] : spotsOf(state.view);
  const scale = Math.min(width, height * 0.88) / DUMMY_WIDTH;
  const spread = Math.min(width, 560);
  // 線が交差しないよう、部品の左右の順にボタンを並べる
  const placed = (['top', 'bottom'] satisfies Spot['row'][]).flatMap((row) =>
    spots
      .filter((spot) => spot.row === row)
      .sort((a, b) => a.x - b.x)
      .map((spot, i) => ({
        spot,
        buttonX: width / 2 + (i - 1) * (spread / 3),
        buttonY: row === 'top' ? 34 : height - 34,
        lineY: row === 'top' ? 56 : height - 56,
        partX: width / 2 + (spot.x - DUMMY_WIDTH / 2) * scale,
        partY: height / 2 + (spot.y - DUMMY_HEIGHT / 2) * scale
      }))
  );
  return (
    <div className='cub-plan cub-callout'>
      <div className='cub-plan__view' ref={area}>
        <DummyCub {...state} />
        <svg className='cub-callout__lines' aria-hidden='true'>
          {placed.map(({ spot, buttonX, lineY, partX, partY }) => (
            <g key={spot.label}>
              <path d={`M${buttonX} ${lineY}L${partX} ${partY}`} />
              <circle cx={partX} cy={partY} r={4.5} />
            </g>
          ))}
        </svg>
        {placed.map(({ spot, buttonX, buttonY }) => (
          <button
            key={spot.label}
            type='button'
            className='cub-callout__button'
            style={{ left: buttonX, top: buttonY }}
            aria-pressed={'name' in spot ? state[spot.name] : undefined}
            onClick={() => ('name' in spot ? onSwitch(spot.name) : onView(spot.view))}
          >
            {spot.label}
          </button>
        ))}
        {isClose && (
          <button type='button' className='cub-callout__back' onClick={() => onView('diagonal')}>
            全体に戻る
          </button>
        )}
      </div>
      <fieldset className='cub-callout__angles' aria-label='見る向き'>
        {ANGLES.map((view) => (
          <button key={view} type='button' aria-pressed={view === state.view} onClick={() => onView(view)}>
            {labelOf(view)}
          </button>
        ))}
      </fieldset>
    </div>
  );
};

// 上から見た図での、見る人の立ち位置(%)
const PLAN_POINTS: { view: ViewName; x: number; y: number }[] = [
  { view: 'front', x: 50, y: 14 },
  { view: 'diagonal', x: 84, y: 22 },
  { view: 'right', x: 86, y: 56 },
  { view: 'left', x: 14, y: 56 },
  { view: 'back', x: 50, y: 86 }
];
const CLOSE_VIEWS: ViewName[] = ['kitty', 'emblem', 'meter'];

const FloorPlan = ({ state, onView, onSwitch }: PlanProps) => (
  <div className='cub-plan cub-floor'>
    <div className='cub-plan__view'>
      <DummyCub {...state} />
    </div>
    <div className='cub-floor__panel'>
      <fieldset className='cub-floor__map' aria-label='見る位置'>
        <svg viewBox='0 0 100 100' aria-hidden='true'>
          <circle className='cub-floor__ring' cx={50} cy={50} r={37} />
          <rect className='cub-floor__tire' x={47} y={27} width={6} height={14} rx={3} />
          <rect className='cub-floor__tire' x={47} y={61} width={6} height={12} rx={3} />
          <path className='cub-floor__body' d='M44 38h12l-2 12 1 16q-5 5-10 0l1-16z' />
          <path className='cub-floor__handle' d='M37 40q13-6 26 0' />
          <rect className='cub-floor__seat' x={46.5} y={49} width={7} height={14} rx={3} />
        </svg>
        {PLAN_POINTS.map(({ view, x, y }) => (
          <button
            key={view}
            type='button'
            style={{ left: `${x}%`, top: `${y}%` }}
            aria-pressed={view === state.view}
            onClick={() => onView(view)}
          >
            {labelOf(view)}
          </button>
        ))}
      </fieldset>
      <fieldset className='cub-floor__column' aria-label='寄って見る'>
        {CLOSE_VIEWS.map((view) => (
          <button key={view} type='button' aria-pressed={view === state.view} onClick={() => onView(view)}>
            {labelOf(view)}
          </button>
        ))}
      </fieldset>
      <fieldset className='cub-floor__column' aria-label='灯火と走行'>
        {SWITCHES.map((item) => (
          <SwitchButton key={item.name} {...item} state={state} onSwitch={onSwitch} />
        ))}
      </fieldset>
    </div>
  </div>
);

export type ControlPlan = {
  name: string;
  summary: string;
  good: string;
  bad: string;
  Component: ComponentType<PlanProps>;
};

export const CONTROL_PLANS: ControlPlan[] = [
  {
    name: '下の操作台',
    summary: '画面の下を操作専用の台にする。視点は横に流して選び、灯火と走行は大きなボタンで並べる。',
    good: '説明なしで使える。今のボタンからの変化が小さく、改修も一番軽い。',
    bad: '「キティ」から後ろの視点は、横に流すまで見えない。',
    Component: Dock
  },
  {
    name: '引き出し',
    summary: '普段は 1 段の帯だけ。視点を押すと、絵付きの一覧が下から出る。バイクに触ると閉じる。',
    good: '普段のバイクが一番大きい。絵を見て視点を選べる。',
    bad: '視点を変えるのに 2 タップかかる。',
    Component: Sheet
  },
  {
    name: 'ハンドルスイッチ',
    summary: '本物のハンドルのように、左手に灯火、右手に始動ボタン、中央に視点送りを置く。',
    good: '両手の親指が自然に届く。乗り物を動かしている感じが一番強い。',
    bad: '視点は順送りなので、遠い視点までは何度か押す。',
    Component: Handlebar
  },
  {
    name: 'バイクから引き出し線',
    summary: 'ライトやメーターなど、部品から伸びた線の先がボタンになる。下には向きの切り替えだけを残す。',
    good: '何がどこにあるか、見ただけで分かる。カタログのような見た目になる。',
    bad: '手で回すたびに線を追従させる必要があり、改修が一番重い。線はバイクの上を通る。',
    Component: Callouts
  },
  {
    name: '上から見た図',
    summary: 'バイクを真上から見た小さな図で、見たい位置を押す。寄りの視点とスイッチは右に縦に並べる。',
    good: '「右」「左」がどちら側か迷わない。全部のボタンが 1 画面に出ていて、1 タップで届く。',
    bad: '操作部分が 5 案の中で一番高く、そのぶんバイクの場所が減る。',
    Component: FloorPlan
  }
];

/** 選んだ案に、ダミーのバイクの状態をつなぐ */
export const ControlStage = ({ plan }: { plan: ControlPlan }) => {
  const [state, setState] = useState<CubState>({ view: 'diagonal', light: false, blinker: false, running: false });
  const { Component } = plan;
  return (
    <Component
      state={state}
      onView={(view) => setState((current) => ({ ...current, view }))}
      onSwitch={(name) => setState((current) => ({ ...current, [name]: !current[name] }))}
    />
  );
};
