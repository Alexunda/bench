/**
 * The geometry of a schematic resistor, apart from the component so it can be tested.
 */

/** A resistor's zigzag is this long; the rest of the segment is lead. */
const BODY = 36;
const PEAKS = 6;
const AMPLITUDE = 5;

/** The zigzag between two points, centred, with straight leads either side. */
export function resistorPath(x1: number, y1: number, x2: number, y2: number): string {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  // The normal, for the zigzag's sideways excursions.
  const nx = -uy;
  const ny = ux;
  const lead = (length - BODY) / 2;

  const point = (along: number, side: number) =>
    `${(x1 + ux * along + nx * side).toFixed(2)},${(y1 + uy * along + ny * side).toFixed(2)}`;

  const steps = [point(0, 0), point(lead, 0)];
  for (let index = 0; index < PEAKS; index += 1) {
    const side = index % 2 === 0 ? AMPLITUDE : -AMPLITUDE;
    steps.push(point(lead + (BODY * (index + 0.5)) / PEAKS, side));
  }
  steps.push(point(lead + BODY, 0), point(length, 0));
  return `M ${steps.join(' L ')}`;
}
