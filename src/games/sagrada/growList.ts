import { max } from './math';

// 頂点を足しながら伸びていく数値の列
export type GrowList = {
  data: Float32Array | Uint32Array;
  size: number;
  room: (count: number) => void;
  push: (...values: number[]) => void;
  readonly list: Float32Array | Uint32Array;
};

export const createGrowList = (whole = false): GrowList => {
  const allocate = (length: number) => (whole ? new Uint32Array(length) : new Float32Array(length));
  const grow: GrowList = {
    data: allocate(256),
    size: 0,
    room: (count) => {
      if (grow.size + count <= grow.data.length) return;
      const data = allocate(max(grow.data.length * 2, grow.size + count));
      data.set(grow.data);
      grow.data = data;
    },
    push: (...values) => {
      grow.room(values.length);
      for (const value of values) grow.data[grow.size++] = value;
    },
    get list() {
      return grow.data.subarray(0, grow.size);
    }
  };
  return grow;
};
