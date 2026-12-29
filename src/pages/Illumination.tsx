import { useEffect, useRef, useState } from 'react';
import { createCity } from '../games/illumination/city';
import { createGame } from '../games/illumination/game';
import './Illumination.css';

const Illumination = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const game = createGame(containerRef.current, setIsLocked, createCity);
    return game.dispose;
  }, []);

  return (
    <main className='illumination'>
      <div ref={containerRef} className='illumination__view' />
      <p className='illumination__help'>
        <span>WASD 歩く</span>
        <span>Shift 走る</span>
        <span>矢印キー 視点</span>
        <span>{isLocked ? 'Esc マウス解除' : '画面をクリック マウスで視点'}</span>
      </p>
    </main>
  );
};

export default Illumination;
