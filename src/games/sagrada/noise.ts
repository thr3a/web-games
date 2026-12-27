// 彫像の表面をわずかに荒らすためのノイズ。

export const { abs, sqrt, max, min, floor, hypot, sin, cos } = Math;

const NOISE_TABLE = Float32Array.from({ length: 4096 }, (_, index) => {
  const mixed = Math.imul(index + 11, 2654435761) ^ (Math.imul(index + 7, 1597334677) >>> 9);
  return ((Math.imul(mixed ^ (mixed >>> 15), 2246822507) >>> 0) / 4294967296) * 2 - 1;
});

export const valueNoise = (x: number, y: number, z: number) => {
  const whole = floor(x);
  const whole2 = floor(y);
  const whole3 = floor(z);
  const cell = whole * 127 + whole2 * 911 + whole3 * 2741;
  let fx = x - whole;
  let fy = y - whole2;
  let fz = z - whole3;
  fx = fx * (fx * (3 - 2 * fx));
  fy = fy * (fy * (3 - 2 * fy));
  fz = fz * (fz * (3 - 2 * fz));
  const table = NOISE_TABLE;
  const alongX = (index: number) => table[index & 4095] + (table[(index + 127) & 4095] - table[index & 4095]) * fx;
  const near = alongX(cell) + (alongX(cell + 911) - alongX(cell)) * fy;
  const far = alongX(cell + 2741) + (alongX(cell + 3652) - alongX(cell + 2741)) * fy;
  return near + (far - near) * fz;
};
