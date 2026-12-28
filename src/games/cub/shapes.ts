import * as THREE from 'three';
import type { Point2 } from './sdf';

export type Vec = [number, number, number];
export const vec = ([x, y, z]: Vec) => new THREE.Vector3(x, y, z);

// 影を落とし、影を受ける部品を作る
export const part = (geometry: THREE.BufferGeometry, material: THREE.Material, position?: Vec) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (position) mesh.position.set(...position);
  return mesh;
};

// 輪になった断面を順につないで面を張る。閉じた立体になる前提で、面の向きは体積の符号から決める。
export const loft = (rings: THREE.Vector3[][]) => {
  const size = rings[0].length;
  const points = rings.flat();
  const index: number[] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < size; j++) {
      const a = i * size + j;
      const b = i * size + ((j + 1) % size);
      index.push(a, b, b + size, a, b + size, a + size);
    }
  }
  const capAt = (ring: THREE.Vector3[], offset: number, flip: boolean) => {
    const center = ring.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(size);
    points.push(center);
    for (let j = 0; j < size; j++) {
      const [a, b] = [offset + j, offset + ((j + 1) % size)];
      index.push(points.length - 1, flip ? b : a, flip ? a : b);
    }
  };
  capAt(rings[0], 0, true);
  capAt(rings[rings.length - 1], (rings.length - 1) * size, false);

  let volume = 0;
  const cross = new THREE.Vector3();
  for (let i = 0; i < index.length; i += 3) {
    volume += cross.crossVectors(points[index[i]], points[index[i + 1]]).dot(points[index[i + 2]]);
  }
  if (volume < 0) index.reverse();
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
};

export const tube = (points: Vec[], radius: number, closed = false, segments = points.length * 14) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map(vec), closed, 'centripetal'),
    segments,
    radius,
    12,
    closed
  );

const UP = new THREE.Vector3(0, 1, 0);

// 点 a から b へ伸びる丸棒。profile を渡すと [長さ方向 0〜1, 半径] の回転体になる。
export const rod = (a: Vec, b: Vec, profile: number | Point2[], sides = 28) => {
  const from = vec(a);
  const direction = vec(b).sub(from);
  const length = direction.length();
  const outline: Point2[] =
    typeof profile === 'number'
      ? [
          [0, 0],
          [0, profile],
          [1, profile],
          [1, 0]
        ]
      : profile;
  // 角をくっきり見せるため、輪郭の一辺ごとに頂点を分ける
  const pieces = outline.slice(1).map(([t, radius], i) => {
    const [t0, radius0] = outline[i];
    return new THREE.LatheGeometry(
      [new THREE.Vector2(radius0, t0 * length), new THREE.Vector2(radius, t * length)],
      sides
    );
  });
  const geometry = merge(pieces);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()));
  geometry.translate(from.x, from.y, from.z);
  return geometry;
};

export const merge = (pieces: THREE.BufferGeometry[]) => {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (const piece of pieces) {
    const offset = positions.length / 3;
    const { position, normal, uv } = piece.attributes;
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    const order = piece.index;
    if (order) for (let i = 0; i < order.count; i++) index.push(order.getX(i) + offset);
    else for (let i = 0; i < position.count; i++) index.push(i + offset);
    piece.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
};

// 車軸（z 軸）まわりの回転体。輪郭は [半径, z]。
export const spin = (profile: Point2[], segments = 96) => {
  const geometry = new THREE.LatheGeometry(
    profile.map(([radius, z]) => new THREE.Vector2(radius, z)),
    segments
  );
  geometry.rotateX(Math.PI / 2);
  return geometry;
};

// 真横から見た形を z 方向に厚くした板。縁は bevel で丸める。
export const plate = (shape: THREE.Shape, from: number, to: number, bevel = 0.004) => {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(to - from - bevel * 2, 0.0001),
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 32
  });
  geometry.translate(0, 0, from + bevel);
  return geometry;
};

// 2 つの円をくるんだ小判形
export const strapShape = (a: Point2, ra: number, b: Point2, rb: number) => {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lean = Math.acos((ra - rb) / Math.hypot(b[0] - a[0], b[1] - a[1]));
  const shape = new THREE.Shape();
  shape.absarc(a[0], a[1], ra, angle + lean, angle - lean + Math.PI * 2, false);
  shape.absarc(b[0], b[1], rb, angle - lean, angle + lean, false);
  shape.closePath();
  return shape;
};
