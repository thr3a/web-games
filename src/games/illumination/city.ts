import { Box3, Vector3 } from 'three';
import { addBridges } from './bridges';
import { addBuildings, addSkyline } from './buildings';
import { createCrowd } from './crowd';
import { CHRISTMAS_FLIGHT, createDroneShow } from './droneShow';
import { cellAt, createGrid, eachCell, type Grid } from './grid';
import { addIlluminations } from './illuminations';
import { DECK, PLAN } from './plan';
import { addGround, createWorld, finishWorld, type PavingAt, type ProbeSpot, type Stage } from './stage';
import { createShopkeepers } from './stall';
import { createStepRings } from './stepRings';
import { addWonders } from './wonders';

/** 光の色がよく映る所ほど、大判で磨いた石にする */
const pavingAt: PavingAt = (kind, x, z) => {
  if (kind === 'station') return 0;
  // 並木の下だけ、小さな敷石に替える
  if (kind === 'avenue') return Math.abs(z) > 3.6 ? 1 : 0;
  if (kind === 'plaza' || kind === 'tunnel') return 4;
  if (kind === 'court') return x < 0 ? 2 : 4;
  if (kind === 'street') return z < -72 ? 2 : 0;
  if (kind === 'snow') return 3;
  return null;
};

const view = (at: [number, number, number], from: [number, number], to: [number, number], top: number) => ({
  at: new Vector3(...at),
  box: new Box3(new Vector3(from[0], -0.1, from[1]), new Vector3(to[0], top, to[1])),
  size: 256
});

/** 場所ごとに、ガラスと金属へ映す景色 */
const PROBES: readonly ProbeSpot[] = [
  // 並木道は旗艦店のガラスが続くので、細かく映す
  { ...view([-88.5, 3.4, 0], [-150, -12], [-30, 12], 13), size: 512 },
  view([-130, 4, 62], [-142, 30], [-118, 98], 14),
  view([-130, 4, -66], [-142, -104], [-118, -30], 14),
  view([2, 5, 24], [-30, -50], [84, 50], 44),
  view([-24, 4, -77], [-118, -104], [74, -72], 18),
  view([46, 4, 84], [0, 72], [74, 124], 11),
  view([-64, 4, -38], [-118, -60], [-30, -16], 16),
  view([-52, 9, 40], [-110, 18], [-36, 72], 26),
  view([-50, 5, -112], [-96, -136], [-8, -104], 40)
];

const layTerrain = (grid: Grid) => {
  for (const area of PLAN.areas) {
    eachCell(grid, area.x0, area.z0, area.x1, area.z1, (cell, x, z) => {
      grid.kind[cell] = area.kind;
      grid.blocked[cell] = area.kind === 'river' ? 1 : 0;
      grid.height[cell] = area.height?.(x, z) ?? 0;
    });
  }
  for (const deck of PLAN.decks) {
    eachCell(grid, deck.x0, deck.z0, deck.x1, deck.z1, (cell) => {
      grid.deck[cell] = DECK;
    });
  }
};

export const createCity = (): Stage => {
  const grid = createGrid();
  layTerrain(grid);
  const world = createWorld(grid, PLAN.seed, PROBES);
  addGround(world, pavingAt);
  addBuildings(world);
  addBridges(world);
  addIlluminations(world);
  addWonders(world);
  addSkyline(world);

  const { group, actorMaterial, tick, prepare, beforeRender, dispose } = finishWorld(world, PROBES, true);
  const crowd = createCrowd(grid, actorMaterial);
  const stepRings = createStepRings(grid, crowd.poses);
  const drones = createDroneShow(CHRISTMAS_FLIGHT, PLAN.plaza.x, PLAN.plaza.z);
  const shopkeepers = createShopkeepers(PLAN.stalls, PLAN.seed + 140, actorMaterial);
  group.add(crowd.mesh, stepRings.mesh, drones.group, shopkeepers.group);
  let hasReachedDeck = false;
  return {
    group,
    grid,
    actorMaterial,
    start: PLAN.start,
    update: (delta, playerX, playerZ, eye, floorY) => {
      tick(delta);
      crowd.update(delta, playerX, playerZ, eye);
      stepRings.update(delta, playerX, playerZ);
      shopkeepers.update(delta);
      // 空中回廊へ初めて上りきったときに開演し、その後は降りても繰り返す
      hasReachedDeck ||= grid.deck[cellAt(grid, playerX, playerZ)] === floorY;
      if (hasReachedDeck) drones.update(delta, playerX, playerZ);
    },
    prepare,
    beforeRender,
    dispose: () => {
      crowd.dispose();
      stepRings.dispose();
      shopkeepers.dispose();
      drones.dispose();
      dispose();
    }
  };
};
