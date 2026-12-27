// 柱と枝の間の節。目のような形の照明が付く。
import { CatmullRomCurve3, Vector3 } from 'three';
import { MATERIALS } from '../materials';
import { add, cross, dot, lerp, mix3, normalize, smoothstep, subtract, TAU, UP } from '../math';
import { createMesh, type Mesh, placed } from '../mesh';
import type { Model } from '../model';
import { evenSteps } from '../outline';
import { COLUMN_HEIGHTS, COLUMNS } from '../plan';
import type { BellPlan, EyeKnot, Meshes } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { loft, ringAround } from './branches';
import { SHAFTS } from './columns';
import {
  abs,
  cos,
  hypot,
  limbPoint,
  max,
  min,
  mirroredAt,
  OUTER_TREE,
  PI,
  round,
  signOf,
  sin,
  toRoom,
  turnedAt
} from './treePlan';

const GRANITE_EYES = {
  large: {
    at: [-1.36, 15.62, 0],
    look: 90,
    down: 20,
    roll: 0,
    a: 0.54,
    b: 0.87,
    lash: [23, 5.5],
    cut: 0.86,
    hood: 0.42,
    swell: 0.32
  },
  small: {
    at: [-0.02, 15.68, -1.05],
    look: 180,
    down: 20,
    roll: 22,
    a: 0.3,
    b: 0.45,
    lash: [19, 9],
    cut: 0.6,
    hood: 0.8,
    swell: 0.32
  },
  stub: { at: [0.84, 17.1, 0], r: 0.33 }
} satisfies Literal;

const BASALT_EYES = {
  glass: {
    at: [-1.21, 23.66, -1.21],
    look: 135,
    down: 27,
    roll: 0,
    a: 0.8,
    b: 1.25,
    lash: [20, 5],
    cut: 0.86,
    hood: 0.46,
    swell: 0.1
  },
  blind: {
    at: [-0.62, 23.65, 1.25],
    look: 28,
    down: 24,
    roll: 0,
    a: 0.6,
    b: 0.64,
    lash: [19, 6],
    cut: 0.86,
    hood: 0.36,
    swell: 0.26
  },
  stub: { at: [1.05, 25.2, 1.05], r: 0.44 }
} satisfies Literal;

const eyeFrame = (eye: EyeKnot): { n: Vec3; u: Vec3; v: Vec3 } => {
  const angle = (eye.look * PI) / 180;
  const angle2 = (eye.down * PI) / 180;
  const angle3 = (eye.roll * PI) / 180;
  const point: Vec3 = [-sin(angle) * cos(angle2), -sin(angle2), cos(angle) * cos(angle2)];
  const point2 = normalize(cross(UP, point));
  const point3 = cross(point, point2);
  return {
    n: point,
    u: add(add([0, 0, 0], point2, cos(angle3)), point3, -sin(angle3)),
    v: add(add([0, 0, 0], point2, sin(angle3)), point3, cos(angle3))
  };
};

const eyeSurface = (eye: EyeKnot): ((across: number, up: number, scale: number) => Vec3) => {
  const { n, u, v } = eyeFrame(eye);
  return (across, up, scale) => add(add(add(eye.at, u, across * eye.a), v, up * eye.b), n, scale);
};

const browShare = (angle: number) => (1 + sin(angle)) / 2;

const lidRadius = (angle: number, hood: number) => 1.08 + hood * browShare(angle) ** 1.4;

const lashAngles = (eye: EyeKnot, high: boolean) => {
  const coarse = high ? 1 : 2;
  const lashWidth = (angle: number) => ((lerp(eye.lash[1], eye.lash[0], browShare(angle) ** 2.2) * PI) / 180) * coarse;
  const sums = [0];
  for (let i = 0; i < 720; i++) {
    sums.push(sums[i] + TAU / 720 / lashWidth(PI / 2 - ((i + 0.5) / 720) * TAU));
  }
  const count = round(sums[720]);
  const angles: number[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    const i2 = ((i + 0.5) / count) * sums[720];
    for (; sums[at + 1] < i2; ) {
      at++;
    }
    angles.push(PI / 2 - ((at + (i2 - sums[at]) / (sums[at + 1] - sums[at])) / 720) * TAU);
  }
  angles.push(angles[0] - TAU);
  return angles.reverse();
};

const goldSpot = (share: number): Vec2 => [0.5, 3 + lerp(0.83, 0.965, share)];

const LEAD_SPOT: Vec2 = [1.336, 3.633];

const PALE_SPOT: Vec2 = [1.47, 0.86];

const rimSpot = (height: number): Vec2 => {
  if (height > 0.72) {
    return [1.492, 3.773];
  }
  return height > 0.3 ? goldSpot(0.93) : PALE_SPOT;
};

const carveEye = (knotMesh: Mesh, eye: EyeKnot, high: boolean, glow?: Meshes) => {
  const at = eyeSurface(eye);
  const { n } = eyeFrame(eye);
  const inner = 1.02;
  const values = lashAngles(eye, high);
  const values2 = values.flatMap((angle, index) => (index ? [(values[index - 1] + angle) / 2, angle] : [angle]));
  const lidDepth = (angle: number) => 0.03 - 0.3 * (lidRadius(angle, eye.hood) - 1.08) * eye.b;
  const polar = (angle: number, radius: number, depth: number): Vec3 =>
    at(cos(angle) * radius, sin(angle) * radius, depth);
  const lidPoint = (angle: number, share: number): Vec3 =>
    polar(angle, lerp(inner, lidRadius(angle, eye.hood), share), lerp(0.03, lidDepth(angle), share));
  const rows = high ? 6 : 3;
  knotMesh.sheet(
    values2.length - 1,
    rows,
    (around, up) => {
      const angle = values2[round(around * (values2.length - 1))];
      const radius = lidRadius(angle, eye.hood);
      const angle2 = up * 1.6;
      const swell = lerp(min(eye.swell, 0.08), eye.swell, browShare(angle)) * sin(min(angle2, PI / 2));
      const start = polar(angle, 1, lidDepth(angle) - 0.7 * (1 - cos(angle2)));
      const partAt = (axis: number) =>
        start[axis] +
        (polar(angle, radius, 0)[axis] - polar(angle, 1, 0)[axis]) +
        swell * (at(cos(angle) / eye.a, sin(angle) / eye.b, 0)[axis] - eye.at[axis]);
      return [partAt(0), partAt(1), partAt(2)];
    },
    { flip: true, uClosed: true, uv: (around: number, up: number): Vec2 => [around * TAU * eye.a, up * 0.6] }
  );
  const point = at(0, 0, 0);
  for (let i = 1; i < values.length; i++) {
    const from = values[i - 1];
    const to = values[i];
    const angle = (from + to) / 2;
    const cutFrom = angle - ((to - from) / 2) * eye.cut;
    const cutTo = angle + ((to - from) / 2) * eye.cut;
    const cutDepth = -(0.03 + 0.13 * browShare(angle) ** 1.5) * (eye.b > 1 ? 1.9 : eye.b > 0.6 ? 1 : 0.7);
    const tipAngle = angle + 0.3 * (to - from) * cos(angle);
    const towardsTip = (angle2: number) => lerp(angle, tipAngle, 0.35) + (angle2 - angle) * 0.42;
    const point2 = lidPoint(cutFrom, 0);
    const point3 = polar(angle, inner, cutDepth);
    const point4 = lidPoint(cutTo, 0);
    const point5 = lidPoint(tipAngle, lerp(0.3, 0.97, browShare(angle) ** 0.7));
    const lit = glow && sin(angle) < 0.1;
    const mesh = lit ? (sin(angle) < -0.25 ? glow.rim : glow.soft) : knotMesh;
    const addFace = (points: Vec3[], point: Vec3, share = 0.3) =>
      mesh.flat(
        points,
        point,
        lit ? points.map((_, index) => goldSpot(index === points.length - 1 ? 0.5 : share)) : undefined
      );
    if (high && !lit) {
      const point = lidPoint(towardsTip(cutFrom), 0.42);
      const point6 = polar(towardsTip(angle), lerp(inner, lidRadius(angle, eye.hood), 0.42), cutDepth * 0.5);
      const point7 = lidPoint(towardsTip(cutTo), 0.42);
      addFace([point2, point3, point6, point], n);
      addFace([point3, point4, point7, point6], n);
      addFace([point, point6, point5], n);
      addFace([point6, point7, point5], n);
      knotMesh.flat([lidPoint(from, 0), point2, point, point5, lidPoint(from, 1)], n);
      knotMesh.flat([point4, lidPoint(to, 0), lidPoint(to, 1), point5, point7], n);
    } else {
      addFace([point2, point3, point5], n);
      addFace([point3, point4, point5], n);
      knotMesh.flat([lidPoint(from, 0), point2, point5, lidPoint(from, 1)], n);
      knotMesh.flat([point4, lidPoint(to, 0), lidPoint(to, 1), point5], n);
    }
    knotMesh.flat([lidPoint(from, 1), point5, lidPoint(angle, 1)], n);
    knotMesh.flat([point5, lidPoint(to, 1), lidPoint(angle, 1)], n);
    const innerRim = (angle: number): Vec3 => polar(angle, 0.97, lerp(-0.11, -0.24, browShare(angle)));
    const points: Vec3[] = [lidPoint(from, 0), point2, point3, point4, lidPoint(to, 0), innerRim(to), innerRim(from)];
    const point6 = subtract(point, polar(angle, 1, 0));
    if (glow && sin(angle) < 0) {
      glow.rim.flat(points, point6);
    } else if (glow && sin(angle) < 0.5) {
      const [spot, spot2] = [from, to].map((angle) => goldSpot(smoothstep(-0.1, 0.5, sin(angle))));
      glow.soft.flat(points, point6, [spot, spot, spot, spot2, spot2, spot2, spot]);
    } else {
      knotMesh.flat(points, point6);
    }
  }
};

const glazeEye = (mesh: Mesh, eye: EyeKnot, high: boolean, bulge: number, cell = 0) => {
  const at = eyeSurface(eye);
  const length = high ? 32 : 16;
  const center = 0.08;
  const surface = (angle: number, radius: number): Vec3 =>
    at(cos(angle) * radius, sin(angle) * radius, bulge * Math.sqrt(1.07 - (radius / 1.03) ** 2) - 0.05);
  const uvAt = (angle: number, radius: number): Vec2 => [
    cell + 0.5 + (cos(angle) * radius) / 2.08,
    0.5 + (sin(angle) * radius) / 2.08
  ];
  const radiusAt = (share: number) => lerp(1.03, center, share);
  mesh.sheet(length, high ? 4 : 2, (around, up) => surface(around * TAU, radiusAt(up)), {
    uClosed: true,
    uv: (around: number, up: number): Vec2 => uvAt(around * TAU, radiusAt(up))
  });
  const values = Array.from({ length }, (_, index) => (index / length) * TAU);
  mesh.flat(
    values.map((angle) => surface(angle, center)),
    eyeFrame(eye).n,
    values.map((angle) => uvAt(angle, center))
  );
  return mesh;
};

const blindEye = (knotMesh: Mesh, darkMesh: Mesh, eye: EyeKnot, high: boolean) => {
  const at = eyeSurface(eye);
  const columns = high ? 36 : 16;
  const center = 0.1;
  const surface = (angle: number, i: number): Vec3 =>
    at(
      cos(angle) * i,
      sin(angle) * i,
      -lerp(0.2, lerp(0.09, 0.22, browShare(angle)), smoothstep(0.1, 1, i)) - 0.02 * (1 - i)
    );
  const radiusAt = (share: number) => lerp(0.98, center, share);
  knotMesh.sheet(columns, high ? 5 : 2, (around, up) => surface(around * TAU, radiusAt(up)), { uClosed: true });
  darkMesh.flat(
    Array.from({ length: 12 }, (_, index) => surface((index / 12) * TAU, center)),
    eyeFrame(eye).n
  );
};

const pupilSize = (eye: EyeKnot): Vec3 => (eye.b > 0.6 ? [0.62, 0.7, 0.1] : [0.72, 0.76, 0.13]);

const eyeEmblem = (emblemMesh: Mesh, eye: EyeKnot, high: boolean, cell?: number) => {
  const at = eyeSurface(eye);
  const proud = cell === undefined ? 0 : 0.012;
  const [halfWidth, halfHeight, drop] = pupilSize(eye);
  const bulge = 0.36 * eye.b;
  return emblemMesh.sheet(
    high ? 18 : 10,
    high ? 3 : 2,
    (around, share) => {
      const angle = around * TAU;
      const radius = lerp(1, 0.02, share);
      return at(
        cos(angle) * radius * halfWidth,
        sin(angle) * radius * halfHeight - drop,
        proud - 0.12 + bulge * (1 - radius * radius)
      );
    },
    {
      uClosed: true,
      uv: (around: number, share: number): Vec2 => {
        const angle = around * TAU;
        const radius = lerp(1, 0.02, share);
        return cell === undefined
          ? [PALE_SPOT[0] + cos(angle) * radius * 0.012, PALE_SPOT[1] + sin(angle) * radius * 0.012]
          : [cell + 0.5 + cos(angle) * radius * 0.46, 3.5 + sin(angle) * radius * 0.46];
      }
    }
  );
};

const EYE_LEADS: Vec2[][] = [
  [
    [-0.94, 0.34],
    [0, 0.64],
    [0.93, 0.36]
  ],
  [
    [-0.98, -0.12],
    [0, 0.25],
    [0.97, -0.2]
  ],
  [
    [-0.98, -0.16],
    [0, -0.37],
    [0.73, -0.67]
  ],
  [
    [-0.75, -0.64],
    [0.01, -0.35],
    [0.98, -0.17]
  ],
  [
    [-0.32, 0.94],
    [-0.2, 0.29],
    [-0.74, -0.66]
  ],
  [
    [0.55, 0.82],
    [0.27, 0.29],
    [0.31, -0.94]
  ],
  [
    [-0.55, 0.82],
    [-0.12, 0.05],
    [0.72, -0.68]
  ],
  [
    [-0.08, 0.99],
    [0.12, 0.17],
    [0.25, -0.96]
  ]
];

const EYE_VEINS: Vec2[][] = [
  [
    [-0.7, 0.68],
    [0.2, 0.42],
    [0.95, -0.25]
  ],
  [
    [0.2, 0.97],
    [-0.45, 0.3],
    [-0.9, -0.4]
  ],
  [
    [0.4, 0.9],
    [0.72, 0.1],
    [0.45, -0.88]
  ]
];

const lampEye = (emblemMesh: Mesh, lampMesh: Mesh, eye: EyeKnot, high: boolean) => {
  const at = eyeSurface(eye);
  const { n } = eyeFrame(eye);
  const large = eye.b > 0.6;
  const sides = high ? 24 : 12;
  const [halfWidth, halfHeight, drop] = pupilSize(eye);
  const lensSize = 0.95;
  const bulge = 0.5 * eye.b;
  const lensAt = (x: number, y: number): Vec3 =>
    at(x * lensSize, y * lensSize, 0.01 + bulge * Math.sqrt(max(0, 1 - x * x - y * y)));
  const rims: [(angle: number) => Vec3, (angle: number) => Vec3] = [
    (angle) => at(cos(angle) * 0.97, sin(angle) * 0.97, lerp(-0.11, -0.24, browShare(angle))),
    (angle) => at(cos(angle) * halfWidth * 0.98, sin(angle) * halfHeight * 0.98 - drop, -0.14)
  ];
  eyeEmblem(emblemMesh, eye, high);
  for (let i = 0; i < sides; i++) {
    const from = (i / sides) * TAU;
    const to = ((i + 1) / sides) * TAU;
    const angle = (from + to) / 2;
    const points: Vec3[] = [rims[0](from), rims[0](to), rims[1](to), rims[1](from)];
    if (sin(angle) < -0.35) {
      lampMesh.flat(points, n);
    } else {
      emblemMesh.flat(
        points,
        n,
        [0, 1, 2, 3].map(() => rimSpot(sin(angle)))
      );
    }
  }
  const addLead = (points: Vec3[], points2: Vec3[], z_2: number, spot: Vec2 = LEAD_SPOT) => {
    for (let i = 1; i < points.length; i++) {
      const point = normalize(subtract(points[i], points[i - 1]));
      const [point2, point3] = [points2[i - 1], points2[i]].map((point2) => normalize(cross(point, point2)));
      emblemMesh.flat(
        [
          add(points[i - 1], point2, -z_2),
          add(points[i], point3, -z_2),
          add(points[i], point3, z_2),
          add(points[i - 1], point2, z_2)
        ],
        points2[i],
        [spot, spot, spot, spot]
      );
    }
  };
  const values = Array.from({ length: sides + 1 }, (_, index) => (index / sides) * TAU);
  const width = large ? 0.006 : 0.005;
  addLead(
    values.map((angle) => lensAt(cos(angle), sin(angle))),
    values.map(() => n),
    width,
    LEAD_SPOT
  );
  const curvedLead = (outline: Vec2[], width2: number, spot: Vec2, scale = 0) => {
    const curve = new CatmullRomCurve3(outline.map(([x, y]) => new Vector3(x, y, 0)));
    const outline2 = curve.getPoints(high ? 7 : 4).map(({ x, y }): Vec2 => {
      const size = max(1, hypot(x, y) / 0.99);
      return [x / size, y / size];
    });
    const points = outline2.map(([x, y]) =>
      normalize(
        add(
          add([0, 0, 0], subtract(at(x / eye.a / eye.a, y / eye.b / eye.b, 0), eye.at)),
          n,
          Math.sqrt(1 - x * x - y * y) / bulge
        )
      )
    );
    addLead(
      outline2.map(([x, y], index) => add(lensAt(x, y), points[index], scale)),
      points,
      width2,
      spot
    );
  };
  const outlines = large
    ? EYE_LEADS
    : high
      ? EYE_LEADS.filter((_, index) => index !== 1 && index !== 6)
      : EYE_LEADS.slice(2, 5);
  for (const outline of outlines) {
    curvedLead(outline, high ? (large ? 0.0055 : 0.0045) : 0.011, LEAD_SPOT);
  }
  if (high && large) {
    for (const outline of EYE_VEINS) {
      curvedLead(outline, 0.005, goldSpot(0.93), -0.012);
    }
  }
};

const eyeCover = (sheerMesh: Mesh, eye: EyeKnot, high: boolean) => {
  const at = eyeSurface(eye);
  const bulge = 0.5 * eye.b - 0.012;
  return sheerMesh.sheet(
    high ? 14 : 8,
    high ? 3 : 2,
    (around, share) => {
      const angle = around * TAU;
      const sine = sin((lerp(1, 0.02, share) * PI) / 2);
      return at(cos(angle) * sine * 0.95, sin(angle) * sine * 0.95, 0.01 + bulge * Math.sqrt(max(0, 1 - sine * sine)));
    },
    { uClosed: true }
  );
};

const addKnot = (knotMesh: Mesh, outline: Vec2[], spot: Vec2, eyes: EyeKnot[], high: boolean, shift = 0) => {
  const outline2 = high ? outline : outline.filter((_, index) => index % 4 === 0 || index === outline.length - 1);
  const frames = eyes.map((eye): { e: EyeKnot; n: Vec3; u: Vec3; v: Vec3 } => ({
    e: eye,
    ...eyeFrame(eye)
  }));
  return knotMesh.sheet(
    high ? 60 : 18,
    outline2.length - 1,
    (around, up) => {
      const row = up * (outline2.length - 1);
      const [radius, y2] = outline2[round(row)];
      const x = cos(around * TAU) * radius;
      const z = -sin(around * TAU) * radius;
      let point: Vec3 = [x + shift, y2 + (x * spot[0] + z * spot[1]) * (1 - up), z];
      for (const { e, n, u, v } of frames) {
        const point2 = subtract(point, e.at);
        const value = hypot(dot(point2, u) / e.a, dot(point2, v) / e.b);
        const z = dot(point2, n) + 0.26;
        if (z > 0 && value < 2.1) {
          point = add(point, n, -z * smoothstep(2.1, 1.15, value));
        }
      }
      return point;
    },
    { uClosed: true, uv: (around: number, _: number, point: Vec3): Vec2 => [around * TAU * outline[6][0], point[1]] }
  );
};

const knotProfile = (neck: number, widest: number, foot: number, top: number, turnAt: number): Vec2[] =>
  evenSteps(0, 1, 24).map((share): Vec2 => {
    const swell =
      share < turnAt ? cos(((1 - share / turnAt) * PI) / 2) : cos((((share - turnAt) / (1 - turnAt)) * PI) / 2);
    return [
      share < turnAt ? lerp(neck, widest, swell ** 0.8) : max(0.02, widest * swell ** 0.62),
      lerp(foot, top, share)
    ];
  });

const buildBell = (mesh: Mesh, graniteMesh: Mesh, branchMesh: Mesh, darkMesh: Mesh, bell: BellPlan, high: boolean) => {
  const { ribs, y, crown } = bell;
  const angle = PI / ribs;
  const lowerRadius = (y2: number) => bell.r[0] + ((bell.r[1] - bell.r[0]) * (y2 - y[0])) / (y[1] - y[0]);
  const upperRadius = (y2: number) => bell.r[1] + ((bell.r[2] - bell.r[1]) * (y2 - y[1])) / (y[2] - y[1]);
  const crossingOf = (a: (y2: number) => number, b: (y2: number) => number) => {
    const gap = (z: number) => b(z) / cos(angle) - a(z);
    return y[1] - gap(y[1]) / (gap(y[1] + 1) - gap(y[1]));
  };
  const pinch = crossingOf(lowerRadius, upperRadius);
  const pinch2 = crossingOf(upperRadius, lowerRadius);
  const steps = high ? 8 : 4;
  const at = (angle: number, out: number, across: number, z_2: number): Vec3 => {
    const x = cos(angle) * out - sin(angle) * across;
    const z = sin(angle) * out + cos(angle) * across;
    return [x, z_2 + bell.slant * (x + z) * (1 - smoothstep(y[0], y[1], z_2)), z];
  };
  for (let i = 0; i < ribs; i++) {
    const angle2 = bell.turn + 2 * angle * i;
    const angle3 = angle2 + angle;
    const point: Vec3 = [cos(angle2), 0, sin(angle2)];
    const lowerHalf = (y: number) => lowerRadius(y) * Math.tan(angle);
    const springing = y[0] + (pinch2 - y[0]) * 0.62;
    const points = evenSteps(PI, 2 * PI, steps).map((angle): Vec3 => {
      const y2 = springing + sin(angle) * (springing - y[0]);
      return at(angle2, lowerRadius(y2), cos(angle) * lowerHalf(springing) * 0.985, y2);
    });
    graniteMesh.flat(
      [
        ...points,
        at(angle2, lowerRadius(pinch2), lowerHalf(pinch2), pinch2),
        at(angle2, lowerRadius(pinch), 0, pinch),
        at(angle2, lowerRadius(pinch2), -lowerHalf(pinch2), pinch2)
      ],
      point
    );
    const inwards = (point2: Vec3): Vec3 => add(point2, point, -0.07);
    for (let j = 0; j < steps; j++) {
      const point2 = points[j];
      const point3 = points[j + 1];
      graniteMesh.flat([point2, point3, inwards(point3), inwards(point2)], [-point[0] * 0.2, -1, -point[2] * 0.2]);
      if (high) {
        const point4 = at(angle2, lowerRadius(springing), 0, springing);
        const lip = (point2: Vec3): Vec3 => add(mix3(point2, point4, 0.022), point, 0.005);
        branchMesh.flat([point2, point3, lip(point3), lip(point2)], point);
      }
    }
    darkMesh.flat(
      [
        ...points,
        at(angle2, lowerRadius(pinch2), lowerHalf(pinch2), pinch2),
        at(angle2, lowerRadius(pinch2), -lowerHalf(pinch2), pinch2)
      ].map(inwards),
      [-point[0], 0, -point[2]]
    );
    const point2: Vec3 = [cos(angle3), 0, sin(angle3)];
    const upperHalf = (y: number) => upperRadius(y) * Math.tan(angle);
    const archFoot = y[2] - crown;
    const points2 = evenSteps(0, PI, steps).map((angle): Vec3 => {
      const y2 = archFoot + sin(angle) * crown;
      return at(angle3, upperRadius(y2), cos(angle) * upperHalf(archFoot), y2);
    });
    mesh.flat(
      [
        at(angle3, upperRadius(pinch2), 0, pinch2),
        at(angle3, upperRadius(pinch), upperHalf(pinch), pinch),
        ...points2,
        at(angle3, upperRadius(pinch), -upperHalf(pinch), pinch)
      ],
      point2
    );
  }
  const outline: Vec2[] = [bell.throat, [bell.throat[0], y[0] + 0.1], [lowerRadius(y[1]) * 0.93, y[1]]];
  darkMesh.sheet(
    high ? 30 : 15,
    2,
    (around, up) => {
      const [radius, y2] = outline[round(up * 2)];
      return at(-around * TAU, radius, 0, y2);
    },
    { uClosed: true }
  );
  const capRadius = upperRadius(y[2] - crown) - 0.03;
  branchMesh.lathe(
    0,
    0,
    0,
    [
      [capRadius, y[2] - crown - 0.02],
      [capRadius * 0.985, y[2] - crown * 0.4],
      [capRadius * 0.93, lerp(y[2], y[3], 0.4)],
      [capRadius * 0.78, lerp(y[2], y[3], 0.8)],
      [capRadius * 0.45, y[3]],
      [0.02, y[3] + 0.04]
    ],
    high ? 32 : 16
  );
};

const quadrant = (x: number, z: number) => {
  if (z > 0) {
    return x < 0 ? 0 : 1;
  }
  return x < 0 ? 2 : 3;
};

export const buildKnots = (model: Model) => {
  const { high } = model;
  {
    const knotMesh = createMesh();
    const emblemMesh = createMesh();
    const lampMesh = createMesh();
    const { large, small, stub } = GRANITE_EYES;
    const eyes = [
      large,
      small,
      { ...small, at: [small.at[0], small.at[1], -small.at[2]], look: 0, roll: -small.roll }
    ] satisfies Literal;
    addKnot(knotMesh, knotProfile(0.69, 1.1, 14.85, 18.05, 0.4), [0.08, 0], eyes, high, -0.18);
    for (const eye of eyes) {
      carveEye(knotMesh, eye, high, { rim: lampMesh, soft: emblemMesh });
      lampEye(emblemMesh, lampMesh, eye, high);
    }
    knotMesh.ball(stub.at, stub.r * 0.85, stub.r * 1.1, stub.r, high ? 12 : 8);
    const places = COLUMNS.granite.at.map(turnedAt);
    model.many(MATERIALS.knot, knotMesh, places);
    model.many(MATERIALS.emblem, emblemMesh, places);
    model.many(MATERIALS.lamp, lampMesh, places);
    const sheerMesh = createMesh();
    for (const spot of COLUMNS.granite.at) {
      for (const eye of eyes) {
        const turn = abs(spot[0]) <= abs(spot[1]) ? (spot[0] < 0 ? 180 : 0) : spot[1] < 0 ? -90 : 90;
        eyeCover(sheerMesh, { ...eye, at: toRoom(spot, eye.at), look: eye.look + turn }, high);
      }
    }
    model.add(MATERIALS.sheer, sheerMesh);
    for (const [z, cell] of [
      [-7.5, 2],
      [7.5, 3]
    ]) {
      model.add(
        MATERIALS.emblem,
        eyeEmblem(createMesh(), { ...large, at: limbPoint([-22.5, z], large.at), look: z < 0 ? 0 : 180 }, high, cell)
      );
    }
  }
  {
    const knotMesh = createMesh();
    const darkMesh = createMesh();
    const { glass, blind, stub } = BASALT_EYES;
    const eyes = [
      glass,
      blind,
      { ...blind, at: [blind.at[2], blind.at[1], blind.at[0]], look: 270 - blind.look }
    ] satisfies Literal;
    addKnot(knotMesh, knotProfile(1.06, 1.36, 23.1, 28.6, 0.36), [-0.36, -0.36], eyes, high);
    for (const eye of eyes) {
      carveEye(knotMesh, eye, high);
    }
    for (const eye of eyes.slice(1)) {
      blindEye(knotMesh, darkMesh, eye, high);
    }
    knotMesh.ball(stub.at, stub.r, stub.r * 0.95, stub.r, high ? 14 : 8);
    model.many(MATERIALS.dark, darkMesh, COLUMNS.porphyry.at.map(mirroredAt));
    model.many(MATERIALS.knot, knotMesh, COLUMNS.porphyry.at.map(mirroredAt));
    for (const [x, z] of COLUMNS.porphyry.at) {
      const point = limbPoint([x, z], glass.at);
      const look = (Math.atan2(x, -z) * 180) / PI;
      model.add(MATERIALS.emblem, glazeEye(createMesh(), { ...glass, at: point, look }, high, 0.3, quadrant(x, z)));
    }
  }
  const bells: ('basalt' | 'ring')[] = ['basalt', 'ring'];
  for (const kind of bells) {
    const mesh = createMesh();
    const branchMesh = createMesh();
    const darkMesh = createMesh();
    const graniteMesh = kind === 'ring' ? createMesh() : mesh;
    const { neck } = COLUMN_HEIGHTS[kind];
    const basalt = kind === 'basalt';
    buildBell(
      mesh,
      graniteMesh,
      branchMesh,
      darkMesh,
      basalt
        ? {
            ribs: 10,
            r: [0.97, 1.22, 1.02],
            throat: [0.72, neck - 0.5],
            y: [neck + 0.3, 20.2, 21.5, 22.3],
            crown: 0.38,
            turn: PI / 4,
            slant: 0.3
          }
        : {
            ribs: 10,
            r: [0.75, 0.985, 0.9],
            throat: [0.58, neck - 0.2],
            y: [neck + 0.12, 16.5, 17.65, 18],
            crown: 0.14,
            turn: 0,
            slant: 0
          },
      high
    );
    const places = COLUMNS[kind].at.map(mirroredAt);
    model.many(basalt ? MATERIALS.basalt : MATERIALS.ring, mesh, places);
    if (graniteMesh !== mesh) {
      model.many(MATERIALS.granite, graniteMesh, places);
    }
    model.many(MATERIALS.branch, branchMesh, places);
    model.many(MATERIALS.dark, darkMesh, places);
  }
  const flares: ('sandstone' | 'outer')[] = ['sandstone', 'outer'];
  for (const kind of flares) {
    const galleryMesh = createMesh();
    const { ribs } = COLUMNS[kind];
    const neck = SHAFTS[kind].neck;
    const foot = kind === 'outer' ? OUTER_TREE.foot - 1.6 : COLUMN_HEIGHTS.sandstone.joint + 0.04;
    const ringAt = (lift: number, outer: number, inner: number): Vec3[] =>
      ringAround([0, foot + lift, 0], UP, ribs * 2, (_, index) => neck * (index % 2 ? inner : outer));
    loft(galleryMesh, [ringAt(0, 0.96, 0.94), ringAt(0.9, 1.1, 1.05), ringAt(2, 1.28, 1.18)]);
    model.many(
      MATERIALS.gallery,
      galleryMesh,
      COLUMNS[kind].at.map(([x, z]) => placed(x, 0, z, 0, [signOf(x), 1, signOf(z)]))
    );
  }
};
