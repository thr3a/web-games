import * as THREE from 'three';
import { drawBow, drawCub, drawHonda, drawName, drawSuper, paint } from './art';
import { FRONT_AXLE } from './dims';
import { portion, type Rest } from './load';
import { COLORS, type Materials } from './materials';
import { type Bounds, meshSdf } from './mesher';
import {
  extrude,
  hypot2,
  type Point2,
  polygon,
  polygonTable,
  type Sdf,
  smoothIntersect,
  smoothstep,
  smoothUnion,
  spline,
  superellipse
} from './sdf';
import { loft, part, rod, tube, type Vec } from './shapes';

const radians = (degrees: number) => (degrees * Math.PI) / 180;

// 操舵軸。上端から車軸へ向かう向き。
const STEER = { x: 0.392, y: 0.745, dx: 0.416, dy: -0.909 };

const frontWell: Sdf = (x, y, z) => Math.max(hypot2(x - FRONT_AXLE.x, y - FRONT_AXLE.y) - 0.3, Math.abs(z) - 0.054);

const fenderSdf: Sdf = (x, y, z) => {
  const dx = x - FRONT_AXLE.x;
  const dy = y - FRONT_AXLE.y;
  const radius = hypot2(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const turn = angle < -90 ? angle + 360 : angle;
  // 前は細く反らせ、後ろは泥よけとして広げる
  const ridge = 0.302 + 0.016 * smoothstep(80, 45, turn) + 0.03 * smoothstep(140, 200, turn);
  const width = 0.076 - 0.014 * smoothstep(85, 42, turn);
  let fender = superellipse(radius - ridge, z, 0.05 - 0.014 * smoothstep(85, 45, turn), width, 2.3);
  const front = radians(45);
  const rear = radians(201);
  fender = smoothIntersect(fender, Math.sin(front) * dx - Math.cos(front) * dy, 0.06);
  fender = smoothIntersect(fender, Math.cos(rear) * dy - Math.sin(rear) * dx, 0.03);

  // フォークを包む左右の筒と、その間の覆い
  const along = (x - STEER.x) * STEER.dx + (y - STEER.y) * STEER.dy;
  const across = -(x - STEER.x) * STEER.dy + (y - STEER.y) * STEER.dx;
  const well = -frontWell(x, y, z);
  // 筒の範囲から、つなぎの丸みの幅より離れていれば、筒は結果に影響しない
  if (Math.max(along - 0.315, 0.105 - along) - fender > 0.04) return smoothIntersect(fender, well, 0.007);
  const spread = 0.098 + 0.012 * smoothstep(0.1, 0.24, along);
  let shroud = superellipse(across + 0.004, z, 0.048 - 0.012 * smoothstep(0.1, 0.32, along), spread, 3);
  shroud = smoothIntersect(shroud, along - 0.315, 0.02);
  shroud = smoothIntersect(shroud, 0.105 - along, 0.035);
  return smoothIntersect(smoothUnion(fender, shroud, 0.04), well, 0.007);
};

const fenderShade: Sdf = (x, y, z) => 1 - 0.93 * smoothstep(0.006, 0.001, Math.abs(frontWell(x, y, z)));

// レッグシールドの前縁の x（引数は高さ）
const shieldFront = spline([
  [0.13, 0.15],
  [0.22, 0.2],
  [0.32, 0.268],
  [0.45, 0.336],
  [0.57, 0.38],
  [0.66, 0.392],
  [0.76, 0.366],
  [0.87, 0.318]
]);
const shieldInner = spline([
  [0.13, 0.104],
  [0.3, 0.096],
  [0.48, 0.086],
  [0.6, 0.066],
  [0.7, 0.06],
  [0.87, 0.053]
]);
const shieldOuter = spline([
  [0.13, 0.142],
  [0.2, 0.163],
  [0.32, 0.192],
  [0.48, 0.208],
  [0.64, 0.2],
  [0.76, 0.18],
  [0.87, 0.15]
]);
const shieldSweep = spline([
  [0.13, 0.03],
  [0.25, 0.072],
  [0.42, 0.108],
  [0.6, 0.118],
  [0.76, 0.1],
  [0.87, 0.07]
]);

const SHIELD = { bottom: 0.134, top: 0.862, thickness: 0.0075 };

// 左右に張り出して後ろへ巻き込む、クリーム色の風よけ
const createWing = (side: 1 | -1) => {
  const rows = 110;
  const steps = 40;
  const pointAt = (row: number, u: number) => {
    const height = SHIELD.bottom + (SHIELD.top - SHIELD.bottom) * row;
    // 上下の角を丸く落とす
    const upper = Math.sqrt(Math.max(0, 1 - Math.max(0, (row - 0.9) / 0.1) ** 2));
    const lower = Math.sqrt(Math.max(0, 1 - Math.max(0, (0.06 - row) / 0.06) ** 2));
    const reach = 0.06 + 0.94 * Math.min(upper, lower);
    const turn = (u * Math.PI) / 2;
    const [inner, outer] = [shieldInner(height), shieldOuter(height)];
    const sweep = shieldSweep(height) * reach;
    return new THREE.Vector3(
      shieldFront(height) - sweep * (1 - Math.cos(turn)) * 0.8 - sweep * 0.2 * u,
      height,
      side * (inner + (outer - inner) * reach * Math.sin(turn * 0.94))
    );
  };
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i <= rows; i++) {
    const row = i / rows;
    const outside: THREE.Vector3[] = [];
    const inside: THREE.Vector3[] = [];
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      const point = pointAt(row, u);
      const next = pointAt(row, Math.min(1, u + 0.01)).sub(pointAt(row, Math.max(0, u - 0.01)));
      // 縁に近いほど薄くして、角を丸く見せる
      const rim = Math.min(u, 1 - u) * steps;
      const half = (SHIELD.thickness / 2) * Math.sqrt(1 - (1 - Math.min(1, (rim + 0.25) / 2)) ** 2);
      const normal = new THREE.Vector3(Math.abs(next.z), 0, side * Math.abs(next.x)).normalize().multiplyScalar(half);
      outside.push(point.clone().add(normal));
      inside.push(point.clone().sub(normal));
    }
    rings.push([...outside, ...inside.reverse()]);
  }
  return { geometry: loft(rings), stripe: createShieldTrim(rings, side) };
};

const INNER_OUTLINE: Point2[] = [
  [0.215, 0.835],
  [0.31, 0.845],
  [0.355, 0.76],
  [0.375, 0.66],
  [0.36, 0.57],
  [0.315, 0.45],
  [0.25, 0.32],
  [0.165, 0.165],
  [0.13, 0.148],
  [0.085, 0.215],
  [0.03, 0.315],
  [-0.012, 0.372],
  [-0.016, 0.44],
  [-0.004, 0.505],
  [0.06, 0.517],
  [0.13, 0.555],
  [0.18, 0.625],
  [0.2, 0.72]
];
const smoothLoop = (points: Point2[], count: number): Point2[] =>
  new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'centripetal'
  )
    .getSpacedPoints(count)
    .slice(0, -1)
    .map(({ x, y }) => [x, y]);

const innerFlat = polygonTable(smoothLoop(INNER_OUTLINE, 220));
const windowFlat = polygon([
  [0.134, 0.416],
  [0.156, 0.431],
  [0.2, 0.428],
  [0.19, 0.408],
  [0.166, 0.4],
  [0.142, 0.403]
]);
const innerWidth = spline([
  [0.13, 0.1242],
  [0.3, 0.126],
  [0.42, 0.118],
  [0.52, 0.1],
  [0.64, 0.086],
  [0.86, 0.074]
]);

const innerCavity: Sdf = (x, y, z) => {
  const roof = 0.455 + 0.35 * Math.max(0, x - 0.22);
  return Math.max(Math.abs(z) - innerWidth(y) + 0.016, y - Math.min(roof, 0.56));
};

// またぐ部分の内側カバー。ひざが当たる柱と、足元の側板がひと続きになっている。
const innerSdf: Sdf = (x, y, z) => {
  // 幅の狭い足元では丸めを小さくする。大きいままだと両側の丸みがぶつかって折り目が出る。
  const round = 0.01 + 0.026 * smoothstep(0.32, 0.47, y);
  const solid = extrude(innerFlat(x, y), Math.abs(z) - innerWidth(y), round);
  const hollow = smoothIntersect(solid, -innerCavity(x, y, z), 0.006);
  return smoothIntersect(hollow, -(windowFlat(x, y) - 0.012), 0.008);
};
const innerShade: Sdf = (x, y, z) => 1 - 0.93 * smoothstep(0.006, 0.001, Math.abs(innerCavity(x, y, z)));

// 左右の風よけの間に入る赤い柱
const createColumn = () => {
  const rings: THREE.Vector3[][] = [];
  const count = 40;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const height = 0.565 + t * 0.305;
    const end = Math.sqrt(1 - Math.max(0, (t - 0.94) / 0.06) ** 2 * 0.6);
    const ring: THREE.Vector3[] = [];
    for (let j = 0; j < 64; j++) {
      const angle = (j / 64) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const round = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 2.7);
      ring.push(
        new THREE.Vector3(
          shieldFront(height) - 0.03 + round(c) * 0.046 * end,
          height,
          round(s) * (shieldInner(height) + 0.001) * end
        )
      );
    }
    rings.push(ring);
  }
  return loft(rings);
};

// 銀の外枠、黒い格子と赤い銘板を重ね、右上にリボンを付ける。
const createEmblem = (materials: Materials) => {
  const group = new THREE.Group();
  const art = paint(1024, 1024, (context) => {
    const silver = context.createLinearGradient(0, 0, 1024, 280);
    silver.addColorStop(0, '#60656c');
    silver.addColorStop(0.23, '#f8fcff');
    silver.addColorStop(0.43, '#b4bdc8');
    silver.addColorStop(0.77, '#fcffff');
    silver.addColorStop(1, '#a5aeb9');
    context.fillStyle = silver;
    context.fillRect(0, 0, 1024, 1024);
    context.fillStyle = '#101116';
    context.fill(new Path2D('M112 315C112 125 912 125 912 315V606C912 910 112 910 112 606Z'));
    context.fillStyle = silver;
    for (const x of [183, 470, 762]) {
      context.fillRect(x, 130, 79, 720);
      context.fillStyle = '#79818c';
      for (let i = 1; i <= 2; i++) context.fillRect(x + i * 26, 130, 4, 720);
      context.fillStyle = silver;
    }
    context.fillRect(90, 470, 850, 84);
    context.fill(new Path2D('M169 390C169 267 855 267 855 390V568C855 770 169 770 169 568Z'));
    context.fillStyle = '#b30016';
    context.fill(new Path2D('M224 429C224 340 800 340 800 429V558C800 699 224 699 224 558Z'));
    context.shadowColor = '#510004';
    context.shadowOffsetY = 4;
    context.shadowBlur = 5;
    drawSuper(context, 312, 383, 390, silver);
    drawCub(context, 263, 481, 500, silver);
  });
  const outline = new THREE.Shape();
  outline.moveTo(-0.04, 0.018);
  outline.bezierCurveTo(-0.04, 0.039, 0.04, 0.039, 0.04, 0.018);
  outline.lineTo(0.04, -0.01);
  outline.bezierCurveTo(0.04, -0.042, -0.04, -0.042, -0.04, -0.01);
  outline.closePath();
  const rim = new THREE.ExtrudeGeometry(outline, {
    depth: 0.004,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 4,
    curveSegments: 48
  });
  group.add(part(rim, materials.chrome));
  const face = new THREE.ShapeGeometry(outline, 48);
  const { uv } = face.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) / 0.08, 0.5 + uv.getY(i) / 0.08);
  const enamel = new THREE.MeshPhysicalMaterial({ map: art, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03 });
  group.add(part(face, enamel, [0, 0, 0.0051]));
  const logo = paint(1024, 128, (context) => drawHonda(context, 512, 64, 1000, '#eaedf2'));
  const ribbon = paint(768, 768, (context) => {
    const metal = context.createLinearGradient(60, 120, 690, 610);
    metal.addColorStop(0, 'white');
    metal.addColorStop(0.5, '#bac3cb');
    metal.addColorStop(1, 'white');
    drawBow(context, 384, 384, 540, 0.57, '#bc001b', metal, 0.077);
  });
  group.add(
    part(
      new THREE.PlaneGeometry(0.067, 0.0084),
      new THREE.MeshStandardMaterial({ map: logo, transparent: true }),
      [0, 0.046, 0.0008]
    ),
    part(
      new THREE.PlaneGeometry(0.047, 0.047),
      new THREE.MeshPhysicalMaterial({ map: ribbon, transparent: true, clearcoat: 1 }),
      [0.026, 0.018, 0.0065]
    )
  );
  // 平面の法線 +Z を前方へ向け、柱の傾きに合わせる
  const height = 0.752;
  const slope = (shieldFront(height + 0.03) - shieldFront(height - 0.03)) / 0.06;
  group.position.set(shieldFront(height) + 0.0165, height, 0);
  group.rotation.order = 'ZYX';
  group.rotation.set(0, Math.PI / 2, -Math.atan(slope));
  return group;
};

// 前から見た風よけの縁に入れる赤い線
const createShieldTrim = (rings: THREE.Vector3[][], side: 1 | -1) => {
  const stripe = paint(128, 1536, (context, width, height) => {
    context.fillStyle = COLORS.red;
    context.fillRect(0, 0, width, height);
    context.clearRect(103, 0, 10, height);
    context.clearRect(124, 0, 4, height);
    if (side === -1) return;
    context.translate(52, 580);
    context.rotate(Math.PI / 2);
    context.scale(1, -1);
    drawName(context, 0, 0, 490, 52, COLORS.cream);
  });
  // 風よけの表面と同じ頂点を使い、縦書きの文字を曲面に沿わせる。
  const rows = rings.filter(([point]) => point.y >= 0.586 && point.y <= 0.849);
  const geometry = new THREE.PlaneGeometry(1, 1, 6, rows.length - 1);
  const { position, uv } = geometry.attributes;
  rows.forEach((ring, i) => {
    for (let j = 0; j <= 6; j++) {
      const point = ring[j];
      position.setXYZ(i * 7 + j, point.x + 0.0004, point.y, point.z);
      uv.setXY(i * 7 + j, Math.abs(point.z - ring[0].z) / 0.021, (point.y - 0.582) / 0.27);
    }
  });
  geometry.computeVertexNormals();
  return part(
    geometry,
    new THREE.MeshPhysicalMaterial({ map: stripe, side: THREE.DoubleSide, transparent: true, clearcoat: 0.5 })
  );
};

export const createFront = async (materials: Materials, rest: Rest) => {
  const group = new THREE.Group();
  const fenderBounds: Bounds = { min: [0.2, 0.1, -0.13], max: [0.9, 0.78, 0.13] };
  group.add(part(await meshSdf(fenderSdf, fenderBounds, 0.005, fenderShade, portion(rest, 0, 0.4)), materials.paint));
  // 側板の平らな面と格子の面が重なると表面が乱れるので、z の範囲は半目ずらしてある
  const innerBounds: Bounds = { min: [-0.05, 0.12, -0.1425], max: [0.4, 0.87, 0.1425] };
  group.add(
    part(await meshSdf(innerSdf, innerBounds, 0.005, innerShade, portion(rest, 0.4, 0.85)), materials.creamShaded)
  );
  group.add(part(createColumn(), materials.redMetal));
  group.add(createEmblem(materials));
  await rest(0.95);

  for (const side of [1, -1] as const) {
    const wing = createWing(side);
    group.add(part(wing.geometry, materials.cream), wing.stripe);
    // 銀のフォーク
    const z = side * 0.086;
    const legTop: Vec = [0.487, 0.52, z];
    const legEnd: Vec = [0.598, 0.262, z];
    group.add(
      part(
        rod(legTop, legEnd, [
          [0, 0],
          [0, 0.0165],
          [0.42, 0.0165],
          [0.44, 0.0195],
          [0.97, 0.0195],
          [1, 0.014],
          [1, 0]
        ]),
        materials.silver
      )
    );
    group.add(part(rod([0.605, 0.28, side * 0.06], [0.605, 0.28, side * 0.112], 0.0095, 6), materials.chrome));
    // 固定ねじ
    for (const [x, y] of [
      [0.012, 0.4],
      [0.135, 0.195]
    ]) {
      const base = innerWidth(y) - 0.001;
      group.add(
        part(
          rod(
            [x, y, side * base],
            [x, y, side * (base + 0.004)],
            [
              [0, 0.0062],
              [0.6, 0.0062],
              [1, 0.0042],
              [1, 0]
            ]
          ),
          materials.chrome
        )
      );
    }
  }
  // 前ブレーキの索
  group.add(
    part(
      tube(
        [
          [0.36, 0.6, -0.07],
          [0.41, 0.42, -0.082],
          [0.47, 0.3, -0.078],
          [0.56, 0.235, -0.062]
        ],
        0.0042
      ),
      materials.black
    )
  );
  return group;
};
