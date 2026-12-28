import * as THREE from 'three';
import { FRONT_AXLE, REAR_AXLE, WHEEL_RADIUS } from './dims';
import type { Materials } from './materials';
import type { Point2 } from './sdf';
import { part, spin } from './shapes';

const SPOKES = 36;

const tireProfile = (half: number): Point2[] =>
  Array.from({ length: 41 }, (_, i) => {
    const angle = -2.45 + (i / 40) * 4.9;
    const middle = WHEEL_RADIUS - 0.034;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return [middle + Math.sign(c) * Math.abs(c) ** 0.86 * 0.034, Math.sign(s) * Math.abs(s) ** 0.86 * half];
  });

const createSpokes = (materials: Materials, hub: number) => {
  const spokes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0013, 0.0013, 1, 8), materials.chrome, SPOKES);
  spokes.castShadow = true;
  const place = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < SPOKES; i++) {
    const rimAngle = ((i + 0.5) / SPOKES) * Math.PI * 2;
    // 表裏と前後に振り分けて、互い違いに交差させる
    const side = i % 2 === 0 ? 1 : -1;
    const lean = i % 4 < 2 ? 1 : -1;
    const hubAngle = rimAngle + lean * 1.02;
    const from = new THREE.Vector3(Math.cos(hubAngle) * hub, Math.sin(hubAngle) * hub, side * 0.031);
    const to = new THREE.Vector3(Math.cos(rimAngle) * 0.211, Math.sin(rimAngle) * 0.211, side * 0.004);
    const direction = to.clone().sub(from);
    place.position.copy(from).addScaledVector(direction, 0.5);
    place.scale.set(1, direction.length(), 1);
    place.quaternion.setFromUnitVectors(up, direction.normalize());
    place.updateMatrix();
    spokes.setMatrixAt(i, place.matrix);
  }
  return spokes;
};

const createWheel = (materials: Materials, half: number, drum: number) => {
  const group = new THREE.Group();
  group.add(part(spin(tireProfile(half), 160), materials.tire));
  const rim = spin(
    [
      [0.224, -0.025],
      [0.2285, -0.0265],
      [0.2285, -0.0235],
      [0.217, -0.021],
      [0.2085, -0.012],
      [0.2075, 0],
      [0.2085, 0.012],
      [0.217, 0.021],
      [0.2285, 0.0235],
      [0.2285, 0.0265],
      [0.224, 0.025]
    ],
    160
  );
  const metal = materials.silver.clone();
  metal.side = THREE.DoubleSide;
  metal.roughness = 0.22;
  group.add(part(rim, metal));
  group.add(createSpokes(materials, drum * 0.86));
  // ブレーキを収めたハブ
  const hub = spin([
    [0, -0.052],
    [0.016, -0.052],
    [0.02, -0.046],
    [drum * 0.72, -0.042],
    [drum * 0.78, -0.036],
    [drum, -0.034],
    [drum, -0.027],
    [drum * 0.8, -0.024],
    [drum * 0.8, 0.024],
    [drum, 0.027],
    [drum, 0.034],
    [drum * 0.78, 0.036],
    [drum * 0.72, 0.042],
    [0.02, 0.046],
    [0.016, 0.052],
    [0, 0.052]
  ]);
  const cast = materials.cast.clone();
  cast.flatShading = false;
  cast.side = THREE.DoubleSide;
  group.add(part(hub, cast));
  return group;
};

export const createWheels = (materials: Materials) => {
  const group = new THREE.Group();
  const front = createWheel(materials, 0.032, 0.058);
  front.position.set(FRONT_AXLE.x, FRONT_AXLE.y, 0);
  const rear = createWheel(materials, 0.036, 0.066);
  rear.position.set(REAR_AXLE.x, REAR_AXLE.y, 0);
  rear.rotation.z = 0.09;
  group.add(front, rear);
  return group;
};
