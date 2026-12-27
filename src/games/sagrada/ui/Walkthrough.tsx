// 3D の堂内と、その上に重ねるボタン類。

import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { sagrada, type ViewName } from '../sagrada';
import { createStudio, type Studio } from '../studio/studio';
import type { Lighting } from '../types';
import { LIGHTING_NAMES, LIGHTINGS, readAddress, VIEW_NAMES, writeAddress } from './address';
import { FloorPlan } from './FloorPlan';
import { Guide } from './Guide';
import { CHURCH } from './guideText';
import { Icon, type IconName } from './Icon';
import { LoadingScreen } from './LoadingScreen';

const LIGHTING_ICONS: Record<Lighting, IconName> = { daylight: 'sun', golden: 'sunset', evening: 'moon' };
const NOTICE_TIME = 3600;
const IMAGE_WIDTH = 2400;

const download = (image: Blob, name: string) => {
  const url = URL.createObjectURL(image);
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
};

export const Walkthrough = ({ onFail }: { onFail: () => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const guideRef = useRef<HTMLDialogElement>(null);
  const saving = useRef<AbortController>(null);
  const [initial] = useState(() => readAddress(location.search));
  // 堂内に入れるようになったら入る
  const [studio, setStudio] = useState<Studio | null>(null);
  const [view, setView] = useState(initial.view);
  const [lighting, setLighting] = useState(initial.lighting);
  const [high, setHigh] = useState(initial.high);
  const [task, setTask] = useState<'quality' | 'capture' | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [looking, setLooking] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let opened: Studio | undefined;

    const fallBackToStandard = (message: string) => {
      if (disposed) return;
      setHigh(false);
      setNotice(message);
    };
    const start = async () => {
      await sagrada.prepare();
      if (disposed) return;
      opened = createStudio(canvas, sagrada, { onLook: setLooking });
      if (initial.high) {
        try {
          await opened.setQuality(true, () => fallBackToStandard('Switched to Standard detail for smoother motion.'));
        } catch {
          fallBackToStandard('High detail is unavailable on this device.');
        }
      }
      if (disposed) return;
      await opened.open(initial.lighting);
      if (disposed) return;
      opened.visit(initial.view);
      setStudio(opened);
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      onFail();
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPlanOpen(false);
    };

    canvas.addEventListener('webglcontextlost', onLost);
    window.addEventListener('keydown', onEscape);
    start().catch((error) => {
      if (disposed) return;
      console.error(error);
      onFail();
    });
    return () => {
      disposed = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      window.removeEventListener('keydown', onEscape);
      saving.current?.abort();
      opened?.dispose();
    };
  }, [initial, onFail]);

  useEffect(() => {
    if (!studio) return;
    // react-router が履歴に持たせている状態は、そのまま残す
    history.replaceState(history.state, '', location.pathname + writeAddress({ view, lighting, high }));
  }, [studio, view, lighting, high]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [notice]);

  const visit = (next: ViewName) => {
    studio?.visit(next);
    setView(next);
    setPlanOpen(false);
    canvasRef.current?.focus();
  };

  const changeView = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = VIEW_NAMES.find((name) => name === event.target.value);
    if (next) visit(next);
  };

  const changeLighting = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = LIGHTING_NAMES.find((name) => name === event.target.value);
    if (!next) return;
    studio?.setLighting(next);
    setLighting(next);
    canvasRef.current?.focus();
  };

  const changeQuality = async () => {
    if (!studio || task) return;
    setTask('quality');
    try {
      await studio.setQuality(!high);
      setHigh(!high);
    } catch {
      setNotice('Unable to change detail on this device.');
    } finally {
      setTask(null);
    }
  };

  const saveImage = async () => {
    if (!studio || task) return;
    const abort = new AbortController();
    saving.current = abort;
    setTask('capture');
    try {
      download(await studio.exportImage(IMAGE_WIDTH, abort.signal), `sagrada-${lighting}.png`);
    } catch {
      if (!abort.signal.aborted) setNotice('Unable to save this view. Try Standard detail.');
    } finally {
      setTask(null);
    }
  };

  const openGuide = () => {
    const guide = guideRef.current;
    if (!guide) return;
    guide.showModal();
    guide.scrollTop = 0;
  };

  const toolbar = (
    <div className='cat-toolbar'>
      <div className='cat-head'>
        <div>
          <h1>{CHURCH.name}</h1>
          <p>{CHURCH.city}</p>
        </div>
      </div>
      <div className='cat-tools'>
        <button
          type='button'
          className='detail-switch'
          role='switch'
          aria-label='High detail'
          aria-checked={high}
          title='High detail adds reflections and softer lighting. Uses more graphics memory.'
          disabled={task !== null}
          onClick={changeQuality}
        >
          <Icon name='sparkles' />
          <span>{task === 'quality' ? 'Loading…' : 'High detail'}</span>
          <i aria-hidden='true' />
        </button>
        <div className='cat-actions'>
          <label>
            <Icon name={LIGHTING_ICONS[lighting]} />
            <span>{LIGHTINGS[lighting]}</span>
            <Icon name='chevron' />
            <select aria-label='Lighting' disabled={task !== null} value={lighting} onChange={changeLighting}>
              {LIGHTING_NAMES.map((name) => (
                <option key={name} value={name}>
                  {LIGHTINGS[name]}
                </option>
              ))}
            </select>
          </label>
          <button type='button' disabled={task !== null} aria-label='Save image' title='Save image' onClick={saveImage}>
            <Icon name='camera' />
          </button>
        </div>
      </div>
      <button
        type='button'
        className='guide-open'
        title='Interior guide'
        aria-label='Interior guide'
        aria-haspopup='dialog'
        onClick={openGuide}
      >
        <Icon name='book' />
        <span>Guide</span>
      </button>
    </div>
  );

  const footer = (
    <div className='cat-footer'>
      <p>Drag to look around · WASD or arrows to walk · Shift to move faster</p>
      <nav className='cat-nav' aria-label='Viewpoints'>
        <button
          type='button'
          title='Floor plan'
          aria-label='Floor plan'
          aria-expanded={planOpen}
          onClick={() => setPlanOpen(!planOpen)}
        >
          <Icon name='map' />
        </button>
        {VIEW_NAMES.map((name) => (
          <button type='button' key={name} aria-pressed={name === view} onClick={() => visit(name)}>
            {name}
          </button>
        ))}
        <label>
          {view}
          <Icon name='chevron' />
          <select aria-label='Viewpoint' value={view} onChange={changeView}>
            {VIEW_NAMES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </nav>
    </div>
  );

  return (
    <>
      <main className={looking ? 'cathedral looking' : 'cathedral'}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          aria-label={`${CHURCH.name} walkthrough. Drag to look around. Move with WASD or the arrow keys.`}
          onPointerDown={() => setPlanOpen(false)}
        />
        {!studio && <LoadingScreen />}
        {studio && !looking && (
          <>
            {toolbar}
            {footer}
            {planOpen && <FloorPlan view={view} onVisit={visit} onClose={() => setPlanOpen(false)} />}
          </>
        )}
        {looking && <p className='cat-look'>Esc to release the cursor</p>}
        {studio && notice && (
          <div role='status' className='cat-note'>
            {notice}
          </div>
        )}
      </main>
      <Guide ref={guideRef} onClose={() => guideRef.current?.close()} />
    </>
  );
};
