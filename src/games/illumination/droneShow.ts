import {
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Vector3
} from 'three';
import type { Rgb } from './boxes';
import { createChristmasStory } from './christmasStory';
import { createBulbMaterial } from './materials';
import type { Cast } from './puppets';
import { GOLDEN_ANGLE } from './shapes';
import { createShow } from './show';

/** ドローンの灯りの大きさと明るさ */
const DOT = 0.34;
const STRENGTH = 1.7;
/** 足元から見上げる人に正面を見せるための、手前への傾き（ラジアン） */
const TILT = 0.3;
/** 風を受けて、1機ずつが揺れる幅 */
const SWAY = 0.07;

/** これより暗い形は、消えているものとして描かない */
const DARK = 0.01;

/** いま灯っているドローン1機 */
type Lamp = { at: Vector3; color: Rgb; size: number; strength: number; far: number };

export type Flight = {
  createCast: () => Cast;
  /** 隣り合うドローンの間隔 */
  gap: number;
  /** 形の中心の高さ。一番下がツリーの星にかからないように決める */
  height: number;
};

/** 広場のツリーの上空で繰り返す、クリスマスの物語 */
export const CHRISTMAS_FLIGHT: Flight = { createCast: createChristmasStory, gap: 1.15, height: 75 };

/** (x, z) の上空のショー。動く形に合わせてドローンの位置を毎フレーム求め、1回でまとめて描く */
export const createDroneShow = ({ createCast, gap, height }: Flight, x: number, z: number) => {
  const frame = new Group();
  frame.position.set(x, height, z);
  // 向きを変えても、傾きは常に見る人の側へ付ける
  frame.rotation.set(TILT, 0, 0, 'YXZ');
  frame.scale.setScalar(gap);
  const { puppets, pose } = createCast();
  for (const { root } of puppets) frame.add(root);

  const total = puppets.reduce((sum, { drones }) => sum + drones.length, 0);
  const spots = new InstancedBufferAttribute(new Float32Array(total * 4), 4).setUsage(DynamicDrawUsage);
  const tints = new InstancedBufferAttribute(new Float32Array(total * 3), 3).setUsage(DynamicDrawUsage);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('spot', spots);
  geometry.setAttribute('tint', tints);
  geometry.setAttribute('blink', new InstancedBufferAttribute(new Float32Array(total * 4), 4));
  // 映り込みを撮るときなど、最初の位置が決まる前には何も描かない
  geometry.instanceCount = 0;
  const material = createBulbMaterial(createShow());
  const mesh = new Mesh(geometry, material);
  // 位置が毎フレーム変わるため、画面外の判定はしない
  mesh.frustumCulled = false;
  // 上空にあるので、手前の木や通りの電球を後から重ねる
  mesh.renderOrder = -1;

  const teams = puppets.map((puppet) => ({
    puppet,
    lamps: puppet.drones.map(({ color }): Lamp => ({ at: new Vector3(), color, size: 0, strength: 0, far: 0 }))
  }));
  const lit: Lamp[] = [];
  let time = 0;
  return {
    group: mesh,
    update: (delta: number, playerX: number, playerZ: number) => {
      // 広場のどこから見上げても文字が読めるよう、真っ暗な間だけ、見る人の方へ向き直す
      if (geometry.instanceCount === 0) frame.rotation.y = Math.atan2(playerX - x, playerZ - z);
      time += delta;
      pose(time);
      frame.updateMatrixWorld(true);
      lit.length = 0;
      for (const { puppet, lamps } of teams) {
        const { root, drones, light } = puppet;
        if (light < DARK) continue;
        // 縮んで密集した形が白く飛ばないよう、灯りも一緒に小さくする
        const size = DOT * Math.min(1.35, root.scale.x);
        drones.forEach(({ joint, at: home }, i) => {
          const lamp = lamps[i];
          const sway = time * 1.7 + i * GOLDEN_ANGLE;
          lamp.at.copy(home).applyMatrix4(joint.matrixWorld);
          lamp.at.x += Math.sin(sway) * SWAY;
          lamp.at.y += Math.cos(sway * 0.8) * SWAY;
          lamp.size = size;
          lamp.strength = STRENGTH * light;
          lamp.far = Math.hypot(lamp.at.x - playerX, lamp.at.y, lamp.at.z - playerZ);
          lit.push(lamp);
        });
      }
      // 電球の材質は後から描いたものが上に重なるため、見る人から遠い順に並べる
      lit.sort((a, b) => b.far - a.far);
      lit.forEach(({ at, color, size, strength }, i) => {
        spots.setXYZW(i, at.x, at.y, at.z, size);
        tints.setXYZ(i, color[0] * strength, color[1] * strength, color[2] * strength);
      });
      geometry.instanceCount = lit.length;
      spots.needsUpdate = true;
      tints.needsUpdate = true;
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    }
  };
};
