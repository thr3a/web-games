import { Box3, Vector3 } from 'three';
import { addBridges } from './bridges';
import { addBuildings, addSkyline } from './buildings';
import { createCrowd } from './crowd';
import { createGrid, eachCell, type Grid } from './grid';
import { addIlluminations } from './illuminations';
import { DECK, PLAN } from './plan';
import { addGround, createWorld, finishWorld, type PolishedArea, type ProbeSpot, type Stage } from './stage';
import { addWonders } from './wonders';

/** 駅前と並木道の石畳。並木の下だけ、小さな敷石に替える */
const POLISHED: readonly PolishedArea[] = [
  { x0: -150, z0: -30, x1: -118, z1: 30, paving: 0 },
  { x0: -118, z0: -12, x1: -30, z1: -3.6, paving: 1 },
  { x0: -118, z0: -3.6, x1: -30, z1: 3.6, paving: 0 },
  { x0: -118, z0: 3.6, x1: -30, z1: 12, paving: 1 }
];

/** 並木道の真ん中から見た景色を、通りの建物に映す */
const AVENUE_PROBE: ProbeSpot = {
  at: new Vector3(-88.5, 3.4, 0),
  box: new Box3(new Vector3(-150, -0.1, -12), new Vector3(-30, 13, 12))
};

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
  const world = createWorld(grid, PLAN.seed);
  addGround(world, POLISHED);
  addBuildings(world);
  addBridges(world);
  addIlluminations(world);
  addWonders(world);
  addSkyline(world);

  const { group, actorMaterial, tick, prepare, beforeRender, dispose } = finishWorld(world, POLISHED, AVENUE_PROBE);
  const crowd = createCrowd(grid, actorMaterial);
  group.add(crowd.mesh);
  return {
    group,
    grid,
    actorMaterial,
    start: PLAN.start,
    update: (delta, playerX, playerZ, eye) => {
      tick(delta);
      crowd.update(delta, playerX, playerZ, eye);
    },
    prepare,
    beforeRender,
    dispose: () => {
      crowd.dispose();
      dispose();
    }
  };
};
