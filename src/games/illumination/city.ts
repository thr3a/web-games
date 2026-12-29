import { Group, type Material } from 'three';
import { createBoxBatch, type Rgb, rgb } from './boxes';
import { addBuildings, addSkyline } from './buildings';
import { createGrid, eachCell, type Grid, type Kind } from './grid';
import { addIlluminations } from './illuminations';
import { createLightField } from './lightField';
import { AMBIENT, createGlowMaterial, createSolidMaterial, FOG_DENSITY, MIN_ANGLE } from './materials';
import type { Plan } from './plans';
import { createRandom } from './random';
import { createSignBoard } from './signs';
import type { World } from './world';

export type City = {
  group: Group;
  grid: Grid;
  /** 人物など、動く箱に使う材質 */
  actorMaterial: Material;
  /** 上から見るときは全体を明るくし、かすみを消す */
  setOverhead: (isOverhead: boolean) => void;
  dispose: () => void;
};

/** 床の色。2色を市松に敷く */
const PAVING: Record<Kind, readonly [Rgb, Rgb]> = {
  station: [rgb(0x9a958f), rgb(0x8a8681)],
  avenue: [rgb(0xa89c8c), rgb(0x978b7c)],
  plaza: [rgb(0xb3aca4), rgb(0x8f8a88)],
  tunnel: [rgb(0x8f97a6), rgb(0x7f8796)],
  street: [rgb(0x94908c), rgb(0x85817e)],
  alley: [rgb(0x5c5d61), rgb(0x55565a)]
};

const layTerrain = (grid: Grid, plan: Plan) => {
  for (const area of plan.areas) {
    eachCell(grid, area.x0, area.z0, area.x1, area.z1, (cell, x, z) => {
      grid.kind[cell] = area.kind;
      grid.height[cell] = typeof area.height === 'function' ? area.height(x, z) : (area.height ?? 0);
    });
  }
  for (const deck of plan.decks) {
    eachCell(grid, deck.x0, deck.z0, deck.x1, deck.z1, (cell) => {
      grid.deck[cell] = deck.height;
    });
  }
};

const addGround = ({ grid, solid }: World) => {
  solid.add(0, -1.6, 0, 900, 1, 900, rgb(0x2c3040));
  eachCell(grid, grid.minX, grid.minZ, -grid.minX, -grid.minZ, (cell, x, z) => {
    const kind = grid.kind[cell];
    if (kind === null) return;
    const height = grid.height[cell];
    const tone = (Math.floor(x / 2) + Math.floor(z / 2)) & 1;
    solid.add(x, (height - 1.5) / 2, z, 1, height + 1.5, 1, PAVING[kind][tone]);
  });
};

/** 歩道橋の床と手すり */
const addDecks = ({ plan, solid, glow }: World) => {
  const steel = rgb(0x6f7f8c);
  for (const { x0, z0, x1, z1, height } of plan.decks) {
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    solid.add(x, height - 0.25, z, x1 - x0, 0.5, z1 - z0, rgb(0x8d9298));
    for (const [side, start] of [
      [x0, z0 + 3],
      [x1, z0]
    ]) {
      const length = z1 - start;
      solid.add(side, height + 1.1, start + length / 2, 0.1, 0.1, length, steel);
      solid.add(side, height - 0.1, start + length / 2, 0.14, 0.6, length, steel);
      for (let rail = start; rail <= z1; rail += 0.5) solid.add(side, height + 0.55, rail, 0.05, 1.1, 0.05, steel);
      for (let rail = start; rail <= z1; rail += 0.4)
        glow.add(side, height + 1.2, rail, 0.09, 0.09, 0.09, [2.4, 1.5, 0.6]);
    }
  }
};

export const createCity = (plan: Plan): City => {
  const grid = createGrid();
  layTerrain(grid, plan);
  const world: World = {
    plan,
    grid,
    random: createRandom(plan.seed),
    solid: createBoxBatch(),
    glow: createBoxBatch(),
    light: createLightField(grid),
    signs: createSignBoard()
  };
  addGround(world);
  addDecks(world);
  addBuildings(world);
  addIlluminations(world);
  addSkyline(world);

  const lightMap = world.light.toTexture();
  const solidMaterial = createSolidMaterial(grid, lightMap, 0.3);
  const actorMaterial = createSolidMaterial(grid, lightMap, 0);
  const glowMaterial = createGlowMaterial();
  const solid = world.solid.build(solidMaterial);
  const glow = world.glow.build(glowMaterial);
  const group = new Group();
  group.add(solid, glow, world.signs.group);

  return {
    group,
    grid,
    actorMaterial,
    setOverhead: (isOverhead) => {
      const strength = isOverhead ? 3 : 1;
      for (const { uniforms } of [solidMaterial, actorMaterial]) {
        uniforms.ambient.value.setRGB(...AMBIENT).multiplyScalar(strength);
        uniforms.fogDensity.value = isOverhead ? 0 : FOG_DENSITY;
      }
      glowMaterial.uniforms.fogDensity.value = isOverhead ? 0 : FOG_DENSITY * 0.7;
      glowMaterial.uniforms.minAngle.value = isOverhead ? MIN_ANGLE * 0.3 : MIN_ANGLE;
    },
    dispose: () => {
      world.signs.dispose();
      lightMap.dispose();
      solidMaterial.dispose();
      actorMaterial.dispose();
      glowMaterial.dispose();
      solid.geometry.dispose();
      glow.geometry.dispose();
      solid.dispose();
      glow.dispose();
    }
  };
};
