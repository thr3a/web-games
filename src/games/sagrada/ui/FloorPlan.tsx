// 平面図と視点の一覧。今の視点には、向いている方向を示す印を付ける。

import type { CSSProperties } from 'react';
import { sagrada, type ViewName } from '../sagrada';
import { VIEW_NAMES } from './address';
import { Icon } from './Icon';

type FloorPlanProps = { view: ViewName; onVisit: (view: ViewName) => void; onClose: () => void };

// CSSProperties には独自の変数が無いので、使う分だけ足す
type DiagramStyle = CSSProperties & { '--proportion': number };

const { outline, benches, views } = sagrada;

const across = outline.map(([x]) => x);
const along = outline.map(([, z]) => z);
const left = Math.min(...across);
const top = Math.min(...along);
const width = Math.max(...across) - left;
const height = Math.max(...along) - top;
// 図のまわりの余白。線の太さや印の大きさも、これに合わせる
const margin = Math.max(width, height) / 34;
const proportion = (width + 2 * margin) / (height + 2 * margin);
const diagramStyle: DiagramStyle = { aspectRatio: String(proportion), '--proportion': proportion };

export const FloorPlan = ({ view, onVisit, onClose }: FloorPlanProps) => {
  const [x, z, lookX, , lookZ] = views[view];
  const facing = (Math.atan2(lookX - x, z - lookZ) * 180) / Math.PI;
  return (
    <section className='cat-map' aria-label='Church floor plan'>
      <div>
        <h2>Floor plan</h2>
        <button type='button' aria-label='Close floor plan' onClick={onClose}>
          <Icon name='close' />
        </button>
      </div>
      <div className='cat-diagram' style={diagramStyle}>
        <svg
          viewBox={[left - margin, top - margin, width + 2 * margin, height + 2 * margin].join(' ')}
          aria-hidden='true'
        >
          <polygon
            points={outline.map((point) => point.join(',')).join(' ')}
            fill='#f2eee5'
            stroke='#89785f'
            strokeWidth={margin * 0.16}
          />
          {benches.map(([benchX, benchZ, long, deep]) => (
            <rect
              key={`${benchX},${benchZ}`}
              x={benchX - long / 2}
              y={benchZ - deep / 2}
              width={long}
              height={deep}
              fill='#8a7159'
            />
          ))}
          <g transform={`translate(${x} ${z}) rotate(${facing}) scale(${margin})`}>
            <path d='M0 0 L-2 -3 Q0 -4.3 2 -3Z' fill='#996728' opacity='.5' />
            <circle r='.92' fill='#996728' stroke='#fff' strokeWidth='.2' />
          </g>
        </svg>
      </div>
      <div className='cat-key'>
        {VIEW_NAMES.map((name, index) => (
          <button type='button' key={name} aria-pressed={name === view} onClick={() => onVisit(name)}>
            <span>{index + 1}</span>
            {name}
          </button>
        ))}
      </div>
    </section>
  );
};
