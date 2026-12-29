import type { Material, Object3D } from 'three';
import { addSkyline } from '../buildings';
import { type Actor, createFigureMesh, passerbyParts } from '../figures';
import { cellAt, createGrid, eachCell, type Grid, type Kind, nearestFloor } from '../grid';
import type { Paving } from '../meshes';
import { addGround, createWorld, finishWorld, type ProbeSpot, type Stage } from '../stage';
import type { World } from '../world';

/** 毎フレーム形や色を変える部分 */
export type Moving = {
  group: Object3D;
  update: (delta: number, playerX: number, playerZ: number) => void;
  dispose: () => void;
};

/** マップに入れるか検討中の光。原点を中心に、1案だけを単独の広場に置く */
export type Exhibit = {
  /** URL の末尾に使う名前 */
  id: string;
  name: string;
  /** ひと目で伝える見どころ */
  summary: string;
  floor: Kind;
  /** 街と同じ磨いた石を敷くときに使う。省略時は、ただの床 */
  paving?: Paving;
  /** ガラスと金属へ映す景色。省略時は映り込みなし */
  probes?: readonly ProbeSpot[];
  start: Stage['start'];
  overview: NonNullable<Stage['overview']>;
  /** 床の高さ。省略時は平ら */
  heightAt?: (x: number, z: number) => number;
  build: (world: World) => void;
  /** 電球の瞬きだけでは表せない動きがあるときに使う */
  createMoving?: (actorMaterial: Material) => Moving;
  /** 立ち止まって見上げる人の数。省略時は ONLOOKERS */
  onlookers?: number;
};

/** 展示用の広場の一辺 */
export const FIELD = 170;
const ONLOOKERS = 16;

/** 大きさの目安になるよう、立ち止まって見上げる人を開始地点の先に置く */
const createOnlookers = (grid: Grid, { random }: World, { start, onlookers = ONLOOKERS }: Exhibit): Actor[] => {
  const actors: Actor[] = [];
  for (let i = 0; i < onlookers; i++) {
    const ahead = random.range(5, 38);
    const side = random.range(2, 9) * (random.chance(0.5) ? 1 : -1);
    const x = start.x + Math.cos(start.yaw) * ahead - Math.sin(start.yaw) * side;
    const z = start.z + Math.sin(start.yaw) * ahead + Math.cos(start.yaw) * side;
    const cell = cellAt(grid, x, z);
    if (cell < 0 || grid.blocked[cell]) continue;
    const pose = {
      x,
      y: nearestFloor(grid, x, z, 0),
      z,
      heading: Math.atan2(-x, -z) + random.range(-0.5, 0.5),
      scale: random.range(0.9, 1.04),
      phase: 0,
      stride: 0
    };
    actors.push({ parts: passerbyParts(random), pose });
  }
  return actors;
};

export const createExhibitStage = (exhibit: Exhibit): Stage => {
  const grid = createGrid(FIELD, FIELD);
  const half = FIELD / 2;
  eachCell(grid, -half, -half, half, half, (cell, x, z) => {
    grid.kind[cell] = exhibit.floor;
    grid.height[cell] = exhibit.heightAt?.(x, z) ?? 0;
  });
  const { paving, probes } = exhibit;
  const world = createWorld(grid, 7, probes);
  addGround(world, paving === undefined ? undefined : () => paving);
  exhibit.build(world);
  const onlookers = createOnlookers(grid, world, exhibit);
  addSkyline(world);

  const { group, actorMaterial, tick, prepare, beforeRender, dispose } = finishWorld(world, probes);
  const figures = createFigureMesh(onlookers, actorMaterial);
  figures.update();
  group.add(figures.mesh);
  const moving = exhibit.createMoving?.(actorMaterial);
  if (moving) group.add(moving.group);
  return {
    group,
    grid,
    actorMaterial,
    start: exhibit.start,
    overview: exhibit.overview,
    update: (delta, playerX, playerZ) => {
      tick(delta);
      moving?.update(delta, playerX, playerZ);
    },
    prepare,
    beforeRender,
    dispose: () => {
      moving?.dispose();
      figures.dispose();
      dispose();
    }
  };
};
