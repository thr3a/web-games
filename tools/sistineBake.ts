// /sistine の間接光を計算し、ライトマップ public/sistine/light.bin を作る。
//
// 使い方: node --import tsx ./tools/sistineBake.ts [final|preview] [作業ファイル]
//   先に tools/sistineTextures.ts でテクスチャを作っておくこと（照り返しの色に使う）。
//   形状・材質・光（src/games/sistine/ の chapel.ts, surfaces.ts など）を変えたら焼き直す。
//
// 焼き込むのは「窓からの天空光」と「太陽と天空光の照り返し」だけ。
// 太陽の直接光は実行時に平行光源と影で描くので、二重に足さないよう含めない。
//
// 計算の流れ
//   1. 面を細かいマス（テクセル）に分け、太陽と窓から直接届く光を求める
//   2. 各マスから四方へ光線を飛ばし、当たった先の明るさを集める。これを繰り返して反射を重ねる
//   3. 最後の 1 回だけ光線を大きく増やし、ざらつきを消して書き出す

import { existsSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { buildChapel, chapelMeshes } from '../src/games/sistine/chapel';
import { LIGHT, SURFACES } from '../src/games/sistine/surfaces';
import { type Bvh, buildBvh, createTracer } from './sistineBvh';
import { readImage } from './sistineImage';

const QUALITY = {
  preview: { windowSamples: 2, bounceRays: 24, bounces: 3, finalRays: 48 },
  final: { windowSamples: 10, bounceRays: 96, bounces: 4, finalRays: 640 }
};
type Quality = (typeof QUALITY)['final'];

const ALBEDO_SIZE = 128;
// 面から浮かせて光線を出す距離
const OFFSET = 0.004;
// 窓がこれより近いときは、窓の上の点を選ぶ方法だと誤差が大きいので、四方への光線で拾う
const NEAR_WINDOW = 3;
const SUN_RADIUS = 0.0047;

type Scene = {
  width: number;
  height: number;
  bvh: Bvh;
  // 三角形ごと
  lightUvs: Float32Array;
  uvs: Float32Array;
  surface: Uint8Array;
  isGlass: Uint8Array;
  // テクセルごと
  positions: Float32Array;
  normals: Float32Array;
  texels: Int32Array;
  // 材質ごとの色
  albedo: Float32Array;
  repeat: Float32Array;
  // 窓ごとの [中心, 半径]、窓のガラスの三角形 [頂点 9, 累積面積]
  windows: Float32Array;
  panes: Float32Array;
  paneRanges: Int32Array;
  // 光: 1 テクセルにつき太陽由来 1・窓由来 1 の強さ（色は albedo を掛けるので RGB で持つ）
  direct: Float32Array;
  indirect: Float32Array;
  next: Float32Array;
  cursor: Int32Array;
};

type Task = { kind: 'direct' | 'bounce'; rays: number; windowSamples: number; seed: number };
const CHANNELS = 6;
const CHUNK = 256;

const floats = (size: number) => new Float32Array(new SharedArrayBuffer(size * 4));
const ints = (size: number) => new Int32Array(new SharedArrayBuffer(size * 4));
const bytes = (size: number) => new Uint8Array(new SharedArrayBuffer(size));

// ---------------- ワーカー

const createRandom = (seed: number) => {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const runTask = (scene: Scene, task: Task) => {
  const { width, height, positions, normals, texels, direct, indirect, next, cursor } = scene;
  const traceSolid = createTracer(scene.bvh, scene.isGlass);
  const traceAll = createTracer(scene.bvh);
  const windowCount = scene.windows.length / 4;
  const [sx, sy, sz] = LIGHT.sunDirection;
  const tangent = Math.hypot(sx, sz);
  const near = new Uint8Array(windowCount);

  const directAt = (texel: number, random: () => number) => {
    const k = texel * 3;
    const nx = normals[k];
    const ny = normals[k + 1];
    const nz = normals[k + 2];
    const px = positions[k] + nx * OFFSET;
    const py = positions[k + 1] + ny * OFFSET;
    const pz = positions[k + 2] + nz * OFFSET;
    let sun = 0;
    if (nx * sx + ny * sy + nz * sz > 0) {
      const samples = 6;
      for (let i = 0; i < samples; i++) {
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(random()) * SUN_RADIUS;
        const a = Math.cos(angle) * radius;
        const b = Math.sin(angle) * radius;
        const dx = sx + (a * sz) / tangent - (b * sx * sy) / tangent;
        const dy = sy + b * tangent;
        const dz = sz - (a * sx) / tangent - (b * sz * sy) / tangent;
        const cosine = nx * dx + ny * dy + nz * dz;
        if (cosine > 0 && !traceSolid(px, py, pz, dx, dy, dz, 200, true)) sun += cosine / samples;
      }
    }
    let sky = 0;
    for (let w = 0; w < windowCount; w++) {
      const wx = scene.windows[w * 4] - px;
      const wy = scene.windows[w * 4 + 1] - py;
      const wz = scene.windows[w * 4 + 2] - pz;
      const radius = scene.windows[w * 4 + 3];
      if (Math.hypot(wx, wy, wz) < NEAR_WINDOW) continue;
      if (wx * nx + wy * ny + wz * nz < -radius) continue;
      const from = scene.paneRanges[w];
      const to = scene.paneRanges[w + 1];
      const area = scene.panes[(to - 1) * 10 + 9];
      for (let i = 0; i < task.windowSamples; i++) {
        const pick = ((i + random()) / task.windowSamples) * area;
        let pane = from;
        while (pane < to - 1 && scene.panes[pane * 10 + 9] < pick) pane++;
        const q = pane * 10;
        let u = random();
        let v = random();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        const at = (c: number) =>
          scene.panes[q + c] * (1 - u - v) + scene.panes[q + 3 + c] * u + scene.panes[q + 6 + c] * v;
        const dx = at(0) - px;
        const dy = at(1) - py;
        const dz = at(2) - pz;
        const distance = Math.hypot(dx, dy, dz);
        const cosine = (nx * dx + ny * dy + nz * dz) / distance;
        // ガラスは南北の壁に平行
        const facing = Math.abs(dx) / distance;
        if (cosine <= 0) continue;
        if (traceSolid(px, py, pz, dx / distance, dy / distance, dz / distance, distance - 0.02, true)) continue;
        sky += (cosine * facing * area) / (distance * distance) / task.windowSamples;
      }
    }
    direct[texel * 2] = sun;
    direct[texel * 2 + 1] = sky;
  };

  const bounceAt = (texel: number, random: () => number) => {
    const k = texel * 3;
    const nx = normals[k];
    const ny = normals[k + 1];
    const nz = normals[k + 2];
    const px = positions[k] + nx * OFFSET;
    const py = positions[k + 1] + ny * OFFSET;
    const pz = positions[k + 2] + nz * OFFSET;
    for (let w = 0; w < windowCount; w++) {
      const distance = Math.hypot(
        scene.windows[w * 4] - px,
        scene.windows[w * 4 + 1] - py,
        scene.windows[w * 4 + 2] - pz
      );
      near[w] = distance < NEAR_WINDOW ? 1 : 0;
    }
    // 法線を軸にした座標
    const sign = nz >= 0 ? 1 : -1;
    const a = -1 / (sign + nz);
    const b = nx * ny * a;
    const t1x = 1 + sign * nx * nx * a;
    const t1y = sign * b;
    const t1z = -sign * nx;
    const t2x = b;
    const t2y = sign + ny * ny * a;
    const t2z = -ny;
    const sum = [0, 0, 0, 0, 0, 0];
    const side = Math.max(1, Math.round(Math.sqrt(task.rays)));
    const total = side * side;
    for (let i = 0; i < total; i++) {
      const r = Math.sqrt(((i % side) + random()) / side);
      const angle = ((Math.floor(i / side) + random()) / side) * Math.PI * 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      const z = Math.sqrt(Math.max(0, 1 - r * r));
      const dx = t1x * x + t2x * y + nx * z;
      const dy = t1y * x + t2y * y + ny * z;
      const dz = t1z * x + t2z * y + nz * z;
      const hit = traceAll(px, py, pz, dx, dy, dz, 200, false);
      if (!hit) continue;
      const t = hit.triangle;
      if (scene.isGlass[t]) {
        const window = scene.isGlass[t] - 1;
        // 放射照度 = π × 平均の放射輝度。窓は明るさ 1 として数える。
        if (near[window]) for (let c = 3; c < 6; c++) sum[c] += Math.PI;
        continue;
      }
      const w0 = 1 - hit.u - hit.v;
      const lu = scene.lightUvs[t * 6] * w0 + scene.lightUvs[t * 6 + 2] * hit.u + scene.lightUvs[t * 6 + 4] * hit.v;
      const lv = scene.lightUvs[t * 6 + 1] * w0 + scene.lightUvs[t * 6 + 3] * hit.u + scene.lightUvs[t * 6 + 5] * hit.v;
      const target =
        Math.min(height - 1, Math.floor(lv * height)) * width + Math.min(width - 1, Math.floor(lu * width));
      // 裏側から当たった面は光を返さない
      const facing = normals[target * 3] * dx + normals[target * 3 + 1] * dy + normals[target * 3 + 2] * dz;
      if (facing > 0.02) continue;
      const m = scene.surface[t];
      const u =
        (scene.uvs[t * 6] * w0 + scene.uvs[t * 6 + 2] * hit.u + scene.uvs[t * 6 + 4] * hit.v) * scene.repeat[m * 2];
      const v =
        (scene.uvs[t * 6 + 1] * w0 + scene.uvs[t * 6 + 3] * hit.u + scene.uvs[t * 6 + 5] * hit.v) *
        scene.repeat[m * 2 + 1];
      const tx = Math.min(ALBEDO_SIZE - 1, Math.floor((u - Math.floor(u)) * ALBEDO_SIZE));
      const ty = Math.min(ALBEDO_SIZE - 1, Math.floor((1 - (v - Math.floor(v))) * ALBEDO_SIZE));
      const q = (m * ALBEDO_SIZE * ALBEDO_SIZE + ty * ALBEDO_SIZE + tx) * 3;
      const sun = direct[target * 2];
      const sky = direct[target * 2 + 1];
      for (let c = 0; c < 3; c++) {
        const reflect = scene.albedo[q + c];
        sum[c] += reflect * (sun + indirect[target * CHANNELS + c]);
        sum[c + 3] += reflect * (sky + indirect[target * CHANNELS + c + 3]);
      }
    }
    for (let c = 0; c < CHANNELS; c++) next[texel * CHANNELS + c] = sum[c] / total;
  };

  const shade = task.kind === 'direct' ? directAt : bounceAt;
  while (true) {
    const start = Atomics.add(cursor, 0, CHUNK);
    if (start >= texels.length) return;
    const random = createRandom(start * 31 + task.seed * 7919);
    const end = Math.min(texels.length, start + CHUNK);
    for (let i = start; i < end; i++) shade(texels[i], random);
  }
};

// ---------------- 準備

const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

const createScene = (): Scene & { patches: ReturnType<typeof buildChapel>['patches'] } => {
  const chapel = buildChapel();
  const { patches, atlas } = chapel;
  const meshes = chapelMeshes(chapel);
  const names = meshes.map((mesh) => mesh.material);
  const triangleCount = meshes.reduce((sum, mesh) => sum + mesh.indices.length / 3, 0);
  const vertices = new Float32Array(triangleCount * 9);
  const lightUvs = floats(triangleCount * 6);
  const uvs = floats(triangleCount * 6);
  const surface = bytes(triangleCount);
  const isGlass = bytes(triangleCount);
  const glass: number[] = [];
  let t = 0;
  meshes.forEach((mesh, m) => {
    for (let i = 0; i < mesh.indices.length; i += 3, t++) {
      for (let c = 0; c < 3; c++) {
        const k = mesh.indices[i + c];
        vertices.set(mesh.positions.subarray(k * 3, k * 3 + 3), t * 9 + c * 3);
        lightUvs.set(mesh.lightUvs.subarray(k * 2, k * 2 + 2), t * 6 + c * 2);
        uvs.set(mesh.uvs.subarray(k * 2, k * 2 + 2), t * 6 + c * 2);
      }
      surface[t] = m;
      if (mesh.material === 'glass') glass.push(t);
    }
  });

  // ガラスの三角形を窓ごとにまとめる
  const windowKeys = new Map<string, number[]>();
  for (const index of glass) {
    const x = vertices[index * 9];
    const z = (vertices[index * 9 + 2] + vertices[index * 9 + 5] + vertices[index * 9 + 8]) / 3;
    const key = `${Math.sign(x)}:${Math.floor((z + 20.45) / (40.9 / 6))}`;
    const list = windowKeys.get(key);
    if (list) list.push(index);
    else windowKeys.set(key, [index]);
  }
  const windows = floats(windowKeys.size * 4);
  const panes = floats(glass.length * 10);
  const paneRanges = ints(windowKeys.size + 1);
  let pane = 0;
  [...windowKeys.values()].forEach((list, w) => {
    let area = 0;
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (const index of list) {
      isGlass[index] = w + 1;
      const p = vertices.subarray(index * 9, index * 9 + 9);
      panes.set(p, pane * 10);
      const ux = [p[3] - p[0], p[4] - p[1], p[5] - p[2]];
      const vx = [p[6] - p[0], p[7] - p[1], p[8] - p[2]];
      area +=
        Math.hypot(ux[1] * vx[2] - ux[2] * vx[1], ux[2] * vx[0] - ux[0] * vx[2], ux[0] * vx[1] - ux[1] * vx[0]) / 2;
      panes[pane * 10 + 9] = area;
      pane++;
      for (let c = 0; c < 9; c++) {
        low[c % 3] = Math.min(low[c % 3], p[c]);
        high[c % 3] = Math.max(high[c % 3], p[c]);
      }
    }
    paneRanges[w + 1] = pane;
    windows.set(
      [...low.map((value, c) => (value + high[c]) / 2), Math.hypot(...low.map((v, c) => high[c] - v)) / 2],
      w * 4
    );
  });

  // 照り返しの色
  const albedo = floats(names.length * ALBEDO_SIZE * ALBEDO_SIZE * 3);
  const repeat = floats(names.length * 2);
  names.forEach((name, m) => {
    const surfaceInfo = SURFACES[name];
    if (!surfaceInfo) throw new Error(`材質の定義がありません: ${name}`);
    repeat.set(surfaceInfo.repeat ?? [1, 1], m * 2);
    const path = `public/sistine/${surfaceInfo.texture}.webp`;
    const exists = surfaceInfo.texture !== undefined && existsSync(path);
    if (surfaceInfo.texture && !exists) console.warn(`画像がないので灰色で代用します: ${path}`);
    const image = exists ? readImage(path, ALBEDO_SIZE, ALBEDO_SIZE).data : null;
    const color = surfaceInfo.color ?? [1, 1, 1];
    for (let i = 0; i < ALBEDO_SIZE * ALBEDO_SIZE * 3; i++) {
      const texture = image ? toLinear(image[i]) : surfaceInfo.texture ? 0.4 : 1;
      albedo[m * ALBEDO_SIZE * ALBEDO_SIZE * 3 + i] = Math.min(0.88, texture * color[i % 3]);
    }
  });

  // テクセルの位置と法線
  const { width, height } = atlas;
  const positions = floats(width * height * 3);
  const normals = floats(width * height * 3);
  const list: number[] = [];
  for (const patch of patches) {
    const { rect, columns, rows } = patch;
    const locate = (lines: Float32Array, value: number) => {
      let i = 0;
      while (i < lines.length - 2 && lines[i + 1] < value) i++;
      const span = lines[i + 1] - lines[i];
      return { i, t: span > 0 ? (value - lines[i]) / span : 0 };
    };
    // 端の点は隣の面に埋もれやすいので、ほんの少し内側へ寄せる
    const inset = (index: number, size: number) => {
      const margin = Math.min(0.2, 0.3 / size);
      return margin + (index / (size - 1)) * (1 - margin * 2);
    };
    for (let y = 0; y < rect.height; y++) {
      const row = locate(patch.lightV, inset(y, rect.height));
      for (let x = 0; x < rect.width; x++) {
        const column = locate(patch.lightU, inset(x, rect.width));
        const texel = (rect.y + y) * width + rect.x + x;
        const corner = [
          [row.i * columns + column.i, (1 - column.t) * (1 - row.t)],
          [row.i * columns + column.i + 1, column.t * (1 - row.t)],
          [Math.min(rows - 1, row.i + 1) * columns + column.i, (1 - column.t) * row.t],
          [Math.min(rows - 1, row.i + 1) * columns + column.i + 1, column.t * row.t]
        ];
        const n = [0, 0, 0];
        for (const [k, weight] of corner) {
          for (let c = 0; c < 3; c++) {
            positions[texel * 3 + c] += patch.positions[k * 3 + c] * weight;
            n[c] += patch.normals[k * 3 + c] * weight;
          }
        }
        const length = Math.hypot(...n) || 1;
        for (let c = 0; c < 3; c++) normals[texel * 3 + c] = n[c] / length;
        list.push(texel);
      }
    }
  }
  const texels = ints(list.length);
  texels.set(list);
  return {
    width,
    height,
    bvh: buildBvh(vertices),
    lightUvs,
    uvs,
    surface,
    isGlass,
    positions,
    normals,
    texels,
    albedo,
    repeat,
    windows,
    panes,
    paneRanges,
    direct: floats(width * height * 2),
    indirect: floats(width * height * CHANNELS),
    next: floats(width * height * CHANNELS),
    cursor: ints(1),
    patches
  };
};

// ---------------- 仕上げと書き出し

// 光線の本数が足りずに残るざらつきを、同じ面の中だけでならす
const smoothPatches = (scene: Scene, patches: ReturnType<typeof buildChapel>['patches'], data: Float32Array) => {
  const kernel = [1, 4, 6, 4, 1];
  const source = data.slice();
  for (const { rect } of patches) {
    if (Math.min(rect.width, rect.height) < 6) continue;
    for (let y = 0; y < rect.height; y++) {
      for (let x = 0; x < rect.width; x++) {
        const to = ((rect.y + y) * scene.width + rect.x + x) * CHANNELS;
        for (let c = 0; c < CHANNELS; c++) {
          let sum = 0;
          let weight = 0;
          for (let j = -2; j <= 2; j++) {
            for (let i = -2; i <= 2; i++) {
              if (x + i < 0 || y + j < 0 || x + i >= rect.width || y + j >= rect.height) continue;
              const k = kernel[i + 2] * kernel[j + 2];
              sum += source[((rect.y + y + j) * scene.width + rect.x + x + i) * CHANNELS + c] * k;
              weight += k;
            }
          }
          data[to + c] = sum / weight;
        }
      }
    }
  }
};

// 1 テクセル 4 バイトの HDR 形式（RGB9E5）
const packRgb9e5 = (r: number, g: number, b: number) => {
  const limit = 65408;
  const [cr, cg, cb] = [r, g, b].map((value) => Math.min(limit, Math.max(0, value)));
  const peak = Math.max(cr, cg, cb);
  let exponent = Math.max(-16, peak > 0 ? Math.floor(Math.log2(peak)) : -16) + 16;
  let scale = 2 ** (exponent - 24);
  if (Math.floor(peak / scale + 0.5) === 512) {
    exponent++;
    scale *= 2;
  }
  const bits = (value: number) => Math.floor(value / scale + 0.5);
  return ((exponent << 27) | (bits(cb) << 18) | (bits(cg) << 9) | bits(cr)) >>> 0;
};

const main = async (quality: Quality, output: string) => {
  const start = Date.now();
  const log = (message: string) => console.log(`${((Date.now() - start) / 1000).toFixed(1)} 秒: ${message}`);
  const { patches, ...scene } = createScene();
  log(`${scene.width}×${scene.height}、${scene.texels.length} テクセル、${scene.surface.length} 三角形`);

  const count = Math.max(1, availableParallelism() - 2);
  const workers = Array.from(
    { length: count },
    () => new Worker(fileURLToPath(import.meta.url), { workerData: scene, execArgv: ['--import', 'tsx'] })
  );
  const runAll = (task: Task) => {
    Atomics.store(scene.cursor, 0, 0);
    return Promise.all(
      workers.map(
        (worker) =>
          new Promise<void>((resolve, reject) => {
            worker.once('message', () => resolve());
            worker.once('error', reject);
            worker.postMessage(task);
          })
      )
    );
  };
  await runAll({ kind: 'direct', rays: 0, windowSamples: quality.windowSamples, seed: 1 });
  log('直接光');
  for (let i = 0; i <= quality.bounces; i++) {
    const last = i === quality.bounces;
    const rays = last ? quality.finalRays : quality.bounceRays;
    await runAll({ kind: 'bounce', rays, windowSamples: 0, seed: i + 2 });
    smoothPatches(scene, patches, scene.next);
    scene.indirect.set(scene.next);
    log(`反射 ${i + 1} 回目（${rays} 本）`);
  }
  await Promise.all(workers.map((worker) => worker.terminate()));

  const size = scene.width * scene.height;
  const packed = new Uint32Array(size + 2);
  packed.set([scene.width, scene.height]);
  const mean = [0, 0, 0];
  for (const texel of scene.texels) {
    const at = (c: number) => scene.indirect[texel * CHANNELS + c];
    const color = [0, 1, 2].map(
      (c) => LIGHT.sun[c] * at(c) + LIGHT.window[c] * (at(c + 3) + scene.direct[texel * 2 + 1])
    );
    for (let c = 0; c < 3; c++) mean[c] += color[c] / scene.texels.length;
    packed[texel + 2] = packRgb9e5(color[0], color[1], color[2]);
  }
  // 矩形の外側の 1 テクセルに端の色を写し、縮小表示でにじまないようにする
  for (const { rect } of patches) {
    for (let y = -1; y <= rect.height; y++) {
      for (let x = -1; x <= rect.width; x++) {
        if (x >= 0 && y >= 0 && x < rect.width && y < rect.height) continue;
        const cx = Math.min(rect.width - 1, Math.max(0, x));
        const cy = Math.min(rect.height - 1, Math.max(0, y));
        packed[(rect.y + y) * scene.width + rect.x + x + 2] = packed[(rect.y + cy) * scene.width + rect.x + cx + 2];
      }
    }
  }
  writeFileSync(output, new Uint8Array(packed.buffer));
  log(`${output} を書き出し（平均の放射照度 ${mean.map((value) => value.toFixed(2)).join(', ')}）`);
};

if (isMainThread) {
  const [mode = 'final', output = 'public/sistine/light.bin'] = process.argv.slice(2);
  await main(mode === 'preview' ? QUALITY.preview : QUALITY.final, output);
} else {
  parentPort?.on('message', (task: Task) => {
    runTask(workerData, task);
    parentPort?.postMessage('done');
  });
}
