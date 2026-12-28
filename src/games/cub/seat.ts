import * as THREE from 'three';
import { createRandom, drawKitty, paint } from './art';
import { COLORS, type Materials } from './materials';
import { lerp, smoothstep, spline } from './sdf';
import { part, tube, type Vec } from './shapes';

const [REAR, FRONT] = [-0.44, -0.055];
const seatTop = spline([
  [-0.44, 0.732],
  [-0.36, 0.735],
  [-0.24, 0.722],
  [-0.13, 0.72],
  [-0.055, 0.716]
]);
const seatBottom = spline([
  [-0.44, 0.64],
  [-0.34, 0.626],
  [-0.2, 0.624],
  [-0.055, 0.62]
]);
const seatWidth = spline([
  [-0.44, 0.112],
  [-0.33, 0.126],
  [-0.2, 0.118],
  [-0.055, 0.092]
]);

const ROWS = 130;
const RING = 120;
// 貼り絵の座標。横は前後方向、縦は中央の稜線から左右へ下りる道のり（メートル）。
const MAP = { width: 0.54, height: 0.46 };

// t は後端 0 から前端 1、a は上端を 0 として左右へ ±π
const seatPoint = (t: number, a: number) => {
  // 端では断面を縮めて丸くとじる
  const s = (1 - Math.cos(t * Math.PI)) / 2;
  const x = lerp(REAR, FRONT, s);
  const end = Math.min(s / 0.16, (1 - s) / 0.12, 1);
  const close = Math.max(0, 1 - (1 - end) ** 2.6) ** (1 / 2.6);
  const [high, low] = [seatTop(x), seatBottom(x)];
  const middle = lerp(low, high, 0.42);
  const [c, d] = [Math.cos(a), Math.sin(a)];
  const power = c > 0 ? 2 / 2.7 : 2 / 5;
  const rise = Math.sign(c) * Math.abs(c) ** power * (c > 0 ? high - middle : middle - low);
  const side = Math.sign(d) * Math.abs(d) ** (2 / 2.7) * seatWidth(x);
  return new THREE.Vector3(x, middle + rise * lerp(0.12, 1, close), side * lerp(0.1, 1, close));
};

type Sample = { point: THREE.Vector3; u: number; v: number };

const sampleSeat = () => {
  const grid: Sample[][] = [];
  let travel = 0;
  for (let i = 0; i <= ROWS; i++) {
    const row: Sample[] = [];
    for (let j = 0; j <= RING; j++) {
      row.push({ point: seatPoint(i / ROWS, lerp(-Math.PI, Math.PI, j / RING)), u: 0, v: 0 });
    }
    if (i > 0) travel += row[RING / 2].point.distanceTo(grid[i - 1][RING / 2].point);
    for (let step = 1; step <= RING / 2; step++) {
      for (const sign of [-1, 1]) {
        const j = RING / 2 + sign * step;
        const length = row[j].point.distanceTo(row[j - sign].point);
        row[j].v = row[j - sign].v + sign * length;
      }
    }
    for (const sample of row) sample.u = travel;
    grid.push(row);
  }
  return grid;
};

// 縁取りの位置。中央からの道のりに対する前後位置で、後ろは斜めに前へ流れる。
const rearSeam = (v: number) =>
  0.066 + 0.15 * smoothstep(0.02, 0.2, Math.abs(v)) + 0.1 * Math.max(0, Math.abs(v) - 0.05);
const frontSeam = (v: number) => 0.4 + 0.07 * Math.abs(v);

const seatArt = () =>
  paint(2432, 2072, (context, width, height) => {
    const scale = width / MAP.width;
    const toX = (u: number) => u * scale;
    const toY = (v: number) => height / 2 - v * scale;
    context.fillStyle = COLORS.leather;
    context.fillRect(0, 0, width, height);

    context.save();
    context.beginPath();
    context.moveTo(0, 0);
    for (let i = 0; i <= 200; i++) {
      const v = lerp(MAP.height / 2, -MAP.height / 2, i / 200);
      context.lineTo(toX(rearSeam(v)), toY(v));
    }
    context.lineTo(0, height);
    context.clip();
    context.fillStyle = COLORS.pattern;
    context.fillRect(0, 0, width, height);
    // 前向きと後ろ向きのキティを、少しずつ角度を変えて散らす。
    const random = createRandom(31);
    const ink = '#8e5336';
    const pitch = 100;
    for (let row = 0; row * pitch < height + pitch; row++) {
      for (let column = 0; column * pitch < width * 0.5; column++) {
        const x = (column + (row % 2) / 2) * pitch;
        const y = row * pitch;
        const back = (column + row * 3) % 7 === 0;
        context.save();
        context.translate(x, y);
        context.rotate(random() * Math.PI * 2);
        context.scale(32, 32);
        context.fillStyle = ink;
        context.strokeStyle = ink;
        context.lineWidth = 0.045;
        context.beginPath();
        context.roundRect(-0.56, 0, 1.12, 1.13, 0.36);
        context.fill();
        context.stroke();
        context.fillStyle = COLORS.pattern;
        for (const side of [-1, 1]) {
          for (const [cx, cy, rx, ry] of [
            [0.56, 0.49, 0.19, 0.32],
            [0.31, 1.01, 0.27, 0.24]
          ]) {
            context.beginPath();
            context.ellipse(side * cx, cy, rx, ry, side * 0.18, 0, Math.PI * 2);
            context.fill();
            context.stroke();
          }
          if (!back) {
            context.beginPath();
            context.arc(side * 0.29, 0.58, 0.059, 0, 2 * Math.PI);
            context.fill();
          }
        }
        drawKitty(context, 0, -0.44, 1, 0, ink, COLORS.pattern, back ? 'back' : 'front');
        context.restore();
      }
    }
    context.restore();
  });

export const createSeat = (materials: Materials) => {
  const group = new THREE.Group();
  const grid = sampleSeat();
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  grid.forEach((row, i) => {
    row.forEach(({ point, u, v }, j) => {
      positions.push(point.x, point.y, point.z);
      uvs.push(u / MAP.width, 0.5 + v / MAP.height);
      if (i === ROWS || j === RING) return;
      const a = i * (RING + 1) + j;
      const b = a + RING + 1;
      index.push(a, a + 1, b + 1, a, b + 1, b);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const grain = materials.grain;
  grain.repeat.set(5, 4.3);
  group.add(
    part(
      geometry,
      new THREE.MeshPhysicalMaterial({
        map: seatArt(),
        bumpMap: grain,
        bumpScale: 0.5,
        roughness: 0.56,
        sheen: 0.25,
        sheenRoughness: 0.5,
        sheenColor: '#ffe6c8',
        side: THREE.DoubleSide
      })
    )
  );

  // 赤い縁取りは、貼り絵の境目をなぞる細い管にする
  for (const seam of [rearSeam, frontSeam]) {
    const points: Vec[] = [];
    for (let j = 8; j <= RING - 8; j++) {
      const hit = grid.findIndex((row, i) => i > 0 && row[j].u >= seam(row[j].v));
      if (hit < 1) continue;
      const [before, after] = [grid[hit - 1][j], grid[hit][j]];
      const target = seam(after.v);
      const t = (target - before.u) / Math.max(after.u - before.u, 1e-6);
      const point = before.point.clone().lerp(after.point, THREE.MathUtils.clamp(t, 0, 1));
      points.push([point.x, point.y, point.z]);
    }
    group.add(part(tube(points, 0.0028, false, 260), materials.piping));
  }
  return group;
};
