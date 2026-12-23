/**
 * A smooth curve through timed values. Slopes are limited so that the curve never swings
 * past the values it was given: a knee told to stop at straight does not bend backwards.
 */
export type Keys = readonly (readonly [time: number, value: number])[];

export function curve(keys: Keys): (time: number) => number {
  const times = keys.map(([time]) => time);
  const values = keys.map(([, value]) => value);
  const last = keys.length - 1;
  const gap = (i: number) => times[i + 1]! - times[i]!;
  const slope = (i: number) => (values[i + 1]! - values[i]!) / gap(i);
  const tangents = values.map((_, i) => {
    if (i === 0 || i === last) return 0;
    const before = slope(i - 1);
    const after = slope(i);
    if (before * after <= 0) return 0;
    const w1 = 2 * gap(i) + gap(i - 1);
    const w2 = gap(i) + 2 * gap(i - 1);
    return (w1 + w2) / (w1 / before + w2 / after);
  });
  return (time) => {
    if (time <= times[0]!) return values[0]!;
    if (time >= times[last]!) return values[last]!;
    let i = 0;
    while (time > times[i + 1]!) i++;
    const h = gap(i);
    const t = (time - times[i]!) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * values[i]! +
      (t3 - 2 * t2 + t) * h * tangents[i]! +
      (3 * t2 - 2 * t3) * values[i + 1]! +
      (t3 - t2) * h * tangents[i + 1]!
    );
  };
}
