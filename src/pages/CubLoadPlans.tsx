import { type ComponentType, useState } from 'react';
import { DummyCub, PART_SHAPES, PARTS, type PartId, type Progress } from './CubDummy';
import CubMeter from './CubMeter';
import './CubLoadPlans.css';

// ロード画面と、読み込み後にバイクへ切り替わる動きの案。CubDebug で 1 案ずつ見比べる。

type PlanProps = { progress: Progress };

const leaving = (isLeaving: boolean) => (isLeaving ? ' is-leaving' : '');

const messageOf = (progress: Progress) =>
  progress.isFinished ? '組み立てが終わりました' : `${progress.current}を組み立てています`;

const Status = ({ progress }: PlanProps) => (
  <p className='cub-load__status' role='status'>
    {messageOf(progress)}
  </p>
);

const Shutter = ({ progress }: PlanProps) => (
  <div className='cub-load'>
    <DummyCub isColored />
    {/* 読み込み中は足元だけを見せ、終わったら一気に開ける */}
    <div
      className='cub-shutter'
      style={{ transform: `translateY(${progress.isFinished ? -102 : -progress.percent * 0.22}%)` }}
    >
      <div className='cub-shutter__sign'>
        <strong>{progress.percent}%</strong>
        <Status progress={progress} />
      </div>
      <span className='cub-shutter__grip' />
    </div>
  </div>
);

// 枠の中で部品が中央に収まるように切り出す範囲
const RUNNER_BOXES: Record<PartId, string> = {
  body: '0 130 300 134',
  front: '226 90 236 206',
  seat: '110 120 132 60',
  handle: '262 -4 104 120',
  wheels: '20 184 440 138',
  rear: '10 126 124 140',
  engine: '20 224 264 74',
  stand: '150 258 78 74'
};

const Runner = ({ progress }: PlanProps) => (
  <div className='cub-load'>
    <DummyCub isColored />
    <div className={`cub-load__cover cub-runner${leaving(progress.isFinished)}`}>
      <ul className='cub-runner__frame'>
        {PARTS.map((part) => (
          <li key={part.id} className={progress.done.includes(part.id) ? 'is-done' : ''}>
            <svg className='cub-dummy--colored' viewBox={RUNNER_BOXES[part.id]} aria-hidden='true'>
              <g className={progress.done.includes(part.id) ? '' : 'cub-dummy__part--empty'}>{PART_SHAPES[part.id]}</g>
            </svg>
            <span>{part.name}</span>
          </li>
        ))}
      </ul>
      <Status progress={progress} />
    </div>
  </div>
);

const Meter = ({ progress }: PlanProps) => (
  <div className='cub-load'>
    <DummyCub isColored />
    <CubMeter percent={progress.percent} label={messageOf(progress)} isFinished={progress.isFinished} />
  </div>
);

const InPlace = ({ progress }: PlanProps) => (
  <div className='cub-load'>
    <DummyCub isColored done={progress.done} />
    <div className={`cub-inplace${leaving(progress.isFinished)}`}>
      <Status progress={progress} />
      <div className='cub-inplace__bar'>
        <span style={{ transform: `scaleX(${progress.percent / 100})` }} />
      </div>
    </div>
  </div>
);

const KEY_RING = 2 * Math.PI * 92;

const Ignition = ({ progress }: PlanProps) => {
  const [isOn, setIsOn] = useState(false);
  return (
    <div className='cub-load'>
      <DummyCub isColored light={isOn} />
      <div className={`cub-load__cover cub-key${leaving(isOn)}`}>
        <button type='button' disabled={!progress.isFinished || isOn} onClick={() => setIsOn(true)}>
          <svg viewBox='0 0 220 220' aria-hidden='true'>
            <circle className='cub-key__track' cx={110} cy={110} r={92} />
            <circle
              className='cub-key__ring'
              cx={110}
              cy={110}
              r={92}
              transform='rotate(-90 110 110)'
              strokeDasharray={KEY_RING}
              strokeDashoffset={KEY_RING * (1 - progress.percent / 100)}
            />
            <circle className='cub-key__lock' cx={110} cy={110} r={74} />
            <g className='cub-key__blade' style={{ transform: `rotate(${isOn ? 90 : 0}deg)` }}>
              <rect x={90} y={48} width={40} height={124} rx={20} />
              <circle cx={110} cy={68} r={8} />
            </g>
          </svg>
          <span>{progress.isFinished ? 'キーを回す' : `${progress.percent}%`}</span>
        </button>
        <Status progress={progress} />
      </div>
    </div>
  );
};

export type LoadPlan = {
  name: string;
  summary: string;
  good: string;
  bad: string;
  Component: ComponentType<PlanProps>;
};

export const LOAD_PLANS: LoadPlan[] = [
  {
    name: 'ガレージのシャッター',
    summary: '赤いシャッターが少しずつ持ち上がり、読み込みが終わると全開になってバイクが現れる。',
    good: '切り替わりが一番華やか。シャッターは動かすだけなので、計算で画面が固まっている間も止まりにくい。',
    bad: '読み込みが短いと、開く演出のぶんだけ待たせる。',
    Component: Shutter
  },
  {
    name: 'プラモデルのランナー',
    summary: '枠に並んだ部品が、出来上がった順に色付きになる。全部そろうとバイクに変わる。',
    good: '何を待っているのかが絵で分かる。残りの量も数えられる。',
    bad: '部品ごとに処理を区切る改修が前提。今のままだと最後にまとめて色が付く。',
    Component: Runner
  },
  {
    name: 'スピードメーター',
    summary: '針が 0 から 100 へ振れる。終わるとメーターへ飛び込むように切り替わる。',
    good: '進み具合を一目で読める。世界観にも合い、画面の大きさを選ばない。',
    bad: '車種らしさは部品やシルエットの案より弱い。',
    Component: Meter
  },
  {
    name: 'その場で組み上がる',
    summary: '別画面を出さず、バイクが置かれる場所に線画を出して、部品ごとに色を付けていく。',
    good: '画面の切り替え自体がなく、待ち時間が一番短く感じられる。終わった瞬間から触れる。',
    bad: '線画と 3D の位置合わせが必要。部品ごとに処理を区切る改修も前提。',
    Component: InPlace
  },
  {
    name: 'キーを回して始動',
    summary: '鍵穴のまわりの輪が埋まったら、キーをタップする。ライトが点いてバイクが現れる。',
    good: '自分で始める手応えがある。タップをきっかけに、将来エンジン音も鳴らせる。',
    bad: '毎回 1 タップ増える。急いで見たい人には手間になる。',
    Component: Ignition
  }
];
