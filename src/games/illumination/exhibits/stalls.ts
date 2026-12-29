import { Box3, Vector3 } from 'three';
import { WARM } from '../palette';
import type { Facing } from '../plan';
import { addStalls, createShopkeepers } from '../stall';
import { wash } from '../world';
import type { Exhibit } from './exhibit';

const SEED = 41;
const FRONT: Facing = [0, 1];
/** 広場と同じ7m間隔で、4種類の店を1軒ずつ並べる */
const SPOTS = [-11, -4, 3, 10].map((x) => ({ x, z: 0, facing: FRONT }));

/** 広場の屋台を、4種類並べて近くで見比べる展示。街と同じ部品を使う */
export const STALLS: readonly Exhibit[] = [
  {
    id: 'stall',
    name: 'クリスマスマーケットの屋台',
    summary: 'ホットワイン・焼き栗・ココア・焼き菓子の4軒。中で店員が働いている',
    floor: 'plaza',
    paving: 4,
    probes: [
      {
        at: new Vector3(-0.5, 2.2, 4.5),
        box: new Box3(new Vector3(-18, -0.1, -4), new Vector3(17, 9, 16)),
        size: 256
      }
    ],
    start: { x: -4, z: 7.5, yaw: -Math.PI / 2 },
    overview: { y: 2, distance: 19, eye: 6 },
    onlookers: 0,
    build: (world) => {
      addStalls(world, SPOTS, SEED);
      wash(world, 0, 4, 30, WARM, 0.05);
    },
    createMoving: (actorMaterial) => createShopkeepers(SPOTS, SEED, actorMaterial)
  }
];
