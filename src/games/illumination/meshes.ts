import { Box3, BufferGeometry, Float32BufferAttribute, Group, type Material, Mesh, Vector3 } from 'three';
import { chunkKey, type Rgb } from './boxes';

/** 表面の模様。番号は surfaces.ts のシェーダーと対応する */
export const PATTERN = {
  plain: 0,
  bark: 1,
  stone: 2,
  mesh: 3,
  brushed: 4,
  lantern: 5,
  brick: 6,
  /** 縦張りと横張りの板 */
  plank: 7,
  siding: 8,
  /** 瓦 */
  tile: 9,
  /** モミの葉。gloss は、枝の中の明かりが届く割合 */
  fir: 10,
  /** 草地。gloss は、土の小道に変わる割合 */
  grass: 11,
  /** 空をゆっくり漂うランタン。gloss は、動きをばらけさせる 0〜1 の値 */
  drifting: 12
} as const;

/** 質感。gloss は映り込みの鋭さ、metal は金属らしさ（どちらも 0〜1） */
export type Finish = { pattern: number; gloss: number; metal: number };

export type Spot3 = readonly [number, number, number];

/** ガラスの向こうに見える部屋。depth は整数、glow は 0〜1 の明るさ。isShop なら商品やマネキンが並ぶ */
export type Room = { width: number; height: number; depth: number; glow: number; seed: number; isShop: boolean };

/** 床の敷き方。0 は広い石板、1 は小さな敷石、2 は丸みのある石畳、3 は雪、4 はよく磨いた大判の石 */
export type Paving = 0 | 1 | 2 | 3 | 4;

/** 箱以外の形をためて、質感ごと・区画ごとにまとめる */
export type MeshBatch = {
  box: (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Rgb, finish: Finish) => void;
  /** 2点を結ぶ角材。front は広い面の向き */
  beam: (from: Vector3, to: Vector3, front: Vector3, width: number, depth: number, color: Rgb, finish: Finish) => void;
  /** 点をたどる、太さの変わる丸い棒 */
  tube: (points: readonly Vector3[], radii: readonly number[], sides: number, color: Rgb, finish: Finish) => void;
  /** 表だけが見える四角い面。corners は、表から見て反時計回り */
  quad: (corners: readonly [Vector3, Vector3, Vector3, Vector3], color: Rgb, finish: Finish) => void;
  /** なめらかな球 */
  ball: (at: Spot3, radius: number, sides: number, color: Rgb, finish: Finish) => void;
  /** 起伏のある地面。pathAt は 0〜1 で、小道の土がのぞく割合 */
  terrain: (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    step: number,
    heightAt: (x: number, z: number) => number,
    pathAt: (x: number, z: number) => number,
    color: Rgb
  ) => void;
  /** 縦の軸で回した形。profile は [半径, 高さ] の並び */
  lathe: (
    at: Spot3,
    profile: readonly (readonly [number, number])[],
    sides: number,
    color: Rgb,
    finish: Finish
  ) => void;
  /** 垂直なガラス。left と right は下端の両端で、外から見た左右 */
  pane: (left: Spot3, right: Spot3, height: number, room: Room) => void;
  floor: (x0: number, z0: number, x1: number, z1: number, y: number, paving: Paving) => void;
  /** 水面。rough は 0〜1 の波立ち */
  water: (x0: number, z0: number, x1: number, z1: number, y: number, rough: (x: number) => number) => void;
  /** 光の幕。columns は、裾の位置・上端の位置・裾に沿った距離・明るさの並び */
  veil: (columns: readonly { foot: Vector3; head: Vector3; along: number; strength: number }[], seed: number) => void;
  /** 敷いた床すべてを囲む範囲 */
  floorArea: () => Box3;
  /** surface と glass は、映り込む景色ごとに1つずつ */
  build: (materials: {
    surface: readonly Material[];
    glass: readonly Material[];
    floor: Material;
    water: Material;
    veil: Material;
  }) => Group;
};

type Layer = 'surface' | 'glass' | 'floor' | 'water' | 'veil';
type Buffers = { positions: number[]; normals: number[]; colors: number[]; extras: number[]; indices: number[] };

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1]
] as const;

const toMesh = ({ positions, normals, colors, extras, indices }: Buffers, material: Material) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('tone', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('extra', new Float32BufferAttribute(extras, 4));
  geometry.setIndex(indices);
  return new Mesh(geometry, material);
};

/** zoneAt は、その場所で映り込ませる景色の番号 */
export const createMeshBatch = (zoneAt: (x: number, z: number) => number = () => 0): MeshBatch => {
  const layers: Record<Layer, Map<string, Buffers>> = {
    surface: new Map(),
    glass: new Map(),
    floor: new Map(),
    water: new Map(),
    veil: new Map()
  };

  const floorArea = new Box3();

  const open = (layer: Layer, x: number, z: number) => {
    const key = `${layer === 'surface' || layer === 'glass' ? zoneAt(x, z) : 0}|${chunkKey(x, z)}`;
    const found = layers[layer].get(key);
    if (found) return found;
    const created: Buffers = { positions: [], normals: [], colors: [], extras: [], indices: [] };
    layers[layer].set(key, created);
    return created;
  };
  const vertex = (
    buffers: Buffers,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    color: Rgb,
    extra: readonly [number, number, number, number]
  ) => {
    buffers.positions.push(x, y, z);
    buffers.normals.push(nx, ny, nz);
    buffers.colors.push(color[0], color[1], color[2]);
    buffers.extras.push(...extra);
    return buffers.positions.length / 3 - 1;
  };

  /** 中心と、半分の長さを持つ3本の軸で決まる箱。軸は右手系でなくてもよい */
  const solidBox = (center: Vector3, axes: readonly [Vector3, Vector3, Vector3], color: Rgb, finish: Finish) => {
    const buffers = open('surface', center.x, center.z);
    const extra = [finish.pattern, finish.gloss, finish.metal, 0] as const;
    axes.forEach((axis, index) => {
      const across = axes[(index + 1) % 3];
      const along = axes[(index + 2) % 3];
      const normal = axis.clone().normalize();
      const isRightHanded = across.clone().cross(along).dot(axis) > 0;
      for (const side of [1, -1]) {
        const start = buffers.positions.length / 3;
        for (const [a, b] of CORNERS) {
          vertex(
            buffers,
            center.x + axis.x * side + across.x * a + along.x * b,
            center.y + axis.y * side + across.y * a + along.y * b,
            center.z + axis.z * side + across.z * a + along.z * b,
            normal.x * side,
            normal.y * side,
            normal.z * side,
            color,
            extra
          );
        }
        const isFront = side > 0 === isRightHanded;
        const [b, d] = isFront ? [1, 3] : [3, 1];
        buffers.indices.push(start, start + b, start + 2, start, start + 2, start + d);
      }
    });
  };

  return {
    box: (x, y, z, sx, sy, sz, color, finish) =>
      solidBox(
        new Vector3(x, y, z),
        [new Vector3(sx / 2, 0, 0), new Vector3(0, sy / 2, 0), new Vector3(0, 0, sz / 2)],
        color,
        finish
      ),
    beam: (from, to, front, width, depth, color, finish) => {
      const along = to.clone().sub(from).multiplyScalar(0.5);
      const out = front.clone().normalize();
      const side = along
        .clone()
        .cross(out)
        .setLength(width / 2);
      solidBox(from.clone().add(to).multiplyScalar(0.5), [along, side, out.multiplyScalar(depth / 2)], color, finish);
    },
    tube: (points, radii, sides, color, finish) => {
      const buffers = open('surface', points[0].x, points[0].z);
      const extra = [finish.pattern, finish.gloss, finish.metal, 0] as const;
      const direction = new Vector3();
      const right = new Vector3();
      const up = new Vector3();
      // 節ごとに輪の向きがねじれないよう、前の節の向きを引き継ぐ
      let guide = new Vector3(1, 0, 0);
      const start = buffers.positions.length / 3;
      points.forEach((point, ring) => {
        direction.subVectors(points[Math.min(points.length - 1, ring + 1)], points[Math.max(0, ring - 1)]).normalize();
        if (Math.abs(direction.dot(guide)) > 0.95) guide = new Vector3(0, 0, 1);
        up.crossVectors(direction, guide).normalize();
        right.crossVectors(up, direction).normalize();
        guide = right.clone();
        for (let i = 0; i < sides; i++) {
          const angle = (i / sides) * Math.PI * 2;
          const nx = right.x * Math.cos(angle) + up.x * Math.sin(angle);
          const ny = right.y * Math.cos(angle) + up.y * Math.sin(angle);
          const nz = right.z * Math.cos(angle) + up.z * Math.sin(angle);
          const r = radii[ring];
          vertex(buffers, point.x + nx * r, point.y + ny * r, point.z + nz * r, nx, ny, nz, color, extra);
        }
      });
      for (let ring = 0; ring < points.length - 1; ring++) {
        for (let i = 0; i < sides; i++) {
          const a = start + ring * sides + i;
          const b = start + ring * sides + ((i + 1) % sides);
          buffers.indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
    },
    quad: (corners, color, finish) => {
      const [a, b, , d] = corners;
      const buffers = open('surface', (a.x + d.x) / 2, (a.z + d.z) / 2);
      const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      const start = buffers.positions.length / 3;
      for (const { x, y, z } of corners) {
        const extra = [finish.pattern, finish.gloss, finish.metal, 0] as const;
        vertex(buffers, x, y, z, normal.x, normal.y, normal.z, color, extra);
      }
      buffers.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    },
    ball: ([x, y, z], radius, sides, color, finish) => {
      const buffers = open('surface', x, z);
      const start = buffers.positions.length / 3;
      const extra = [finish.pattern, finish.gloss, finish.metal, 0] as const;
      const rows = Math.round(sides / 2);
      for (let row = 0; row <= rows; row++) {
        const tilt = (row / rows) * Math.PI;
        for (let i = 0; i <= sides; i++) {
          const angle = (i / sides) * Math.PI * 2;
          const nx = Math.sin(tilt) * Math.cos(angle);
          const ny = -Math.cos(tilt);
          const nz = Math.sin(tilt) * Math.sin(angle);
          vertex(buffers, x + nx * radius, y + ny * radius, z + nz * radius, nx, ny, nz, color, extra);
        }
      }
      for (let row = 0; row < rows; row++) {
        for (let i = 0; i < sides; i++) {
          const a = start + row * (sides + 1) + i;
          const b = a + sides + 1;
          buffers.indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    },
    terrain: (x0, z0, x1, z1, step, heightAt, pathAt, color) => {
      const buffers = open('surface', (x0 + x1) / 2, (z0 + z1) / 2);
      const start = buffers.positions.length / 3;
      const columns = Math.round((x1 - x0) / step);
      const rows = Math.round((z1 - z0) / step);
      const normal = new Vector3();
      for (let row = 0; row <= rows; row++) {
        for (let column = 0; column <= columns; column++) {
          const x = x0 + column * step;
          const z = z0 + row * step;
          normal
            .set(heightAt(x - 0.4, z) - heightAt(x + 0.4, z), 0.8, heightAt(x, z - 0.4) - heightAt(x, z + 0.4))
            .normalize();
          const extra = [PATTERN.grass, pathAt(x, z), 0, 0] as const;
          vertex(buffers, x, heightAt(x, z), z, normal.x, normal.y, normal.z, color, extra);
        }
      }
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const a = start + row * (columns + 1) + column;
          const b = a + columns + 1;
          buffers.indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    },
    lathe: ([x, y, z], profile, sides, color, finish) => {
      const buffers = open('surface', x, z);
      const top = profile[profile.length - 1][1];
      const bottom = profile[0][1];
      profile.slice(1).forEach(([r1, y1], index) => {
        const [r0, y0] = profile[index];
        const length = Math.hypot(r1 - r0, y1 - y0) || 1;
        const flat = (y1 - y0) / length;
        const rise = (r0 - r1) / length;
        const start = buffers.positions.length / 3;
        for (let i = 0; i <= sides; i++) {
          const angle = (i / sides) * Math.PI * 2;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          for (const [r, h] of [
            [r0, y0],
            [r1, y1]
          ]) {
            // 4つ目の値は、下端からの高さの割合
            const share = (h - bottom) / (top - bottom || 1);
            const extra = [finish.pattern, finish.gloss, finish.metal, share] as const;
            vertex(buffers, x + cos * r, y + h, z + sin * r, cos * flat, rise, sin * flat, color, extra);
          }
        }
        for (let i = 0; i < sides; i++) {
          const a = start + i * 2;
          buffers.indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      });
    },
    pane: (left, right, height, { width, height: story, depth, glow, seed, isShop }) => {
      const buffers = open('glass', (left[0] + right[0]) / 2, (left[2] + right[2]) / 2);
      const length = Math.hypot(right[0] - left[0], right[2] - left[2]);
      const nx = -(right[2] - left[2]) / length;
      const nz = (right[0] - left[0]) / length;
      const rooms = Math.max(1, Math.round(length / width));
      const start = buffers.positions.length / 3;
      for (const [corner, u, v] of [
        [left, 0, 0],
        [right, rooms, 0],
        [right, rooms, height / story],
        [left, 0, height / story]
      ] as const) {
        const y = corner[1] + (v > 0 ? height : 0);
        const extra = [u, v, seed, isShop ? 1 : 0] as const;
        // 頂点に持たせる値を減らすため、奥行きの小数部に明るさを詰める
        vertex(
          buffers,
          corner[0],
          y,
          corner[2],
          nx,
          0,
          nz,
          [length / rooms, story, depth + Math.min(0.99, glow)],
          extra
        );
      }
      buffers.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    },
    water: (x0, z0, x1, z1, y, rough) => {
      const step = 4;
      for (let x = x0; x < x1; x += step) {
        const end = Math.min(x1, x + step);
        const buffers = open('water', (x + end) / 2, (z0 + z1) / 2);
        const start = buffers.positions.length / 3;
        for (const [px, pz] of [
          [x, z0],
          [x, z1],
          [end, z1],
          [end, z0]
        ]) {
          vertex(buffers, px, y, pz, 0, 1, 0, [1, 1, 1], [rough(px), 0, 0, 0]);
        }
        buffers.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      }
    },
    veil: (columns, seed) => {
      columns.slice(1).forEach((right, index) => {
        const left = columns[index];
        const buffers = open('veil', left.foot.x, left.foot.z);
        const start = buffers.positions.length / 3;
        for (const [column, up] of [
          [left, 0],
          [right, 0],
          [right, 1],
          [left, 1]
        ] as const) {
          const { x, y, z } = up === 0 ? column.foot : column.head;
          vertex(buffers, x, y, z, 0, 1, 0, [seed, 0, 0], [column.along, up, column.strength, 0]);
        }
        buffers.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      });
    },
    floorArea: () => floorArea.clone(),
    floor: (x0, z0, x1, z1, y, paving) => {
      floorArea.expandByPoint(new Vector3(x0, y, z0)).expandByPoint(new Vector3(x1, y, z1));
      const buffers = open('floor', (x0 + x1) / 2, (z0 + z1) / 2);
      const start = buffers.positions.length / 3;
      for (const [x, z] of [
        [x0, z0],
        [x0, z1],
        [x1, z1],
        [x1, z0]
      ]) {
        vertex(buffers, x, y, z, 0, 1, 0, [1, 1, 1], [paving, 0, 0, 0]);
      }
      buffers.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    },
    build: (materials) => {
      const group = new Group();
      for (const layer of ['surface', 'glass'] as const) {
        for (const [key, buffers] of layers[layer]) {
          group.add(toMesh(buffers, materials[layer][Number.parseInt(key, 10)]));
        }
      }
      for (const layer of ['floor', 'water', 'veil'] as const) {
        for (const buffers of layers[layer].values()) group.add(toMesh(buffers, materials[layer]));
      }
      return group;
    }
  };
};
