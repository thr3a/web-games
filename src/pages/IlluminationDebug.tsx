import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { EXHIBIT_GROUPS, EXHIBITS } from '../games/illumination/exhibits';
import { createExhibitStage, type Exhibit } from '../games/illumination/exhibits/exhibit';
import { createGame, type Game } from '../games/illumination/game';
import './Illumination.css';
import './IlluminationDebug.css';

const pathOf = (exhibit: Exhibit) => `/illumination-debug/${exhibit.id}`;

/** 案を選ぶ数字キーの表示。10番目は 0 */
const keyOf = (index: number) => String((index + 1) % 10);

const Viewer = ({ exhibit, exhibits }: { exhibit: Exhibit; exhibits: readonly Exhibit[] }) => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game>(null);
  const shownRef = useRef(exhibit);
  const [isLocked, setIsLocked] = useState(false);
  const [isOverview, setIsOverview] = useState(false);
  const index = exhibits.indexOf(exhibit);

  useEffect(() => {
    if (!containerRef.current) return;
    const game = createGame(containerRef.current, setIsLocked, () => createExhibitStage(shownRef.current));
    gameRef.current = game;
    return () => {
      gameRef.current = null;
      game.dispose();
    };
  }, []);

  useEffect(() => {
    if (shownRef.current === exhibit) return;
    shownRef.current = exhibit;
    gameRef.current?.enter(() => createExhibitStage(exhibit));
  }, [exhibit]);

  useEffect(() => {
    gameRef.current?.setOverview(isOverview);
  }, [isOverview]);

  useEffect(() => {
    const show = (next: number) => navigate(pathOf(exhibits[(next + exhibits.length) % exhibits.length]));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'KeyQ') return show(index - 1);
      if (event.code === 'KeyE') return show(index + 1);
      if (event.code === 'KeyV') return setIsOverview((current) => !current);
      const picked = exhibits.findIndex((_, i) => event.code === `Digit${keyOf(i)}`);
      if (picked >= 0) show(picked);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exhibits, index, navigate]);

  return (
    <main className='illumination'>
      <div ref={containerRef} className='illumination__view' />
      <nav className='illumination-debug__list' aria-label='イルミネーション案'>
        {exhibits.map((item, i) => (
          <button
            key={item.id}
            type='button'
            aria-current={item === exhibit}
            onClick={(event) => {
              // 選んだ後のキー操作が、ボタンではなく散歩に届くようにする
              event.currentTarget.blur();
              navigate(pathOf(item));
            }}
          >
            <kbd>{keyOf(i)}</kbd>
            {item.name}
          </button>
        ))}
      </nav>
      <p className='illumination-debug__summary'>
        <strong>{exhibit.name}</strong>
        {exhibit.summary}
      </p>
      <p className='illumination__help'>
        <span>数字・Q/E 案の切り替え</span>
        <span>V {isOverview ? '歩く視点に戻る' : '全景'}</span>
        <span>WASD 歩く</span>
        <span>Shift 走る</span>
        <span>矢印キー 視点</span>
        <span>{isLocked ? 'Esc マウス解除' : '画面をクリック マウスで視点'}</span>
      </p>
    </main>
  );
};

/** マップに追加する候補の光を、1案ずつ切り替えて見比べるページ */
const IlluminationDebug = () => {
  const { id } = useParams();
  const exhibits = EXHIBIT_GROUPS.find((group) => group.some((item) => item.id === id));
  const exhibit = exhibits?.find((item) => item.id === id);
  if (!exhibits || !exhibit) return <Navigate to={pathOf(EXHIBITS[0])} replace />;
  return <Viewer exhibit={exhibit} exhibits={exhibits} />;
};

export default IlluminationDebug;
