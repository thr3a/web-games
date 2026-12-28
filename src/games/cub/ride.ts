import * as THREE from 'three';
import { WHEEL_RADIUS } from './dims';

// 40km/h を秒速にした値
const TOP_SPEED = 40 / 3.6;
const STAND_TIME = 0.5;
const SPEED_TIME = 2;
// スポークが逆回転して見え始める前に、ぼかしへ切り替える速さ（m/s）
const BLUR_FROM = 0.5;
const BLUR_TO = 1.5;
// ぼかした後の見た目の回転。筋の間隔の半分より 1 コマの動きを小さくして、前へ回って見せる。
const MAX_TURN = 10;
// 動きを減らす設定のときの回転
const CALM_TURN = 1.5;

// stand は 0 で立てた状態、1 でしまった状態。pace は 0 で停止、1 で最高速。
export type Ride = { stand: number; pace: number };

export type RideView = {
  stand: number;
  speed: number;
  blur: number;
  turn: number;
  road: number;
};

const approach = (value: number, goal: number, step: number) =>
  value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);

// しまい終えてから加速し、止まってからスタンドを出す。途中で切り替えても、その時点の値から続く。
export const stepRide = ({ stand, pace }: Ride, running: boolean, delta: number, calm: boolean): Ride => {
  const speedStep = delta / SPEED_TIME;
  const standStep = calm ? 1 : delta / STAND_TIME;
  if (running && stand < 1) return { stand: approach(stand, 1, standStep), pace };
  if (running) return { stand, pace: approach(pace, 1, speedStep) };
  if (pace > 0) return { stand, pace: approach(pace, 0, speedStep) };
  return { stand: approach(stand, 0, standStep), pace };
};

export const viewRide = ({ stand, pace }: Ride, calm: boolean): RideView => {
  const { smoothstep } = THREE.MathUtils;
  const eased = smoothstep(pace, 0, 1);
  if (calm) return { stand, speed: 0, blur: 0, turn: eased * CALM_TURN, road: 0 };
  const speed = eased * TOP_SPEED;
  return {
    stand: smoothstep(stand, 0, 1),
    speed,
    blur: smoothstep(speed, BLUR_FROM, BLUR_TO),
    turn: Math.min(speed / WHEEL_RADIUS, MAX_TURN),
    road: smoothstep(pace, 0, 0.35)
  };
};
