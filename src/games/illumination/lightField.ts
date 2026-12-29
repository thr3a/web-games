import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three';
import type { Grid } from './grid';

type Source = { x: number; y: number; z: number; r: number; g: number; b: number; power: number };

/** 電球の光を1mマスに足し込み、床・壁・人を照らすための「光の地図」 */
export type LightField = {
  add: (x: number, y: number, z: number, color: readonly [number, number, number], power: number) => void;
  toTexture: () => DataTexture;
};

const REACH = 9;

export const createLightField = (grid: Grid): LightField => {
  const sources: Source[] = [];

  const add: LightField['add'] = (x, y, z, [r, g, b], power) => {
    if (power > 0) sources.push({ x, y, z, r, g, b, power });
  };

  const toTexture = () => {
    const size = grid.width * grid.depth;
    // 1マスにつき RGB・光源の高さの合計・重みの合計
    const sums = new Float32Array(size * 5);
    for (const source of sources) {
      const cx = Math.floor(source.x - grid.minX);
      const cz = Math.floor(source.z - grid.minZ);
      for (let gz = Math.max(0, cz - REACH); gz <= Math.min(grid.depth - 1, cz + REACH); gz++) {
        for (let gx = Math.max(0, cx - REACH); gx <= Math.min(grid.width - 1, cx + REACH); gx++) {
          const cell = gz * grid.width + gx;
          const dx = gx + 0.5 + grid.minX - source.x;
          const dz = gz + 0.5 + grid.minZ - source.z;
          const distance = Math.hypot(dx, dz);
          if (distance > REACH) continue;
          const above = Math.max(0, source.y - grid.height[cell]);
          const falloff = 1 / (1 + (distance / 3) ** 2) ** 2;
          const edge = 1 - distance / REACH;
          const weight = (source.power * falloff * edge) / (1 + (above / 9) ** 2);
          const at = cell * 5;
          sums[at] += source.r * weight;
          sums[at + 1] += source.g * weight;
          sums[at + 2] += source.b * weight;
          sums[at + 3] += source.y * weight;
          sums[at + 4] += weight;
        }
      }
    }

    const data = new Uint16Array(size * 4);
    for (let cell = 0; cell < size; cell++) {
      const at = cell * 5;
      const weight = sums[at + 4];
      data[cell * 4] = DataUtils.toHalfFloat(sums[at]);
      data[cell * 4 + 1] = DataUtils.toHalfFloat(sums[at + 1]);
      data[cell * 4 + 2] = DataUtils.toHalfFloat(sums[at + 2]);
      data[cell * 4 + 3] = DataUtils.toHalfFloat(weight > 0 ? sums[at + 3] / weight : grid.height[cell] + 3);
    }
    const texture = new DataTexture(data, grid.width, grid.depth, RGBAFormat, HalfFloatType);
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.wrapS = ClampToEdgeWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    texture.needsUpdate = true;
    return texture;
  };

  return { add, toTexture };
};
