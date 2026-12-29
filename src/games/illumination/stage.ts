import {
  Box3,
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  type PerspectiveCamera,
  type Scene,
  Vector3,
  type WebGLRenderer
} from 'three';
import { createBoxBatch, type Rgb, rgb } from './boxes';
import { createBulbBatch } from './bulbs';
import { eachCell, type Grid, type Kind } from './grid';
import { createLightField } from './lightField';
import { createBulbMaterial, createGlowMaterial, createSolidMaterial } from './materials';
import { createMeshBatch, type Paving } from './meshes';
import { createRandom } from './random';
import { createFloorReflection, createProbe } from './reflections';
import { createSignBoard } from './signs';
import { createFloorMaterial, createGlassMaterial, createSurfaceMaterial, createSurroundings } from './surfaces';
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
  update: (delta: number, playerX: number, playerZ: number, eye: Vector3) => void;
  /** 場所に入ったとき、一度だけ呼ぶ準備 */
  prepare: (renderer: WebGLRenderer, scene: Scene) => void;
  /** 毎フレーム、画面を描く直前に呼ぶ */
  beforeRender: (renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) => void;
  dispose: () => void;
};

/** 磨いた石畳を敷く範囲。高さ0の平らな所に限る */
export type PolishedArea = { x0: number; z0: number; x1: number; z1: number; paving: Paving };

/** ガラスと金属に映す景色を撮る位置と、映り込みを合わせる箱 */
export type ProbeSpot = { at: Vector3; box: Box3 };

/** 床に映すときに描く電球の割合。ぼかすので間引いても見分けがつかない */
const MIRRORED_BULBS = 0.35;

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

export const addGround = ({ grid, solid, mesh }: World, polished: readonly PolishedArea[] = []) => {
  solid.add(0, -1.6, 0, 900, 1, 900, rgb(0x2c3040));
  for (const { x0, z0, x1, z1, paving } of polished) mesh.floor(x0, z0, x1, z1, 0, paving);
  const isPolished = (x: number, z: number) =>
    polished.some(({ x0, z0, x1, z1 }) => x > x0 && x < x1 && z > z0 && z < z1);
  const lay = (cell: number, x: number, z: number, size: number) => {
    const kind = grid.kind[cell];
    if (kind === null || isPolished(x, z)) return;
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
        ([cell]) => grid.kind[cell] === grid.kind[first] && grid.height[cell] === grid.height[first]
      );
      if (isFlat && cells.length === 4) lay(first, x + 1, z + 1, 2);
      else for (const [cell, cx, cz] of cells) lay(cell, cx, cz, 1);
    }
  }
};

export const createWorld = (grid: Grid, seed: number): World => ({
  grid,
  random: createRandom(seed),
  solid: createBoxBatch(),
  glow: createBoxBatch(),
  bulbs: createBulbBatch(),
  mesh: createMeshBatch(),
  light: createLightField(grid),
  signs: createSignBoard()
});

/** ためた箱と電球を、描ける形にまとめる */
export const finishWorld = (world: World, polished: readonly PolishedArea[] = [], probeSpot?: ProbeSpot) => {
  const { grid } = world;
  const lightMap = world.light.toTexture();
  const solidMaterial = createSolidMaterial(grid, lightMap, 0.3);
  const actorMaterial = createSolidMaterial(grid, lightMap, 0);
  const glowMaterial = createGlowMaterial();
  const bulbMaterial = createBulbMaterial();
  const area = new Box3();
  for (const { x0, z0, x1, z1 } of polished) {
    area.expandByPoint(new Vector3(x0, 0, z0)).expandByPoint(new Vector3(x1, 0, z1));
  }
  const reflection = createFloorReflection(area);
  const surroundings = createSurroundings();
  const probe = probeSpot ? createProbe(surroundings, probeSpot.at, probeSpot.box) : null;
  const surfaceMaterial = createSurfaceMaterial(grid, lightMap, surroundings);
  const glassMaterial = createGlassMaterial(surroundings);
  const floorMaterial = createFloorMaterial(grid, lightMap, reflection.mirror);
  const bulbs = world.bulbs.build(bulbMaterial);
  const meshes = world.mesh.build({ surface: surfaceMaterial, glass: glassMaterial, floor: floorMaterial });
  const batches = new Group();
  batches.add(world.solid.build(solidMaterial), world.glow.build(glowMaterial), bulbs.group, meshes);
  const group = new Group();
  group.add(batches, world.signs.group);

  return {
    group,
    actorMaterial,
    /** 電球の瞬きを進める */
    tick: (delta: number) => {
      bulbMaterial.uniforms.time.value += delta;
    },
    prepare: (renderer: WebGLRenderer, scene: Scene) => probe?.capture(renderer, scene),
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
        renderer.render(scene, eye);
        floorMaterial.visible = true;
        minAngle.value = kept;
        gain.value = 1;
      });
      bulbs.thin(camera.position, 1);
    },
    dispose: () => {
      reflection.dispose();
      probe?.dispose();
      world.signs.dispose();
      lightMap.dispose();
      for (const material of [
        solidMaterial,
        actorMaterial,
        glowMaterial,
        bulbMaterial,
        surfaceMaterial,
        glassMaterial,
        floorMaterial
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
