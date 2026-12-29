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
import { createRandom } from './random';
import { ACT, type Act } from './show';

/** 電球1個の明滅。位相・速さ（ラジアン毎秒）・暗くなる深さ。位相を位置で決めれば、光の波にもなる。ACT.pulse では、位相の代わりに幹の根元からの道のりを渡す */
export type Blink = readonly [phase: number, speed: number, depth: number];

export type BulbField = {
  group: Group;
  /** 描く電球の数を決める。遠い区画ほど粒が重なって見分けがつかないので間引く。ratio は全体に掛ける割合 */
  thin: (eye: Vector3, ratio: number) => void;
};

/** 大量の電球をためて、区画ごとに1回で描けるようにまとめる */
export type BulbBatch = {
  add: (x: number, y: number, z: number, size: number, color: Rgb, strength: number, blink?: Blink, act?: Act) => void;
  build: (material: Material) => BulbField;
};

/** これより遠い区画は、電球を間引き始める */
export const THIN_DISTANCE = 70;
/** 一番遠い区画でも残す割合 */
export const THIN_FLOOR = 0.25;

type Chunk = { spots: number[]; tints: number[]; blinks: number[] };

const STEADY: Blink = [0, 0, 0];

/** 先頭から一部だけ描いても偏らないよう、電球の順番を混ぜる */
const shuffle = ({ spots, tints, blinks }: Chunk) => {
  const random = createRandom(1);
  const swap = (values: number[], width: number, a: number, b: number) => {
    for (let k = 0; k < width; k++) {
      const kept = values[a * width + k];
      values[a * width + k] = values[b * width + k];
      values[b * width + k] = kept;
    }
  };
  for (let i = spots.length / 4 - 1; i > 0; i--) {
    const other = random.int(0, i);
    swap(spots, 4, i, other);
    swap(tints, 3, i, other);
    swap(blinks, 4, i, other);
  }
};

const createChunkMesh = (chunk: Chunk, material: Material) => {
  shuffle(chunk);
  const { spots, tints, blinks } = chunk;
  // 箱だと1個12枚の三角形になるため、常にカメラを向く四角1枚で描く
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(spots), 4));
  geometry.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(tints), 3));
  geometry.setAttribute('blink', new InstancedBufferAttribute(new Float32Array(blinks), 4));
  geometry.instanceCount = spots.length / 4;

  const points: Vector3[] = [];
  for (let i = 0; i < spots.length; i += 4) points.push(new Vector3(spots[i], spots[i + 1], spots[i + 2]));
  const sphere = new Sphere().setFromPoints(points);
  sphere.radius += 1;
  geometry.boundingSphere = sphere;
  return { mesh: new Mesh(geometry, material), geometry, count: spots.length / 4 };
};

export const createBulbBatch = (): BulbBatch => {
  const chunks = new Map<string, Chunk>();
  return {
    add: (x, y, z, size, color, strength, blink = STEADY, act = ACT.none) => {
      const key = chunkKey(x, z);
      const chunk = chunks.get(key) ?? { spots: [], tints: [], blinks: [] };
      chunks.set(key, chunk);
      chunk.spots.push(x, y, z, size);
      chunk.tints.push(color[0] * strength, color[1] * strength, color[2] * strength);
      chunk.blinks.push(blink[0], blink[1], blink[2], act);
    },
    build: (material) => {
      const group = new Group();
      const built = [...chunks.values()].map((chunk) => createChunkMesh(chunk, material));
      for (const { mesh } of built) group.add(mesh);
      return {
        group,
        thin: (eye, ratio) => {
          for (const { geometry, count } of built) {
            const { boundingSphere } = geometry;
            const distance = boundingSphere ? boundingSphere.distanceToPoint(eye) : 0;
            const share = Math.min(1, Math.max(THIN_FLOOR, THIN_DISTANCE / Math.max(1, distance)));
            geometry.instanceCount = Math.ceil(count * share * ratio);
          }
        }
      };
    }
  };
};
