// 引き寄せ。クリックした絵が壁からはがれて手元に来て、そこで拡大できる。
import * as THREE from 'three';
import { addDetail, createCloseUpSlots, type DetailTextures } from './detail';
import type { WalkInput } from './movement';
import { isPainting, pixelsPerMeter } from './paintings';
import { cutSheet, type PaintingHit, SHEET_GRID, type Sheet } from './sheet';

export const PULL = {
  // 画面に対して、引き寄せた絵の全体が占める割合
  fill: 0.88,
  // 元画像の 1 画素を、画面上で何 px まで引き伸ばすか
  stretch: 2.5,
  // クリックで拡大する倍率（2 を底とする対数。以下の zoom も同じ）
  clickZoom: 1.6,
  // 明るい部屋で見たときの明るさと、壁に跡として残す暗さ
  brightness: 0.17,
  scarOpacity: 0.85,
  // マウスの位置に合わせて絵を傾ける角度の上限
  tilt: 0.09,
  returnSpeed: 1.15,
  // ここまで近づくまでは、クリックとホイールを受け付けない（0 で壁の上、1 で手元）
  readyAt: 0.7,
  panSpeed: 0.9
} as const;

type Held = {
  sheet: Sheet;
  painting: THREE.Mesh;
  scar: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  // 絵の実寸 1m あたりの画素数
  density: number;
  isReturning: boolean;
  // 0 で壁の上、1 で手元
  progress: number;
  seconds: number;
};

export type PullTargets = {
  // 堂内。はがれた跡を置く。
  scene: THREE.Scene;
  // 引き寄せた絵だけを、暗くした堂内の手前に重ねて描く
  front: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  meshes: THREE.Mesh[];
  materialOf: (mesh: THREE.Object3D) => string;
  images: Map<string, THREE.Texture>;
  detail: DetailTextures;
};

export type Pull = {
  isHolding: () => boolean;
  click: (x: number, y: number) => void;
  // amount が正なら拡大。1 で 2 倍。
  zoom: (amount: number, x: number, y: number) => void;
  drag: (dx: number, dy: number) => void;
  hover: (x: number, y: number) => void;
  back: () => void;
  cursorAt: (x: number, y: number) => string;
  resize: (width: number, height: number) => void;
  // 堂内を暗くする強さ（0〜1）を返す
  update: (dt: number, input: WalkInput) => number;
  destroy: () => void;
};

const { clamp } = THREE.MathUtils;
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

const VERTEX_PARS = /* glsl */ `
#include <common>
attribute vec2 aFlat;
attribute float aDelay;
uniform mat4 uTarget;
uniform float uProgress;
varying float vPulled;`;

// 触れた所から順にはがれるよう、離れた点ほど遅れて動き出す
const VERTEX_BODY = /* glsl */ `
float t = clamp( uProgress * 1.35 - aDelay * 0.35, 0.0, 1.0 );
t = t * t * t * ( t * ( t * 6.0 - 15.0 ) + 10.0 );
vPulled = t;
vec3 transformed = mix( position, ( uTarget * vec4( aFlat, 0.0, 1.0 ) ).xyz, t );`;

const createGeometry = ({ start, flat, uv, solid, width, height }: Sheet, touched: THREE.Vector3) => {
  const reach = Math.hypot(width, height);
  const delay = solid.map((_, i) =>
    Math.min(1, new THREE.Vector3().fromArray(start, i * 3).distanceTo(touched) / reach)
  );
  const index: number[] = [];
  const row = SHEET_GRID + 1;
  for (let j = 0; j < SHEET_GRID; j++) {
    for (let i = 0; i < SHEET_GRID; i++) {
      const k = j * row + i;
      if (solid[k] + solid[k + 1] + solid[k + row] + solid[k + row + 1] < 4) continue;
      index.push(k, k + 1, k + row + 1, k, k + row + 1, k + row);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(start, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aFlat', new THREE.Float32BufferAttribute(flat, 2));
  geometry.setAttribute('aDelay', new THREE.Float32BufferAttribute(delay, 1));
  geometry.setIndex(index);
  return geometry;
};

const createScar = (geometry: THREE.BufferGeometry) =>
  new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: 0x040302,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      // 壁と同じ位置に重ねるので、壁より手前とみなして描く
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8
    })
  );

export const createPull = ({ scene, front, camera, meshes, materialOf, images, detail }: PullTargets): Pull => {
  const uniforms = { uTarget: { value: new THREE.Matrix4() }, uProgress: { value: 0 } };
  const raycaster = new THREE.Raycaster();
  const size = { width: 1, height: 1 };
  // 絵の中で見ている位置（m）と拡大。shown が goal をなめらかに追う。
  const goal = { x: 0, y: 0, zoom: 0 };
  const shown = { x: 0, y: 0, zoom: 0 };
  const tilt = { x: 0, y: 0, goalX: 0, goalY: 0 };
  let held: Held | null = null;

  const halfTan = () => Math.tan((camera.fov * Math.PI) / 360);
  // 絵の全体が画面に収まる距離
  const fitDistance = ({ width, height }: Sheet) =>
    Math.max(height, width / camera.aspect) / (2 * halfTan() * PULL.fill);
  // 画面 1px が絵の上で何 m か
  const metersPerPixel = (sheet: Sheet, zoom: number) => (2 * halfTan() * fitDistance(sheet)) / 2 ** zoom / size.height;
  const maxZoom = ({ sheet, density }: Held) =>
    Math.max(0.5, Math.log2(metersPerPixel(sheet, 0) * density * PULL.stretch));
  const toSheet = ({ sheet }: Held, x: number, y: number) => {
    const scale = metersPerPixel(sheet, goal.zoom);
    return { x: goal.x + (x - size.width / 2) * scale, y: goal.y + (size.height / 2 - y) * scale };
  };
  const isOnSheet = (item: Held, x: number, y: number) => {
    const at = toSheet(item, x, y);
    return Math.abs(at.x) < item.sheet.width / 2 && Math.abs(at.y) < item.sheet.height / 2;
  };

  // ダブルクリックや、引き寄せたときのホイールの続きで、来る途中の絵を拡大したり戻したりしない
  const isReady = (item: Held) => !item.isReturning && item.progress >= PULL.readyAt;

  const moveTo = ({ sheet }: Held, x: number, y: number, zoom: number) => {
    // 全体が見えているときは中央に置き、拡大するほど端まで動かせる
    const slack = (1 - 1 / 2 ** zoom) / 2;
    goal.x = clamp(x, -sheet.width * slack, sheet.width * slack);
    goal.y = clamp(y, -sheet.height * slack, sheet.height * slack);
    goal.zoom = zoom;
  };
  // カーソルの下の点を動かさずに拡大する
  const zoomAt = (item: Held, zoom: number, x: number, y: number) => {
    const change = metersPerPixel(item.sheet, goal.zoom) - metersPerPixel(item.sheet, zoom);
    moveTo(item, goal.x + (x - size.width / 2) * change, goal.y + (size.height / 2 - y) * change, zoom);
  };

  const drop = () => {
    if (!held) return;
    front.remove(held.painting);
    scene.remove(held.scar);
    held.painting.geometry.dispose();
    held.scar.material.dispose();
    held = null;
  };
  const release = (item: Held) => {
    item.isReturning = true;
    Object.assign(goal, { x: 0, y: 0, zoom: 0 });
  };

  // 絵の細かさは中央の点で代表する。クリックした所で決めると、同じ絵でも拡大の上限が変わってしまう。
  const densityOf = ({ uv, start }: Sheet, material: string) => {
    const middle = (SHEET_GRID / 2) * (SHEET_GRID + 2);
    return pixelsPerMeter(material, [uv[middle * 2], uv[middle * 2 + 1]], start[middle * 3 + 1]);
  };

  const pick = (x: number, y: number) => {
    const at = new THREE.Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2);
    raycaster.setFromCamera(at, camera);
    const found = raycaster.intersectObjects(meshes, false).at(0);
    if (!found?.face || !found.uv || !(found.object instanceof THREE.Mesh)) return null;
    const material = materialOf(found.object);
    if (!isPainting(material)) return null;
    const hit: PaintingHit = {
      point: found.point,
      normal: found.face.normal,
      mesh: found.object,
      material,
      uv: found.uv
    };
    return { hit, distance: found.distance };
  };

  // 捨てるとシェーダーを作り直すことになり、引き寄せるたびに一瞬止まるので、使い回す
  const paintingMaterials = new Map<string, THREE.MeshBasicMaterial>();
  const closeUps = createCloseUpSlots(detail);
  const paintingMaterial = (name: string, map: THREE.Texture) => {
    const known = paintingMaterials.get(name);
    if (known) return known;
    const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
    material.color.setScalar(PULL.brightness);
    material.customProgramCacheKey = () => 'sistine-pulled';
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', VERTEX_PARS)
        .replace('#include <begin_vertex>', VERTEX_BODY);
      // 壁にあった暗さから、手元の明るさへ
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPulled;')
        .replace(
          '#include <opaque_fragment>',
          '#include <opaque_fragment>\ngl_FragColor.rgb *= mix( 0.6, 1.0, vPulled );'
        );
    };
    addDetail(material, name, detail, name === 'ceiling' ? closeUps : null);
    paintingMaterials.set(name, material);
    return material;
  };

  const grab = (x: number, y: number) => {
    const picked = pick(x, y);
    const map = picked && images.get(picked.hit.material);
    if (!picked || !map) return;
    const { hit, distance } = picked;
    const sheet = cutSheet(hit);
    if (hit.material === 'ceiling') closeUps.assign(sheet);
    const geometry = createGeometry(sheet, hit.point);
    const painting = new THREE.Mesh(geometry, paintingMaterial(hit.material, map));
    const scar = createScar(geometry);
    // 頂点をシェーダーで動かすので、元の位置で画面外と判定されると消えてしまう
    painting.frustumCulled = false;
    front.add(painting);
    scene.add(scar);
    Object.assign(goal, { x: 0, y: 0, zoom: 0 });
    Object.assign(shown, goal);
    held = {
      sheet,
      painting,
      scar,
      density: densityOf(sheet, hit.material),
      isReturning: false,
      progress: 0,
      seconds: clamp(1.1 + distance / 22, 1.2, 2.2)
    };
  };

  // 絵を置く位置。カメラの正面で、マウスの位置に合わせてわずかに傾く。
  const placeTarget = ({ sheet }: Held) => {
    const magnification = 2 ** shown.zoom;
    const lean = PULL.tilt / magnification;
    camera.updateMatrixWorld();
    uniforms.uTarget.value
      .copy(camera.matrixWorld)
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, -fitDistance(sheet) / magnification))
      .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt.y * lean, tilt.x * lean, 0)))
      .multiply(new THREE.Matrix4().makeTranslation(-shown.x, -shown.y, 0));
  };

  return {
    isHolding: () => held !== null,
    click: (x, y) => {
      if (!held) {
        grab(x, y);
        return;
      }
      if (!isReady(held)) return;
      if (!isOnSheet(held, x, y)) {
        release(held);
        return;
      }
      zoomAt(held, goal.zoom > 0.3 ? 0 : Math.min(maxZoom(held), PULL.clickZoom), x, y);
    },
    zoom: (amount, x, y) => {
      if (!held) {
        if (amount > 0) grab(x, y);
        return;
      }
      if (!isReady(held)) return;
      if (amount < 0 && goal.zoom < 0.01) {
        release(held);
        return;
      }
      zoomAt(held, clamp(goal.zoom + amount, 0, maxZoom(held)), x, y);
    },
    drag: (dx, dy) => {
      if (!held || held.isReturning) return;
      const scale = metersPerPixel(held.sheet, goal.zoom);
      moveTo(held, goal.x - dx * scale, goal.y + dy * scale, goal.zoom);
    },
    hover: (x, y) => {
      tilt.goalX = (x / size.width) * 2 - 1;
      tilt.goalY = (y / size.height) * 2 - 1;
    },
    back: () => {
      if (!held || held.isReturning) return;
      if (goal.zoom > 0.3) moveTo(held, 0, 0, 0);
      else release(held);
    },
    cursorAt: (x, y) => {
      if (!held) return pick(x, y) ? 'pointer' : 'grab';
      if (held.isReturning || !isOnSheet(held, x, y)) return 'default';
      return goal.zoom > 0.3 ? 'zoom-out' : 'zoom-in';
    },
    resize: (width, height) => Object.assign(size, { width, height }),
    update: (dt, input) => {
      if (!held) return 0;
      const direction = held.isReturning ? -PULL.returnSpeed : 1;
      held.progress = clamp(held.progress + (direction * dt) / held.seconds, 0, 1);
      if (held.isReturning && held.progress === 0) {
        drop();
        return 0;
      }
      const right = input.right - input.lookYaw;
      const up = input.forward + input.lookPitch;
      if (!held.isReturning && (right !== 0 || up !== 0)) {
        const speed = (fitDistance(held.sheet) / 2 ** goal.zoom) * PULL.panSpeed * dt;
        moveTo(held, goal.x + right * speed, goal.y + up * speed, goal.zoom);
      }
      const follow = damp(9, dt);
      shown.x += (goal.x - shown.x) * follow;
      shown.y += (goal.y - shown.y) * follow;
      shown.zoom += (goal.zoom - shown.zoom) * follow;
      const lean = damp(4, dt);
      tilt.x += (tilt.goalX - tilt.x) * lean;
      tilt.y += (tilt.goalY - tilt.y) * lean;
      placeTarget(held);
      uniforms.uProgress.value = held.progress;
      held.scar.material.opacity = PULL.scarOpacity * ease(clamp(held.progress * 3, 0, 1));
      return ease(clamp(held.progress * 1.2, 0, 1));
    },
    destroy: () => {
      drop();
      for (const material of paintingMaterials.values()) material.dispose();
    }
  };
};
