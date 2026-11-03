import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Params } from './params';
import { armToPose, type Candy, guideSegment, LAYOUT, type ShovelPose, STICK_HALF_WIDTH } from './physics';

// 見た目だけを作るモジュール。物理の形（physics.ts の LAYOUT）に合わせて置く。

const L = LAYOUT;
const DEG = Math.PI / 180;

const COLORS = {
  column: 0xf4eedf,
  columnBand: 0xf7a8c8,
  poolA: 0xffd23f,
  poolB: 0xffb627,
  poolWall: 0xffc93c,
  apron: 0xf06c9b,
  cabinet: 0xc2185b,
  upperTop: 0xff8fb8,
  upperStripe: 0xffffff,
  lowerTopA: 0x7fd6f2,
  lowerTopB: 0xffb3d1,
  shelfSide: 0xf4f1ec,
  dustpan: 0xc9d1d9,
  boom: 0xffb703,
  barrel: 0x4a4458,
  rod: 0xe8edf2,
  chute: 0x1b1023
};

const stripeTexture = (draw: (ctx: CanvasRenderingContext2D, size: number) => void, size = 256) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

// 回っているのが分かるように、床は放射状の縞にする
const poolTexture = () =>
  stripeTexture((ctx, size) => {
    const c = size / 2;
    const n = 24;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = hex(i % 2 === 0 ? COLORS.poolA : COLORS.poolB);
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, c, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    }
  }, 512);

const upperTexture = () =>
  stripeTexture((ctx, size) => {
    ctx.fillStyle = hex(COLORS.upperTop);
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = hex(COLORS.upperStripe);
    for (let i = 0; i < 6; i++) ctx.fillRect(0, (i + 0.35) * (size / 6), size, size / 24);
  });

const lowerTexture = () =>
  stripeTexture((ctx, size) => {
    const n = 8;
    const cell = size / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = hex((x + y) % 2 === 0 ? COLORS.lowerTopA : COLORS.lowerTopB);
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  });

const standard = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });

const disposeTree = (object: THREE.Object3D) => {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) child.geometry.dispose();
  });
};

const shadowed = <T extends THREE.Object3D>(object: T, cast = true, receive = true) => {
  object.traverse((child) => {
    child.castShadow = cast;
    child.receiveShadow = receive;
  });
  return object;
};

// 1 席分の棚。自分の席では上段だけ別に動かすので、上段は呼び出し側で受け取る。
const buildShelves = (materials: { upper: THREE.Material[]; lower: THREE.Material[]; block: THREE.Material }) => {
  const group = new THREE.Group();
  const lowerDepth = L.lowerFront;
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(L.lowerHalfWidth * 2, L.lowerThickness, lowerDepth),
    materials.lower
  );
  lower.position.set(0, L.lowerTop - L.lowerThickness / 2, lowerDepth / 2);
  group.add(lower);

  const upperThickness = L.upperTop - L.lowerTop - 0.08;
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(L.upperHalfWidth * 2, upperThickness, L.upperLength),
    materials.upper
  );
  upper.position.set(0, L.upperTop - upperThickness / 2, L.upperCenterZ);
  group.add(upper);

  const blockBottom = L.upperTop + 0.3;
  const blockDepth = L.blockFront - L.blockBack;
  const block = new THREE.Mesh(
    new THREE.BoxGeometry(L.blockHalfWidth * 2, L.blockTop - blockBottom, blockDepth),
    materials.block
  );
  block.position.set(0, (L.blockTop + blockBottom) / 2, L.blockBack + blockDepth / 2);
  group.add(block);
  return { group, upper };
};

export type ShovelView = {
  group: THREE.Group;
  update: (pose: ShovelPose) => void;
};

type ShovelMaterials = {
  boom: THREE.Material;
  pan: THREE.Material;
  barrel: THREE.Material;
  rod: THREE.Material;
};

const UP = new THREE.Vector3(0, 1, 0);

// 高さ 1 の円柱を、点 a から点 b までの棒として置く
const placeBetween = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  if (length > 1e-6) mesh.quaternion.setFromUnitVectors(UP, dir.divideScalar(length));
  mesh.scale.set(1, Math.max(length, 1e-3), 1);
};

// ショベルカーのような形のショベル。太いブーム 1 本の先に縦のスティックが下がり、その下端に
// 背板と底板が一体の ᒧ のバケット（ちりとり）が蝶番で付く。ブームの上からスティックの上端へ油圧シリンダーを渡す。
const buildShovel = (params: Params, materials: ShovelMaterials): ShovelView => {
  const group = new THREE.Group();
  const W = params.dustpanWidth;
  const D = params.dustpanDepth;
  const plate = 0.9;
  // スティックはブームの先より少し上まで伸ばして、そこにシリンダーをつなぐ
  const stickOver = 6;

  // ブーム。柱の外に出ている部分だけ描く。
  const armYaw = new THREE.Group();
  group.add(armYaw);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(4, 3.6, 1), materials.boom);
  armYaw.add(boom);

  // 傾かない部分（スティック・蝶番）。向きは panYaw だけ。
  const body = new THREE.Group();
  group.add(body);
  const stickLength = params.bodyLength + stickOver;
  const stick = new THREE.Mesh(new THREE.BoxGeometry(STICK_HALF_WIDTH * 2, stickLength, 2.4), materials.boom);
  stick.position.set(0, stickLength / 2, -plate * 1.5);
  body.add(stick);
  // 蝶番のピン。どこを軸に傾くかが見えるようにする。
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, W + 1, 12), materials.rod);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, -0.2, -0.4);
  body.add(pin);
  // ピンの両端の耳
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3, 2.4), materials.rod);
    ear.position.set(side * (W / 2 - 1.5), 1, -plate * 1.2);
    body.add(ear);
  }

  // 傾く部分（バケット）
  const pan = new THREE.Group();
  pan.rotation.order = 'YXZ';
  group.add(pan);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, plate, D), materials.pan);
  floor.position.set(0, -plate / 2, D / 2);
  pan.add(floor);
  if (params.backHeight > 0) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, params.backHeight + plate, plate), materials.pan);
    back.position.set(0, (params.backHeight - plate) / 2, -plate / 2);
    pan.add(back);
    // 背板の上端のふち。ᒧ の角が分かるように色を変える
    const rim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 1, plate + 0.6), materials.boom);
    rim.position.set(0, params.backHeight, -plate / 2);
    pan.add(rim);
  }

  // 油圧シリンダー（太い筒と細いロッド）
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 14), materials.barrel);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 10), materials.rod);
  group.add(barrel, rod);

  shadowed(group);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const mid = new THREE.Vector3();

  const update = (pose: ShovelPose) => {
    const yaw = pose.panYaw;
    body.position.set(pose.hinge.x, pose.hinge.y, pose.hinge.z);
    body.rotation.y = yaw;
    pan.position.copy(body.position);
    pan.rotation.set(pose.tilt, yaw, 0);

    armYaw.rotation.y = pose.yaw;
    const cos = Math.cos(pose.armAngle);
    const sin = Math.sin(pose.armAngle);
    const start = cos > 0.05 ? Math.max(0, (L.columnRadius - 2 - params.armPivotRadius) / cos) : 0;
    const length = Math.max(0.5, params.armLength - start);
    const center = start + length / 2;
    boom.scale.z = length;
    boom.position.set(0, params.armPivotHeight + sin * center, params.armPivotRadius + cos * center);
    boom.rotation.x = -pose.armAngle;

    // ブーム上の点（根元からの距離 along、ブームに垂直な上向きのずれ u）を world 座標にする
    const along = start + length * 0.3;
    const u = 2.8;
    const r = params.armPivotRadius + cos * along - sin * u;
    a.set(r * Math.sin(pose.yaw), params.armPivotHeight + sin * along + cos * u, r * Math.cos(pose.yaw));
    b.set(pose.hinge.x, pose.hinge.y + params.bodyLength + stickOver - 1.5, pose.hinge.z);
    mid.lerpVectors(a, b, 0.6);
    placeBetween(barrel, a, mid);
    placeBetween(rod, a, b);
  };
  return { group, update };
};

export type MachineView = {
  scene: THREE.Scene;
  setPool: (angle: number) => void;
  setPusher: (offset: number) => void;
  setShovel: (pose: ShovelPose) => void;
  setOpen: (open: boolean, blink: boolean) => void;
  setCandies: (candies: Candy[]) => void;
  rebuild: (params: Params, capacity: number) => void;
  dispose: () => void;
};

export const createMachineView = (params: Params, capacity: number): MachineView => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x231433);
  scene.fog = new THREE.Fog(0x231433, 260, 520);

  const hemi = new THREE.HemisphereLight(0xfff4ff, 0x40205a, 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(30, 140, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -75;
  sun.shadow.camera.right = 75;
  sun.shadow.camera.top = 75;
  sun.shadow.camera.bottom = -75;
  sun.shadow.camera.near = 40;
  sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const fill = new THREE.PointLight(0xffd6f0, 1.2, 0, 0);
  fill.position.set(0, 70, 0);
  scene.add(fill);

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  // 筐体の土台
  const cabinet = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(L.apronOuterRadius + 6, L.apronOuterRadius + 10, 60, 64)),
    keep(standard(COLORS.cabinet))
  );
  // 上端がプールの床より下になるように置く（中は見えないので空洞にはしない）
  cabinet.position.y = -31;
  scene.add(shadowed(cabinet, false, true));

  // 柱
  const columnMaterial = keep(standard(COLORS.column));
  const column = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(L.columnRadius, L.columnRadius, L.columnHeight + 40, 48)),
    columnMaterial
  );
  column.position.y = (L.columnHeight + 40) / 2 - 4;
  scene.add(shadowed(column));
  const band = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(L.columnRadius + 0.4, L.columnRadius + 0.4, 6, 48)),
    keep(standard(COLORS.columnBand, { emissive: COLORS.columnBand, emissiveIntensity: 0.25 }))
  );
  band.position.y = 76;
  scene.add(band);

  // 回る床
  const poolGroup = new THREE.Group();
  const poolFloor = new THREE.Mesh(
    keep(new THREE.CircleGeometry(L.poolRadius, 96)),
    keep(new THREE.MeshStandardMaterial({ map: keep(poolTexture()), roughness: 0.6 }))
  );
  poolFloor.rotation.x = -Math.PI / 2;
  poolGroup.add(poolFloor);
  scene.add(shadowed(poolGroup, false, true));

  // 寄せ板（固定。床と一緒には回らない）
  const guideGroup = new THREE.Group();
  scene.add(guideGroup);
  const guideMaterial = keep(standard(0xffffff, { emissive: 0xff8fc4, emissiveIntensity: 0.15 }));
  const buildGuides = (p: Params) => {
    for (const child of [...guideGroup.children]) {
      guideGroup.remove(child);
      disposeTree(child);
    }
    for (const guide of L.guides.slice(0, p.guideCount)) {
      const seg = guideSegment(guide);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(L.guideThickness, L.guideHeight, seg.length), guideMaterial);
      mesh.position.set(seg.x, L.guideHeight / 2, seg.z);
      mesh.rotation.y = seg.yaw;
      guideGroup.add(shadowed(mesh));
    }
  };
  buildGuides(params);

  // プールの外壁（内側と上面）
  const wallMaterial = keep(standard(COLORS.poolWall, { side: THREE.DoubleSide }));
  const wall = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(L.poolRadius, L.poolRadius, L.poolWallHeight, 96, 1, true)),
    wallMaterial
  );
  wall.position.y = L.poolWallHeight / 2;
  scene.add(shadowed(wall, false, true));

  // 受け皿。獲得口の扇形だけ抜いて、そこはふたを別に置く。
  const apronMaterial = keep(standard(COLORS.apron, { side: THREE.DoubleSide }));
  const apronPoints = [
    new THREE.Vector2(L.poolRadius, L.apronInnerHeight),
    new THREE.Vector2(L.apronOuterRadius, L.apronOuterHeight)
  ];
  const apron = new THREE.Mesh(
    keep(new THREE.LatheGeometry(apronPoints, 90, L.chuteHalfAngle, Math.PI * 2 - L.chuteHalfAngle * 2)),
    apronMaterial
  );
  scene.add(shadowed(apron, false, true));
  const lidMaterial = keep(standard(0xb0124f, { side: THREE.DoubleSide }));
  const lid = new THREE.Mesh(
    keep(new THREE.LatheGeometry(apronPoints, 12, -L.chuteHalfAngle, L.chuteHalfAngle * 2)),
    lidMaterial
  );
  scene.add(shadowed(lid, false, true));
  // 獲得口の中（暗い穴）
  const chuteMaterial = keep(standard(COLORS.chute, { side: THREE.DoubleSide }));
  const chuteFloor = new THREE.Mesh(
    keep(
      new THREE.LatheGeometry(
        [new THREE.Vector2(L.poolRadius + 2, 1), new THREE.Vector2(L.apronOuterRadius, 1)],
        12,
        -L.chuteHalfAngle,
        L.chuteHalfAngle * 2
      )
    ),
    chuteMaterial
  );
  scene.add(chuteFloor);
  const chuteOuter = new THREE.Mesh(
    keep(
      new THREE.CylinderGeometry(
        L.apronOuterRadius,
        L.apronOuterRadius,
        L.apronOuterHeight,
        12,
        1,
        true,
        -L.chuteHalfAngle,
        L.chuteHalfAngle * 2
      )
    ),
    chuteMaterial
  );
  chuteOuter.position.y = L.apronOuterHeight / 2;
  scene.add(chuteOuter);
  const chuteWallOuter = new THREE.Mesh(
    keep(
      new THREE.CylinderGeometry(
        L.poolRadius + 2,
        L.poolRadius + 2,
        L.apronInnerHeight,
        12,
        1,
        true,
        -L.chuteHalfAngle,
        L.chuteHalfAngle * 2
      )
    ),
    chuteMaterial
  );
  chuteWallOuter.position.y = L.apronInnerHeight / 2;
  scene.add(chuteWallOuter);
  for (const side of [-1, 1]) {
    const a = side * L.chuteHalfAngle;
    const wallGeom = keep(new THREE.PlaneGeometry(L.apronOuterRadius - L.poolRadius - 2, L.apronOuterHeight));
    const sideWall = new THREE.Mesh(wallGeom, chuteMaterial);
    const r = (L.apronOuterRadius + L.poolRadius + 2) / 2;
    sideWall.position.set(r * Math.sin(a), L.apronOuterHeight / 2, r * Math.cos(a));
    sideWall.rotation.y = a + Math.PI / 2;
    scene.add(sideWall);
  }
  // 獲得口のランプ
  const lampMaterial = keep(
    new THREE.MeshStandardMaterial({ color: 0x444444, emissive: 0xff3355, emissiveIntensity: 1 })
  );
  const lamp = new THREE.Mesh(keep(new THREE.BoxGeometry(16, 1.6, 1.6)), lampMaterial);
  lamp.position.set(0, L.apronOuterHeight + 1.5, L.apronOuterRadius + 0.5);
  scene.add(lamp);

  // ドーム（透明）
  const glass = keep(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8f4ff,
      transparent: true,
      opacity: 0.1,
      roughness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  const dome = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(L.apronOuterRadius + 1, L.apronOuterRadius + 1, L.domeHeight, 72, 1, true)),
    glass
  );
  dome.position.y = L.apronInnerHeight + L.domeHeight / 2;
  scene.add(dome);
  const rim = new THREE.Mesh(
    keep(new THREE.TorusGeometry(L.apronOuterRadius + 1, 1.2, 10, 96)),
    keep(standard(0xffffff, { emissive: 0xffc8ec, emissiveIntensity: 0.5 }))
  );
  rim.rotation.x = Math.PI / 2;
  scene.add(rim);
  // ドーム上端の縁は、覗き込む視点で棚の手前を横切ってしまうので出さない
  rim.position.y = L.apronOuterHeight + 0.5;

  // 棚（自分の席＋飾りの 3 席）
  const shelfSide = keep(standard(COLORS.shelfSide));
  const upperTop = keep(standard(0xffffff, { map: keep(upperTexture()) }));
  const lowerTop = keep(standard(0xffffff, { map: keep(lowerTexture()) }));
  const shelfMaterials = {
    upper: [shelfSide, shelfSide, upperTop, shelfSide, shelfSide, shelfSide],
    lower: [shelfSide, shelfSide, lowerTop, shelfSide, shelfSide, shelfSide],
    block: columnMaterial
  };
  const mine = buildShelves(shelfMaterials);
  scene.add(shadowed(mine.group));
  const upperRestZ = mine.upper.position.z;

  const shovelMaterials = {
    // 環境マップが無いので、金属感を強くすると真っ黒に見える
    pan: keep(standard(COLORS.dustpan, { metalness: 0.45, roughness: 0.35 })),
    boom: keep(standard(COLORS.boom, { roughness: 0.45 })),
    barrel: keep(standard(COLORS.barrel, { roughness: 0.5 })),
    rod: keep(standard(COLORS.rod, { metalness: 0.4, roughness: 0.25 }))
  };

  const decorGroup = new THREE.Group();
  scene.add(decorGroup);
  let shovel = buildShovel(params, shovelMaterials);
  scene.add(shovel.group);

  // 柱の、アームが出入りするスリット。アームの軸は柱の中にあるので、出口を見せて仕組みが分かるようにする。
  const slotMaterial = keep(standard(0x3a2a44, { side: THREE.DoubleSide }));
  const buildSlot = (p: Params, seatYaw: number) => {
    const angleAt = (a: number) => p.armPivotHeight + (L.columnRadius - p.armPivotRadius) * Math.tan(a * DEG);
    const bottom = Math.min(angleAt(p.armAngleLift), angleAt(p.armAngleWait), angleAt(0)) - 6;
    const top = Math.max(angleAt(p.armAngleWait), angleAt(p.armAngleLift)) + 3;
    const yaw0 = Math.min(p.yawWait, p.yawBottom) * DEG - 0.14;
    const yaw1 = Math.max(p.yawWait, p.yawBottom) * DEG + 0.14;
    const slot = new THREE.Mesh(
      new THREE.CylinderGeometry(
        L.columnRadius + 0.15,
        L.columnRadius + 0.15,
        top - bottom,
        24,
        1,
        true,
        seatYaw + yaw0,
        yaw1 - yaw0
      ),
      slotMaterial
    );
    slot.position.y = (top + bottom) / 2;
    return slot;
  };
  const slotGroup = new THREE.Group();
  scene.add(slotGroup);

  const buildDecor = (p: Params) => {
    for (const child of [...slotGroup.children]) {
      slotGroup.remove(child);
      disposeTree(child);
    }
    for (let seat = 0; seat < 4; seat++) slotGroup.add(buildSlot(p, (seat * Math.PI) / 2));
    for (const child of [...decorGroup.children]) {
      decorGroup.remove(child);
      disposeTree(child);
    }
    for (let seat = 1; seat < 4; seat++) {
      const yaw = (seat * Math.PI) / 2;
      const shelves = buildShelves(shelfMaterials);
      shelves.group.rotation.y = yaw;
      decorGroup.add(shadowed(shelves.group));
      const decorShovel = buildShovel(p, shovelMaterials);
      decorShovel.update(armToPose(p, yaw + p.yawWait * DEG, p.armAngleWait * DEG, p.dropTilt * DEG, yaw));
      decorGroup.add(decorShovel.group);
    }
  };
  buildDecor(params);

  // 飴: 玉と耳を別々の InstancedMesh にして、耳は少し明るく半透明にする
  const ballMaterial = keep(new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }));
  const earMaterial = keep(
    new THREE.MeshStandardMaterial({
      roughness: 0.3,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    })
  );
  let balls: THREE.InstancedMesh | null = null;
  let ears: THREE.InstancedMesh | null = null;
  const candyGeometries: THREE.BufferGeometry[] = [];

  const buildCandies = (p: Params, count: number) => {
    if (balls) scene.remove(balls);
    if (ears) scene.remove(ears);
    balls?.dispose();
    ears?.dispose();
    for (const g of candyGeometries.splice(0)) g.dispose();

    const r = p.candyRadius;
    const ball = new THREE.SphereGeometry(r, 18, 12);
    ball.scale(1.05, 0.92, 1);
    const earParts: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      // 先のすぼまった扇。ねじった根元から外へ広がる。
      const fan = new THREE.ConeGeometry(p.earWidth / 2, p.earLength, 10, 1, true);
      fan.rotateZ(side > 0 ? Math.PI / 2 : -Math.PI / 2);
      fan.scale(1, 0.22, 1);
      fan.translate(side * (r * 0.8 + p.earLength / 2), 0, 0);
      earParts.push(fan);
      const twist = new THREE.CylinderGeometry(0.22, 0.3, r * 0.5, 8);
      twist.rotateZ(Math.PI / 2);
      twist.translate(side * r * 0.95, 0, 0);
      earParts.push(twist);
    }
    const ear = mergeGeometries(earParts.map((g) => g.toNonIndexed()));
    for (const g of earParts) g.dispose();
    candyGeometries.push(ball, ear);

    balls = new THREE.InstancedMesh(ball, ballMaterial, Math.max(1, count));
    ears = new THREE.InstancedMesh(ear, earMaterial, Math.max(1, count));
    balls.castShadow = true;
    balls.receiveShadow = true;
    ears.castShadow = true;
    balls.frustumCulled = false;
    ears.frustumCulled = false;
    balls.count = 0;
    ears.count = 0;
    scene.add(balls, ears);
  };
  buildCandies(params, capacity);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const unit = new THREE.Vector3(1, 1, 1);
  const color = new THREE.Color();
  const white = new THREE.Color(0xffffff);

  const setCandies = (candies: Candy[]) => {
    if (!balls || !ears) return;
    const count = Math.min(candies.length, balls.instanceMatrix.count);
    for (let i = 0; i < count; i++) {
      const body = candies[i].body;
      const t = body.translation();
      const q = body.rotation();
      position.set(t.x, t.y, t.z);
      quaternion.set(q.x, q.y, q.z, q.w);
      matrix.compose(position, quaternion, unit);
      balls.setMatrixAt(i, matrix);
      ears.setMatrixAt(i, matrix);
      color.setHex(candies[i].color);
      balls.setColorAt(i, color);
      color.lerp(white, 0.45);
      ears.setColorAt(i, color);
    }
    balls.count = count;
    ears.count = count;
    balls.instanceMatrix.needsUpdate = true;
    ears.instanceMatrix.needsUpdate = true;
    if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    if (ears.instanceColor) ears.instanceColor.needsUpdate = true;
  };

  return {
    scene,
    setPool: (angle) => {
      poolGroup.rotation.y = angle;
    },
    setPusher: (offset) => {
      mine.upper.position.z = upperRestZ + offset;
    },
    setShovel: (pose) => shovel.update(pose),
    setOpen: (open, blink) => {
      lid.visible = !open;
      lampMaterial.emissive.setHex(open ? 0x33ff88 : 0xff3355);
      lampMaterial.emissiveIntensity = blink ? 0.3 : 1.2;
    },
    setCandies,
    rebuild: (p, count) => {
      scene.remove(shovel.group);
      disposeTree(shovel.group);
      shovel = buildShovel(p, shovelMaterials);
      scene.add(shovel.group);
      buildDecor(p);
      buildGuides(p);
      buildCandies(p, count);
    },
    dispose: () => {
      balls?.dispose();
      ears?.dispose();
      for (const g of candyGeometries) g.dispose();
      for (const item of disposables) item.dispose();
      disposeTree(scene);
    }
  };
};
