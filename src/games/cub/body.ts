import * as THREE from 'three';
import { drawName, paint } from './art';
import { COVER_OUTLINE, COVER_Z, REAR_AXLE } from './dims';
import type { Materials } from './materials';
import { meshSdf, surfacePatch } from './mesher';
import { coverCurve, createCovers } from './rabbit';
import { extrude, polygonTable, type Sdf, smoothIntersect, smoothstep, smoothUnion, spline, superellipse } from './sdf';
import { part, rod } from './shapes';

const top = spline([
  [-0.56, 0.632],
  [-0.46, 0.648],
  [-0.3, 0.65],
  [-0.17, 0.638],
  [-0.09, 0.6],
  [-0.03, 0.535],
  [0.04, 0.5],
  [0.12, 0.492],
  [0.2, 0.5]
]);
const bottom = spline([
  [-0.56, 0.53],
  [-0.46, 0.43],
  [-0.36, 0.325],
  [-0.26, 0.302],
  [-0.15, 0.31],
  [-0.05, 0.345],
  [0.06, 0.372],
  [0.2, 0.385]
]);
const halfWidth = spline([
  [-0.56, 0.07],
  [-0.46, 0.094],
  [-0.34, 0.113],
  [-0.22, 0.114],
  [-0.1, 0.1],
  [-0.02, 0.08],
  [0.08, 0.07],
  [0.2, 0.068]
]);
const cover = polygonTable(
  coverCurve()
    .getSpacedPoints(400)
    .slice(0, -1)
    .map(({ x, y }) => [x, y])
);

// 後輪が収まる空洞
const wheelWell: Sdf = (x, y, z) => Math.max(Math.hypot(x - REAR_AXLE.x, y - REAR_AXLE.y) - 0.3, Math.abs(z) - 0.056);

// シート下の胴体と後ろのフェンダーを、ひと続きの曲面にする
export const bodySdf: Sdf = (x, y, z) => {
  const [high, low] = [top(x), bottom(x)];
  let shell = superellipse(y - (high + low) / 2, z, (high - low) / 2, halfWidth(x), 2.9);
  shell = smoothIntersect(shell, -0.53 - x, 0.05);
  shell = Math.max(shell, x - 0.16);
  // カバーを囲む縁の盛り上がり
  shell = smoothUnion(shell, extrude(cover(x, y) - 0.013, Math.abs(z) - COVER_Z - 0.001, 0.011), 0.022);

  const [dx, dy] = [x - REAR_AXLE.x, y - REAR_AXLE.y];
  const radius = Math.hypot(dx, dy);
  // 後端に向かって少し外へ跳ね上げる
  const turn = Math.atan2(dy, -dx);
  const ridge = 0.304 + 0.026 * smoothstep(0.9, 0.0, turn);
  let fender = superellipse(radius - ridge, z, 0.06, 0.079, 2.7);
  fender = smoothIntersect(fender, 0.285 - y + dx * 0.12, 0.014);
  fender = smoothIntersect(fender, x + 0.4, 0.02);

  const joined = smoothUnion(shell, fender, 0.05);
  const arched = smoothIntersect(joined, 0.256 - radius, 0.012);
  return smoothIntersect(arched, -wheelWell(x, y, z), 0.007);
};

// 空洞の内側は光が届かないので暗くする
const bodyShade: Sdf = (x, y, z) => 1 - 0.93 * smoothstep(0.006, 0.001, Math.abs(wheelWell(x, y, z)));

// フェンダーの丸みに沿って並べる「HELLO KITTY」。右側と左側で別々に作り、鏡文字にしない。
const createFenderName = (materials: THREE.Material, side: 1 | -1) => {
  const [low, high] = [0.262, 0.352];
  // 右側では後ろから前へ、左側では前から後ろへ読む
  const [start, end] = side === 1 ? [2.86, 1.72] : [1.72, 2.86];
  return part(
    surfacePatch(
      bodySdf,
      (u, v) => {
        const angle = start + (end - start) * u;
        // 左側は外周が下に見えないよう、同じく外周を文字の上にする
        const radius = low + (high - low) * v;
        return [REAR_AXLE.x + Math.cos(angle) * radius, REAR_AXLE.y + Math.sin(angle) * radius];
      },
      side,
      [90, 14]
    ),
    materials
  );
};

const badgeArt = () =>
  paint(1024, 256, (context) => {
    const metal = context.createLinearGradient(0, 20, 0, 236);
    metal.addColorStop(0, '#fbfbfb');
    metal.addColorStop(0.5, '#b9bdc1');
    metal.addColorStop(1, '#eceef0');
    context.fillStyle = metal;
    context.beginPath();
    context.roundRect(12, 20, 1000, 216, 108);
    context.fill();
    context.fillStyle = '#b80012';
    context.beginPath();
    context.roundRect(34, 42, 956, 172, 86);
    context.fill();
    drawName(context, 512, 128, 84, 24, '#f6f3ea');
  });

export const createBody = (materials: Materials) => {
  const group = new THREE.Group();
  group.add(
    part(meshSdf(bodySdf, { min: [-1.01, 0.22, -0.14], max: [0.18, 0.68, 0.14] }, 0.005, bodyShade), materials.paint)
  );

  const decal = (map: THREE.Texture, roughness: number) =>
    new THREE.MeshPhysicalMaterial({
      map,
      transparent: true,
      roughness,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
  const nameMaterial = decal(
    paint(2048, 512, (context) => drawName(context, 1024, 262, 172, 62, '#fffdf8')),
    0.4
  );
  const badgeMaterial = decal(badgeArt(), 0.25);

  const [screwX, screwY] = [COVER_OUTLINE[0][0] + 0.03, COVER_OUTLINE[0][1] + 0.004];
  const covers = createCovers();
  group.add(part(covers.right, materials.cream), part(covers.left, materials.cream));
  for (const side of [1, -1] as const) {
    group.add(createFenderName(nameMaterial, side));
    group.add(
      part(
        rod(
          [screwX, screwY, side * (COVER_Z + 0.002)],
          [screwX, screwY, side * (COVER_Z + 0.0085)],
          [
            [0, 0.0065],
            [0.7, 0.0065],
            [1, 0.005],
            [0.75, 0.0025],
            [0.75, 0]
          ]
        ),
        materials.chrome
      )
    );
    group.add(
      part(
        surfacePatch(
          bodySdf,
          (u, v) => [-0.235 + (u - 0.5) * 0.124 * side, 0.571 + (v - 0.5) * 0.031],
          side,
          [40, 10],
          0.0016
        ),
        badgeMaterial
      )
    );
  }
  return group;
};
