// 形を組み立てる器。面を足していき、最後に three.js の BufferGeometry にする。
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix3,
  Matrix4,
  ShapeUtils,
  SphereGeometry,
  Vector2,
  Vector3
} from 'three';
import { createGrowList, type GrowList } from './growList';
import { abs, add, cos, cross, DOWN, dot, hypot, max, normalize, PI, sin, subtract, TAU, UP } from './math';
import type { Vec2, Vec3 } from './types';

export type BoxFace = 'top' | 'bottom' | '+x' | '-x' | '+z' | '-z';

type SheetOptions = {
  flip?: boolean;
  // u の両端がつながった筒
  uClosed?: boolean;
  uv?: (u: number, v: number, point: Vec3) => Vec2;
};
type TubeOptions = { turn?: number; ribs?: number; deep?: number; ends?: boolean };
type BoardOptions = { back?: boolean; smooth?: boolean; edge?: boolean };

export type Mesh = {
  at: GrowList;
  normals: GrowList;
  map: GrowList;
  tints: GrowList;
  order: GrowList;
  tint: Vec3;
  readonly corners: number;
  readonly size: number;
  color: (tint: string | Vec3) => Mesh;
  corner: (point: Vec3, normal: Vec3, u?: number, v?: number) => number;
  tri: (a: number, b: number, c: number) => void;
  join: (other: Mesh, matrix?: Matrix4) => Mesh;
  shape: (geometry: BufferGeometry, matrix?: Matrix4) => Mesh;
  // 平らな多角形。facing の側が表になる
  flat: (points: Vec3[], facing: Vec3, uvs?: Vec2[]) => Mesh;
  // 縦横に分けた曲面
  sheet: (columns: number, rows: number, surface: (u: number, v: number) => Vec3, options?: SheetOptions) => Mesh;
  box: (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    turn?: number,
    skip?: BoxFace[]
  ) => Mesh;
  tube: (points: Vec3[], radius: number | number[], sides?: number, options?: TubeOptions) => Mesh;
  rod: (from: Vec3, to: Vec3, radiusFrom: number, radiusTo?: number, sides?: number, ends?: boolean) => Mesh;
  // [半径, 高さ] の並びを回してできる形
  lathe: (x: number, y: number, z: number, profile: Vec2[], sides?: number, sharp?: boolean) => Mesh;
  ball: (center: Vec3, x: number, y?: number, z?: number, sides?: number) => Mesh;
  // 穴のあいた板。outline の面が表で、裏へ thick だけ厚みを持つ
  board: (outline: Vec2[], holes: Vec2[][], thick: number, matrix?: Matrix4, options?: BoardOptions) => Mesh;
  // 水平な面。outline は [x, z]
  level: (outline: Vec2[], y: number, facing?: number, holes?: Vec2[][]) => Mesh;
  // outline([x, z]) に沿って立つ壁
  upright: (outline: Vec2[], low: number, high: number, options?: { closed?: boolean; flip?: boolean }) => Mesh;
  // 三角形を、重心の位置で決まる組ごとに分ける
  parts: (regionOf: (x: number, y: number, z: number) => number) => (Mesh | undefined)[];
  geometry: (tinted?: boolean) => BufferGeometry;
};

const boxFaces = (
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number
): [BoxFace, Vec3[], Vec3][] => [
  [
    'top',
    [
      [x0, y1, z1],
      [x1, y1, z1],
      [x1, y1, z0],
      [x0, y1, z0]
    ],
    UP
  ],
  [
    'bottom',
    [
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y0, z1],
      [x0, y0, z1]
    ],
    DOWN
  ],
  [
    '+x',
    [
      [x1, y0, z1],
      [x1, y0, z0],
      [x1, y1, z0],
      [x1, y1, z1]
    ],
    [1, 0, 0]
  ],
  [
    '-x',
    [
      [x0, y0, z0],
      [x0, y0, z1],
      [x0, y1, z1],
      [x0, y1, z0]
    ],
    [-1, 0, 0]
  ],
  [
    '+z',
    [
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1]
    ],
    [0, 0, 1]
  ],
  [
    '-z',
    [
      [x1, y0, z0],
      [x0, y0, z0],
      [x0, y1, z0],
      [x1, y1, z0]
    ],
    [0, 0, -1]
  ]
];

const toVectors = (outline: Vec2[]) => outline.map(([x, y]) => new Vector2(x, y));

export const createMesh = (): Mesh => {
  const mesh: Mesh = {
    at: createGrowList(),
    normals: createGrowList(),
    map: createGrowList(),
    tints: createGrowList(),
    order: createGrowList(true),
    tint: [1, 1, 1],

    get corners() {
      return mesh.at.size / 3;
    },
    get size() {
      return mesh.order.size / 3;
    },

    color: (tint) => {
      if (typeof tint === 'string') {
        const { r, g, b } = new Color(tint);
        mesh.tint = [r, g, b];
      } else {
        mesh.tint = tint;
      }
      return mesh;
    },

    corner: (point, normal, u = 0, v = 0) => {
      const index = mesh.at.size / 3;
      mesh.at.push(point[0], point[1], point[2]);
      mesh.normals.push(normal[0], normal[1], normal[2]);
      mesh.map.push(u, v);
      mesh.tints.push(mesh.tint[0], mesh.tint[1], mesh.tint[2]);
      return index;
    },

    tri: (a, b, c) => {
      mesh.order.push(a, b, c);
    },

    join: (other, matrix) => {
      const base = mesh.corners;
      const added = other.corners;
      const lists: [GrowList, GrowList][] = [
        [mesh.map, other.map],
        [mesh.tints, other.tints]
      ];
      for (const [to, from] of lists) {
        to.room(from.size);
        to.data.set(from.list, to.size);
        to.size += from.size;
      }
      mesh.at.room(added * 3);
      mesh.normals.room(added * 3);
      const move = (matrix ?? new Matrix4()).elements;
      const turn = new Matrix3().getNormalMatrix(matrix ?? new Matrix4()).elements;
      const points = other.at.data;
      const normals = other.normals.data;
      for (let i = 0; i < added * 3; i += 3) {
        const x = points[i];
        const y = points[i + 1];
        const z = points[i + 2];
        const nx = normals[i];
        const ny = normals[i + 1];
        const nz = normals[i + 2];
        const turnedX = turn[0] * nx + turn[3] * ny + turn[6] * nz;
        const turnedY = turn[1] * nx + turn[4] * ny + turn[7] * nz;
        const turnedZ = turn[2] * nx + turn[5] * ny + turn[8] * nz;
        const length = hypot(turnedX, turnedY, turnedZ) || 1;
        mesh.at.data[mesh.at.size++] = move[0] * x + move[4] * y + move[8] * z + move[12];
        mesh.at.data[mesh.at.size++] = move[1] * x + move[5] * y + move[9] * z + move[13];
        mesh.at.data[mesh.at.size++] = move[2] * x + move[6] * y + move[10] * z + move[14];
        mesh.normals.data[mesh.normals.size++] = turnedX / length;
        mesh.normals.data[mesh.normals.size++] = turnedY / length;
        mesh.normals.data[mesh.normals.size++] = turnedZ / length;
      }
      // 鏡像にすると表裏が逆になるので、並び順を戻す
      const mirrored = !!matrix && matrix.determinant() < 0;
      const order = other.order.data;
      mesh.order.room(other.order.size);
      for (let i = 0; i < other.order.size; i += 3) {
        mesh.order.data[mesh.order.size++] = order[i] + base;
        mesh.order.data[mesh.order.size++] = order[i + (mirrored ? 2 : 1)] + base;
        mesh.order.data[mesh.order.size++] = order[i + (mirrored ? 1 : 2)] + base;
      }
      return mesh;
    },

    shape: (geometry, matrix = new Matrix4()) => {
      const copy = createMesh();
      copy.tint = mesh.tint;
      const points = geometry.getAttribute('position');
      const normals = geometry.getAttribute('normal');
      const uvs = geometry.getAttribute('uv');
      for (let i = 0; i < points.count; i++) {
        copy.corner(
          [points.getX(i), points.getY(i), points.getZ(i)],
          [normals.getX(i), normals.getY(i), normals.getZ(i)],
          uvs?.getX(i) ?? 0,
          uvs?.getY(i) ?? 0
        );
      }
      const order = geometry.index?.array;
      for (let i = 0; i < (order?.length ?? points.count); i++) copy.order.push(order ? order[i] : i);
      return mesh.join(copy, matrix);
    },

    flat: (points, facing, uvs) => {
      const first = points[0];
      let normal: Vec3 = [0, 0, 0];
      points.forEach((point, index) => {
        normal = add(normal, cross(subtract(point, first), subtract(points[(index + 1) % points.length], first)));
      });
      normal = normalize(normal);
      const front = dot(normal, facing) > 0;
      if (!front) normal = [-normal[0], -normal[1], -normal[2]];
      const across: Vec3 = abs(normal[1]) > 0.95 ? [1, 0, 0] : normalize(cross(UP, normal));
      const along = cross(normal, across);
      const corners = points.map((point, index) => {
        const [u, v] = uvs?.[index] ?? [dot(point, across), dot(point, along)];
        return mesh.corner(point, normal, u, v);
      });
      for (let i = 1; i < corners.length - 1; i++) {
        if (front) mesh.tri(corners[0], corners[i], corners[i + 1]);
        else mesh.tri(corners[0], corners[i + 1], corners[i]);
      }
      return mesh;
    },

    sheet: (columns, rows, surface, options = {}) => {
      const points: Vec3[] = [];
      for (let row = 0; row <= rows; row++) {
        for (let column = 0; column <= columns; column++) points.push(surface(column / columns, row / rows));
      }
      const stride = columns + 1;
      const pointAt = (column: number, row: number) => points[row * stride + column];
      const way = options.flip ? -1 : 1;
      const base = mesh.corners;
      for (let row = 0; row <= rows; row++) {
        for (let column = 0; column <= columns; column++) {
          const [left, right] = options.uClosed
            ? [pointAt((column - 1 + columns) % columns, row), pointAt((column + 1) % columns, row)]
            : [pointAt(max(0, column - 1), row), pointAt(Math.min(columns, column + 1), row)];
          const below = pointAt(column, max(0, row - 1));
          const above = pointAt(column, Math.min(rows, row + 1));
          let normal = normalize(cross(subtract(right, left), subtract(above, below)));
          if (!normal[0] && !normal[1] && !normal[2]) normal = UP;
          const point = pointAt(column, row);
          const [u, v] = options.uv?.(column / columns, row / rows, point) ?? [column / columns, row / rows];
          mesh.corner(point, [normal[0] * way, normal[1] * way, normal[2] * way], u, v);
        }
      }
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const a = row * stride + column + base;
          const b = row * stride + column + 1 + base;
          const c = (row + 1) * stride + column + 1 + base;
          const d = (row + 1) * stride + column + base;
          if (options.flip) {
            mesh.tri(a, c, b);
            mesh.tri(a, d, c);
          } else {
            mesh.tri(a, b, c);
            mesh.tri(a, c, d);
          }
        }
      }
      return mesh;
    },

    box: (x0, x1, y0, y1, z0, z1, turn = 0, skip = []) => {
      const target = turn ? createMesh() : mesh;
      const [middleX, middleZ] = turn ? [(x0 + x1) / 2, (z0 + z1) / 2] : [0, 0];
      target.tint = mesh.tint;
      for (const [name, points, facing] of boxFaces(x0 - middleX, x1 - middleX, y0, y1, z0 - middleZ, z1 - middleZ)) {
        if (!skip.includes(name)) target.flat(points, facing);
      }
      if (turn) mesh.join(target, new Matrix4().makeRotationY(turn).setPosition(middleX, 0, middleZ));
      return mesh;
    },

    tube: (points, radius, sides = 8, options = {}) => {
      const count = points.length;
      const radiusAt = (index: number) => (typeof radius === 'number' ? radius : radius[index]);
      const start = normalize(subtract(points[1], points[0]));
      let across = normalize(cross(start, abs(start[1]) > 0.9 ? [1, 0, 0] : UP));
      const frames = points.map((point, index) => {
        const way = normalize(subtract(points[Math.min(count - 1, index + 1)], points[max(0, index - 1)]));
        across = normalize(add(across, way, -dot(across, way)));
        return { point, across, up: cross(way, across) };
      });
      let length = 0;
      const lengths = points.map((point, index) => {
        length += index ? hypot(...subtract(point, points[index - 1])) : 0;
        return length;
      });
      mesh.sheet(
        sides,
        count - 1,
        (u, v) => {
          const index = Math.round(v * (count - 1));
          const angle = u * TAU + (options.turn ?? 0);
          const size =
            radiusAt(index) * (options.ribs ? 1 - ((options.deep ?? 0.1) * (1 - cos(angle * options.ribs))) / 2 : 1);
          const frame = frames[index];
          return add(add(frame.point, frame.across, cos(angle) * size), frame.up, sin(angle) * size);
        },
        { uClosed: true, uv: (u, v) => [u * TAU * radiusAt(0), lengths[Math.round(v * (count - 1))]] }
      );
      if (!options.ends) return mesh;
      for (const [index, way] of [
        [0, -1],
        [count - 1, 1]
      ]) {
        const frame = frames[index];
        const facing = cross(frame.across, frame.up);
        mesh.flat(
          Array.from({ length: sides }, (_, side) => {
            const angle = (side / sides) * TAU + (options.turn ?? 0);
            return add(
              add(frame.point, frame.across, cos(angle) * radiusAt(index)),
              frame.up,
              sin(angle) * radiusAt(index)
            );
          }),
          [facing[0] * way, facing[1] * way, facing[2] * way]
        );
      }
      return mesh;
    },

    rod: (from, to, radiusFrom, radiusTo = radiusFrom, sides = 8, ends = false) =>
      mesh.tube([from, to], [radiusFrom, radiusTo], sides, { ends }),

    lathe: (x, y, z, profile, sides = 24, sharp = false) => {
      const turn = (part: Vec2[]) =>
        mesh.sheet(
          sides,
          part.length - 1,
          (u, v) => {
            const [radius, lift] = part[Math.round(v * (part.length - 1))];
            return [x + cos(-u * TAU) * radius, y + lift, z + sin(-u * TAU) * radius];
          },
          { uClosed: true, uv: (u, _, point) => [u * TAU * profile[0][0], point[1]] }
        );
      if (sharp) {
        profile.forEach((spot, index) => {
          if (index) turn([profile[index - 1], spot]);
        });
      } else {
        turn(profile);
      }
      return mesh;
    },

    ball: (center, x, y = x, z = x, sides = 12) =>
      mesh.shape(
        new SphereGeometry(1, sides, Math.ceil(sides * 0.6)),
        new Matrix4().makeScale(x, y, z).setPosition(...center)
      ),

    board: (outline, holes, thick, matrix = new Matrix4(), options = {}) => {
      const board = createMesh();
      board.tint = mesh.tint;
      const border = toVectors(outline);
      const openings = holes.map(toVectors);
      if (ShapeUtils.isClockWise(border)) border.reverse();
      for (const opening of openings) {
        if (!ShapeUtils.isClockWise(opening)) opening.reverse();
      }
      const spots = [...border, ...openings.flat()];
      const triangles = ShapeUtils.triangulateShape(border, openings);
      const faces: Vec2[] = options.back
        ? [
            [0, 1],
            [-thick, -1]
          ]
        : [[0, 1]];
      for (const [depth, facing] of faces) {
        const corners = spots.map(({ x, y }) => board.corner([x, y, depth], [0, 0, facing], x, y));
        for (const [i, j, k] of triangles) {
          const a = spots[i];
          const b = spots[j];
          const c = spots[k];
          const turnsLeft = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
          if (turnsLeft === facing > 0) board.tri(corners[i], corners[j], corners[k]);
          else board.tri(corners[i], corners[k], corners[j]);
        }
      }
      const addEdge = (line: Vector2[]) => {
        let along = 0;
        line.forEach((from, index) => {
          const to = line[(index + 1) % line.length];
          const length = from.distanceTo(to);
          if (length < 1e-6) return;
          const normal: Vec3 = [(to.y - from.y) / length, -(to.x - from.x) / length, 0];
          // 隣の辺と角度が近ければ、法線を平均して丸く見せる
          const blended = (a: Vector2, b: Vector2): Vec3 => {
            const size = b.distanceTo(a) || 1;
            const other: Vec3 = [(b.y - a.y) / size, -(b.x - a.x) / size, 0];
            return options.smooth && dot(other, normal) > 0.75 ? normalize(add(other, normal)) : normal;
          };
          const normalFrom = blended(line[(index - 1 + line.length) % line.length], from);
          const normalTo = blended(to, line[(index + 2) % line.length]);
          const corners = [
            board.corner([from.x, from.y, -thick], normalFrom, along, 0),
            board.corner([to.x, to.y, -thick], normalTo, along + length, 0),
            board.corner([to.x, to.y, 0], normalTo, along + length, thick),
            board.corner([from.x, from.y, 0], normalFrom, along, thick)
          ];
          board.tri(corners[0], corners[1], corners[2]);
          board.tri(corners[0], corners[2], corners[3]);
          along += length;
        });
      };
      if (thick && options.edge !== false) addEdge(border);
      if (thick) openings.forEach(addEdge);
      return mesh.join(board, matrix);
    },

    level: (outline, y, facing = 1, holes = []) => {
      const border = toVectors(outline);
      const openings = holes.map(toVectors);
      const spots = [...border, ...openings.flat()];
      const corners = spots.map((spot) => mesh.corner([spot.x, y, spot.y], [0, facing, 0], spot.x, spot.y));
      for (const [i, j, k] of ShapeUtils.triangulateShape(border, openings)) {
        const a = spots[i];
        const b = spots[j];
        const c = spots[k];
        if (((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) * facing < 0) {
          mesh.tri(corners[i], corners[j], corners[k]);
        } else {
          mesh.tri(corners[i], corners[k], corners[j]);
        }
      }
      return mesh;
    },

    upright: (outline, low, high, options = {}) => {
      outline.forEach((spot, index) => {
        if (!index && !options.closed) return;
        const before = outline[(index || outline.length) - 1];
        const x = spot[0] - before[0];
        const z = spot[1] - before[1];
        const way = options.flip ? -1 : 1;
        mesh.flat(
          [
            [before[0], low, before[1]],
            [spot[0], low, spot[1]],
            [spot[0], high, spot[1]],
            [before[0], high, before[1]]
          ],
          [-z * way, 0, x * way]
        );
      });
      return mesh;
    },

    parts: (regionOf) => {
      const parts: (Mesh | undefined)[] = [];
      const copied: Map<number, number>[] = [];
      const data = mesh.at.data;
      for (let i = 0; i < mesh.order.size; i += 3) {
        const triangle = [mesh.order.data[i], mesh.order.data[i + 1], mesh.order.data[i + 2]];
        const middle = (axis: number) =>
          (data[triangle[0] * 3 + axis] + data[triangle[1] * 3 + axis] + data[triangle[2] * 3 + axis]) / 3;
        const region = regionOf(middle(0), middle(1), middle(2));
        const part = parts[region] ?? createMesh();
        parts[region] = part;
        copied[region] ??= new Map();
        const seen = copied[region];
        for (const corner of triangle) {
          const known = seen.get(corner);
          const index = known ?? part.corners;
          if (known === undefined) {
            seen.set(corner, index);
            const lists: [GrowList, GrowList, number][] = [
              [part.at, mesh.at, 3],
              [part.normals, mesh.normals, 3],
              [part.map, mesh.map, 2],
              [part.tints, mesh.tints, 3]
            ];
            for (const [to, from, width] of lists) {
              to.room(width);
              for (let k = 0; k < width; k++) to.data[to.size++] = from.data[corner * width + k];
            }
          }
          part.order.push(index);
        }
      }
      return parts;
    },

    geometry: (tinted = false) => {
      const geometry = new BufferGeometry();
      const copy = (list: GrowList) => new Float32Array(list.list);
      geometry.setAttribute('position', new BufferAttribute(copy(mesh.at), 3));
      geometry.setAttribute('normal', new BufferAttribute(copy(mesh.normals), 3));
      geometry.setAttribute('uv', new BufferAttribute(copy(mesh.map), 2));
      if (tinted) geometry.setAttribute('color', new BufferAttribute(copy(mesh.tints), 3));
      geometry.setIndex(
        new BufferAttribute(
          mesh.corners < 65536 ? new Uint16Array(mesh.order.list) : new Uint32Array(mesh.order.list),
          1
        )
      );
      return geometry;
    }
  };
  return mesh;
};

// y 軸まわりに回し、伸ばしてから置く
export const placed = (x: number, y: number, z: number, turn = 0, scale: number | Vec3 = 1) => {
  const [scaleX, scaleY, scaleZ] = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(scaleX, scaleY, scaleZ))
    .setPosition(x, y, z);
};

export const basis = (origin: Vec3, xAxis: Vec3, yAxis: Vec3, zAxis: Vec3) =>
  new Matrix4().makeBasis(new Vector3(...xAxis), new Vector3(...yAxis), new Vector3(...zAxis)).setPosition(...origin);

export const ring = (x: number, y: number, radiusX: number, radiusY = radiusX, sides = 24, turn = 0): Vec2[] =>
  Array.from({ length: sides }, (_, index) => {
    const angle = (index / sides) * TAU + turn;
    return [x + cos(angle) * radiusX, y + sin(angle) * radiusY];
  });

// 上が半円の窓。foot から top まで
export const archOutline = (x: number, foot: number, top: number, width: number, steps = 12): Vec2[] => [
  [x - width / 2, foot],
  [x + width / 2, foot],
  ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const angle = (index / steps) * PI;
    return [x + (cos(angle) * width) / 2, top - width / 2 + (sin(angle) * width) / 2];
  })
];
