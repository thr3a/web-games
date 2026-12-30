import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import type { ViewName } from '../games/cub/scene';
import './CubDummy.css';

// UI の案を見比べるための、3D モデルの代わりに置く平らなバイク。大きさと位置は本物の見え方に合わせてある。

export type PartId = 'body' | 'front' | 'seat' | 'handle' | 'wheels' | 'rear' | 'engine' | 'stand';

/** cost は、createCub の中で各部品を作るのにかかった時間の実測(ミリ秒。開発用 PC) */
export const PARTS: { id: PartId; name: string; cost: number }[] = [
  { id: 'body', name: '車体', cost: 759 },
  { id: 'front', name: '前まわり', cost: 478 },
  { id: 'seat', name: 'シート', cost: 32 },
  { id: 'handle', name: 'ハンドル', cost: 103 },
  { id: 'wheels', name: '車輪', cost: 7 },
  { id: 'rear', name: '後ろまわり', cost: 30 },
  { id: 'engine', name: 'エンジン', cost: 20 },
  { id: 'stand', name: 'スタンド', cost: 2 }
];

export const VIEW_LABELS: { view: ViewName; label: string }[] = [
  { view: 'diagonal', label: '斜め' },
  { view: 'front', label: '正面' },
  { view: 'right', label: '右' },
  { view: 'left', label: '左' },
  { view: 'back', label: '後ろ' },
  { view: 'kitty', label: 'キティ' },
  { view: 'emblem', label: 'エンブレム' },
  { view: 'meter', label: 'メーター' }
];

export const labelOf = (view: ViewName) => VIEW_LABELS.find((item) => item.view === view)?.label ?? '';

export type CubState = { view: ViewName; light: boolean; blinker: boolean; running: boolean };

export const DUMMY_WIDTH = 470;
export const DUMMY_HEIGHT = 330;

type Pose = { shape: 'side' | 'front'; transform: string; origin: string };
const POSES: Record<ViewName, Pose> = {
  diagonal: { shape: 'side', transform: 'scale(0.86, 1)', origin: '235px 165px' },
  right: { shape: 'side', transform: 'none', origin: '235px 165px' },
  left: { shape: 'side', transform: 'scale(-1, 1)', origin: '235px 165px' },
  front: { shape: 'front', transform: 'none', origin: '235px 165px' },
  back: { shape: 'front', transform: 'none', origin: '235px 165px' },
  kitty: { shape: 'side', transform: 'translate(57px, -48px) scale(4)', origin: '178px 213px' },
  emblem: { shape: 'front', transform: 'translate(0, 27px) scale(3.4)', origin: '235px 138px' },
  meter: { shape: 'front', transform: 'translate(0, 100px) scale(3.4)', origin: '235px 65px' }
};

/** 部品ごとの横から見た形。ロード画面の案では、1 つずつ色を付けるのにも使う */
export const PART_SHAPES: Record<PartId, ReactNode> = {
  stand: <path className='cub-dummy__metal' d='M184 268h10v50h12v8h-36v-8h12z' />,
  wheels: (
    <>
      {[90, 388].map((x) => (
        <g key={x} className='cub-dummy__wheel'>
          <circle className='cub-dummy__tire' cx={x} cy={253} r={60} />
          <path
            className='cub-dummy__spoke'
            d={`M${x - 50} 253h100M${x} 203v100M${x - 35} 218l70 70M${x + 35} 218l-70 70`}
          />
          <circle className='cub-dummy__metal' cx={x} cy={253} r={12} />
        </g>
      ))}
    </>
  ),
  engine: (
    <>
      <path className='cub-dummy__metal' d='M196 236h66q12 0 12 14v14q0 18-18 18h-44q-16 0-16-16z' />
      <path className='cub-dummy__tire' d='M30 266q0-10 10-9l112 10 84 8q8 2 0 8l-84 4-112-4q-10-2-10-17z' />
    </>
  ),
  rear: (
    <>
      <path className='cub-dummy__line' d='M24 142h94v16H24zM48 158l12 24M100 158l-6 24' />
      <path className='cub-dummy__metal' d='M98 170h12l-12 84H84z' />
    </>
  ),
  body: (
    <>
      <path
        className='cub-dummy__paint'
        d='M12 236q0-66 70-72l54-8h92q14 34 58 32l6 50h-92l-58-4q-10-46-52-46-46 0-60 58-18 6-18-10z'
      />
      <ellipse className='cub-dummy__cream' cx={178} cy={213} rx={32} ry={24} />
    </>
  ),
  seat: <path className='cub-dummy__leather' d='M128 140q48 6 88 0 12 0 12 14v8q-52 8-100 0-8-14 0-22z' />,
  front: (
    <>
      <path className='cub-dummy__metal' d='M346 160h16l34 92-14 4z' />
      <path className='cub-dummy__paint' d='M320 238q2-68 70-72 34 0 62 28-26 8-44 4-52-10-62 88-26-12-26-48z' />
      <path
        className='cub-dummy__cream'
        d='M294 108q16-10 34-4 14 40-6 84l-34 90q-8 18-18 6l-32-58q-6-28 8-32 42-20 48-86z'
      />
    </>
  ),
  handle: (
    <>
      <path className='cub-dummy__line' d='M308 66l-6-40' />
      <ellipse className='cub-dummy__tire' cx={301} cy={15} rx={7} ry={15} />
      <path className='cub-dummy__paint' d='M290 74q10-20 44-18 8 22 2 46-20 8-40 0-10-14-6-28z' />
      <path className='cub-dummy__lamp' d='M333 56q14 22 3 46h-5V56z' />
      <circle className='cub-dummy__amber' cx={320} cy={78} r={7} />
    </>
  )
};

// 奥にあるものから順に重ねる
const SIDE_ORDER: PartId[] = ['stand', 'wheels', 'engine', 'rear', 'body', 'seat', 'front', 'handle'];

export const SideShape = ({ done }: { done?: PartId[] }) => (
  <>
    {SIDE_ORDER.map((id) => (
      <g key={id} data-part={id} className={done && !done.includes(id) ? 'cub-dummy__part--empty' : 'cub-dummy__part'}>
        {PART_SHAPES[id]}
      </g>
    ))}
  </>
);

const FrontShape = ({ isBack }: { isBack: boolean }) => (
  <>
    <path className='cub-dummy__metal' d='M206 260l-14 60h12l20-60zM264 260l14 60h-12l-20-60z' />
    <rect className='cub-dummy__tire' x={222} y={200} width={26} height={126} rx={12} />
    <path className='cub-dummy__line' d='M186 66l-14-36M284 66l14-36' />
    <circle className='cub-dummy__tire' cx={168} cy={20} r={16} />
    <circle className='cub-dummy__tire' cx={302} cy={20} r={16} />
    <path
      className='cub-dummy__cream'
      d='M196 108q-32 10-30 90 4 80 28 94 14-8 14-60h54q0 52 14 60 24-14 28-94 2-80-30-90z'
    />
    <path className='cub-dummy__paint' d='M210 104h50l8 126h-66z' />
    <path className='cub-dummy__metal' d='M134 64h42v9h-42zM294 64h42v9h-42z' />
    <path className='cub-dummy__paint' d='M174 62q60-24 122 0-10 48-61 48t-61-48z' />
    {isBack ? (
      <rect className='cub-dummy__tail' x={214} y={182} width={42} height={20} rx={8} />
    ) : (
      <circle className='cub-dummy__lamp' cx={235} cy={80} r={23} />
    )}
    <circle className='cub-dummy__metal' cx={235} cy={138} r={11} />
    <circle className='cub-dummy__amber' cx={196} cy={78} r={8} />
    <circle className='cub-dummy__amber' cx={274} cy={78} r={8} />
  </>
);

type Props = Partial<CubState> & {
  done?: PartId[]; // 渡すと、含まれない部品を線だけにする
  isColored?: boolean; // 本物に近い色を付ける。ロード画面の案で使う
};

export const DummyCub = ({ view = 'diagonal', light, blinker, running, done, isColored }: Props) => {
  const pose = POSES[view];
  const flags = [
    'cub-dummy',
    isColored && 'cub-dummy--colored',
    light && 'cub-dummy--light',
    blinker && 'cub-dummy--blinker',
    running && 'cub-dummy--running'
  ];
  return (
    <div className={flags.filter(Boolean).join(' ')}>
      <svg viewBox={`0 0 ${DUMMY_WIDTH} ${DUMMY_HEIGHT}`} role='img' aria-label={`バイクのダミー（${labelOf(view)}）`}>
        <path className='cub-dummy__road' d='M-400 326H900' />
        <g className='cub-dummy__pose' style={{ transform: pose.transform, transformOrigin: pose.origin }}>
          {pose.shape === 'side' ? <SideShape done={done} /> : <FrontShape isBack={view === 'back'} />}
        </g>
      </svg>
    </div>
  );
};

/** 要素の大きさ。引き出し線の座標を決めるのに使う */
export const useSize = (ref: RefObject<HTMLElement | null>) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
};

export type Pace = 'even' | 'measured';
export type Progress = { done: PartId[]; percent: number; current: string; isFinished: boolean };

const LOAD_TIME = 4000;

/** 読み込みの進み具合をまねる。全体の長さは見比べやすいよう実際より延ばしてある。measured は PARTS の cost の比で進む */
export const useFakeLoad = (pace: Pace): Progress => {
  const [count, setCount] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const total = PARTS.reduce((sum, part) => sum + part.cost, 0);
    let elapsed = 0;
    timers.current = PARTS.map((part, i) => {
      elapsed += LOAD_TIME * (pace === 'even' ? 1 / PARTS.length : part.cost / total);
      return window.setTimeout(() => setCount(i + 1), elapsed);
    });
    return () => {
      for (const timer of timers.current) window.clearTimeout(timer);
    };
  }, [pace]);
  return {
    done: PARTS.slice(0, count).map((part) => part.id),
    percent: Math.round((count / PARTS.length) * 100),
    current: PARTS[count]?.name ?? '',
    isFinished: count === PARTS.length
  };
};
