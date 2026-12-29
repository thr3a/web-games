import { useEffect, useRef, useState } from 'react';
import { createGame, type Game, measureLoop } from '../games/illumination/game';
import { PLANS, type PlanId } from '../games/illumination/plans';
import './Illumination.css';

const describeLoop = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes}分` : `${minutes}分${rest}秒`;
};

const Illumination = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [planId, setPlanId] = useState<PlanId>('A');
  const [isOverhead, setIsOverhead] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const game = createGame(containerRef.current, setIsLocked);
    gameRef.current = game;
    return () => {
      gameRef.current = null;
      game.dispose();
    };
  }, []);

  useEffect(() => {
    gameRef.current?.setPlan(planId);
  }, [planId]);

  useEffect(() => {
    gameRef.current?.setOverhead(isOverhead);
  }, [isOverhead]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'KeyM') setIsOverhead((current) => !current);
      const plan = PLANS.find((_, index) => event.code === `Digit${index + 1}`);
      if (plan) setPlanId(plan.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const plan = PLANS.find((item) => item.id === planId) ?? PLANS[0];
  const loop = measureLoop(plan);

  return (
    <main className='illumination'>
      <div ref={containerRef} className='illumination__view' />
      <section className='illumination__panel' aria-label='マップの切り替え'>
        <div className='illumination__plans'>
          {PLANS.map((item, index) => (
            <button key={item.id} type='button' aria-pressed={item.id === planId} onClick={() => setPlanId(item.id)}>
              <kbd>{index + 1}</kbd>
              {item.name}
            </button>
          ))}
        </div>
        <p>{plan.summary}</p>
        <p className='illumination__loop'>
          一周 約{loop.meters}m、歩いて約{describeLoop(loop.seconds)}
        </p>
        <button type='button' aria-pressed={isOverhead} onClick={() => setIsOverhead(!isOverhead)}>
          <kbd>M</kbd>
          {isOverhead ? '街に戻る' : '上から見る'}
        </button>
      </section>
      {!isOverhead && (
        <p className='illumination__help'>
          <span>WASD 歩く</span>
          <span>Shift 早歩き</span>
          <span>矢印キー 視点</span>
          <span>{isLocked ? 'Esc マウス解除' : '画面をクリック マウスで視点'}</span>
        </p>
      )}
    </main>
  );
};

export default Illumination;
