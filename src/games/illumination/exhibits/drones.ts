import type { Rgb } from '../boxes';
import { CHRISTMAS_FLIGHT, createDroneShow, type Flight } from '../droneShow';
import { addStar } from '../fir';
import { eachCell } from '../grid';
import { GOLD, ICE, PARTY, SNOW, WARM } from '../palette';
import { PLAN } from '../plan';
import { GOLDEN_ANGLE, mix, TAU } from '../shapes';
import { bulb, type World, wash } from '../world';
import { createOwl, createPegasus, createPhoenix } from './droneFigures';
import type { Exhibit } from './exhibit';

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
  createMoving: () => createDroneShow(flight, 0, 0)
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
  propose(
    'christmas',
    'クリスマス物語',
    'ソリが落とした箱が開き、暗転の後にMERRY CHRISTMASと小道具が灯る。1周約45秒',
    WARM,
    CHRISTMAS_FLIGHT
  )
];
