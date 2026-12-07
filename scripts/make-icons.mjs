/**
 * Draws Bench's app icon: a slashed zero over a signal-coloured rule, on graphite.
 *
 * The slashed zero is the readout's own numeral (DESIGN.md: a zero must never read as an O),
 * and the rule under it is the readout's provenance mark for "Bench derived this". One geometry
 * is written out twice — as `icon.svg` and rasterised into the PNGs installability needs — so
 * the two can never drift. No image library: signed distances, 4×4 supersampling and a
 * hand-rolled PNG encoder.
 *
 * Run `node scripts/make-icons.mjs` after changing the geometry; the output is committed.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const GROUND = '#12181D';
const SIGNAL = '#35D6C4';

/** All on a 512 grid. */
const ZERO = { x: 256, top: 104, bottom: 360, radius: 82, stroke: 44 };
const SLASH = { from: [197, 335], to: [315, 129], width: 40 };
const RULE = { x: 150, y: 400, width: 212, height: 28 };
const CORNER = 112;

const out = new URL('../apps/web/public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

// --- SVG --------------------------------------------------------------------------------------

function svg({ rounded }) {
  const width = ZERO.radius * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512"${rounded ? ` rx="${CORNER}"` : ''} fill="${GROUND}"/>
  <rect x="${ZERO.x - ZERO.radius}" y="${ZERO.top}" width="${width}" height="${ZERO.bottom - ZERO.top}" rx="${ZERO.radius}" fill="none" stroke="${SIGNAL}" stroke-width="${ZERO.stroke}"/>
  <line x1="${SLASH.from[0]}" y1="${SLASH.from[1]}" x2="${SLASH.to[0]}" y2="${SLASH.to[1]}" stroke="${SIGNAL}" stroke-width="${SLASH.width}" stroke-linecap="round"/>
  <rect x="${RULE.x}" y="${RULE.y}" width="${RULE.width}" height="${RULE.height}" rx="${RULE.height / 2}" fill="${SIGNAL}"/>
</svg>
`;
}

writeFileSync(new URL('icon.svg', out), svg({ rounded: true }));

// --- Raster -----------------------------------------------------------------------------------

const rgb = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

function segmentDistance(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function roundedRectDistance(px, py, x, y, width, height, radius) {
  const qx = Math.abs(px - (x + width / 2)) - (width / 2 - radius);
  const qy = Math.abs(py - (y + height / 2)) - (height / 2 - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/** Signed distance to the glyph, in the 512 grid. */
function glyphDistance(px, py) {
  const axisTop = [ZERO.x, ZERO.top + ZERO.radius];
  const axisBottom = [ZERO.x, ZERO.bottom - ZERO.radius];
  const ring =
    Math.abs(segmentDistance(px, py, axisTop, axisBottom) - ZERO.radius) - ZERO.stroke / 2;
  const slash = segmentDistance(px, py, SLASH.from, SLASH.to) - SLASH.width / 2;
  const rule = roundedRectDistance(
    px,
    py,
    RULE.x,
    RULE.y,
    RULE.width,
    RULE.height,
    RULE.height / 2,
  );
  return Math.min(ring, slash, rule);
}

/**
 * @param size     output pixels
 * @param scale    glyph scale about the centre (maskable icons keep to the safe zone)
 * @param corner   background corner radius in the 512 grid; 0 for full bleed
 */
function raster(size, { scale = 1, corner = CORNER } = {}) {
  const ground = rgb(GROUND);
  const signal = rgb(SIGNAL);
  const pixels = Buffer.alloc(size * size * 4);
  const SAMPLES = 4;

  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      let background = 0;
      let glyph = 0;
      for (let sy = 0; sy < SAMPLES; sy += 1) {
        for (let sx = 0; sx < SAMPLES; sx += 1) {
          const x = ((column + (sx + 0.5) / SAMPLES) / size) * 512;
          const y = ((row + (sy + 0.5) / SAMPLES) / size) * 512;
          if (roundedRectDistance(x, y, 0, 0, 512, 512, corner) <= 0) background += 1;
          const gx = 256 + (x - 256) / scale;
          const gy = 256 + (y - 256) / scale;
          if (glyphDistance(gx, gy) <= 0) glyph += 1;
        }
      }
      const alpha = background / SAMPLES ** 2;
      const mix = glyph / SAMPLES ** 2;
      const offset = (row * size + column) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        pixels[offset + channel] = Math.round(ground[channel] * (1 - mix) + signal[channel] * mix);
      }
      pixels[offset + 3] = Math.round(alpha * 255);
    }
  }
  return png(size, pixels);
}

// --- PNG --------------------------------------------------------------------------------------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let row = 0; row < size; row += 1) {
    rows[row * (size * 4 + 1)] = 0; // no filter
    rgba.copy(rows, row * (size * 4 + 1) + 1, row * size * 4, (row + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync(new URL('icon-192.png', out), raster(192));
writeFileSync(new URL('icon-512.png', out), raster(512));
// Maskable: full bleed, glyph inside the 80% safe circle the platform may crop to.
writeFileSync(new URL('icon-maskable-512.png', out), raster(512, { scale: 0.8, corner: 0 }));
// iOS rounds its own corners and ignores transparency.
writeFileSync(new URL('apple-touch-icon.png', out), raster(180, { scale: 0.85, corner: 0 }));

console.log(
  'Wrote icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png',
);
