import * as THREE from 'three';
import { drawCub, drawHonda, drawKitty, drawName, drawSuper, paint } from './art';
import { COVER_OUTLINE, COVER_Z, KITTY_SCALE, REAR_AXLE } from './dims';
import { portion, type Rest } from './load';
import { COLORS, type Materials } from './materials';
import { type Bounds, meshSdf, surfacePatch } from './mesher';
import { coverCurve, createCovers, KITTY } from './rabbit';
import {
  extrude,
  hypot2,
  polygonTable,
  type Sdf,
  smoothIntersect,
  smoothstep,
  smoothUnion,
  spline,
  superellipse
} from './sdf';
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
const wheelWell: Sdf = (x, y, z) => Math.max(hypot2(x - REAR_AXLE.x, y - REAR_AXLE.y) - 0.3, Math.abs(z) - 0.056);

const shellSdf: Sdf = (x, y, z) => {
  const high = top(x);
  const low = bottom(x);
  let shell = superellipse(y - (high + low) / 2, z, (high - low) / 2, halfWidth(x), 2.9);
  shell = smoothIntersect(shell, -0.53 - x, 0.05);
  shell = Math.max(shell, x - 0.16);
  // カバーを囲む縁の盛り上がり
  return smoothUnion(shell, extrude(cover(x, y) - 0.013, Math.abs(z) - COVER_Z - 0.001, 0.011), 0.022);
};

const rearFenderSdf = (dx: number, dy: number, z: number, radius: number) => {
  // 後端に向かって少し外へ跳ね上げる
  const turn = Math.atan2(dy, -dx);
  const ridge = 0.304 + 0.026 * smoothstep(0.9, 0.0, turn);
  let fender = superellipse(radius - ridge, z, 0.06, 0.079, 2.7);
  fender = smoothIntersect(fender, 0.285 - (dy + REAR_AXLE.y) + dx * 0.12, 0.014);
  return smoothIntersect(fender, dx + REAR_AXLE.x + 0.4, 0.02);
};

// 胴体とフェンダーをつなぐ丸みの幅
const JOINT = 0.05;

// 胴体は x = -0.53 より前、フェンダーは x = -0.4 より後ろにしかない。
// 片方が丸みの幅より遠ければ、つないだ結果に影響しないので計算を省く。
const joinedSdf = (x: number, y: number, z: number, radius: number) => {
  const [dx, dy] = [x - REAR_AXLE.x, y - REAR_AXLE.y];
  if (x > -0.4) {
    const shell = shellSdf(x, y, z);
    if (x + 0.4 - shell > JOINT) return shell;
    return smoothUnion(shell, rearFenderSdf(dx, dy, z, radius), JOINT);
  }
  const fender = rearFenderSdf(dx, dy, z, radius);
  // カバーの縁とのつなぎで胴体側がわずかに膨らむ分を、余裕として引いておく
  if (-0.53 - x - 0.004 - fender > JOINT) return fender;
  return smoothUnion(shellSdf(x, y, z), fender, JOINT);
};

// シート下の胴体と後ろのフェンダーを、ひと続きの曲面にする
export const bodySdf: Sdf = (x, y, z) => {
  const radius = hypot2(x - REAR_AXLE.x, y - REAR_AXLE.y);
  const joined = joinedSdf(x, y, z, radius);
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
  paint(1024, 384, (context) => {
    const metal = context.createLinearGradient(0, 0, 0, 192);
    metal.addColorStop(0, '#fafafa');
    metal.addColorStop(0.5, '#aaaeb2');
    metal.addColorStop(1, '#edefef');
    context.fillStyle = metal;
    context.beginPath();
    context.roundRect(12, 10, 1000, 172, 86);
    context.fill();
    context.fillStyle = '#ad000c';
    context.beginPath();
    context.roundRect(350, 22, 646, 148, 74);
    context.fill();
    drawSuper(context, 42, 58, 290, '#141416');
    drawCub(context, 440, 42, 480, metal);
    context.fillStyle = '#333238';
    context.beginPath();
    context.roundRect(246, 244, 532, 108, 21);
    context.fill();
    drawHonda(context, 512, 298, 477, 'white');
  });

export const createBody = async (materials: Materials, rest: Rest) => {
  const group = new THREE.Group();
  const bounds: Bounds = { min: [-1.01, 0.22, -0.14], max: [0.18, 0.68, 0.14] };
  group.add(part(await meshSdf(bodySdf, bounds, 0.005, bodyShade, portion(rest, 0, 0.6)), materials.paint));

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
    paint(2048, 512, (context) => drawName(context, 1024, 262, 1800, 178, '#fffdf8')),
    0.4
  );
  const badgeMaterial = decal(badgeArt(), 0.25);

  await rest(0.65);

  const [screwX, screwY] = [COVER_OUTLINE[0][0] + 0.03, COVER_OUTLINE[0][1] + 0.004];
  const covers = await createCovers(portion(rest, 0.65, 0.95));
  const print = materials.cream.clone();
  print.color.set(0xffffff);
  print.map = paint(1536, 1536, (context, width, height) => {
    context.fillStyle = COLORS.cream;
    context.fillRect(0, 0, width, height);
    drawKitty(
      context,
      width / 2,
      height * 0.508,
      (width * KITTY_SCALE) / KITTY.printWidth,
      KITTY.tilt,
      '#a37455',
      COLORS.cream,
      'print'
    );
  });
  group.add(part(covers.right, materials.cream), part(covers.left, print));
  for (const side of [1, -1] as const) {
    await rest(0.95);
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
          (u, v) => [-0.235 + (u - 0.5) * 0.124 * side, 0.571 + (v - 0.5) * 0.0465],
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
