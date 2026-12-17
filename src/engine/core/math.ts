// Rolling transforms preserve the index of every input. NaN marks warm-up bars,
// never a tradable value. Partial windows and gaps restart the transforms.
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export const mean = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : NaN);
export function avg(xs: number[], n: number, alpha = 0) {
  const out = Array<number>(xs.length).fill(NaN);
  let length = 0,
    value = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (!Number.isFinite(x)) {
      length = value = 0;
      continue;
    }
    if (length++ < n) {
      value += x;
      if (length < n) continue;
      if (alpha) value /= n;
    } else if (alpha) value += alpha * (x - value);
    else value += x - xs[i - n];
    out[i] = alpha ? value : value / n;
  }
  return out;
}
export const sma = (xs: number[], n: number) => avg(xs, n);
export const ema = (xs: number[], n: number) => avg(xs, n, 2 / (1 + n));
export const wilder = (xs: number[], n: number) => avg(xs, n, 1 / n);
export function wma(xs: number[], n: number) {
  const out = Array<number>(xs.length).fill(NaN);
  let s = 0,
    w = 0,
    length = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (!Number.isFinite(x)) {
      s = w = length = 0;
      continue;
    }
    if (length < n) {
      w += x * ++length;
      s += x;
    } else {
      w += n * x - s;
      s += x - xs[i - n];
    }
    if (length >= n) out[i] = (2 * w) / (n * (n + 1));
  }
  return out;
}
export function hma(xs: number[], n: number) {
  const slow = wma(xs, n);
  return wma(
    wma(xs, Math.max(1, Math.floor(n / 2))).map((v, i) => 2 * v - slow[i]),
    Math.round(Math.sqrt(n)),
  );
}
export function rsiSeries(xs: number[], n = 14) {
  const delta = xs.map((x, i) => x - xs[i - 1]);
  const up = wilder(
    delta.map((x) => Math.max(0, x)),
    n,
  );
  const down = wilder(
    delta.map((x) => Math.max(0, -x)),
    n,
  );
  return up.map((x, i) => (x + down[i] === 0 ? 50 : (100 * x) / (x + down[i])));
}

// A monotone deque gives a linear-time maximum/minimum over long periods.
export function extrema(xs: number[], n: number, high: boolean) {
  const out = Array<number>(xs.length).fill(NaN),
    q: number[] = [];
  let start = 0,
    count = 0;
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i])) {
      q.length = count = start = 0;
      continue;
    }
    while (start < q.length && q[start] <= i - n) start++;
    while (q.length > start && (high ? xs[q[q.length - 1]] <= xs[i] : xs[q[q.length - 1]] >= xs[i]))
      q.pop();
    q.push(i);
    if (++count >= n) out[i] = xs[q[start]];
  }
  return out;
}
export function stochastic(values: number[], highs: number[], lows: number[], n: number) {
  const hi = extrema(highs, n, true),
    lo = extrema(lows, n, false);
  return values.map((x, i) => (hi[i] === lo[i] ? 50 : (100 * (x - lo[i])) / (hi[i] - lo[i])));
}
export function cross(a: number[], b: number[] | number) {
  const i = a.length - 1,
    d = (j: number) => a[j] - (typeof b === "number" ? b : b[j]);
  return d(i) > 0 && d(i - 1) <= 0 ? 1 : d(i) < 0 && d(i - 1) >= 0 ? -1 : 0;
}
