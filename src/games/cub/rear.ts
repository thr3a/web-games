import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { drawFlower, drawName, paint } from './art';
import { REAR_AXLE } from './dims';
import type { Materials } from './materials';
import { part, plate, rod, strapShape, tube, type Vec } from './shapes';

const createRack = (materials: Materials) => {
  const group = new THREE.Group();
  const y = 0.69;
  const add = (points: Vec[], radius: number, closed = false) =>
    group.add(part(tube(points, radius, closed, points.length * 12), materials.redMetal));
  add(
    [
      [-0.475, y, 0.1],
      [-0.5, y, 0.113],
      [-0.68, y, 0.115],
      [-0.855, y, 0.11],
      [-0.89, y, 0.085],
      [-0.9, y, 0],
      [-0.89, y, -0.085],
      [-0.855, y, -0.11],
      [-0.68, y, -0.115],
      [-0.5, y, -0.113],
      [-0.475, y, -0.1],
      [-0.468, y, 0]
    ],
    0.0068,
    true
  );
  for (const z of [-0.066, -0.022, 0.022, 0.066])
    add(
      [
        [-0.468, y, z],
        [-0.68, y, z],
        [-0.897, y, z]
      ],
      0.0045
    );
  for (const x of [-0.56, -0.69, -0.81])
    add(
      [
        [x, y - 0.006, -0.113],
        [x, y - 0.006, 0],
        [x, y - 0.006, 0.113]
      ],
      0.0055
    );
  // 荷台の前に立つ手すり
  add(
    [
      [-0.482, 0.655, 0.108],
      [-0.48, 0.72, 0.108],
      [-0.478, 0.752, 0.092],
      [-0.477, 0.76, 0.05],
      [-0.477, 0.76, -0.05],
      [-0.478, 0.752, -0.092],
      [-0.48, 0.72, -0.108],
      [-0.482, 0.655, -0.108]
    ],
    0.0078
  );
  for (const side of [1, -1]) {
    add(
      [
        [-0.545, y, side * 0.112],
        [-0.55, 0.655, side * 0.106],
        [-0.552, 0.615, side * 0.092]
      ],
      0.006
    );
    add(
      [
        [-0.8, y, side * 0.105],
        [-0.785, 0.65, side * 0.07],
        [-0.765, 0.612, side * 0.045]
      ],
      0.006
    );
  }
  return group;
};

const createShock = (materials: Materials, side: 1 | -1) => {
  const group = new THREE.Group();
  const high: Vec = [-0.532, 0.618, side * 0.107];
  const low: Vec = [-0.594, 0.3, side * 0.107];
  const at = (t: number): Vec => [high[0] + (low[0] - high[0]) * t, high[1] + (low[1] - high[1]) * t, high[2]];
  group.add(
    part(
      rod(at(0.05), at(0.62), [
        [0, 0],
        [0, 0.0175],
        [0.04, 0.0215],
        [0.96, 0.0215],
        [1, 0.0195],
        [1, 0]
      ]),
      materials.chrome
    )
  );
  group.add(part(rod(at(0.6), at(0.96), 0.0165), materials.silver));
  for (const [t, material] of [
    [0, materials.chrome],
    [1, materials.silver]
  ] as const) {
    const [x, y] = at(t);
    group.add(part(rod([x, y, side * 0.078], [x, y, side * 0.124], 0.0155), material));
    group.add(part(rod([x, y, side * 0.124], [x, y, side * 0.131], 0.0095, 6), materials.chrome));
  }
  return group;
};

const createTail = (materials: Materials) => {
  const group = new THREE.Group();
  group.add(part(new RoundedBoxGeometry(0.14, 0.062, 0.088, 6, 0.018), materials.black, [-0.853, 0.617, 0]));
  const lens = part(new RoundedBoxGeometry(0.062, 0.074, 0.112, 8, 0.024), materials.tail, [-0.925, 0.617, 0]);
  lens.rotation.z = 0.12;
  group.add(lens);
  for (const side of [1, -1] as const) {
    group.add(part(rod([-0.885, 0.585, side * 0.03], [-0.885, 0.578, side * 0.1], 0.0085), materials.black));
    // 銀の椀に橙のレンズ
    group.add(
      part(
        rod(
          [-0.852, 0.577, side * 0.116],
          [-0.895, 0.577, side * 0.116],
          [
            [0, 0],
            [0.02, 0.012],
            [0.3, 0.0225],
            [0.75, 0.0275],
            [1, 0.0282],
            [1, 0]
          ]
        ),
        materials.chrome
      )
    );
    const amber = part(new THREE.SphereGeometry(0.0265, 40, 28), materials.amber, [-0.895, 0.577, side * 0.116]);
    amber.scale.x = 0.82;
    group.add(amber);
  }

  // ナンバーの代わりに、小花と名前の飾り板
  const art = paint(1024, 640, (context) => {
    context.fillStyle = '#fbf6ea';
    context.fillRect(0, 0, 1024, 640);
    context.strokeStyle = '#b3172a';
    context.lineWidth = 16;
    context.beginPath();
    context.roundRect(30, 30, 964, 580, 54);
    context.stroke();
    drawFlower(context, 512, 218, 128, '#d94a55', '#f3c14b');
    for (const x of [250, 774]) drawFlower(context, x, 218, 62, '#eeb1a6', '#f3c14b');
    drawName(context, 512, 470, 124, 38, '#b3172a');
  });
  const board = new THREE.Group();
  board.add(part(new RoundedBoxGeometry(0.172, 0.108, 0.006, 4, 0.0028), materials.black));
  const face = part(
    new THREE.PlaneGeometry(0.162, 0.1),
    new THREE.MeshPhysicalMaterial({ map: art, roughness: 0.45, clearcoat: 0.5 })
  );
  face.position.z = 0.0036;
  board.add(face);
  board.rotation.order = 'YXZ';
  board.rotation.set(-0.3, -Math.PI / 2, 0);
  board.position.set(-0.972, 0.475, 0);
  group.add(board);
  group.add(part(rod([-0.9, 0.57, 0], [-0.945, 0.512, 0], 0.011), materials.black));
  return group;
};

const createMuffler = (materials: Materials) => {
  const group = new THREE.Group();
  const z = 0.118;
  group.add(
    part(
      rod(
        [-0.145, 0.168, z],
        [-0.9, 0.222, z],
        [
          [0, 0.012],
          [0.08, 0.02],
          [0.24, 0.0385],
          [0.3, 0.041],
          [0.96, 0.041],
          [0.985, 0.038],
          [1, 0.031],
          [1, 0.016],
          [0.97, 0.013],
          [0.97, 0]
        ],
        56
      ),
      materials.black
    )
  );
  // 熱よけの板と留めねじ
  for (const t of [0.34, 0.8]) {
    const [x, y] = [-0.145 - 0.755 * t, 0.168 + 0.054 * t + 0.008];
    group.add(
      part(
        rod(
          [x, y, z + 0.036],
          [x, y, z + 0.045],
          [
            [0, 0.0095],
            [0.6, 0.0095],
            [1, 0.006],
            [1, 0]
          ]
        ),
        materials.steel
      )
    );
  }
  group.add(
    part(
      tube(
        [
          [-0.15, 0.168, z],
          [-0.03, 0.158, 0.108],
          [0.08, 0.155, 0.07],
          [0.16, 0.19, 0.03],
          [0.17, 0.25, 0.01]
        ],
        0.0145
      ),
      materials.black
    )
  );
  return group;
};

export const createRear = (materials: Materials) => {
  const group = new THREE.Group();
  group.add(createRack(materials), createTail(materials), createMuffler(materials));
  group.add(createShock(materials, 1), createShock(materials, -1));
  const { x, y } = REAR_AXLE;
  // 右は細い腕、左はチェーンを包む覆い
  group.add(part(plate(strapShape([x, y], 0.026, [-0.14, 0.29], 0.021), 0.066, 0.086), materials.silver));
  group.add(part(plate(strapShape([x, y], 0.066, [-0.12, 0.275], 0.05), -0.094, -0.058, 0.009), materials.cast));
  group.add(part(plate(strapShape([x, y], 0.046, [-0.16, 0.277], 0.03), -0.098, -0.09, 0.003), materials.silver));
  for (const side of [1, -1]) {
    group.add(part(rod([x, y, side * 0.05], [x, y, side * 0.118], 0.0105, 6), materials.chrome));
  }
  return group;
};
