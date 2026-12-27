// クリックした所の絵を、壁からはがせる 1 枚のシートとして切り出す
import * as THREE from 'three';
import { judgmentTop, judgmentUv, POPE, POPE_CELLS } from './chapel';
import { BAY, HALF_LENGTH, HALF_WIDTH, JUDGMENT_BOTTOM_Y, LUNETTE_TOP_Y } from './dims';
import { isFresco } from './paintings';

export const SHEET_GRID = 32;

// 格子の点ごとの値を、下の段から順に並べたもの
export type Sheet = {
  // 壁の上での位置
  start: number[];
  // はがして平らにしたときの位置（中心が原点、m）
  flat: number[];
  uv: number[];
  // 絵がある点は 1、ない点は 0
  solid: number[];
  width: number;
  height: number;
};

export type PaintingHit = {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  mesh: THREE.Mesh;
  material: string;
  uv: THREE.Vector2;
};
type Size = [width: number, height: number];
type Basis = { right: THREE.Vector3; up: THREE.Vector3 };

const vector = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const fillGrid = ([width, height]: Size, write: (sheet: Sheet, u: number, v: number) => void) => {
  const sheet: Sheet = { start: [], flat: [], uv: [], solid: [], width, height };
  for (let j = 0; j <= SHEET_GRID; j++) {
    for (let i = 0; i <= SHEET_GRID; i++) write(sheet, i / SHEET_GRID, j / SHEET_GRID);
  }
  return sheet;
};

// ---------------- 平らな絵

const cutFresco = (mesh: THREE.Mesh) => {
  const position = mesh.geometry.getAttribute('position');
  const uv = mesh.geometry.getAttribute('uv');
  const corner = (u: number, v: number) => {
    for (let i = 0; i < uv.count; i++) {
      const isCorner = Math.abs(uv.getX(i) - u) < 0.01 && Math.abs(uv.getY(i) - v) < 0.01;
      if (isCorner) return vector(0, 0, 0).fromBufferAttribute(position, i);
    }
    return vector(0, 0, 0);
  };
  const origin = corner(0, 0);
  const right = corner(1, 0).sub(origin);
  const up = corner(0, 1).sub(origin);
  const size: Size = [right.length(), up.length()];
  return fillGrid(size, (sheet, u, v) => {
    sheet.start.push(...origin.clone().addScaledVector(right, u).addScaledVector(up, v).toArray());
    sheet.flat.push((u - 0.5) * size[0], (v - 0.5) * size[1]);
    sheet.uv.push(u, v);
    sheet.solid.push(1);
  });
};

const cutJudgment = () => {
  const middle = (JUDGMENT_BOTTOM_Y + LUNETTE_TOP_Y) / 2;
  return fillGrid([HALF_WIDTH * 2, LUNETTE_TOP_Y - JUDGMENT_BOTTOM_Y], (sheet, u, v) => {
    const x = (u * 2 - 1) * HALF_WIDTH;
    const y = JUDGMENT_BOTTOM_Y + (judgmentTop(x) - JUDGMENT_BOTTOM_Y) * v;
    sheet.start.push(x, y, -HALF_LENGTH);
    sheet.flat.push(x, y - middle);
    sheet.uv.push(...judgmentUv([x, y, -HALF_LENGTH]));
    sheet.solid.push(1);
  });
};

// ---------------- 曲面の絵

// 近くの三角形だけの形を作る。天井全体を何度も調べると重いため。
const extractNearby = (mesh: THREE.Mesh, center: THREE.Vector3, reach: number) => {
  const position = mesh.geometry.getAttribute('position');
  const index = mesh.geometry.getIndex();
  const kept: number[] = [];
  const p = vector(0, 0, 0);
  for (let i = 0; index && i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (triangle.some((k) => p.fromBufferAttribute(position, k).distanceTo(center) < reach)) kept.push(...triangle);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('uv', mesh.geometry.getAttribute('uv'));
  geometry.setIndex(kept);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
};

// 絵のない点が残らなくなるまで、いちばん欠けの多い辺から削る。戻り値は格子に対する割合。
const trim = (solid: number[]) => {
  const row = SHEET_GRID + 1;
  let [left, right, bottom, top] = [0, SHEET_GRID, 0, SHEET_GRID];
  const gaps = (from: number, step: number, count: number) => {
    let sum = 0;
    for (let i = 0; i <= count; i++) sum += 1 - solid[from + step * i];
    return sum / (count + 1);
  };
  while (right - left > 8 && top - bottom > 8) {
    const sides = [
      gaps(bottom * row + left, row, top - bottom),
      gaps(bottom * row + right, row, top - bottom),
      gaps(bottom * row + left, 1, right - left),
      gaps(top * row + left, 1, right - left)
    ];
    const worst = Math.max(...sides);
    if (worst === 0) break;
    if (sides[0] === worst) left++;
    else if (sides[1] === worst) right--;
    else if (sides[2] === worst) bottom++;
    else top--;
  }
  return { left: left / SHEET_GRID, right: right / SHEET_GRID, bottom: bottom / SHEET_GRID, top: top / SHEET_GRID };
};

// 切り出す平面から、これより離れた面は別の場所とみなす（m）
const SURFACE_DEPTH = 3.2;
// 三角形の継ぎ目の点を取りこぼさないための余裕
const EDGE = 1e-4;

type Region = { mesh: THREE.Mesh; center: THREE.Vector3; normal: THREE.Vector3; size: Size };

// 曲面を真正面から見て、平らな 1 枚に写し取る。
// 格子の点ごとにレイを飛ばすとクリックのたびに止まって見えるので、三角形の方を平面に投影し、中に入る点を埋める。
const cutSurface = (region: Region, { right, up }: Basis, canTrim = true): Sheet => {
  const { mesh, center, normal, size } = region;
  const [width, height] = size;
  const sheet = fillGrid(size, (out, u, v) => {
    const [x, y] = [(u - 0.5) * width, (v - 0.5) * height];
    out.start.push(...center.clone().addScaledVector(right, x).addScaledVector(up, y).toArray());
    out.flat.push(x, y);
    out.uv.push(0, 0);
    out.solid.push(0);
  });

  const position = mesh.geometry.getAttribute('position');
  const uv = mesh.geometry.getAttribute('uv');
  const index = mesh.geometry.getIndex();
  const nearestDepth = new Float32Array(sheet.solid.length).fill(-SURFACE_DEPTH);
  const p = vector(0, 0, 0);
  // 格子を単位とする平面上の位置と、手前への高さ（m）
  const project = (k: number) => {
    p.fromBufferAttribute(position, k).sub(center);
    return {
      k,
      x: (p.dot(right) / width + 0.5) * SHEET_GRID,
      y: (p.dot(up) / height + 0.5) * SHEET_GRID,
      depth: p.dot(normal)
    };
  };
  for (let i = 0; index && i < index.count; i += 3) {
    const a = project(index.getX(i));
    const b = project(index.getX(i + 1));
    const c = project(index.getX(i + 2));
    const fromX = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x) - EDGE));
    const toX = Math.min(SHEET_GRID, Math.floor(Math.max(a.x, b.x, c.x) + EDGE));
    const fromY = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - EDGE));
    const toY = Math.min(SHEET_GRID, Math.floor(Math.max(a.y, b.y, c.y) + EDGE));
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (fromX > toX || fromY > toY || Math.abs(area) < 1e-9) continue;
    for (let y = fromY; y <= toY; y++) {
      for (let x = fromX; x <= toX; x++) {
        // 三角形の中での重み。b と c の分を求め、残りが a。
        const wb = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area;
        const wc = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area;
        const wa = 1 - wb - wc;
        if (wa < -EDGE || wb < -EDGE || wc < -EDGE) continue;
        const depth = a.depth * wa + b.depth * wb + c.depth * wc;
        const at = y * (SHEET_GRID + 1) + x;
        // 重なっていれば、手前の面を使う
        if (depth <= nearestDepth[at] || depth > SURFACE_DEPTH) continue;
        nearestDepth[at] = depth;
        sheet.solid[at] = 1;
        sheet.uv[at * 2] = uv.getX(a.k) * wa + uv.getX(b.k) * wb + uv.getX(c.k) * wc;
        sheet.uv[at * 2 + 1] = uv.getY(a.k) * wa + uv.getY(b.k) * wb + uv.getY(c.k) * wc;
      }
    }
  }
  sheet.solid.forEach((solid, at) => {
    if (solid === 0) return;
    for (const [axis, value] of normal.toArray().entries()) sheet.start[at * 3 + axis] += value * nearestDepth[at];
  });

  if (!canTrim || !sheet.solid.includes(0)) return sheet;
  const box = trim(sheet.solid);
  const moved = center
    .clone()
    .addScaledVector(right, ((box.left + box.right) / 2 - 0.5) * width)
    .addScaledVector(up, ((box.bottom + box.top) / 2 - 0.5) * height);
  const trimmed: Size = [width * (box.right - box.left), height * (box.top - box.bottom)];
  return cutSurface({ ...region, center: moved, size: trimmed }, { right, up }, false);
};

// 絵を正しい向きで見たときの右と上。壁は上が真上。
// 天井の中央は祭壇に向かって見上げた向き、側面の人物は天井の中央側が上になる。
// 三角形の区画は面がほぼ水平で向きから側面と分からないので、体の向き（heading）を渡す。
const uprightBasis = (normal: THREE.Vector3, facing?: number): Basis => {
  const forward = normal.clone().negate();
  const isSide = Math.hypot(forward.x, forward.z) > 0.4;
  const heading = facing ?? (isSide ? Math.atan2(-forward.x, -forward.z) : 0);
  const up = vector(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(forward.y);
  up.y += 1 - Math.abs(forward.y);
  const right = forward.clone().cross(up).normalize();
  return { right, up: right.clone().cross(forward) };
};

// 周りを含めた面の向き。1 枚の三角形の向きだと、曲面や細かい段差で傾いてしまう。
const averageNormal = (mesh: THREE.Mesh, point: THREE.Vector3, normal: THREE.Vector3, spread: number) => {
  const { right, up } = uprightBasis(normal);
  const raycaster = new THREE.Raycaster();
  const nearby = extractNearby(mesh, point, spread + 1.5);
  const into = normal.clone().negate();
  const sample = (axis: THREE.Vector3, distance: number) => {
    const flat = point.clone().addScaledVector(axis, distance);
    raycaster.set(flat.clone().addScaledVector(normal, Math.max(0.5, spread * 1.5)), into);
    const found = raycaster.intersectObject(nearby, false).at(0);
    if (!found) return flat;
    const depth = THREE.MathUtils.clamp(found.point.sub(flat).dot(normal), -spread, spread);
    return flat.addScaledVector(normal, depth);
  };
  const across = sample(right, spread).sub(sample(right, -spread));
  const along = sample(up, spread).sub(sample(up, -spread));
  nearby.geometry.dispose();
  nearby.material.dispose();
  return across.cross(along).normalize();
};

// ---------------- 天井の場面

// 天井の中央に並ぶ 9 場面の範囲。天井写真を床に投影した図から、描かれた枠の内側を読み取った値（入口側から順）。
type Scene = { left: number; right: number; from: number; to: number };
const SCENES: Scene[] = [
  { left: -1.45, right: 1.4, from: 12.78, to: 14.58 },
  { left: -2.8, right: 2.85, from: 8.78, to: 11.82 },
  { left: -1.48, right: 1.55, from: 5.92, to: 7.8 },
  { left: -2.8, right: 2.85, from: 2.06, to: 4.88 },
  { left: -1.35, right: 1.45, from: -0.92, to: 0.98 },
  { left: -2.75, right: 2.78, from: -4.95, to: -2.05 },
  { left: -1.35, right: 1.5, from: -7.55, to: -5.95 },
  { left: -2.85, right: 2.75, from: -11.5, to: -8.88 },
  { left: -1.35, right: 1.4, from: -14.4, to: -12.52 }
];
// 側面では、巫女と預言者がベイの境目に、三角形の区画がその間に並ぶ
const SEERS = { z: [-2, -1, 0, 1, 2].map((i) => i * BAY), x: 4.5, reach: 1.8, size: [3.9, 4.3] satisfies Size };
const SPANDRELS = { z: [-1.5, -0.5, 0.5, 1.5].map((i) => i * BAY), x: 5.05, size: [4.6, 3.6] satisfies Size };
const SIDE = { minX: 2.85, maxX: 6.4 };
// 両端の壁の上にいる預言者（祭壇側がヨナ、入口側がゼカリヤ）
const END_SEERS = { z: 18.3, minZ: 15.6, halfWidth: 2, size: [4, 4.4] satisfies Size };

const nearest = (values: number[], at: number) =>
  values.reduce((best, value) => (Math.abs(value - at) < Math.abs(best - at) ? value : best));

// 部屋の内側から見上げた所を中心に切り出す。heading は、絵を正しい向きで見る人の体の向き。
const cutOverhead = (mesh: THREE.Mesh, x: number, z: number, size: Size, heading: number) => {
  const above = new THREE.Raycaster(vector(x, 12, z), vector(0, 1, 0));
  const found = above.intersectObject(mesh, false).at(0);
  if (!found?.face) return null;
  const normal = averageNormal(mesh, found.point, found.face.normal, 1.2);
  return cutSurface({ mesh, center: found.point, normal, size }, uprightBasis(normal, heading));
};

const cutCeilingScene = ({ mesh, point }: PaintingHit): Sheet | null => {
  const { x, z } = point;
  const scene = SCENES.find(({ left, right, from, to }) => x > left && x < right && z > from && z < to);
  if (scene) {
    const center = vector((scene.left + scene.right) / 2, 20.4, (scene.from + scene.to) / 2);
    const normal = vector(0, -1, 0);
    const size: Size = [scene.right - scene.left, scene.to - scene.from];
    return cutSurface({ mesh, center, normal, size }, uprightBasis(normal));
  }
  const distance = Math.abs(x);
  if (Math.abs(z) > END_SEERS.minZ) {
    if (distance > END_SEERS.halfWidth) return null;
    return cutOverhead(mesh, 0, Math.sign(z) * END_SEERS.z, END_SEERS.size, z > 0 ? Math.PI : 0);
  }
  if (distance < SIDE.minX || distance > SIDE.maxX) return null;
  const heading = (-Math.sign(x) * Math.PI) / 2;
  const seer = nearest(SEERS.z, z);
  if (Math.abs(z - seer) < SEERS.reach) return cutOverhead(mesh, Math.sign(x) * SEERS.x, seer, SEERS.size, heading);
  return cutOverhead(mesh, Math.sign(x) * SPANDRELS.x, nearest(SPANDRELS.z, z), SPANDRELS.size, heading);
};

// 教皇像は 1 体ずつ。クリックした所の UV から、像の中心を求める。
const cutPope = ({ mesh, point, normal, uv }: PaintingHit) => {
  const basis = uprightBasis(normal);
  const across = (((uv.x * POPE_CELLS) % 1) - POPE.margin) / (1 - POPE.margin * 2);
  const center = point.clone().addScaledVector(basis.right, (0.5 - across) * POPE.width);
  center.y = (POPE.bottom + POPE.top) / 2;
  // 縁ちょうどだと面を外れることがあるので、わずかに内側を使う
  const size: Size = [POPE.width * 0.995, (POPE.top - POPE.bottom) * 0.995];
  return cutSurface({ mesh, center, normal, size }, basis);
};

export const cutSheet = (hit: PaintingHit): Sheet => {
  const { mesh, material, point } = hit;
  if (isFresco(material)) return cutFresco(mesh);
  if (material === 'judgment') return cutJudgment();
  if (material === 'popes') return cutPope(hit);
  const scene = material === 'ceiling' ? cutCeilingScene(hit) : null;
  if (scene) return scene;
  // 決まった場面でない所は、クリックした所を中心に切り出す
  const normal = averageNormal(mesh, point, hit.normal, 0.9);
  return cutSurface({ mesh, center: point, normal, size: [3.6, 3.6] }, uprightBasis(normal));
};
