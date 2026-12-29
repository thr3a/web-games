import {
  type Box3,
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  type PerspectiveCamera,
  type Scene,
  type Vector3,
  type WebGLRenderer
} from 'three';
import { createBoxBatch, type Rgb, rgb } from './boxes';
import { createBulbBatch } from './bulbs';
import { eachCell, type Grid, type Kind } from './grid';
import { createLightField } from './lightField';
import { createBulbMaterial, createGlowMaterial, createSolidMaterial } from './materials';
import { createMeshBatch, type Finish, PATTERN, type Paving } from './meshes';
import { createRandom } from './random';
import { createFloorReflection, createProbe } from './reflections';
import { createShow } from './show';
import { createSignBoard } from './signs';
import { createFloorMaterial, createGlassMaterial, createSurfaceMaterial, createSurroundings } from './surfaces';
import { createVeilMaterial } from './veil';
import { createWaterMaterial } from './water';
import type { World } from './world';

/** 主人公が歩き回れる、組み立て済みの場所 */
export type Stage = {
  group: Group;
  grid: Grid;
  /** 人物など、動く箱に使う材質 */
  actorMaterial: Material;
  start: { x: number; z: number; yaw: number };
  /** 全景を見るときの、注視点の高さ・そこからの距離・カメラの高さ */
  overview?: { y: number; distance: number; eye: number };
  /** floorY は、主人公が立つ床の高さ */
  update: (delta: number, playerX: number, playerZ: number, eye: Vector3, floorY: number) => void;
  /** 場所に入ったとき、一度だけ呼ぶ準備 */
  prepare: (renderer: WebGLRenderer, scene: Scene) => void;
  /** 毎フレーム、画面を描く直前に呼ぶ */
  beforeRender: (renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) => void;
  dispose: () => void;
};

/** 高さ0の平らな所に敷く石畳。null なら、磨かないただの床にする */
export type PavingAt = (kind: Kind, x: number, z: number) => Paving | null;

/** ガラスと金属に映す景色を撮る位置と、映り込みを合わせる箱。size は1面の細かさ */
export type ProbeSpot = { at: Vector3; box: Box3; size: number };

/** 床に映すときに描く電球の割合。ぼかすので間引いても見分けがつかない */
const MIRRORED_BULBS = 0.35;

const PAVINGS: readonly Paving[] = [0, 1, 2, 3, 4];

/** 床の色。2色を市松に敷く */
const PAVING: Record<Kind, readonly [Rgb, Rgb]> = {
  station: [rgb(0x9a958f), rgb(0x8a8681)],
  avenue: [rgb(0xa89c8c), rgb(0x978b7c)],
  plaza: [rgb(0xb3aca4), rgb(0x8f8a88)],
  tunnel: [rgb(0x8f97a6), rgb(0x7f8796)],
  street: [rgb(0x94908c), rgb(0x85817e)],
  stairs: [rgb(0x9c9288), rgb(0x90877e)],
  river: [rgb(0x2a3850), rgb(0x26334a)],
  court: [rgb(0x9c958e), rgb(0x85807c)],
  garden: [rgb(0x5a6a58), rgb(0x50604f)],
  snow: [rgb(0xb4c0d2), rgb(0xa6b3c8)]
};

const STAIR: Finish = { pattern: PATTERN.plain, gloss: 0.3, metal: 0 };
/** 1枚の床の一辺の上限。画面に映らない区画を省けるよう、大きくしすぎない */
const LONGEST = 40;

/** 同じ見た目の床が続く範囲を、できるだけ大きな長方形にまとめて敷く */
const layStone = ({ grid, mesh }: World, pavingAt: PavingAt) => {
  const { width, depth, minX, minZ } = grid;
  const looks = new Array<string | null>(width * depth).fill(null);
  eachCell(grid, minX, minZ, -minX, -minZ, (cell, x, z) => {
    const kind = grid.kind[cell];
    if (kind === null) return;
    if (kind === 'stairs') looks[cell] = `stairs|${grid.height[cell]}`;
    else if (grid.height[cell] === 0) looks[cell] = pavingAt(kind, x, z)?.toString() ?? null;
  });
  const covered = new Uint8Array(width * depth);
  for (let start = 0; start < looks.length; start++) {
    const look = looks[start];
    if (look === null) continue;
    covered[start] = 1;
    const cx = start % width;
    let wide = 1;
    while (cx + wide < width && wide < LONGEST && looks[start + wide] === look) wide++;
    const isRow = (from: number) => {
      for (let i = 0; i < wide; i++) if (looks[from + i] !== look) return false;
      return true;
    };
    let deep = 1;
    while (deep < LONGEST && start + deep * width < looks.length && isRow(start + deep * width)) deep++;
    for (let row = 0; row < deep; row++) {
      for (let i = 0; i < wide; i++) {
        covered[start + row * width + i] = 1;
        looks[start + row * width + i] = null;
      }
    }
    const x0 = cx + minX;
    const z0 = Math.floor(start / width) + minZ;
    const paving = PAVINGS.find((value) => value.toString() === look);
    if (paving !== undefined) {
      mesh.floor(x0, z0, x0 + wide, z0 + deep, 0, paving);
      continue;
    }
    const height = grid.height[start];
    mesh.box(x0 + wide / 2, height / 2 - 0.25, z0 + deep / 2, wide, height + 0.5, deep, rgb(0x8f8a84), STAIR);
  }
  return covered;
};

/** pavingAt を渡すと、平らな所と階段を石で仕上げる */
export const addGround = (world: World, pavingAt?: PavingAt) => {
  const { grid, solid } = world;
  solid.add(0, -1.6, 0, 900, 1, 900, rgb(0x2c3040));
  const covered = pavingAt ? layStone(world, pavingAt) : null;
  const lay = (cell: number, x: number, z: number, size: number) => {
    const kind = grid.kind[cell];
    // 草地は、起伏をなめらかにして別に敷く
    if (kind === null || covered?.[cell] || (covered && kind === 'garden')) return;
    const height = grid.height[cell];
    const tone = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
    solid.add(x, (height - 1.5) / 2, z, size, height + 1.5, size, PAVING[kind][tone]);
  };
  // 同じ床が続く所は、2m四方を1枚で敷いて箱の数を減らす
  for (let z = grid.minZ; z < -grid.minZ; z += 2) {
    for (let x = grid.minX; x < -grid.minX; x += 2) {
      const cells: [number, number, number][] = [];
      eachCell(grid, x, z, x + 2, z + 2, (cell, cx, cz) => cells.push([cell, cx, cz]));
      if (cells.length === 0) continue;
      const [first] = cells[0];
      const isFlat = cells.every(
        ([cell]) =>
          grid.kind[cell] === grid.kind[first] &&
          grid.height[cell] === grid.height[first] &&
          covered?.[cell] === covered?.[first]
      );
      if (isFlat && cells.length === 4) lay(first, x + 1, z + 1, 2);
      else for (const [cell, cx, cz] of cells) lay(cell, cx, cz, 1);
    }
  }
};

/** 映り込ませる景色のうち、その場所に一番近いものの番号 */
const nearestProbe = (spots: readonly ProbeSpot[], x: number, z: number) => {
  const gaps = spots.map(({ box: { min, max } }) =>
    Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z))
  );
  return Math.max(0, gaps.indexOf(Math.min(...gaps)));
};

export const createWorld = (grid: Grid, seed: number, probeSpots: readonly ProbeSpot[] = []): World => ({
  grid,
  random: createRandom(seed),
  solid: createBoxBatch(),
  glow: createBoxBatch(),
  bulbs: createBulbBatch(),
  mesh: createMeshBatch((x, z) => nearestProbe(probeSpots, x, z)),
  light: createLightField(grid),
  signs: createSignBoard()
});

/** ためた箱と電球を、描ける形にまとめる */
export const finishWorld = (world: World, probeSpots: readonly ProbeSpot[] = [], hasShow = false) => {
  const { grid } = world;
  const lightMap = world.light.toTexture();
  const show = createShow();
  const solidMaterial = createSolidMaterial(grid, lightMap, 0.3, show);
  const actorMaterial = createSolidMaterial(grid, lightMap, 0, show);
  const glowMaterial = createGlowMaterial();
  const bulbMaterial = createBulbMaterial(show);
  const { time } = bulbMaterial.uniforms;
  const area = world.mesh.floorArea();
  const reflection = createFloorReflection(area);
  const probes = probeSpots.map(({ at, box, size }) => {
    const around = createSurroundings();
    return { around, probe: createProbe(around, at, box, size) };
  });
  const views = probes.length > 0 ? probes.map(({ around }) => around) : [createSurroundings()];
  const surfaceMaterials = views.map((around) => createSurfaceMaterial(grid, lightMap, around, show, time));
  const glassMaterials = views.map(createGlassMaterial);
  const floorMaterial = createFloorMaterial(grid, lightMap, reflection.mirror, show);
  const waterMaterial = createWaterMaterial(grid, lightMap, reflection.mirror, time);
  const veilMaterial = createVeilMaterial(time);
  const bulbs = world.bulbs.build(bulbMaterial);
  const meshes = world.mesh.build({
    surface: surfaceMaterials,
    glass: glassMaterials,
    floor: floorMaterial,
    water: waterMaterial,
    veil: veilMaterial
  });
  const batches = new Group();
  batches.add(world.solid.build(solidMaterial), world.glow.build(glowMaterial), bulbs.group, meshes);
  const group = new Group();
  group.add(batches, world.signs.group);

  return {
    group,
    actorMaterial,
    /** 電球の瞬きとショーを進める */
    tick: (delta: number) => {
      bulbMaterial.uniforms.time.value += delta;
      if (hasShow) show.update(bulbMaterial.uniforms.time.value);
    },
    prepare: (renderer: WebGLRenderer, scene: Scene) => {
      const { minAngle } = bulbMaterial.uniforms;
      const kept = minAngle.value;
      // 粗い景色でも電球が画素の間に落ちて消えないようにする
      minAngle.value = kept * 1.8;
      for (const { probe } of probes) probe.capture(renderer, scene);
      minAngle.value = kept;
    },
    beforeRender: (renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) => {
      bulbs.thin(camera.position, 1);
      if (area.isEmpty()) return;
      reflection.render(renderer, camera, (eye) => {
        const { minAngle, gain } = bulbMaterial.uniforms;
        const kept = minAngle.value;
        bulbs.thin(camera.position, MIRRORED_BULBS);
        gain.value = 0.8 / MIRRORED_BULBS;
        // 粗い画面でも電球が画素の間に落ちて消えないようにする
        minAngle.value = kept * 1.8;
        floorMaterial.visible = false;
        waterMaterial.visible = false;
        renderer.render(scene, eye);
        floorMaterial.visible = true;
        waterMaterial.visible = true;
        minAngle.value = kept;
        gain.value = 1;
      });
      bulbs.thin(camera.position, 1);
    },
    dispose: () => {
      reflection.dispose();
      for (const { probe } of probes) probe.dispose();
      world.signs.dispose();
      lightMap.dispose();
      for (const material of [
        solidMaterial,
        actorMaterial,
        glowMaterial,
        bulbMaterial,
        ...surfaceMaterials,
        ...glassMaterials,
        floorMaterial,
        waterMaterial,
        veilMaterial
      ]) {
        material.dispose();
      }
      batches.traverse((item) => {
        if (item instanceof Mesh) item.geometry.dispose();
        if (item instanceof InstancedMesh) item.dispose();
      });
    }
  };
};
