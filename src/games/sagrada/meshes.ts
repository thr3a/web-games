// 材質ごとのメッシュをまとめて扱う。

import type { Matrix4 } from 'three';
import { MATERIALS } from './materials';
import { createMesh } from './mesh';
import type { Model } from './model';
import type { Meshes } from './shapes';

export const meshIn = (meshes: Meshes, material: string) => (meshes[material] ??= createMesh());

export const addMeshes = (model: Model, meshes: Meshes, places?: Matrix4[]) => {
  for (const [material, nMesh] of Object.entries(meshes)) {
    if (places) {
      model.many(MATERIALS[material], nMesh, places);
    } else {
      model.add(MATERIALS[material], nMesh);
    }
  }
};
