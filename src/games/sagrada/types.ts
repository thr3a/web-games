export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];

export type Lighting = 'daylight' | 'golden' | 'evening';

// 数表を書くときに satisfies で付ける型。[1, 2, 3] を number[] ではなく [number, number, number] として推論させる
export type Literal =
  string | number | boolean | null | undefined | object | [] | [Literal, ...Literal[]] | { [key: string]: Literal };
