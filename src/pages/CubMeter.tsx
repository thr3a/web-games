import './CubMeter.css';

type Props = {
  percent: number;
  label: string;
  isFinished: boolean;
};

const START_ANGLE = -120;
const ANGLE_PER_PERCENT = 2.4;
const TICKS = Array.from({ length: 13 }, (_, i) => i);

/** カブのロード画面。針が 0 から 100 へ振れ、終わるとメーターへ飛び込むように消える */
const CubMeter = ({ percent, label, isFinished }: Props) => {
  return (
    <div className={isFinished ? 'cub-meter is-finished' : 'cub-meter'}>
      <div className='cub-meter__cover'>
        <div className='cub-meter__dial'>
          <svg viewBox='0 0 300 300' aria-hidden='true'>
            <circle className='cub-meter__rim' cx={150} cy={150} r={146} />
            <circle className='cub-meter__face' cx={150} cy={150} r={132} />
            {TICKS.map((i) => (
              <path
                key={i}
                className={i % 3 === 0 ? 'cub-meter__tick cub-meter__tick--large' : 'cub-meter__tick'}
                d={i % 3 === 0 ? 'M150 28v22' : 'M150 28v12'}
                transform={`rotate(${START_ANGLE + i * 20} 150 150)`}
              />
            ))}
            {[0, 25, 50, 75, 100].map((value) => {
              const angle = ((START_ANGLE + value * ANGLE_PER_PERCENT) * Math.PI) / 180;
              return (
                <text key={value} x={150 + Math.sin(angle) * 82} y={157 - Math.cos(angle) * 82}>
                  {value}
                </text>
              );
            })}
            <rect className='cub-meter__window' x={108} y={204} width={84} height={34} rx={5} />
            <text className='cub-meter__count' x={150} y={229}>
              {percent}%
            </text>
          </svg>
          {/* 計算で画面が固まる間も針が止まらないよう、盤面とは別の要素にして GPU に動かさせる */}
          <svg
            className='cub-meter__needle'
            viewBox='0 0 300 300'
            aria-hidden='true'
            style={{ transform: `rotate(${START_ANGLE + percent * ANGLE_PER_PERCENT}deg)` }}
          >
            <path d='M146 168l2-122h4l2 122z' />
            <circle cx={150} cy={150} r={13} />
          </svg>
        </div>
        <p role='status'>{label}</p>
      </div>
    </div>
  );
};

export default CubMeter;
