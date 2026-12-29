import { Group, InstancedMesh, type Material, Mesh, type Vector3 } from 'three';
import { createBoxBatch, type Rgb, rgb } from './boxes';
import { createBulbBatch } from './bulbs';
import { eachCell, type Grid, type Kind } from './grid';
import { createLightField } from './lightField';
import { createBulbMaterial, createGlowMaterial, createSolidMaterial } from './materials';
import { createRandom } from './random';
import { createSignBoard } from './signs';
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
  dispose: () => void;
};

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

export const addGround = ({ grid, solid }: World) => {
  solid.add(0, -1.6, 0, 900, 1, 900, rgb(0x2c3040));
  const lay = (cell: number, x: number, z: number, size: number) => {
    const kind = grid.kind[cell];
    if (kind === null) return;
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
  light: createLightField(grid),
  signs: createSignBoard()
});

/** ためた箱と電球を、描ける形にまとめる */
export const finishWorld = (world: World) => {
  const { grid } = world;
  const lightMap = world.light.toTexture();
  const solidMaterial = createSolidMaterial(grid, lightMap, 0.3);
  const actorMaterial = createSolidMaterial(grid, lightMap, 0);
  const glowMaterial = createGlowMaterial();
  const bulbMaterial = createBulbMaterial();
  const batches = new Group();
  batches.add(world.solid.build(solidMaterial), world.glow.build(glowMaterial), world.bulbs.build(bulbMaterial));
  const group = new Group();
  group.add(batches, world.signs.group);

  return {
    group,
    actorMaterial,
    dispose: () => {
      world.signs.dispose();
      lightMap.dispose();
      for (const material of [solidMaterial, actorMaterial, glowMaterial, bulbMaterial]) material.dispose();
      batches.traverse((item) => {
        if (item instanceof Mesh) item.geometry.dispose();
        if (item instanceof InstancedMesh) item.dispose();
      });
    }
  };
};
