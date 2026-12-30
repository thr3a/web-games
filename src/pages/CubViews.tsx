import { useCallback, useEffect, useRef, useState } from 'react';
import type { ViewName } from '../games/cub/scene';
import './CubViews.css';

const VIEWS: { view: ViewName; label: string }[] = [
  { view: 'diagonal', label: '斜め' },
  { view: 'front', label: '正面' },
  { view: 'right', label: '右' },
  { view: 'left', label: '左' },
  { view: 'back', label: '後ろ' },
  { view: 'kitty', label: 'キティ' },
  { view: 'emblem', label: 'エンブレム' },
  { view: 'meter', label: 'メーター' }
];

type Props = {
  selected: ViewName | null; // 手で回した後など、どの視点とも一致しないときは null
  onSelect: (view: ViewName) => void;
};

/** 視点の一覧。幅に収まらないときは横に流せて、続きがある側に影を出す */
const CubViews = ({ selected, onSelect }: Props) => {
  const listRef = useRef<HTMLFieldSetElement>(null);
  const [more, setMore] = useState({ before: false, after: false });

  const updateMore = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const before = list.scrollLeft > 4;
    const after = list.scrollLeft + list.clientWidth < list.scrollWidth - 4;
    setMore((current) => (current.before === before && current.after === after ? current : { before, after }));
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(updateMore);
    observer.observe(list);
    return () => observer.disconnect();
  }, [updateMore]);

  // 選ばれたものを中央へ寄せて、隣の候補も見えるようにする。走るボタンから視点が変わったときにも効く
  useEffect(() => {
    const list = listRef.current;
    const button = list?.querySelector<HTMLButtonElement>(`[data-view='${selected}']`);
    if (!list || !button) return;
    list.scrollTo({ left: button.offsetLeft - (list.clientWidth - button.clientWidth) / 2 });
  }, [selected]);

  return (
    <div className='cub-views'>
      <fieldset ref={listRef} className='cub-views__list' aria-label='視点' onScroll={updateMore}>
        {VIEWS.map(({ view, label }) => (
          <button
            key={view}
            type='button'
            aria-pressed={view === selected}
            data-view={view}
            onClick={() => onSelect(view)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <span className={`cub-views__shade cub-views__shade--before${more.before ? ' is-shown' : ''}`} />
      <span className={`cub-views__shade cub-views__shade--after${more.after ? ' is-shown' : ''}`} />
    </div>
  );
};

export default CubViews;
