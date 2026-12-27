// 準備ができるまで見せる画面。堂内の写真の前で、尖塔が回る。

import { type CSSProperties, useState } from 'react';
import { CHURCH } from './church';

const TURN_TIME = 4800;
const SIDES = 8;

// CSSProperties には独自の変数が無いので、使う分だけ足す
type SideStyle = CSSProperties & { '--side': number };

const sideStyle = (side: number): SideStyle => ({ '--side': side });

export const LoadingScreen = () => {
  // 画面が作り直されても、尖塔が最初の向きに戻らないようにする
  const [delay] = useState(() => -(performance.now() % TURN_TIME));
  return (
    <div className='loading opening' role='status'>
      <img
        src='/sagrada/nave.webp'
        srcSet='/sagrada/nave-640.webp 640w, /sagrada/nave.webp 1344w'
        sizes='100vw'
        fetchPriority='high'
        alt=''
      />
      <div>
        Opening {CHURCH.name}…
        <div className='spire' aria-hidden='true'>
          <div style={{ animationDuration: `${TURN_TIME}ms`, animationDelay: `${delay}ms` }}>
            {Array.from({ length: SIDES }, (_, side) => (
              <i key={side} style={sideStyle(side)} />
            ))}
            <b />
          </div>
        </div>
      </div>
    </div>
  );
};
