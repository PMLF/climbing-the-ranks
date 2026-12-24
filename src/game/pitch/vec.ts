/** Small vector maths for the pitch. Metres; y is up. */
export type Vec = readonly [number, number, number];

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: Vec): number => Math.hypot(a[0], a[1], a[2]);
export const distance = (a: Vec, b: Vec): number => length(sub(a, b));
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const normalise = (a: Vec): Vec => scale(a, 1 / (length(a) || 1));
export const mix = (a: Vec, b: Vec, t: number): Vec => add(a, scale(sub(b, a), t));
export const UP: Vec = [0, 1, 0];

/** Adds up any number of vectors, each with its weight. */
export const combine = (...parts: [Vec, number][]): Vec =>
  parts.reduce<Vec>((sum, [v, weight]) => add(sum, scale(v, weight)), [0, 0, 0]);

export const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

/** 0 before `from`, 1 after `to`, with a soft start and end. */
export function smooth(value: number, from: number, to: number): number {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * Bends a two-part limb so that it runs from `from` to `to`, with the middle joint
 * towards `hint`. A target out of reach is brought to the longest natural stretch.
 */
export function bend(
  from: Vec,
  to: Vec,
  upper: number,
  lower: number,
  hint: Vec,
): { joint: Vec; end: Vec } {
  const line = sub(to, from);
  const reach = clamp(length(line), Math.abs(upper - lower) + 0.02, (upper + lower) * 0.997);
  const along = normalise(line);
  const base = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper * upper - base * base));
  const side = normalise(sub(hint, scale(along, dot(hint, along))));
  return {
    joint: combine([from, 1], [along, base], [side, out]),
    end: add(from, scale(along, reach)),
  };
}

/** Joins two moving points without a jerk. Slopes are per second. */
export function join(
  t: number,
  span: number,
  a: number,
  slopeA: number,
  b: number,
  slopeB: number,
): number {
  const s = clamp(t / span, 0, 1);
  const [s2, s3] = [s * s, s * s * s];
  return (
    a * (2 * s3 - 3 * s2 + 1) +
    slopeA * span * (s3 - 2 * s2 + s) +
    b * (3 * s2 - 2 * s3) +
    slopeB * span * (s3 - s2)
  );
}
