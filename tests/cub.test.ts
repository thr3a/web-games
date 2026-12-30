import { describe, expect, it } from 'vitest';
import { bodySdf } from '../src/games/cub/body';
import { type Bounds, meshSdf } from '../src/games/cub/mesher';

describe('meshSdf', () => {
  it('表面から遠い格子を省いても、面の抜けや余分な面が出ない', async () => {
    const { min, max }: Bounds = { min: [-1.01, 0.22, -0.14], max: [0.18, 0.68, 0.14] };
    const cell = 0.005;
    const [nx, ny, nz] = [0, 1, 2].map((axis) => Math.ceil((max[axis] - min[axis]) / cell) + 1);
    const inside = new Uint8Array(nx * ny * nz);
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        for (let k = 0; k < nz; k++) {
          const value = Math.fround(bodySdf(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell));
          if (value < 0) inside[(i * ny + j) * nz + k] = 1;
        }
      }
    }
    // 8 つの角に内側と外側が混ざる升目ごとに、頂点が 1 つできるはず
    let expected = 0;
    for (let i = 0; i < nx - 1; i++) {
      for (let j = 0; j < ny - 1; j++) {
        for (let k = 0; k < nz - 1; k++) {
          let count = 0;
          for (let c = 0; c < 8; c++) {
            count += inside[((i + (c & 1)) * ny + j + ((c >> 1) & 1)) * nz + k + ((c >> 2) & 1)];
          }
          if (count > 0 && count < 8) expected++;
        }
      }
    }
    const geometry = await meshSdf(bodySdf, { min, max }, cell);
    expect(geometry.attributes.position.count).toBe(expected);
  });
});
