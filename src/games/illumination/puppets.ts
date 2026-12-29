import { Group, type Object3D, Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { dim } from './shapes';

/** ドローン1機。joint が動けば、一緒に動く */
type Drone = { joint: Object3D; at: Vector3; color: Rgb };

/** ひとまとまりで灯り、動く形。長さの単位は、隣り合うドローンの間隔 */
export type Puppet = {
  root: Group;
  drones: Drone[];
  /** 明るさ。0 なら1機も描かない */
  light: number;
};

/** 1つのショーに登場する形の全部 */
export type Cast = {
  puppets: readonly Puppet[];
  /** その時刻の姿勢にする */
  pose: (time: number) => void;
};

export type Triple = readonly [x: number, y: number, z: number];

/** マイクラの動物の部品のような、マス目で組んだ塊。列は左から、段は上から、層は手前から数える */
export type Block = {
  size: readonly [columns: number, rows: number, layers: number];
  cell: (column: number, row: number, layer: number) => Rgb | null;
};

const COLORS: ReadonlyMap<string, Rgb> = new Map([
  ['b', rgb(0xc8641e)],
  ['c', rgb(0xffdca8)],
  ['e', rgb(0x2a6cff)],
  ['g', rgb(0xffae30)],
  ['i', rgb(0x4aa8ff)],
  ['o', rgb(0xff6a14)],
  ['q', rgb(0x28e8dc)],
  ['r', rgb(0xff2018)],
  ['s', rgb(0xffa478)],
  ['w', rgb(0xe6f0ff)],
  ['y', rgb(0xffd61e)]
]);

/** 奥の層の明るさ。手前の目や模様が、すき間から見える奥の光に紛れないようにする */
const BACK_LIGHT = 0.4;

/** 正面から見たドット絵に、奥行きを付ける。back を渡すと、奥の層を模様のないその色で塗る */
export const fromArt = (art: readonly string[], layers: number, back?: string): Block => ({
  size: [art[0].length, art.length, layers],
  cell: (column, row, layer) => {
    const mark = art[row]?.[column] ?? '.';
    if (mark === '.') return null;
    const color = COLORS.get(layer > 0 && back ? back : mark);
    if (!color) return null;
    return layer > 0 && back ? dim(color, BACK_LIGHT) : color;
  }
});

export const createPuppet = (): Puppet => ({ root: new Group(), drones: [], light: 1 });

export const createJoint = (parent: Object3D, [x, y, z]: Triple) => {
  const joint = new Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  return joint;
};

/** 塊を親につなぐ。pivot のマスが at に重なり、そこを中心に回る。層を省くと真ん中になる */
export const attach = (
  { drones }: Puppet,
  parent: Object3D,
  at: Triple,
  { size: [columns, rows, layers], cell }: Block,
  [px, py, pz = (layers - 1) / 2]: readonly [column: number, row: number, layer?: number]
) => {
  const joint = createJoint(parent, at);
  const isFilled = (column: number, row: number, layer: number) =>
    column >= 0 &&
    row >= 0 &&
    layer >= 0 &&
    column < columns &&
    row < rows &&
    layer < layers &&
    cell(column, row, layer) !== null;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (let layer = 0; layer < layers; layer++) {
        const color = cell(column, row, layer);
        if (!color) continue;
        // 外から見えない中身には、ドローンを置かない
        const isBuried =
          isFilled(column - 1, row, layer) &&
          isFilled(column + 1, row, layer) &&
          isFilled(column, row - 1, layer) &&
          isFilled(column, row + 1, layer) &&
          isFilled(column, row, layer - 1) &&
          isFilled(column, row, layer + 1);
        if (!isBuried) drones.push({ joint, at: new Vector3(column - px, py - row, pz - layer), color });
      }
    }
  }
  return joint;
};

type Leg = { upper: Group; lower: Group; phase: number };

/** 横向きの動物の、膝で曲がる4本の脚。前脚と後ろ脚は逆の拍子で動く */
export const attachLegs = (
  puppet: Puppet,
  parent: Object3D,
  { front, hind, y, z }: { front: number; hind: number; y: number; z: number },
  upperArt: readonly string[],
  lowerArt: readonly string[],
  layers: number
): Leg[] =>
  [front, hind].flatMap((x, pair) =>
    [z, -z].map((side, index) => {
      const middle = (upperArt[0].length - 1) / 2;
      const upper = attach(puppet, parent, [x, y, side], fromArt(upperArt, layers), [middle, 0]);
      const lower = attach(puppet, upper, [0, -upperArt.length, 0], fromArt(lowerArt, layers), [middle, 0]);
      return { upper, lower, phase: pair * Math.PI + index * 0.6 };
    })
  );

/** 右へ駆ける足取り */
export const gallop = (legs: readonly Leg[], beat: number) => {
  for (const { upper, lower, phase } of legs) {
    upper.rotation.z = 0.6 * Math.sin(beat + phase);
    // 脚を前へ運ぶ間だけ、膝を後ろへ曲げる
    lower.rotation.z = -0.55 - 0.55 * Math.cos(beat + phase);
  }
};
