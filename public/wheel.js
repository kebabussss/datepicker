// The wheel of fortune for agreed ideas: where it stops and how its slices are drawn.
// Angles are degrees clockwise from the top, where the pointer is; the disc turns clockwise.

/** The slice under the pointer when the disc has turned by `angle`. */
export function sliceAt(angle, count) {
  const under = (((-angle) % 360) + 360) % 360;
  return Math.min(count - 1, Math.floor(under / (360 / count)));
}

/**
 * How far the disc turns, in total, to stop with slice `index` under the pointer:
 * from `current`, `turns` whole turns forward and then on to the slice.
 * `offset` (-1 to 1) moves the stop away from the slice's middle, never as far as its edges.
 */
export function spinTarget(current, index, count, { turns = 5, offset = 0 } = {}) {
  const slice = 360 / count;
  const stop = (index + 0.5 + offset * 0.35) * slice;
  const rest = ((((-stop - current) % 360) + 360) % 360);
  return current + turns * 360 + rest;
}

/** The point on the rim at `angle`, for a circle of radius `r` around 0,0 (y grows downwards, as in SVG). */
export function rimPoint(angle, r) {
  const rad = (angle * Math.PI) / 180;
  return [round(r * Math.sin(rad)), round(-r * Math.cos(rad))];
}

/** The SVG path of slice `index` of `count`: a wedge from the centre. */
export function slicePath(index, count, r) {
  if (count === 1) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  const slice = 360 / count;
  const [x0, y0] = rimPoint(index * slice, r);
  const [x1, y1] = rimPoint((index + 1) * slice, r);
  return `M0 0L${x0} ${y0}A${r} ${r} 0 ${slice > 180 ? 1 : 0} 1 ${x1} ${y1}Z`;
}

/** Slice colours, never the same twice side by side (the last slice also touches the first). */
export function sliceTone(index, count) {
  if (count % 3 === 1 && index === count - 1 && count > 1) return 1;
  return index % 3;
}

/** A label short enough to fit its slice: fewer slices, bigger type, fewer letters. */
export function sliceLabel(text, count) {
  const max = count <= 6 ? 14 : count <= 10 ? 16 : 20;
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

export const labelSize = (count) => (count <= 6 ? 9 : count <= 10 ? 8 : 6.5);

const round = (n) => Math.round(n * 100) / 100;
