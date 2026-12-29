import { BoxGeometry, Color, InstancedMesh, type Material, Matrix4, Quaternion, Vector3 } from 'three';

export type Rgb = readonly [number, number, number];

type Box = { matrix: Matrix4; color: Rgb };

/** 大量の箱をためて、1つの InstancedMesh にまとめる */
export type BoxBatch = {
  add: (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Rgb) => void;
  /** 2点を結ぶ棒（枝・電線など） */
  stick: (from: Vector3, to: Vector3, thickness: number, color: Rgb) => void;
  build: (material: Material) => InstancedMesh;
};

const FORWARD = new Vector3(0, 0, 1);

/** 16進カラーを、明るさ倍率つきのリニア色にする */
export const rgb = (hex: number, strength = 1): Rgb => {
  const color = new Color(hex);
  return [color.r * strength, color.g * strength, color.b * strength];
};

export const createBoxBatch = (): BoxBatch => {
  const boxes: Box[] = [];
  const upright = new Quaternion();

  return {
    add: (x, y, z, sx, sy, sz, color) => {
      const matrix = new Matrix4().compose(new Vector3(x, y, z), upright, new Vector3(sx, sy, sz));
      boxes.push({ matrix, color });
    },
    stick: (from, to, thickness, color) => {
      const direction = to.clone().sub(from);
      const length = direction.length();
      const turn = new Quaternion().setFromUnitVectors(FORWARD, direction.normalize());
      const middle = from.clone().add(to).multiplyScalar(0.5);
      boxes.push({ matrix: new Matrix4().compose(middle, turn, new Vector3(thickness, thickness, length)), color });
    },
    build: (material) => {
      const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, boxes.length);
      const color = new Color();
      boxes.forEach((box, index) => {
        mesh.setMatrixAt(index, box.matrix);
        mesh.setColorAt(index, color.setRGB(box.color[0], box.color[1], box.color[2]));
      });
      return mesh;
    }
  };
};
