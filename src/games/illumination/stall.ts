import { type Material, Vector3 } from 'three';
import { rgb } from './boxes';
import { type Actor, createFigureMesh, shopkeeperParts } from './figures';
import { block } from './grid';
import { paintMenu } from './lettering';
import { PALE_GOLD } from './palette';
import { createRandom, type Random } from './random';
import { mix, TAU } from './shapes';
import { addBow } from './stallDecor';
import { SHELF_OUT, SHELVES, SHOPS, type Shop } from './stallGoods';
import {
  addGarland,
  COUNTER,
  CREAM,
  createKit,
  DARK_WOOD,
  DEEP,
  GLAZED,
  IRON,
  type Kit,
  LIT,
  type Local,
  PALE_WOOD,
  PLAIN,
  PLANK,
  RED,
  ring,
  SHINGLE,
  SIDING,
  type StallSpot,
  WALL,
  WIDE,
  WOOD
} from './stallKit';
import type { World } from './world';

const HALF = WIDE / 2;
const RIDGE = 4.15;
/** 軒の先の、中央からの距離 */
const EAVE = 2.05;
/** 屋根が前後の壁から張り出す位置 */
const ROOF_FRONT = 0.5;
const ROOF_BACK = -DEEP - 0.22;
/** 屋根の面に沿った単位ベクトル。中央から軒へ向かう横と下の割合 */
const SLOPE = Math.hypot(HALF, RIDGE - WALL);
const ACROSS = HALF / SLOPE;
const DROP = (RIDGE - WALL) / SLOPE;
const ROOF_LENGTH = EAVE / ACROSS;

const SHINGLE_WOOD = rgb(0x6b4a3a);
const SHINGLE_PALE = rgb(0x8f6a50);
/** 品の色がきちんと見えるよう、店の中だけ白に近い明かりにする */
const INDOOR = rgb(0xffe4c0);

/** 棟から軒へ along だけ下った、屋根の面の上の点 */
const onRoof = (side: number, along: number, out: number, lift = 0): Local => [
  side * (along * ACROSS + lift * DROP),
  RIDGE - along * DROP + lift * ACROSS,
  out
];

/** 床から壁の上端までの、木組みの箱 */
const addBody = (kit: Kit, { paint }: Shop) => {
  const { slab, beam } = kit;
  const middle = -DEEP / 2;
  slab([0, 0.05, middle], WIDE + 0.08, 0.1, DEEP + 0.08, rgb(0x6f6a64), PLAIN);
  slab([0, WALL / 2, -DEEP + 0.04], WIDE, WALL, 0.08, PALE_WOOD, PLANK);
  slab([0, WALL + 0.02, middle], WIDE, 0.04, DEEP, WOOD, PLANK);
  for (const side of [-1, 1]) {
    slab([side * (HALF - 0.04), WALL / 2, middle], 0.08, WALL, DEEP, WOOD, SIDING);
    for (const out of [-0.02, -DEEP + 0.02]) slab([side * HALF, WALL / 2, out], 0.15, WALL, 0.15, DARK_WOOD, SHINGLE);
    for (const y of [0.16, 1.02, WALL - 0.08]) {
      slab([side * (HALF + 0.01), y, middle], 0.1, 0.12, DEEP, DARK_WOOD, SHINGLE);
    }
    // 明かりの漏れる、十字の桟の小窓
    const window = side * (HALF + 0.005);
    slab([window, 1.65, middle], 0.02, 0.62, 0.72, [0.95, 0.5, 0.17], LIT);
    slab([window, 1.65, middle], 0.05, 0.62, 0.04, DARK_WOOD, PLAIN);
    slab([window, 1.65, middle], 0.05, 0.04, 0.72, DARK_WOOD, PLAIN);
    for (const y of [1.32, 1.98]) slab([window, y, middle], 0.09, 0.06, 0.86, DARK_WOOD, PLAIN);
    for (const out of [-0.39, 0.39]) slab([window, 1.65, middle + out], 0.07, 0.62, 0.06, DARK_WOOD, PLAIN);
  }
  // 塗装した羽目板に、筋交いを組んだ正面
  slab([0, 0.5, -0.05], WIDE - 0.1, 0.96, 0.08, paint, PLANK);
  for (const y of [0.13, 0.94]) slab([0, y, 0.01], WIDE - 0.1, 0.12, 0.08, DARK_WOOD, SHINGLE);
  for (const side of [-1, 1]) {
    slab([side * 0.56, 0.53, 0.01], 0.11, 0.72, 0.08, DARK_WOOD, SHINGLE);
    beam([side * 0.62, 0.2, 0.0], [side * 1.6, 0.87, 0.0], 0.09, 0.05, DARK_WOOD, SHINGLE);
    beam([side * 0.62, 0.87, 0.004], [side * 1.6, 0.2, 0.004], 0.09, 0.05, DARK_WOOD, SHINGLE);
  }
  slab([0, COUNTER - 0.035, -0.26], WIDE - 0.12, 0.07, 0.76, PALE_WOOD, SIDING);
  slab([0, COUNTER - 0.06, 0.125], WIDE + 0.06, 0.12, 0.04, DARK_WOOD, SHINGLE);
  slab([0, WALL - 0.08, 0], WIDE, 0.17, 0.14, DARK_WOOD, SHINGLE);
  for (const y of SHELVES) slab([0, y, SHELF_OUT], WIDE - 0.18, 0.03, 0.3, DARK_WOOD, SIDING);
};

/** 木の板を1枚ずつ葺いた切妻屋根と、波形の飾り板 */
const addRoof = (kit: Kit) => {
  const { world, random, right, front, at, slab, beam, plate } = kit;
  const { mesh } = world;
  const rows = 9;
  const pitch = ROOF_LENGTH / rows;
  const columns = 13;
  const wide = (ROOF_FRONT - ROOF_BACK) / columns;
  // 下の段に重なるよう、板の下端を少し浮かせる。n.y が 0.8 を超えると模様の向きが変わるので、傾けすぎない
  const tilt = 0.06;
  for (const side of [-1, 1]) {
    const normal = right
      .clone()
      .multiplyScalar(side * DROP)
      .add(new Vector3(0, ACROSS, 0));
    const down = right
      .clone()
      .multiplyScalar(side * ACROSS)
      .add(new Vector3(0, -DROP, 0));
    const deckFrom = at(...onRoof(side, ROOF_LENGTH / 2, ROOF_BACK, 0.03));
    const deckTo = at(...onRoof(side, ROOF_LENGTH / 2, ROOF_FRONT, 0.03));
    mesh.beam(deckFrom, deckTo, normal, ROOF_LENGTH, 0.06, DARK_WOOD, SIDING);
    const raised = normal.clone().addScaledVector(down, -tilt).normalize();
    for (let row = 0; row < rows; row++) {
      const shift = (row % 2) * wide * 0.5;
      for (let i = 0; i <= columns; i++) {
        const from = Math.max(ROOF_BACK, ROOF_BACK + i * wide - shift);
        const to = Math.min(ROOF_FRONT, ROOF_BACK + (i + 1) * wide - shift);
        if (to - from < 0.03) continue;
        const along = (row + 0.5) * pitch + random.range(-0.012, 0.012);
        const lift = 0.085 + random.range(0, 0.008);
        const start = at(...onRoof(side, along, from + 0.005, lift));
        const end = at(...onRoof(side, along, to - 0.005, lift));
        const color = mix(SHINGLE_WOOD, SHINGLE_PALE, random.next());
        mesh.beam(start, end, raised, pitch + 0.07, 0.024, color, SHINGLE);
      }
    }
    // 妻側の破風板と、その下に続く半円の飾り
    beam(onRoof(side, -0.04, ROOF_FRONT + 0.02), onRoof(side, ROOF_LENGTH, ROOF_FRONT + 0.02), 0.2, 0.05, CREAM, PLAIN);
    const scallops = 17;
    for (let i = 0; i < scallops; i++) {
      const along = 0.16 + ((ROOF_LENGTH - 0.22) * i) / (scallops - 1);
      plate(onRoof(side, along, ROOF_FRONT + 0.03, -0.1), ring(0.07, 12), CREAM, PLAIN);
    }
    slab([side * EAVE, RIDGE - ROOF_LENGTH * DROP + 0.04, (ROOF_FRONT + ROOF_BACK) / 2], 0.05, 0.14, 2.92, CREAM, PLAIN);
    // 棟を押さえる板
    const capFrom = at(...onRoof(side, 0.08, ROOF_BACK - 0.02, 0.12));
    mesh.beam(capFrom, at(...onRoof(side, 0.08, ROOF_FRONT + 0.04, 0.12)), normal, 0.2, 0.03, DARK_WOOD, SIDING);
    beam([side * HALF, WALL, 0.05], [0, RIDGE - 0.05, 0.05], 0.15, 0.06, DARK_WOOD, SHINGLE);
  }
  for (const [out, side] of [
    [0.02, 1],
    [-DEEP, -1]
  ]) {
    const peak = at(0, RIDGE, out);
    mesh.quad([at(-HALF * side, WALL, out), at(HALF * side, WALL, out), peak, peak], WOOD, PLANK);
  }
  mesh.beam(at(0, WALL, 0.03), at(0, RIDGE - 0.1, 0.03), front, 0.12, 0.06, DARK_WOOD, SHINGLE);
};

/** 店先に少し内向きに立てた、黒板の品書き */
const addMenuStand = (kit: Kit, { title, menu }: Shop) => {
  const { world, right, front, at } = kit;
  const { mesh, signs } = world;
  const normal = front.clone().addScaledVector(right, 0.28).add(new Vector3(0, 0.2, 0)).normalize();
  const rise = new Vector3(0, 1, 0).addScaledVector(normal, -normal.y).normalize();
  const across = rise.clone().cross(normal);
  const center = at(-1.92, 0.58, 0.42);
  const spot = (du: number, dy: number, forward = 0) =>
    center.clone().addScaledVector(across, du).addScaledVector(rise, dy).addScaledVector(normal, forward);
  mesh.beam(spot(0, -0.42), spot(0, 0.42), normal, 0.6, 0.02, DARK_WOOD, PLAIN);
  for (const side of [-1, 1]) {
    mesh.beam(spot(side * 0.3, -0.6), spot(side * 0.3, 0.45), normal, 0.05, 0.05, PALE_WOOD, SHINGLE);
    mesh.beam(spot(0, side * 0.42), spot(0, side * 0.42 + 0.05), normal, 0.6, 0.05, PALE_WOOD, SHINGLE);
    const foot = spot(side * 0.26, -0.56).addScaledVector(front, -0.42);
    mesh.beam(spot(side * 0.26, 0.4, -0.04), foot, front, 0.04, 0.03, PALE_WOOD, SHINGLE);
  }
  signs.poster(title, paintMenu(menu), spot(0, 0, 0.014), normal, 0.56, 0.8);
};

/** 店ごとの飾りと、どの店にも付ける間口の葉飾り・軒の電球・ランプ */
const addTrimmings = (kit: Kit, { decor }: Shop) => {
  const { random, ball, lamp, tube, lathe } = kit;
  const { bead, ribbon, lights: colors } = decor;
  decor.gable(kit);
  decor.panel(kit);
  // 間口の上に、3つのたるみを付けて渡した葉飾り
  const swag = (t: number): Local => [
    (t - 0.5) * (WIDE - 0.1),
    2.28 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.13,
    0.12
  ];
  addGarland(kit, swag, 3.6, 0.075);
  const lights = 38;
  for (let i = 0; i <= lights; i++) {
    const [u, y, out] = swag(i / lights);
    const color = i % 4 === 0 ? colors[(i / 4) % colors.length] : PALE_GOLD;
    lamp([u, y + random.range(-0.05, 0.04), out + 0.075], i % 4 === 0 ? 0.034 : 0.022, color, 2, 0.007);
    if (i % 5 === 2) ball([u, y - 0.055, out + 0.06], 0.026, bead, GLAZED);
  }
  for (const t of [1 / 3, 2 / 3]) addBow(kit, [swag(t)[0], swag(t)[1] - 0.01, 0.2], 0.09, ribbon);

  // 屋根の縁をなぞる電球
  for (const side of [-1, 1]) {
    for (let along = 0.05; along < ROOF_LENGTH; along += 0.1) {
      lamp(onRoof(side, along, ROOF_FRONT + 0.07, 0.02), 0.026, PALE_GOLD, 2, 0.005);
    }
    for (let out = ROOF_BACK; out < ROOF_FRONT; out += 0.13) {
      lamp([side * (EAVE + 0.05), RIDGE - ROOF_LENGTH * DROP - 0.04, out], 0.026, PALE_GOLD, 1.9, 0.005);
    }
  }

  // 台を照らす、ほうろうの傘のランプ
  for (const u of [-0.95, 0.95]) {
    const cord: Local[] = [
      [u, WALL, -0.55],
      [u, 2.24, -0.55]
    ];
    tube(cord, 0.007, 4, IRON, PLAIN);
    lathe(
      [u, 2.12, -0.55],
      [
        [0.15, 0],
        [0.13, 0.03],
        [0.04, 0.1],
        [0.03, 0.14],
        [0, 0.14]
      ],
      16,
      RED,
      GLAZED
    );
    lamp([u, 2.11, -0.55], 0.06, PALE_GOLD, 2, 0.3);
  }
};

/** 小屋造りの屋台1軒。shop の順に、店の種類が決まる */
const addStall = (world: World, random: Random, spot: StallSpot, shop: Shop) => {
  const { x, z, facing } = spot;
  const [halfX, halfZ] = facing[0] === 0 ? [HALF, DEEP / 2] : [DEEP / 2, HALF];
  block(world.grid, x - halfX, z - halfZ, x + halfX, z + halfZ);
  const kit = createKit(world, random, spot);
  addBody(kit, shop);
  addRoof(kit);
  addMenuStand(kit, shop);
  addTrimmings(kit, shop);
  shop.dress(kit);
  const indoor = kit.at(0, 1.9, -1.2);
  world.light.add(indoor.x, indoor.y, indoor.z, INDOOR, 0.55);
};

export const addStalls = (world: World, spots: readonly StallSpot[], seed: number) => {
  const random = createRandom(seed);
  spots.forEach((spot, index) => {
    addStall(world, random, spot, SHOPS[index % SHOPS.length]);
  });
};

/** 屋台の中で手を動かす店員。addStalls と同じ並びを渡す */
export const createShopkeepers = (spots: readonly StallSpot[], seed: number, material: Material) => {
  const random = createRandom(seed + 1);
  const actors: Actor[] = spots.flatMap(({ x, z, facing: [nx, nz] }, index) => {
    const { keepers, apron } = SHOPS[index % SHOPS.length];
    return keepers.map((u): Actor => {
      // 台と奥の棚の間に立つ
      const back = DEEP / 2 - 1.2;
      const pose = {
        x: x + nz * u + nx * back,
        y: 0.1,
        z: z - nx * u + nz * back,
        heading: Math.atan2(nx, nz) + random.range(-0.18, 0.18),
        scale: random.range(0.93, 1),
        phase: random.range(0, TAU),
        stride: 1
      };
      return { parts: shopkeeperParts(random, apron), pose };
    });
  });
  const figures = createFigureMesh(actors, material);
  figures.update();
  return {
    group: figures.mesh,
    update: (delta: number) => {
      for (const { pose } of actors) pose.phase += delta * 1.7;
      figures.update();
    },
    dispose: figures.dispose
  };
};
