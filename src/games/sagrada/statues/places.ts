// 像を置く場所。
import { Matrix4, Vector3 } from 'three';
import { createMesh, type Mesh } from '../mesh';
import type { Vec3 } from '../types';
import { buildGeorge } from './george';
import { buildJoseph } from './joseph';
import { buildMary } from './mary';
import { buildStoup, buildWingedFigure, STOUP } from './stoups';

// 原点に作った像を、matrix の場所へ移して加える
const placeAll = (meshes: Mesh[], matrix: Matrix4, build: (parts: Mesh[]) => void) => {
  const parts = meshes.map(() => createMesh());
  build(parts);
  meshes.forEach((mesh, index) => {
    mesh.join(parts[index], matrix);
  });
};

const facingFrame = (point: Vec3, point2: Vec3, point3: Vec3) =>
  new Matrix4().makeBasis(new Vector3(...point), new Vector3(0, 1, 0), new Vector3(...point2)).setPosition(...point3);

export const placeJoseph = (cut: Mesh, staff: Mesh, high: boolean) =>
  placeAll([cut, staff], facingFrame([0, 0, 1], [-1, 0, 0], [31.65, 12.7, 0]), ([mesh, mesh2]) =>
    buildJoseph(mesh, mesh2, high)
  );

export const placeMary = (mesh: Mesh, mesh2: Mesh, high: boolean) =>
  placeAll([mesh, mesh2], facingFrame([0, 0, -1], [-1, 0, 0], [30.55, 13.4, 0.07]), ([mesh, mesh2]) =>
    buildMary(mesh, mesh2, high)
  );

export const placeGeorge = (mesh: Mesh, high: boolean) =>
  placeAll([mesh], facingFrame([-1, 0, 0], [0, 0, -1], [0, 8.56, 50.2]).scale(new Vector3(1, 1.026, 1)), ([mesh]) =>
    buildGeorge(mesh, mesh, high)
  );

export const placeStoups = (mesh: Mesh, mesh2: Mesh, mesh3: Mesh, high: boolean) => {
  for (const side of [1, -1]) {
    placeAll(
      [mesh, mesh2, mesh3],
      facingFrame([-side, 0, 0], [0, 0, -1], [side * STOUP.x, 0, STOUP.z]),
      ([mesh, mesh2, mesh3]) => {
        const mesh4 = createMesh();
        buildWingedFigure(mesh4, mesh4, high, side > 0);
        mesh.join(mesh4, new Matrix4().makeScale(side, 1, 1).setPosition(0, STOUP.top, 0));
        const mesh5 = createMesh();
        const mesh6 = createMesh();
        const mesh7 = createMesh();
        const matrix = new Matrix4().makeScale(-1, 1, 1);
        buildStoup(mesh5, mesh6, mesh7, high);
        mesh.join(mesh6, matrix);
        mesh2.join(mesh5, matrix);
        mesh3.join(mesh7, matrix);
      }
    );
  }
};
