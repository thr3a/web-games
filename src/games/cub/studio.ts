import * as THREE from 'three';
import { paint } from './art';

export const BACKDROP = '#d9dadc';

// 塗装とメッキに映り込む撮影スタジオ。大きな発光板を並べ、環境マップにして使う。
export const createStudioLight = (renderer: THREE.WebGLRenderer) => {
  const room = new THREE.Scene();
  const disposables: { dispose: () => void }[] = [];
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    disposables.push(geometry, material);
    const mesh = new THREE.Mesh(geometry, material);
    room.add(mesh);
    return mesh;
  };
  // 上は明るい灰、足元は白い床の照り返し
  const shell = new THREE.SphereGeometry(20, 48, 32);
  const colors: number[] = [];
  const { position } = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i) / 20;
    const level = height < 0 ? 0.24 + 0.36 * Math.min(1, -height * 2.2) : 0.24 + height * 0.1;
    colors.push(level, level, level * 1.01);
  }
  shell.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  add(shell, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));

  const panel = (width: number, height: number, at: [number, number, number], level: number) => {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    material.color.setScalar(level);
    const mesh = add(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(...at);
    mesh.lookAt(0, 0.5, 0);
  };
  panel(9, 3.4, [0, 8, 1.5], 9);
  panel(7, 1.5, [1, 4.2, 8], 6.5);
  panel(7, 1.5, [-1, 4.2, -8], 6.5);
  panel(1.6, 6, [9, 3.5, 4], 6);
  panel(1.6, 6, [9, 3.5, -4], 4.5);
  panel(1.8, 6, [-9, 3.5, 3], 5.5);
  // メッキの円柱に明暗の筋を付ける、縦長の白と黒の板
  for (const side of [1, -1]) {
    for (const x of [-5.2, 4.4]) panel(1.3, 4.4, [x, 1.8, 7.5 * side], 5);
    for (const x of [-2.6, 2]) panel(1.9, 3.6, [x, 1.2, 9 * side], 0.02);
  }
  panel(1.2, 3.4, [-9, 1.4, -3.4], 0.02);
  panel(1.2, 3.4, [9, 1.4, 1.6], 0.02);
  // 輪郭を締める黒い板
  panel(14, 1.1, [0, 1.6, 10], 0.05);
  panel(14, 1.1, [0, 1.6, -10], 0.05);

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.012);
  generator.dispose();
  for (const item of disposables) item.dispose();
  return target;
};

const createKey = () => {
  const key = new THREE.DirectionalLight('#fff8ef', 1.5);
  key.position.set(0.6, 4.6, 1.15);
  key.target.position.set(0, 0.4, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.left = -1.5;
  key.shadow.camera.right = 1.5;
  key.shadow.camera.top = 1.5;
  key.shadow.camera.bottom = -1.5;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 7;
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.004;
  key.shadow.radius = 5;
  return key;
};

type Blob = { x: number; y: number; rx: number; ry: number; alpha: number };

// 接地部分のにじんだ影。タイヤの下が濃く、車体の下が薄い。
const createContactShadow = (blobs: Blob[]) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D 描画を使えません');
  for (const { x, y, rx, ry, alpha } of blobs) {
    context.save();
    context.translate(512 + x * 400, 256 + y * 400);
    context.scale(rx * 400, ry * 400);
    const shade = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      shade.addColorStop(t, `rgba(20,20,24,${alpha * (1 - t) ** 2 * (1 + 2 * t)})`);
    }
    context.fillStyle = shade;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.56, 1.28),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.0006;
  return mesh;
};

const BIKE_BLOBS: Blob[] = [
  { x: 0, y: 0, rx: 1.15, ry: 0.36, alpha: 0.42 },
  ...[-0.605, 0.605].map((x) => ({ x, y: 0, rx: 0.2, ry: 0.07, alpha: 0.75 }))
];
const STAND_BLOBS: Blob[] = [-0.132, 0.132].map((y) => ({ x: -0.216, y, rx: 0.05, ry: 0.035, alpha: 0.5 }));

// 破線 1 本とすき間を合わせた長さ
const DASH_PERIOD = 2;
const ROAD_LENGTH = 12;

// 車体の左右を後ろへ流れる、道路の白い破線
const createRoad = () => {
  const dash = paint(
    512,
    64,
    (context, width, height) => {
      context.fillStyle = '#000000';
      context.fillRect(0, 0, width, height);
      // 進む向きの端は、流れたときのぶれに見えるようぼかす
      const shade = context.createLinearGradient(0, 0, width, 0);
      shade.addColorStop(0.2, '#000000');
      shade.addColorStop(0.26, '#ffffff');
      shade.addColorStop(0.74, '#ffffff');
      shade.addColorStop(0.8, '#000000');
      context.fillStyle = shade;
      context.fillRect(0, 8, width, height - 16);
    },
    false
  );
  dash.wrapS = THREE.RepeatWrapping;
  dash.repeat.x = ROAD_LENGTH / DASH_PERIOD;
  const geometry = new THREE.PlaneGeometry(ROAD_LENGTH, 0.12, 48, 1);
  // 遠くの端は床に溶け込ませる
  const { position } = geometry.attributes;
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    colors.push(1, 1, 1, 1 - THREE.MathUtils.smoothstep(Math.abs(position.getX(i)), 2, ROAD_LENGTH / 2));
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const material = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    alphaMap: dash,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false
  });
  const group = new THREE.Group();
  for (const side of [1, -1]) {
    const line = new THREE.Mesh(geometry, material);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.0003, side * 0.5);
    // 床の影より先に描き、影が線の上に乗るようにする
    line.renderOrder = -2;
    group.add(line);
  }
  group.visible = false;
  return {
    object: group,
    show: (opacity: number) => {
      material.opacity = opacity;
      group.visible = opacity > 0;
    },
    flow: (distance: number) => {
      dash.offset.x = (dash.offset.x + distance / DASH_PERIOD) % 1;
    }
  };
};

export const createStage = () => {
  const group = new THREE.Group();
  const key = createKey();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.11 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -1;
  // 左側が沈まないよう、影を作らない弱い光を反対から当てる
  const fill = new THREE.DirectionalLight('#fffaf4', 1.35);
  fill.position.set(1, 1.6, -3);
  const road = createRoad();
  const bikeShadow = createContactShadow(BIKE_BLOBS);
  const standShadow = createContactShadow(STAND_BLOBS);
  bikeShadow.renderOrder = -1;
  standShadow.renderOrder = -1;
  standShadow.position.y = 0.0008;
  group.add(fill, key, key.target, floor, bikeShadow, standShadow, road.object);
  return {
    object: group,
    road,
    // スタンドの足元の影。1 で接地、0 で床から離れた状態。
    groundStand: (amount: number) => {
      standShadow.material.opacity = amount;
      standShadow.visible = amount > 0;
    }
  };
};
