import {
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Vector3
} from 'three';
import type { Rgb } from '../boxes';
import { addStar } from '../fir';
import { eachCell } from '../grid';
import { createBulbMaterial } from '../materials';
import { GOLD, ICE, PARTY, SNOW, WARM } from '../palette';
import { PLAN } from '../plan';
import { GOLDEN_ANGLE, mix, TAU } from '../shapes';
import { createShow } from '../show';
import { bulb, type World, wash } from '../world';
import { type Cast, createChristmasStory, createOwl, createPegasus, createPhoenix } from './droneFigures';
import type { Exhibit, Moving } from './exhibit';

/** ドローンの灯りの大きさと明るさ */
const DOT = 0.34;
const STRENGTH = 1.7;
/** 足元から見上げる人に正面を見せるための、手前への傾き（ラジアン） */
const TILT = 0.3;
/** 風を受けて、1機ずつが揺れる幅 */
const SWAY = 0.07;

/** いま灯っているドローン1機 */
type Lamp = { at: Vector3; color: Rgb; size: number; strength: number; far: number };

type Flight = {
  createCast: () => Cast;
  /** 隣り合うドローンの間隔 */
  gap: number;
  /** 形の中心の高さ。一番下がツリーの星にかからないように決める */
  height: number;
};

/** 動く形に合わせてドローンの位置を毎フレーム求め、1回でまとめて描く */
const createMoving = ({ createCast, gap, height }: Flight): Moving => {
  const frame = new Group();
  frame.position.y = height;
  frame.rotation.x = TILT;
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
  const material = createBulbMaterial(createShow());
  const mesh = new Mesh(geometry, material);
  // 位置が毎フレーム変わるため、画面外の判定はしない
  mesh.frustumCulled = false;

  const teams = puppets.map((puppet) => ({
    puppet,
    lamps: puppet.drones.map(({ color }): Lamp => ({ at: new Vector3(), color, size: 0, strength: 0, far: 0 }))
  }));
  const lit: Lamp[] = [];
  let time = 0;
  return {
    group: mesh,
    update: (delta, playerX, playerZ) => {
      time += delta;
      pose(time);
      frame.updateMatrixWorld(true);
      lit.length = 0;
      for (const { puppet, lamps } of teams) {
        const { root, drones, light } = puppet;
        if (light < 0.01) continue;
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

/** 大きさだけを広場のツリーに合わせた、円すい形の仮のツリー */
const addPlainTree = (world: World) => {
  const { grid, random } = world;
  const { treeHeight, treeRadius } = PLAN.plaza;
  eachCell(grid, -treeRadius, -treeRadius, treeRadius, treeRadius, (cell, x, z) => {
    if (Math.hypot(x, z) <= treeRadius) grid.blocked[cell] = 1;
  });
  const count = 7000;
  for (let i = 0; i < count; i++) {
    // 裾ほど広い円すいの表面に、すき間が均等になるよう並べる
    const down = Math.sqrt((i + 0.5) / count);
    const angle = i * GOLDEN_ANGLE;
    const out = treeRadius * down;
    const isColored = i % 9 === 0;
    const color = isColored ? random.pick(PARTY) : WARM;
    const y = 0.5 + (treeHeight - 0.5) * (1 - down);
    bulb(world, Math.cos(angle) * out, y, Math.sin(angle) * out, isColored ? 0.2 : 0.09, color, 1.2, 0.01);
  }
  addStar(world, 0, treeHeight + 1.9, 0, 2.7);
  for (let i = 0; i < 300; i++) {
    const angle = (i / 300) * TAU;
    bulb(world, Math.cos(angle) * treeRadius, 0.2, Math.sin(angle) * treeRadius, 0.08, GOLD, 1.6, 0.02);
  }
};

const propose = (id: string, name: string, summary: string, glow: Rgb, flight: Flight): Exhibit => ({
  id: `drone-${id}`,
  name,
  summary,
  floor: 'plaza',
  start: { x: 0, z: 76, yaw: -Math.PI / 2 },
  overview: { y: 50, distance: 100, eye: 24 },
  build: (world) => {
    addPlainTree(world);
    wash(world, 0, 0, 60, glow, 0.08);
  },
  createMoving: () => createMoving(flight)
});

/** ツリーの上空に出すドローンショーの題材を選ぶための試作 */
export const DRONES: readonly Exhibit[] = [
  propose('owl', 'フクロウ', '正面を向いて大きく羽ばたき、ときどき首をかしげる', mix(GOLD, WARM, 0.5), {
    createCast: createOwl,
    gap: 1.25,
    height: 72
  }),
  propose('phoenix', '鳳凰', '金と赤の翼で羽ばたき、5本の長い尾羽が波打つ', mix(PARTY[0], GOLD, 0.6), {
    createCast: createPhoenix,
    gap: 1.25,
    height: 86
  }),
  propose('pegasus', 'ペガサス', '白い翼を羽ばたかせ、夜空を駆ける', mix(ICE, SNOW, 0.6), {
    createCast: createPegasus,
    gap: 1.5,
    height: 77
  }),
  propose('christmas', 'クリスマス物語', 'ソリが落とした箱が開き、暗転の後にMERRY CHRISTMASと小道具が灯る。1周約45秒', WARM, {
    createCast: createChristmasStory,
    gap: 1.15,
    height: 75
  })
];
