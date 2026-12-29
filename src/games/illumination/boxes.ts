import { BoxGeometry, Color, Group, InstancedMesh, type Material, Matrix4, Quaternion, Vector3 } from 'three';

export type Rgb = readonly [number, number, number];

type Box = { matrix: Matrix4; color: Rgb };

/** 大量の箱をためて、区画ごとの InstancedMesh にまとめる */
export type BoxBatch = {
  add: (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Rgb) => void;
  /** 2点を結ぶ棒（枝・電線など） */
  stick: (from: Vector3, to: Vector3, thickness: number, color: Rgb) => void;
  build: (material: Material) => Group;
};

const FORWARD = new Vector3(0, 0, 1);
const CHUNK = 40;

/** 画面に映らない区画を描かずに済ませるための、区画の名前 */
export const chunkKey = (x: number, z: number) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;

/** 16進カラーを、明るさ倍率つきのリニア色にする */
export const rgb = (hex: number, strength = 1): Rgb => {
  const color = new Color(hex);
  return [color.r * strength, color.g * strength, color.b * strength];
};

export const createBoxBatch = (): BoxBatch => {
  const chunks = new Map<string, Box[]>();
  const upright = new Quaternion();
  const push = (x: number, z: number, box: Box) => {
    const key = chunkKey(x, z);
    const boxes = chunks.get(key);
    if (boxes) boxes.push(box);
    else chunks.set(key, [box]);
  };

  return {
    add: (x, y, z, sx, sy, sz, color) => {
      const matrix = new Matrix4().compose(new Vector3(x, y, z), upright, new Vector3(sx, sy, sz));
      push(x, z, { matrix, color });
    },
    stick: (from, to, thickness, color) => {
      const direction = to.clone().sub(from);
      const length = direction.length();
      const turn = new Quaternion().setFromUnitVectors(FORWARD, direction.normalize());
      const middle = from.clone().add(to).multiplyScalar(0.5);
      const matrix = new Matrix4().compose(middle, turn, new Vector3(thickness, thickness, length));
      push(middle.x, middle.z, { matrix, color });
    },
    build: (material) => {
      const group = new Group();
      const color = new Color();
      for (const boxes of chunks.values()) {
        const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, boxes.length);
        boxes.forEach((box, index) => {
          mesh.setMatrixAt(index, box.matrix);
          mesh.setColorAt(index, color.setRGB(box.color[0], box.color[1], box.color[2]));
        });
        group.add(mesh);
      }
      return group;
    }
  };
};
