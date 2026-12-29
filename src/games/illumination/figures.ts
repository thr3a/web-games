import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  type Material,
  Matrix4,
  Quaternion,
  Vector3
} from 'three';
import { type Rgb, rgb } from './boxes';
import type { Random } from './random';

/** 体の1パーツ。人物は +Z を向く */
type Part = {
  size: readonly [number, number, number];
  /** 振る軸（肩や腰）の位置 */
  pivot: readonly [number, number, number];
  /** 軸から見たパーツ中心の位置 */
  offset: readonly [number, number, number];
  /** 歩くときの振り。符号で左右の手足を逆に動かす */
  swing: number;
  color: Rgb;
};

export type Pose = {
  x: number;
  y: number;
  z: number;
  /** +Z から見た向き（ラジアン） */
  heading: number;
  scale: number;
  /** 歩幅の位相 */
  phase: number;
  /** 手足を振る大きさ。0で直立 */
  stride: number;
};

export type Actor = { parts: Part[]; pose: Pose; isHidden?: boolean };

const SKIN = rgb(0xf0c8a4);
const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);

const part = (size: Part['size'], pivot: Part['pivot'], offset: Part['offset'], swing: number, color: Rgb): Part => ({
  size,
  pivot,
  offset,
  swing,
  color
});

/** コートとマフラーの女性 */
export const heroineParts = (): Part[] => {
  const coat = rgb(0xc89a62);
  const coatShade = rgb(0xb5874f);
  const scarf = rgb(0xc4262e);
  const hair = rgb(0x3a2418);
  const boots = rgb(0x4a2c1e);
  const tights = rgb(0x24222a);
  return [
    part([0.15, 0.34, 0.16], [-0.1, 0.72, 0], [0, -0.3, 0], 0.55, tights),
    part([0.15, 0.34, 0.16], [0.1, 0.72, 0], [0, -0.3, 0], -0.55, tights),
    part([0.17, 0.32, 0.22], [-0.1, 0.72, 0], [0, -0.56, 0.02], 0.55, boots),
    part([0.17, 0.32, 0.22], [0.1, 0.72, 0], [0, -0.56, 0.02], -0.55, boots),
    // 裾に向かって広がるコート
    part([0.42, 0.42, 0.27], [0, 1.12, 0], [0, 0, 0], 0, coat),
    part([0.48, 0.22, 0.33], [0, 0.84, 0], [0, 0, 0], 0, coat),
    part([0.54, 0.2, 0.38], [0, 0.65, 0], [0, 0, 0], 0, coatShade),
    part([0.44, 0.06, 0.29], [0, 0.96, 0], [0, 0, 0], 0, coatShade),
    part([0.13, 0.5, 0.15], [-0.27, 1.3, 0], [0, -0.23, 0], -0.45, coat),
    part([0.13, 0.5, 0.15], [0.27, 1.3, 0], [0, -0.23, 0], 0.45, coat),
    part([0.11, 0.1, 0.12], [-0.27, 1.3, 0], [0, -0.52, 0], -0.45, rgb(0xf2ece4)),
    part([0.11, 0.1, 0.12], [0.27, 1.3, 0], [0, -0.52, 0], 0.45, rgb(0xf2ece4)),
    part([0.36, 0.13, 0.34], [0, 1.37, 0], [0, 0, 0], 0, scarf),
    part([0.12, 0.46, 0.05], [0.09, 1.34, -0.19], [0, -0.21, 0], 0.12, scarf),
    part([0.3, 0.3, 0.3], [0, 1.57, 0.01], [0, 0, 0], 0, SKIN),
    part([0.34, 0.12, 0.34], [0, 1.72, 0], [0, 0, 0], 0, hair),
    part([0.34, 0.5, 0.1], [0, 1.53, -0.15], [0, 0, 0], 0, hair),
    part([0.05, 0.36, 0.24], [-0.165, 1.56, -0.05], [0, 0, 0], 0, hair),
    part([0.05, 0.36, 0.24], [0.165, 1.56, -0.05], [0, 0, 0], 0, hair),
    part([0.05, 0.05, 0.02], [-0.07, 1.57, 0.165], [0, 0, 0], 0, tights),
    part([0.05, 0.05, 0.02], [0.07, 1.57, 0.165], [0, 0, 0], 0, tights)
  ];
};

/** 冬服の通行人。色の組み合わせだけ変える */
export const passerbyParts = (random: Random): Part[] => {
  const coat = rgb(random.pick([0x2b3142, 0x5a4a3e, 0x8c8f96, 0x6a2f38, 0x35503f, 0xc8b89a, 0x1f2024, 0x4a5f80]));
  const legs = rgb(random.pick([0x20232c, 0x33384a, 0x4a4038]));
  const hair = rgb(random.pick([0x1c1614, 0x2e1f17, 0x54382a]));
  const scarf = rgb(random.pick([0xd8d2c4, 0xb83a3a, 0x3a6ea5, 0xd9a441, 0x4b7a5a]));
  const hat = random.chance(0.3) ? scarf : hair;
  return [
    part([0.17, 0.68, 0.2], [-0.11, 0.72, 0], [0, -0.36, 0], 0.55, legs),
    part([0.17, 0.68, 0.2], [0.11, 0.72, 0], [0, -0.36, 0], -0.55, legs),
    part([0.46, 0.78, 0.28], [0, 1.02, 0], [0, 0, 0], 0, coat),
    part([0.14, 0.6, 0.17], [-0.3, 1.36, 0], [0, -0.27, 0], -0.45, coat),
    part([0.14, 0.6, 0.17], [0.3, 1.36, 0], [0, -0.27, 0], 0.45, coat),
    part([0.34, 0.12, 0.32], [0, 1.43, 0], [0, 0, 0], 0, scarf),
    part([0.3, 0.28, 0.3], [0, 1.62, 0], [0, 0, 0], 0, SKIN),
    part([0.34, 0.14, 0.34], [0, 1.76, -0.01], [0, 0, 0], 0, hat),
    part([0.34, 0.26, 0.1], [0, 1.62, -0.14], [0, 0, 0], 0, hair)
  ];
};

/** 屋台の店員。通行人と同じ体つきで、エプロンを着け、ひじを曲げて台の上で手を動かす */
export const shopkeeperParts = (random: Random, apron: Rgb): Part[] => {
  const sweater = rgb(random.pick([0xd8cdb8, 0x7a2e34, 0x35503f, 0x4a5f80]));
  const legs = rgb(random.pick([0x20232c, 0x33384a, 0x4a4038]));
  const hair = rgb(random.pick([0x1c1614, 0x2e1f17, 0x54382a]));
  const hat = rgb(random.pick([0xb8282e, 0xe4dccb, 0x2f5a40]));
  const cuff = rgb(0xf2ece4);
  const arm = (side: number, swing: number) => {
    const elbow = [side * 0.3, 1.15, 0] as const;
    return [
      part([0.14, 0.32, 0.17], [side * 0.3, 1.36, 0], [0, -0.13, 0], 0, sweater),
      part([0.12, 0.12, 0.3], elbow, [0, 0, 0.18], swing, sweater),
      part([0.13, 0.13, 0.04], elbow, [0, 0, 0.32], swing, cuff),
      part([0.1, 0.1, 0.1], elbow, [0, 0, 0.38], swing, SKIN)
    ];
  };
  return [
    part([0.17, 0.68, 0.2], [-0.11, 0.72, 0], [0, -0.36, 0], 0, legs),
    part([0.17, 0.68, 0.2], [0.11, 0.72, 0], [0, -0.36, 0], 0, legs),
    part([0.46, 0.78, 0.28], [0, 1.02, 0], [0, 0, 0], 0, sweater),
    part([0.34, 0.36, 0.02], [0, 1.2, 0.15], [0, 0, 0], 0, apron),
    part([0.49, 0.46, 0.31], [0, 0.8, 0], [0, 0, 0], 0, apron),
    ...arm(-1, 0.07),
    ...arm(1, 0.24),
    part([0.34, 0.1, 0.31], [0, 1.44, 0], [0, 0, 0], 0, cuff),
    part([0.3, 0.28, 0.3], [0, 1.62, 0], [0, 0, 0], 0, SKIN),
    part([0.34, 0.26, 0.1], [0, 1.62, -0.14], [0, 0, 0], 0, hair),
    // 折り返しとぼんぼりの付いた毛糸の帽子
    part([0.35, 0.08, 0.35], [0, 1.75, -0.01], [0, 0, 0], 0, cuff),
    part([0.32, 0.12, 0.32], [0, 1.84, -0.01], [0, 0, 0], 0, hat),
    part([0.1, 0.1, 0.1], [0, 1.94, -0.01], [0, 0, 0], 0, cuff)
  ];
};

export type FigureMesh = { mesh: InstancedMesh; update: () => void; dispose: () => void };

/** 複数の人物を1つの InstancedMesh で描く */
export const createFigureMesh = (actors: readonly Actor[], material: Material): FigureMesh => {
  const total = actors.reduce((sum, actor) => sum + actor.parts.length, 0);
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, total);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  const color = new Color();
  let slot = 0;
  for (const actor of actors) {
    for (const item of actor.parts) mesh.setColorAt(slot++, color.setRGB(item.color[0], item.color[1], item.color[2]));
  }

  const body = new Matrix4();
  const joint = new Matrix4();
  const shape = new Matrix4();
  const turn = new Quaternion();
  const swing = new Quaternion();
  const position = new Vector3();
  const scale = new Vector3();
  const ONE = new Vector3(1, 1, 1);
  const STILL = new Quaternion();

  const update = () => {
    let index = 0;
    for (const { parts, pose, isHidden } of actors) {
      turn.setFromAxisAngle(AXIS_Y, pose.heading);
      body.compose(position.set(pose.x, pose.y, pose.z), turn, scale.setScalar(isHidden ? 0 : pose.scale));
      const angle = Math.sin(pose.phase) * pose.stride;
      for (const item of parts) {
        swing.setFromAxisAngle(AXIS_X, angle * item.swing);
        joint.compose(position.set(item.pivot[0], item.pivot[1], item.pivot[2]), swing, ONE);
        shape.compose(
          position.set(item.offset[0], item.offset[1], item.offset[2]),
          STILL,
          scale.set(item.size[0], item.size[1], item.size[2])
        );
        mesh.setMatrixAt(index++, joint.premultiply(body).multiply(shape));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  return {
    mesh,
    update,
    dispose: () => {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  };
};
