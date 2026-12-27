// 天蓋の下の十字架。

import { MATERIALS } from '../materials';
import { createMesh } from '../mesh';
import type { Model } from '../model';
import { ALTAR_CROSS } from '../plan';
import { buildCrucifiedFigure } from '../statues/crucified';
import { canopyCorner } from './canopy';

export const buildCrucifix = (model: Model) => {
  const { half, arm, foot, z } = ALTAR_CROSS;
  const beamMesh = createMesh();
  beamMesh.box(-0.08, 0.08, foot, 8.62, z - 0.045, z + 0.045);
  for (const side of [-1, 1]) {
    beamMesh.box(side < 0 ? -half : 0.08, side < 0 ? -0.08 : half, arm - 0.095, arm + 0.095, z - 0.04, z + 0.04);
  }
  model.add(MATERIALS.beam, beamMesh);
  const ironMesh = createMesh();
  for (const side of [-1, 1]) {
    ironMesh.rod([side * 0.7, arm + 0.095, z], canopyCorner(side > 0 ? 1 : 6, { r: 2.2, n: 0.02 }), 0.007, 0.007, 3);
  }
  const depth = z + 0.045;
  for (const [x, y, from, to] of [
    [-0.548, 8.222, 0, 0.062],
    [0.548, 8.222, 0, 0.062],
    [0.004, 6.655, 0.06, 0.122]
  ]) {
    ironMesh.rod([x, y, depth + from], [x, y, depth + to], 0.006, 0.006, 5);
    ironMesh.ball([x, y, depth + to], 0.012, 0.012, 0.007, 7);
  }
  model.add(MATERIALS.iron, ironMesh);
  const skinMesh = createMesh();
  buildCrucifiedFigure(skinMesh, depth, model.high);
  model.add(MATERIALS.skin, skinMesh);
};
