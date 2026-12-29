import {
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Material,
  Mesh,
  Sphere,
  Vector3
} from 'three';
import { chunkKey, type Rgb } from './boxes';

/** 大量の電球をためて、区画ごとに1回で描けるようにまとめる */
export type BulbBatch = {
  add: (x: number, y: number, z: number, size: number, color: Rgb, strength: number) => void;
  build: (material: Material) => Group;
};

type Chunk = { spots: number[]; tints: number[] };

const createChunkMesh = ({ spots, tints }: Chunk, material: Material) => {
  // 箱だと1個12枚の三角形になるため、常にカメラを向く四角1枚で描く
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(spots), 4));
  geometry.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(tints), 3));
  geometry.instanceCount = spots.length / 4;

  const points: Vector3[] = [];
  for (let i = 0; i < spots.length; i += 4) points.push(new Vector3(spots[i], spots[i + 1], spots[i + 2]));
  const sphere = new Sphere().setFromPoints(points);
  sphere.radius += 1;
  geometry.boundingSphere = sphere;
  return new Mesh(geometry, material);
};

export const createBulbBatch = (): BulbBatch => {
  const chunks = new Map<string, Chunk>();
  return {
    add: (x, y, z, size, color, strength) => {
      const key = chunkKey(x, z);
      const chunk = chunks.get(key) ?? { spots: [], tints: [] };
      chunks.set(key, chunk);
      chunk.spots.push(x, y, z, size);
      chunk.tints.push(color[0] * strength, color[1] * strength, color[2] * strength);
    },
    build: (material) => {
      const group = new Group();
      for (const chunk of chunks.values()) group.add(createChunkMesh(chunk, material));
      return group;
    }
  };
};
