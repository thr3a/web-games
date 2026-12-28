import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Materials } from './materials';
import { part, plate, rod, strapShape, tube, type Vec } from './shapes';

// エンジンは雰囲気が出る程度の簡単な形の組み合わせ
const createBlock = (materials: Materials) => {
  const group = new THREE.Group();
  group.add(part(new RoundedBoxGeometry(0.21, 0.15, 0.13, 6, 0.03), materials.cast, [-0.03, 0.262, 0]));
  group.add(
    part(plate(strapShape([0.012, 0.262], 0.082, [-0.095, 0.268], 0.056), 0.058, 0.098, 0.012), materials.silver)
  );
  group.add(part(plate(strapShape([0.02, 0.262], 0.066, [-0.09, 0.268], 0.05), -0.1, -0.058, 0.012), materials.silver));
  for (const side of [1, -1]) {
    const face = side * 0.098;
    group.add(
      part(
        rod(
          [0.012, 0.262, face - side * 0.004],
          [0.012, 0.262, face + side * 0.008],
          [
            [0, 0.056],
            [0.6, 0.056],
            [1, 0.05],
            [1, 0.04],
            [0.75, 0.036],
            [0.75, 0]
          ]
        ),
        materials.cast
      )
    );
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.3;
      const [x, y] = [0.008 + Math.cos(angle) * 0.071, 0.262 + Math.sin(angle) * 0.071];
      group.add(part(rod([x, y, face - side * 0.004], [x, y, face + side * 0.004], 0.0052, 6), materials.steel));
    }
  }
  // 前へ寝たシリンダーと放熱板
  group.add(part(rod([0.05, 0.27, 0], [0.225, 0.292, 0], 0.041), materials.cast));
  for (let i = 0; i < 9; i++) {
    const x = 0.088 + i * 0.0125;
    const fin = part(new RoundedBoxGeometry(0.004, 0.118, 0.12, 2, 0.0018), materials.cast, [
      x,
      0.2755 + i * 0.0016,
      0
    ]);
    fin.rotation.z = 0.125;
    group.add(fin);
  }
  group.add(part(new RoundedBoxGeometry(0.052, 0.106, 0.112, 5, 0.018), materials.silver, [0.222, 0.292, 0]));
  // 骨格。風よけの窓から向こう側が透けないよう、内側も黒い箱でふさぐ。
  group.add(part(new RoundedBoxGeometry(0.17, 0.12, 0.17, 4, 0.02), materials.black, [0.145, 0.42, 0]));
  group.add(part(new RoundedBoxGeometry(0.1, 0.13, 0.07, 4, 0.02), materials.black, [-0.15, 0.3, 0]));
  return group;
};

const createPedals = (materials: Materials) => {
  const group = new THREE.Group();
  const rubber = (from: Vec, to: Vec, radius = 0.0145) => {
    const ridges: [number, number][] = [
      [0, 0],
      [0, radius]
    ];
    for (let i = 0; i < 9; i++) {
      const t = 0.06 + i * 0.1;
      ridges.push([t, radius], [t + 0.02, radius * 0.84], [t + 0.05, radius * 0.84], [t + 0.07, radius]);
    }
    ridges.push([1, radius], [1, 0]);
    return part(rod(from, to, ridges), materials.rubber);
  };
  // 足置き
  group.add(part(rod([-0.02, 0.172, -0.2], [-0.02, 0.172, 0.2], 0.0085), materials.steel));
  for (const side of [1, -1]) {
    group.add(rubber([-0.02, 0.172, side * 0.142], [-0.02, 0.172, side * 0.235]));
    // 後席の足置き（たたんだ状態）
    group.add(part(rod([-0.4, 0.272, side * 0.088], [-0.392, 0.292, side * 0.142], 0.0075), materials.steel));
    group.add(rubber([-0.392, 0.292, side * 0.142], [-0.43, 0.35, side * 0.146], 0.0115));
  }
  // 右: 始動ペダル。うさぎに重ならないよう、カバーの下で前へたたむ。
  group.add(
    part(
      tube(
        [
          [-0.1, 0.252, 0.1],
          [-0.1, 0.252, 0.13],
          [-0.112, 0.272, 0.142],
          [-0.128, 0.31, 0.148]
        ],
        0.0068
      ),
      materials.chrome
    )
  );
  group.add(rubber([-0.128, 0.312, 0.142], [-0.128, 0.312, 0.202], 0.0095));
  // 右: 後ブレーキ
  group.add(
    part(
      tube(
        [
          [-0.1, 0.165, 0.112],
          [0.0, 0.15, 0.15],
          [0.085, 0.158, 0.168],
          [0.118, 0.195, 0.172]
        ],
        0.0062
      ),
      materials.silver
    )
  );
  const pad = part(new RoundedBoxGeometry(0.046, 0.011, 0.05, 3, 0.004), materials.steel, [0.12, 0.2, 0.18]);
  pad.rotation.z = 0.5;
  group.add(pad);
  // 左: 前後に踏む変速ペダル
  group.add(
    part(
      tube(
        [
          [-0.13, 0.196, -0.17],
          [-0.02, 0.212, -0.128],
          [0.09, 0.196, -0.17]
        ],
        0.006
      ),
      materials.silver
    )
  );
  for (const x of [-0.13, 0.09]) group.add(rubber([x, 0.197, -0.158], [x, 0.197, -0.202], 0.0095));
  return group;
};

// センタースタンドの軸と、後ろへ跳ね上げる角度。右の足がマフラーに当たる手前で止める。
const STAND_PIVOT = { x: -0.19, y: 0.2 };
const STAND_FOLD = THREE.MathUtils.degToRad(40);

export const createStand = (materials: Materials) => {
  const group = new THREE.Group();
  group.add(part(rod([-0.19, 0.2, -0.095], [-0.19, 0.2, 0.095], 0.011), materials.black));
  for (const side of [1, -1]) {
    group.add(
      part(
        tube(
          [
            [-0.19, 0.2, side * 0.07],
            [-0.2, 0.1, side * 0.095],
            [-0.212, 0.012, side * 0.128]
          ],
          0.0105
        ),
        materials.black
      )
    );
    group.add(
      part(new RoundedBoxGeometry(0.062, 0.011, 0.03, 3, 0.004), materials.black, [-0.216, 0.0062, side * 0.132])
    );
  }
  group.add(part(rod([-0.201, 0.095, -0.094], [-0.201, 0.095, 0.094], 0.0085), materials.black));
  // 軸を中心に回せるよう、軸の位置を原点にした入れ物に入れる
  group.position.set(-STAND_PIVOT.x, -STAND_PIVOT.y, 0);
  const pivot = new THREE.Group();
  pivot.position.set(STAND_PIVOT.x, STAND_PIVOT.y, 0);
  pivot.add(group);
  return {
    object: pivot,
    // 0 で立てた状態、1 でしまった状態
    fold: (amount: number) => {
      pivot.rotation.z = -STAND_FOLD * amount;
    }
  };
};

export const createEngine = (materials: Materials) => {
  const group = new THREE.Group();
  group.add(createBlock(materials), createPedals(materials));
  return group;
};
