// 部位ごとの形を材質別に集め、描画回数が少なくなるようにまとめて Group にする。
import { Group, InstancedMesh, Matrix4, type MeshBasicMaterial, Vector3 } from 'three';
import type { Look } from './materials';
import { createMesh, type Mesh } from './mesh';
import { createPainter } from './painter';
import type { Lighting } from './types';

export type Model = {
  time: Lighting;
  high: boolean;
  add: (look: Look, mesh: Mesh, matrix?: Matrix4) => void;
  // 同じ形を何か所にも置く
  many: (look: Look, mesh: Mesh, places: Matrix4[]) => void;
  finish: () => Group;
};

// 視界に入らない部分を描かずに済むよう、堂内を 8 つの区域に分ける
const regionOf = (x: number, _y: number, z: number): number => {
  if (z < -11) return 0;
  if (z < 11.25) {
    if (x > 11.25) return 1;
    return x < -11.25 ? 2 : 3;
  }
  if (z < 30) return x > 0 ? 4 : 5;
  return x > 0 ? 6 : 7;
};

const mirrorX = () => new Matrix4().makeScale(-1, 1, 1);

export const createModel = (time: Lighting, high: boolean): Model => {
  const group = new Group();
  const painter = createPainter(time, high);
  const faces = new Map<string, { look: Look; faces: Mesh }>();
  const paints = new Map<string, MeshBasicMaterial>();

  const paintOf = (look: Look) => {
    const known = paints.get(look.key);
    if (known) return known;
    const paint = painter.paint(look);
    paints.set(look.key, paint);
    return paint;
  };

  const add: Model['add'] = (look, mesh, matrix) => {
    const known = faces.get(look.key) ?? { look, faces: createMesh() };
    faces.set(look.key, known);
    known.faces.join(mesh, matrix);
  };

  const addInstances = (look: Look, mesh: Mesh, places: Matrix4[], mirrored: boolean) => {
    if (!places.length) return;
    const paint = paintOf(look);
    // 鏡像の行列はインスタンス描画で表裏が逆になるので、形のほうを裏返しておく
    const geometry = (mirrored ? createMesh().join(mesh, mirrorX()) : mesh).geometry(look.tinted);
    const placeOf = (place: Matrix4) => (mirrored ? place.clone().multiply(mirrorX()) : place);
    geometry.computeBoundingBox();
    const center = geometry.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
    const split = mesh.size * places.length > 12e3;
    const regions = new Map<number, Matrix4[]>();
    for (const place of places) {
      const { x, y, z } = center.clone().applyMatrix4(placeOf(place));
      const region = split ? regionOf(x, y, z) : 0;
      regions.set(region, [...(regions.get(region) ?? []), place]);
    }
    for (const placesHere of regions.values()) {
      const instances = new InstancedMesh(geometry, paint, placesHere.length);
      placesHere.forEach((place, index) => {
        instances.setMatrixAt(index, placeOf(place));
      });
      instances.name = `${look.key} many`;
      group.add(instances);
    }
  };

  return {
    time,
    high,
    add,

    many: (look, mesh, places) => {
      if (!mesh.size || !places.length) return;
      if (mesh.size * places.length < 6e3) {
        for (const place of places) add(look, mesh, place);
        return;
      }
      addInstances(
        look,
        mesh,
        places.filter((place) => place.determinant() >= 0),
        false
      );
      addInstances(
        look,
        mesh,
        places.filter((place) => place.determinant() < 0),
        true
      );
    },

    finish: () => {
      for (const [name, { look, faces: all }] of faces) {
        if (!all.size) continue;
        for (const part of all.size > 6e3 ? all.parts(regionOf) : [all]) {
          if (!part?.size) continue;
          const instance = new InstancedMesh(part.geometry(look.tinted), paintOf(look), 1);
          instance.setMatrixAt(0, new Matrix4());
          instance.name = name;
          group.add(instance);
        }
      }
      return group;
    }
  };
};
