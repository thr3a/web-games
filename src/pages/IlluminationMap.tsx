import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  addBranch,
  addCorner,
  labelAt,
  measure,
  moveItem,
  type Rect,
  rectOf,
  removeCorner,
  removeLine,
  type Selection,
  startOf,
  turnPlace
} from '../games/illumination/mapEdit';
import {
  type Layout,
  type Line,
  type LineKind,
  MAP_PLANS,
  type MapPlan,
  PLACES,
  type Place,
  type Point,
  type Prop
} from '../games/illumination/mapPlans';
import { PLAN } from '../games/illumination/plan';
import './IlluminationMap.css';

const pathOf = (plan: MapPlan) => `/illumination-debug/map/${plan.id}`;

const RAINBOW = ['#ff2a3c', '#ff7a1c', '#ffc52e', '#3ee05a', '#22c8f0', '#2f5cff', '#a040ff', '#ff58c4'];
const LINE_NAMES = {
  road: '道',
  tunnel: '青いトンネル',
  deck: '空中回廊',
  stairs: '階段',
  avenue: '金の並木道',
  river: '川沿いの桜'
};
/** 線を描く順。場所の下に敷くものと、上に重ねるもの */
const LOWER_LINES: readonly LineKind[] = ['river', 'avenue', 'road'];
const UPPER_LINES: readonly LineKind[] = ['tunnel', 'deck', 'stairs'];
/** 名前が絵に重なる場所だけ、中心から名前までの距離を変える */
const LABEL_SHIFT: Partial<Record<Place['id'], number>> = { station: -18, plaza: 22 };
const PROP_NAMES = { ornament: 'オーナメント', cane: 'キャンディケイン', box: '光の箱' };

/** 曲がり角を通る、なめらかな曲線 */
const curve = (points: readonly Point[]) => {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  const parts = points.slice(1).map(([x, z], i) => {
    const [before, from, after] = [at(i - 1), at(i), at(i + 2)];
    const c1 = [from[0] + (x - before[0]) / 6, from[1] + (z - before[1]) / 6];
    const c2 = [x - (after[0] - from[0]) / 6, z - (after[1] - from[1]) / 6];
    return `C${c1} ${c2} ${x},${z}`;
  });
  return `M${points[0]}${parts.join('')}`;
};

const Box = ({ rect: { x0, z0, x1, z1 }, className }: { rect: Rect; className: string }) => (
  <rect x={x0} y={z0} width={x1 - x0} height={z1 - z0} className={className} />
);

/** 場所の絵。中心を原点にして、回す前の向きで描く */
const PlaceArt = ({ id }: { id: Place['id'] }) => {
  const { width, depth } = PLACES[id];
  const base = <rect x={-width / 2} y={-depth / 2} width={width} height={depth} className={`map__place map__${id}`} />;
  if (id === 'hill') {
    const band = depth / RAINBOW.length;
    return (
      <>
        {base}
        {RAINBOW.map((color, i) => (
          <rect key={color} x={-width / 2} y={-depth / 2 + band * i} width={width} height={band * 0.8} fill={color} />
        ))}
        <circle r={9} className='map__tree' />
      </>
    );
  }
  if (id === 'wisteria') {
    return (
      <>
        {base}
        <ellipse cx={-7} rx={PLAN.wisteria.rx} ry={PLAN.wisteria.rz} className='map__canopy' />
      </>
    );
  }
  if (id === 'station') return base;
  if (id === 'plaza') {
    return (
      <>
        {base}
        <circle cx={3} r={PLAN.plaza.treeRadius} className='map__fir' />
      </>
    );
  }
  if (id === 'aurora') {
    return (
      <>
        {base}
        {[-9, 0, 9].map((z) => (
          <path key={z} d={`M-42,${z}q10.5,-8 21,0t21,0t21,0t21,0`} className='map__curtain' />
        ))}
      </>
    );
  }
  return (
    <>
      {base}
      <rect x={-19} y={-11} width={58} height={22} className='map__aisle' />
      <rect x={-39} y={-22} width={20} height={44} className='map__aisle' />
      <circle cx={-34} r={7} className='map__rose' />
    </>
  );
};

const PropArt = ({ prop: { kind, size } }: { prop: Prop }) => {
  if (kind === 'ornament') return <circle r={size / 2} className='map__ornament' />;
  if (kind === 'box') return <rect x={-size / 2} y={-size / 2} width={size} height={size} className='map__box' />;
  return (
    <>
      {/* 線が細くてつかみにくいので、見えない当たり判定を重ねる */}
      <circle r={size / 2} fill='transparent' />
      <path d='M-1,3V-1a1.5,1.5 0 0 1 3,0' className='map__cane' />
    </>
  );
};

const LineArt = ({ line: { kind, width, points, isLoop }, isSelected }: { line: Line; isSelected: boolean }) => {
  const d = kind === 'tunnel' ? curve(points) : `M${points.join('L')}${isLoop ? 'Z' : ''}`;
  return (
    <>
      {isSelected && <path d={d} strokeWidth={width + 3} className='map__line map__line--selected' />}
      <path d={d} strokeWidth={width} className={`map__line map__line--${kind}`} />
      {kind === 'tunnel' && <path d={d} strokeWidth={width - 3} className='map__line map__ribs' />}
      {kind === 'stairs' && <path d={d} strokeWidth={width} className='map__line map__steps' />}
      {/* 点線の真ん中を塗りつぶし、両脇にだけ木が並んで見えるようにする */}
      {kind === 'avenue' && (
        <>
          <path d={d} strokeWidth={width - 4} className='map__line map__keyaki' />
          <path d={d} strokeWidth={width - 14} className='map__line map__line--avenue' />
        </>
      )}
      {kind === 'river' && (
        <>
          <path d={d} strokeWidth={width - 10} className='map__line map__blossoms' />
          <path d={d} strokeWidth={width - 20} className='map__line map__water' />
        </>
      )}
    </>
  );
};

type EditorProps = {
  plan: MapPlan;
  /** 編集の履歴。最後がいまの配置 */
  stack: readonly Layout[];
  onChange: (stack: readonly Layout[]) => void;
};

const Editor = ({ plan, stack, onChange }: EditorProps) => {
  const navigate = useNavigate();
  const svgRef = useRef<SVGSVGElement>(null);
  /** つかんだ時点の履歴と位置。動かすたびに、ここからのずれを当て直す */
  const grabRef = useRef<{ selection: Selection; from: Point; stack: readonly Layout[] }>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [copyResult, setCopyResult] = useState('');
  const layout = stack[stack.length - 1];
  const { toTunnel, toGates, deckLength, hillOverlook, views, stranded, overlaps } = measure(layout);
  const start = startOf(layout);
  const line = selection?.type === 'line' ? layout.lines.at(selection.index) : undefined;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') {
        event.preventDefault();
        if (stack.length > 1) onChange(stack.slice(0, -1));
        return;
      }
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'KeyR' && selection?.type === 'place') {
        onChange([...stack, turnPlace(stack[stack.length - 1], selection.id)]);
        return;
      }
      const picked = MAP_PLANS.find((_, i) => event.code === `Digit${i + 1}`);
      if (picked) navigate(pathOf(picked));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, onChange, selection, stack]);

  const pointAt = (event: PointerEvent): Point | null => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return [x, y];
  };

  const grab = (event: PointerEvent, next: Selection) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const from = pointAt(event);
    if (!from) return;
    svgRef.current?.setPointerCapture(event.pointerId);
    grabRef.current = { selection: next, from, stack };
    setSelection(next);
  };

  const drag = (event: PointerEvent) => {
    const held = grabRef.current;
    const to = pointAt(event);
    if (!held || !to) return;
    const dx = Math.round(to[0] - held.from[0]);
    const dz = Math.round(to[1] - held.from[1]);
    if (dx === 0 && dz === 0) return onChange(held.stack);
    onChange([...held.stack, moveItem(held.stack[held.stack.length - 1], held.selection, dx, dz)]);
  };

  const release = () => {
    grabRef.current = null;
  };

  const edit = (next: Layout) => onChange([...stack, next]);

  const copy = () => {
    const text = JSON.stringify({ base: plan.name, ...layout });
    navigator.clipboard.writeText(text).then(
      () => setCopyResult('コピーしました'),
      () => setCopyResult('コピーできませんでした')
    );
  };

  const selectedName = () => {
    if (!selection) return null;
    if (selection.type === 'place') return PLACES[selection.id].name;
    if (selection.type === 'prop') return PROP_NAMES[layout.props[selection.index].kind];
    return line ? LINE_NAMES[line.kind] : null;
  };

  const lineLayer = (kinds: readonly LineKind[]) =>
    kinds.flatMap((kind) =>
      layout.lines.map((item, i) =>
        item.kind === kind ? (
          <g key={i} className='map__item' onPointerDown={(event) => grab(event, { type: 'line', index: i, point: null })}>
            <LineArt line={item} isSelected={item === line} />
          </g>
        ) : null
      )
    );

  return (
    <main className='map'>
      <aside className='map__panel'>
        <h1>イルミネーション 配置案</h1>
        <nav aria-label='配置案'>
          {MAP_PLANS.map((item, i) => (
            <button
              key={item.id}
              type='button'
              aria-current={item.id === plan.id}
              onClick={() => navigate(pathOf(item))}
            >
              <kbd>{i < 9 ? i + 1 : '・'}</kbd>
              {item.name}
            </button>
          ))}
        </nav>

        <section>
          <p>{plan.aim}</p>
          <dl>
            <dt>導線</dt>
            <dd>{plan.flow}</dd>
            <dt>気になる点</dt>
            <dd>{plan.concern}</dd>
          </dl>
        </section>

        <section>
          <h2>いまの配置の目安</h2>
          <dl className='map__measures'>
            <dt>スタートから青いトンネルの入口まで</dt>
            <dd>{toTunnel === null ? 'なし' : `${toTunnel}m`}</dd>
            <dt>空中回廊の全長</dt>
            <dd>{deckLength}m</dd>
            <dt>花の丘を見下ろせる回廊の長さ</dt>
            <dd>{hillOverlook}m</dd>
            <dt>スタートから花のトンネルの入口まで</dt>
            <dd>{toGates}m</dd>
          </dl>
          <p>回廊から見下ろせる場所: {views.length > 0 ? views.join('、') : 'なし'}</p>
          <p>取り残された場所: {stranded.length > 0 ? stranded.join('、') : 'なし'}</p>
          {overlaps.length > 0 && <p className='map__warning'>重なり: {overlaps.join('、')}</p>}
        </section>

        <section>
          <h2>選択中: {selectedName() ?? 'なし'}</h2>
          <div className='map__actions'>
            {selection?.type === 'place' && (
              <button type='button' onClick={() => edit(turnPlace(layout, selection.id))}>
                90度回す（R）
              </button>
            )}
            {selection?.type === 'line' && line && (
              <>
                <button
                  type='button'
                  onClick={() => {
                    edit(addCorner(layout, selection.index));
                    setSelection({ ...selection, point: null });
                  }}
                >
                  曲がり角を足す
                </button>
                <button
                  type='button'
                  disabled={selection.point === null || line.points.length <= 2}
                  onClick={() => {
                    if (selection.point === null) return;
                    edit(removeCorner(layout, selection.index, selection.point));
                    setSelection({ ...selection, point: null });
                  }}
                >
                  選んだ角を消す
                </button>
                <button
                  type='button'
                  onClick={() => {
                    edit(addBranch(layout, selection.index, selection.point));
                    setSelection({ type: 'line', index: layout.lines.length, point: null });
                  }}
                >
                  枝を伸ばす
                </button>
                <button
                  type='button'
                  onClick={() => {
                    edit(removeLine(layout, selection.index));
                    setSelection(null);
                  }}
                >
                  線を消す
                </button>
              </>
            )}
          </div>
        </section>

        <section className='map__actions'>
          <button type='button' disabled={stack.length < 2} onClick={() => onChange(stack.slice(0, -1))}>
            1つ戻す（Ctrl+Z）
          </button>
          <button type='button' disabled={stack.length < 2} onClick={() => onChange([plan.layout])}>
            案の初期配置に戻す
          </button>
          <button type='button' onClick={copy}>
            配置をコピー
          </button>
          <output>{copyResult}</output>
        </section>
        <p className='map__hint'>
          駅や広場も含めて、すべてドラッグで動かせます。線を選ぶと出る丸で曲げられます。
        </p>
      </aside>

      <svg
        ref={svgRef}
        className='map__view'
        viewBox='-172 -142 324 276'
        onPointerDown={() => setSelection(null)}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <title>街を真上から見た配置図。上が北</title>
        {lineLayer(LOWER_LINES)}
        {layout.places.map((item) => (
          <g key={item.id} className='map__item' onPointerDown={(event) => grab(event, { type: 'place', id: item.id })}>
            <g transform={`translate(${item.x} ${item.z}) rotate(${item.turn * 90})`}>
              <PlaceArt id={item.id} />
            </g>
            {selection?.type === 'place' && selection.id === item.id && (
              <Box rect={rectOf(item)} className='map__outline' />
            )}
          </g>
        ))}
        {lineLayer(UPPER_LINES)}
        {layout.props.map((item, i) => (
          <g
            key={i}
            className='map__item'
            transform={`translate(${item.x} ${item.z})`}
            onPointerDown={(event) => grab(event, { type: 'prop', index: i })}
          >
            <PropArt prop={item} />
            {selection?.type === 'prop' && selection.index === i && (
              <circle r={item.size / 2 + 1.5} className='map__outline' />
            )}
          </g>
        ))}

        <g className='map__fixed map__labels'>
          {layout.lines.map((item, i) => {
            if (item.kind !== 'avenue' && item.kind !== 'river') return null;
            const [x, z] = labelAt(item);
            return (
              <text key={i} x={x} y={z + 2}>
                {LINE_NAMES[item.kind]}
              </text>
            );
          })}
          {layout.places.map(({ id, x, z }) => (
            <text key={id} x={x} y={z + (LABEL_SHIFT[id] ?? 16)}>
              {PLACES[id].name}
            </text>
          ))}
          {/* スタート地点。矢じりは最初に見ている東を指す */}
          <path d={`M${start.x - 4},${start.z - 4}l10,4l-10,4l3,-4z`} className='map__start' />
          <text x={start.x} y={start.z + 11}>
            スタート
          </text>
        </g>

        {selection?.type === 'line' &&
          line?.points.map(([x, z], i) => (
            <circle
              key={i}
              cx={x}
              cy={z}
              r={2.6}
              className={`map__handle ${selection.point === i ? 'map__handle--picked' : ''}`}
              onPointerDown={(event) => grab(event, { type: 'line', index: selection.index, point: i })}
            />
          ))}
      </svg>
    </main>
  );
};

/** 街の配置とルートの案を、見下ろし視点で見比べて組み替えるページ */
const IlluminationMap = () => {
  const { id } = useParams();
  /** 案ごとの編集の履歴。案を切り替えても残す */
  const [edits, setEdits] = useState<Partial<Record<string, readonly Layout[]>>>({});
  const plan = MAP_PLANS.find((item) => item.id === id);
  if (!plan) return <Navigate to={pathOf(MAP_PLANS[1])} replace />;
  return (
    <Editor
      key={plan.id}
      plan={plan}
      stack={edits[plan.id] ?? [plan.layout]}
      onChange={(stack) => setEdits((current) => ({ ...current, [plan.id]: stack }))}
    />
  );
};

export default IlluminationMap;
