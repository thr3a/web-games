import type { Material, Vector3 } from 'three';
import { type Actor, createFigureMesh, passerbyParts } from './figures';
import { cellAt, type Grid, nearestFloor } from './grid';
import type { Plan } from './plans';
import { createRandom } from './random';

/** 一緒に歩くグループの1人。side は進行方向に対する横位置 */
type Member = { actor: Actor; side: number; back: number };

type Walker = {
  members: Member[];
  from: string;
  to: string;
  x: number;
  z: number;
  y: number;
  targetX: number;
  targetZ: number;
  heading: number;
  speed: number;
};

const GROUPS = 38;
/** 主人公とすれ違うときに空ける距離 */
const PERSONAL_SPACE = 0.9;
/** カメラから主人公までの視線として空けておく幅 */
const SIGHT_WIDTH = 0.75;

const turnToward = (current: number, goal: number, amount: number) => {
  const difference = Math.atan2(Math.sin(goal - current), Math.cos(goal - current));
  return current + difference * Math.min(1, amount);
};

export const createCrowd = (plan: Plan, grid: Grid, material: Material) => {
  const random = createRandom(plan.seed + 500);
  const links = new Map<string, string[]>();
  for (const route of plan.routes) {
    for (let i = 1; i < route.length; i++) {
      links.set(route[i - 1], [...(links.get(route[i - 1]) ?? []), route[i]]);
      links.set(route[i], [...(links.get(route[i]) ?? []), route[i - 1]]);
    }
  }
  const names = [...links.keys()];
  const actors: Actor[] = [];

  const createActor = (scale: number): Actor => {
    const pose = { x: 0, y: 0, z: 0, heading: 0, scale, phase: random.range(0, 6), stride: 0 };
    const actor: Actor = { parts: passerbyParts(random), pose };
    actors.push(actor);
    return actor;
  };

  const aim = (walker: Walker, next: string) => {
    walker.from = walker.to;
    walker.to = next;
    const node = plan.nodes[next];
    walker.targetX = node.x + random.range(-node.r, node.r);
    walker.targetZ = node.z + random.range(-node.r, node.r);
  };

  const createWalker = (): Walker => {
    const type = random.next();
    const adult = () => random.range(0.92, 1.04);
    // ひとり・ふたり連れ・子ども連れ
    const members: Member[] =
      type < 0.35
        ? [{ actor: createActor(adult()), side: 0, back: 0 }]
        : type < 0.82
          ? [
              { actor: createActor(adult()), side: -0.33, back: 0 },
              { actor: createActor(adult()), side: 0.33, back: 0.05 }
            ]
          : [
              { actor: createActor(adult()), side: -0.55, back: 0 },
              { actor: createActor(random.range(0.58, 0.7)), side: 0, back: 0 },
              { actor: createActor(adult()), side: 0.55, back: 0 }
            ];
    const start = random.pick(names);
    const node = plan.nodes[start];
    const walker: Walker = {
      members,
      from: start,
      to: start,
      x: node.x,
      z: node.z,
      y: node.y ?? nearestFloor(grid, node.x, node.z, 0),
      targetX: node.x,
      targetZ: node.z,
      heading: 0,
      speed: random.range(0.8, 1.35)
    };
    aim(walker, random.pick(links.get(start) ?? [start]));
    return walker;
  };

  const walkers = Array.from({ length: GROUPS }, createWalker);

  // 立ち止まって光を眺める人
  for (const spot of plan.spots) {
    for (let i = 0; i < spot.count; i++) {
      const x = spot.x + random.range(-spot.rx, spot.rx);
      const z = spot.z + random.range(-spot.rz, spot.rz);
      const cell = cellAt(grid, x, z);
      if (cell < 0 || grid.kind[cell] === null || (grid.blocked[cell] && spot.y === undefined)) continue;
      const { pose } = createActor(random.range(0.9, 1.04));
      pose.x = x;
      pose.z = z;
      pose.y = nearestFloor(grid, x, z, spot.y ?? 0);
      pose.heading = Math.atan2(spot.look[0] - x, spot.look[1] - z) + random.range(-0.25, 0.25);
    }
  }

  const move = (walker: Walker, delta: number) => {
    const dx = walker.targetX - walker.x;
    const dz = walker.targetZ - walker.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.4) {
      const options = links.get(walker.to) ?? [walker.from];
      const onward = options.filter((name) => name !== walker.from);
      aim(walker, random.pick(onward.length > 0 ? onward : options));
      return;
    }
    const step = walker.speed * delta;
    walker.x += (dx / distance) * step;
    walker.z += (dz / distance) * step;
    walker.y = nearestFloor(grid, walker.x, walker.z, walker.y);
    walker.heading = turnToward(walker.heading, Math.atan2(dx, dz), delta * 4);
  };

  // 最初から街じゅうに散らばっているよう、開始前に歩かせておく
  for (let i = 0; i < 240; i++) {
    for (const walker of walkers) move(walker, 0.25);
  }

  const figures = createFigureMesh(actors, material);

  const place = (walker: Walker, delta: number, playerX: number, playerZ: number) => {
    const sin = Math.sin(walker.heading);
    const cos = Math.cos(walker.heading);
    for (const { actor, side, back } of walker.members) {
      const { pose } = actor;
      let x = walker.x + cos * side - sin * back;
      let z = walker.z - sin * side - cos * back;
      const awayX = x - playerX;
      const awayZ = z - playerZ;
      const gap = Math.hypot(awayX, awayZ);
      if (gap < PERSONAL_SPACE && gap > 0.01) {
        x += (awayX / gap) * (PERSONAL_SPACE - gap);
        z += (awayZ / gap) * (PERSONAL_SPACE - gap);
      }
      const ease = delta === 0 ? 1 : Math.min(1, delta * 8);
      pose.x += (x - pose.x) * ease;
      pose.z += (z - pose.z) * ease;
      const floor = nearestFloor(grid, pose.x, pose.z, walker.y);
      pose.y += (floor - pose.y) * ease;
      pose.heading = walker.heading;
      pose.stride = 1;
      pose.phase += (delta * walker.speed * 5.2) / pose.scale;
    }
  };

  /** カメラと主人公の間に立つ人は、主人公が隠れるので描かない */
  const hideBlockers = (playerX: number, playerZ: number, eye: Vector3) => {
    const dx = playerX - eye.x;
    const dz = playerZ - eye.z;
    const lengthSquared = Math.max(0.01, dx * dx + dz * dz);
    for (const actor of actors) {
      const { pose } = actor;
      const t = ((pose.x - eye.x) * dx + (pose.z - eye.z) * dz) / lengthSquared;
      const along = Math.min(0.95, Math.max(0, t));
      const gap = Math.hypot(pose.x - eye.x - dx * along, pose.z - eye.z - dz * along);
      actor.isHidden = t < 0.95 && gap < SIGHT_WIDTH && Math.abs(pose.y + 1 - eye.y) < 3;
    }
  };

  const update = (delta: number, playerX: number, playerZ: number, eye?: Vector3) => {
    for (const walker of walkers) {
      if (delta > 0) move(walker, delta);
      place(walker, delta, playerX, playerZ);
    }
    if (eye) hideBlockers(playerX, playerZ, eye);
    else for (const actor of actors) actor.isHidden = false;
    figures.update();
  };
  update(0, plan.start.x, plan.start.z);

  return { mesh: figures.mesh, update, dispose: figures.dispose };
};
