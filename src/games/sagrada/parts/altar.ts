// 祭壇。

import { MATERIALS } from '../materials';
import { hash } from '../math';
import { createMesh } from '../mesh';
import type { Model } from '../model';
import { PRESBYTERY } from '../plan';
import type { Vec2, Vec3 } from '../types';

export const buildAltar = (model: Model) => {
  const { half, deep, high, z } = PRESBYTERY.table;
  const floor = PRESBYTERY.floor;
  const foldWidth = model.high ? 0.066 : 0.132;
  const acrossSteps = model.high ? 4 : 2;
  const heights = model.high ? [0.05, 0.07, 0.1, 0.15, 0.22, 0.4, 0.6, 0.8, high] : [0.05, 0.1, 0.2, high];
  const outline: Vec2[] = [
    [-half, z + deep],
    [half, z + deep],
    [half, z - deep],
    [-half, z - deep]
  ];
  const tableMesh = createMesh();
  const top: Vec2[] = [];
  const flareHeight = 0.17;
  outline.forEach((spot, index) => {
    const spot2 = outline[(index + 1) % 4];
    const wayX = spot2[0] - spot[0];
    const wayZ = spot2[1] - spot[1];
    const z2 = Math.hypot(wayX, wayZ);
    const folds = Math.round(z2 / foldWidth);
    for (let i = 0; i < folds; i++) {
      const strength = 1 + (hash(index, i) - 0.5) * 0.5;
      const clothPoint = (share: number, high2: number): Vec3 => {
        const flare = Math.max(0, (flareHeight - high2) / flareHeight);
        const rounding = 0.11 * (1 - Math.sqrt(Math.max(0, 1 - flare * flare * 0.98)));
        const onFold = share < 0.01 || share > 0.99;
        const crumple = onFold
          ? (hash(index, i + Math.round(share), Math.round(high2 * 50)) - 0.5) * 0.013
          : (hash(index, i, share * 9, Math.round(high2 * 50)) - 0.5) * 0.004;
        const out = 0.014 - 0.03 * strength * Math.sin(share * Math.PI) + (high2 > high - 0.001 ? 0 : crumple);
        const along = (i + share) / folds;
        const x2 = spot[0] + wayX * along - (wayZ / z2) * out;
        const z3 = spot[1] + wayZ * along + (wayX / z2) * out;
        const round = (value: number, half2: number, z: number) => z + (value - z) * (1 - rounding / half2);
        return [round(x2, half, 0), floor + high2, round(z3, deep, z)];
      };
      tableMesh.sheet(acrossSteps, heights.length - 1, (across, up) =>
        clothPoint(across, heights[Math.round(up * (heights.length - 1))])
      );
      for (let j = 0; j < acrossSteps; j++) {
        const point = clothPoint(j / acrossSteps, high);
        top.push([point[0], point[2]]);
      }
    }
  });
  tableMesh.level(top, floor + high);
  model.add(MATERIALS.table, tableMesh);
  model.add(
    MATERIALS.dark,
    createMesh().box(-half + 0.14, half - 0.14, floor + 0.012, floor + 0.056, z - deep + 0.13, z + deep - 0.13)
  );
  const waxMesh = createMesh();
  const frontZ = z + deep + 0.012;
  const crossY = floor + high - 0.14;
  const bar = 0.008;
  waxMesh.box(-0.055, 0.055, crossY - bar, crossY + bar, frontZ, frontZ + 0.012);
  waxMesh.box(-bar, bar, crossY - 0.055, crossY + 0.055, frontZ, frontZ + 0.013);
  model.add(MATERIALS.wax, waxMesh);
};
