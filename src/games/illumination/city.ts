import { addBridges } from './bridges';
import { addBuildings, addSkyline } from './buildings';
import { createCrowd } from './crowd';
import { createGrid, eachCell, type Grid } from './grid';
import { addIlluminations } from './illuminations';
import { DECK, PLAN } from './plan';
import { addGround, createWorld, finishWorld, type Stage } from './stage';
import { addWonders } from './wonders';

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
  addGround(world);
  addBuildings(world);
  addBridges(world);
  addIlluminations(world);
  addWonders(world);
  addSkyline(world);

  const { group, actorMaterial, dispose } = finishWorld(world);
  const crowd = createCrowd(grid, actorMaterial);
  group.add(crowd.mesh);
  return {
    group,
    grid,
    actorMaterial,
    start: PLAN.start,
    update: crowd.update,
    dispose: () => {
      crowd.dispose();
      dispose();
    }
  };
};
