import * as THREE from 'three';
import { drawBow, drawName, paint } from './art';
import { HEADLIGHT, NACELLE } from './dims';
import { portion, type Rest } from './load';
import type { Materials } from './materials';
import { type Bounds, meshSdf } from './mesher';
import { capsule, ellipsoid, hypot2, type Sdf, smoothIntersect, smoothUnion } from './sdf';
import { merge, part, rod, spin, tube, type Vec } from './shapes';

// メーター盤の中心と、盤面が向く方向
const METER = new THREE.Vector3(0.232, 1.018, 0);
const METER_FACING = new THREE.Vector3(-0.52, 0.854, 0);

const nacelleSdf: Sdf = (x, y, z) => {
  const side = Math.abs(z);
  let shape = ellipsoid(x - NACELLE.x + 0.005, y - NACELLE.y - 0.002, z, 0.105, 0.088, 0.104);
  // ヘッドライトを抱える前向きの筒
  const drum = Math.max(hypot2(y - HEADLIGHT.y, z) - 0.083 - (HEADLIGHT.x - x) * 0.05, 0.25 - x);
  shape = smoothUnion(shape, smoothIntersect(drum, x - HEADLIGHT.x + 0.004, 0.008), 0.03);
  shape = smoothUnion(shape, capsule(x, y, z, [0.292, 0.92, 0], [0.314, 0.852, 0], 0.071, 0.058), 0.04);
  // 左右の握りへ伸びる腕
  shape = smoothUnion(shape, capsule(x, y, side, [0.275, 0.972, 0.05], [0.245, 0.985, 0.205], 0.047, 0.027), 0.045);
  // ウインカーの台座
  shape = smoothUnion(shape, capsule(x, y, side, [0.275, 0.972, 0.13], [0.318, 0.966, 0.137], 0.028, 0.025), 0.02);
  const flat = (x - METER.x) * METER_FACING.x + (y - METER.y) * METER_FACING.y;
  shape = smoothIntersect(shape, flat, 0.012);
  // ヘッドライトの反射鏡が入るくぼみ
  const socket = Math.max(hypot2(y - HEADLIGHT.y, z) - 0.074, HEADLIGHT.x - 0.045 - x);
  return smoothIntersect(shape, -socket, 0.004);
};

// 三角おにぎりを逆さにしたようなメーターの輪郭
const meterOutline = (grow = 0) =>
  Array.from({ length: 96 }, (_, i) => {
    const angle = (i / 96) * Math.PI * 2;
    const radius = 0.053 + 0.0045 * Math.sin(3 * angle + Math.PI) + grow;
    return new THREE.Vector2(Math.cos(angle) * radius * 1.04, Math.sin(angle) * radius * 0.94);
  });

const meterArt = () =>
  paint(1024, 1024, (context) => {
    context.fillStyle = '#fbf5e6';
    context.fillRect(0, 0, 1024, 1024);
    const [x, y] = [512, 560];
    context.fillStyle = '#b98383';
    context.beginPath();
    context.ellipse(x, 80, 346, 76, 0, 0, 2 * Math.PI);
    context.fill();
    drawName(context, x, 123, 288, 30, '#fffaf5');
    drawBow(context, 601, 201, 84, 0.44, '#d4b7af', '#fffbf5', 0.07);
    context.strokeStyle = '#b3172a';
    context.fillStyle = '#b3172a';
    context.lineCap = 'round';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '600 52px "Hiragino Sans", "Noto Sans", sans-serif';
    for (let speed = 0; speed <= 60; speed += 5) {
      const angle = Math.PI * (1.06 + (speed / 60) * 0.88);
      const major = speed % 10 === 0;
      context.lineWidth = major ? 13 : 7;
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * 292, y + Math.sin(angle) * 292);
      context.lineTo(x + Math.cos(angle) * (major ? 334 : 316), y + Math.sin(angle) * (major ? 334 : 316));
      context.stroke();
      if (major) context.fillText(String(speed), x + Math.cos(angle) * 382, y + Math.sin(angle) * 372);
    }
    // 針は 0 を指す
    const rest = Math.PI * 1.06;
    context.strokeStyle = '#ef5a1a';
    context.lineWidth = 11;
    context.beginPath();
    context.moveTo(x - Math.cos(rest) * 54, y + 60 - Math.sin(rest) * 54);
    context.lineTo(x + Math.cos(rest) * 276, y + 60 + Math.sin(rest) * 276);
    context.stroke();
    context.fillStyle = '#26262a';
    context.beginPath();
    context.arc(x, y + 60, 40, 0, Math.PI * 2);
    context.fill();
  });

const createMeter = (materials: Materials) => {
  const group = new THREE.Group();
  const face = new THREE.ShapeGeometry(new THREE.Shape(meterOutline()));
  const { uv } = face.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) / 0.118, 0.5 + uv.getY(i) / 0.118);
  const dial = part(
    face,
    new THREE.MeshPhysicalMaterial({ map: meterArt(), roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.05 })
  );
  dial.position.z = 0.0015;
  group.add(dial);
  const loop = new THREE.CatmullRomCurve3(
    meterOutline(0.002).map(({ x, y }) => new THREE.Vector3(x, y, 0.002)),
    true
  );
  group.add(part(new THREE.TubeGeometry(loop, 140, 0.0046, 12, true), materials.chrome));
  // 乗る人（後ろ側）から見て上が前になるように向ける
  const up = new THREE.Vector3(-METER_FACING.y, METER_FACING.x, 0).negate();
  const right = new THREE.Vector3().crossVectors(up, METER_FACING);
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, METER_FACING));
  group.position.copy(METER);
  return group;
};

const createHeadlight = (materials: Materials) => {
  const group = new THREE.Group();
  const { radius } = HEADLIGHT;
  // 回転体は z 軸まわりに作り、最後にまとめて前（+X）へ向ける
  const bezel = spin([
    [radius + 0.006, -0.012],
    [radius + 0.0085, -0.002],
    [radius + 0.007, 0.009],
    [radius + 0.001, 0.0145],
    [radius - 0.006, 0.013],
    [radius - 0.0095, 0.004],
    [radius - 0.01, -0.01]
  ]);
  group.add(part(bezel, materials.chrome));
  const bowl = spin([
    [0.0, -0.034],
    [0.022, -0.032],
    [0.044, -0.024],
    [0.06, -0.011],
    [radius - 0.008, 0.003]
  ]);
  const silvering = materials.chrome.clone();
  silvering.side = THREE.DoubleSide;
  silvering.roughness = 0.16;
  group.add(part(bowl, silvering));
  const bar = new THREE.BoxGeometry(0.118, 0.013, 0.012);
  group.add(part(bar, materials.silver, [0, 0, -0.004]));
  for (const y of [0.026, -0.026]) {
    const bulb = part(new THREE.SphereGeometry(0.022, 32, 20), materials.led, [0, y, -0.016]);
    bulb.scale.set(1.5, 0.75, 0.6);
    group.add(bulb);
  }
  const dome = new THREE.SphereGeometry(radius * 1.9, 48, 16, 0, Math.PI * 2, 0, Math.asin(0.93 / 1.9));
  dome.rotateX(Math.PI / 2);
  dome.translate(0, 0, 0.026 - radius * 1.9);
  const lens = part(dome, materials.glass);
  lens.castShadow = false;
  group.add(lens);
  group.rotation.y = Math.PI / 2;
  group.position.set(HEADLIGHT.x, HEADLIGHT.y, 0);
  return group;
};

const createMirror = (materials: Materials, side: 1 | -1) => {
  const group = new THREE.Group();
  const stem: Vec[] = [
    [0.255, 0.995, side * 0.178],
    [0.256, 1.05, side * 0.18],
    [0.25, 1.09, side * 0.192],
    [0.225, 1.185, side * 0.235]
  ];
  group.add(part(tube(stem, 0.0048), materials.black));
  group.add(part(rod(stem[0], [0.2555, 1.022, side * 0.1785], 0.0095, 6), materials.black));
  const head = new THREE.Group();
  const shell = spin([
    [0, -0.02],
    [0.026, -0.0175],
    [0.047, -0.009],
    [0.0545, 0.001],
    [0.0535, 0.0045],
    [0.051, 0.005]
  ]);
  head.add(part(shell, materials.black));
  const glass = part(new THREE.CircleGeometry(0.0515, 64), materials.mirror);
  glass.position.z = 0.0046;
  head.add(glass);
  // 鏡は後ろ、わずかに内側へ向ける
  head.position.set(0.222, 1.2, side * 0.242);
  head.lookAt(-1, 1.22, side * 0.06);
  head.scale.set(1.06, 0.94, 1);
  group.add(head);
  return group;
};

const createGrip = (materials: Materials, side: 1 | -1) => {
  const group = new THREE.Group();
  const from: Vec = [0.24, 0.986, side * 0.226];
  const to: Vec = [0.222, 0.982, side * 0.344];
  // 指が掛かる細かい段
  const ridges: [number, number][] = [
    [0, 0],
    [0, 0.0185],
    [0.05, 0.0185],
    [0.06, 0.0158]
  ];
  for (let i = 0; i < 15; i++) {
    const t = 0.08 + i * 0.058;
    ridges.push([t, 0.0158], [t + 0.012, 0.0171], [t + 0.036, 0.0171], [t + 0.048, 0.0158]);
  }
  ridges.push([0.97, 0.0172], [1, 0.0165], [1, 0]);
  group.add(part(rod(from, to, ridges), materials.grip));
  group.add(
    part(
      rod(
        to,
        [0.2185, 0.9812, side * 0.367],
        [
          [0, 0.0135],
          [0.15, 0.0155],
          [0.8, 0.0155],
          [1, 0.011],
          [1, 0]
        ]
      ),
      materials.black
    )
  );
  // スイッチの箱
  group.add(part(rod([0.246, 0.986, side * 0.198], from, 0.0235), materials.black));
  const lever: Vec[] = [
    [0.274, 0.98, side * 0.196],
    [0.292, 0.976, side * 0.22],
    [0.29, 0.971, side * 0.28],
    [0.276, 0.967, side * 0.345]
  ];
  // カブ型は左のレバーがなく、右の前ブレーキだけが付く
  if (side === 1) {
    group.add(
      part(
        merge([tube(lever, 0.0052), new THREE.SphereGeometry(0.0078, 20, 14).translate(...lever[3])]),
        materials.silver
      )
    );
    group.add(part(rod([0.25, 0.982, 0.196], lever[0], 0.0095), materials.silver));
  }
  return group;
};

export const createHandle = async (materials: Materials, rest: Rest) => {
  const group = new THREE.Group();
  const bounds: Bounds = { min: [0.14, 0.77, -0.25], max: [0.4, 1.08, 0.25] };
  group.add(part(await meshSdf(nacelleSdf, bounds, 0.0045, undefined, portion(rest, 0, 0.8)), materials.paint));
  await rest(0.8);
  group.add(createMeter(materials), createHeadlight(materials));
  for (const side of [1, -1] as const) {
    group.add(createGrip(materials, side), createMirror(materials, side));
    const lens = part(new THREE.SphereGeometry(0.0265, 40, 28), materials.amber, [0.335, 0.9655, side * 0.1385]);
    lens.scale.set(0.95, 1, 1);
    group.add(lens);
    const cable: Vec[] = [
      [0.262, 0.968, side * 0.19],
      [0.3, 0.925, side * 0.165],
      [0.3, 0.88, side * 0.105],
      [0.305, 0.835, side * 0.05]
    ];
    if (side === 1) group.add(part(tube(cable, 0.0036), materials.black));
  }
  return group;
};
