// cat-is-innocent-image
// A flat-shape picture drawn pixel by pixel: an orange cat sits perfectly
// composed beside a smashed blue vase, soil pawprints leading away, one
// leaf on its head and one muddy paw; the only text is the NOT GUILTY sign.
// Writes a deterministic 1024x1024 PNG.
// Node.js built-ins only; no randomness, dates, network or external assets.
import { deflateSync } from "node:zlib";
import { accessSync, constants, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SIZE = 1024;
const SS = 2; // supersample factor; box-downsampled for simple anti-aliasing
const W = SIZE * SS;
const H = SIZE * SS;

type RGBA = readonly [number, number, number, number];
const rgb = (r: number, g: number, b: number): RGBA => [r, g, b, 255];

const px = new Uint8Array(W * H * 4);

function put(x: number, y: number, c: RGBA): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
  px[i + 3] = c[3];
}

// ---- flat-shape helpers; coordinates are in the 1024x1024 design space ----
function fillRect(x: number, y: number, w: number, h: number, c: RGBA): void {
  const x0 = Math.round(x * SS), y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS), y1 = Math.round((y + h) * SS);
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) put(xx, yy, c);
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  const x0 = Math.floor((cx - rx) * SS), x1 = Math.ceil((cx + rx) * SS);
  const y0 = Math.floor((cy - ry) * SS), y1 = Math.ceil((cy + ry) * SS);
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = x0; xx <= x1; xx++) {
      const dx = (xx / SS - cx) / rx;
      const dy = (yy / SS - cy) / ry;
      if (dx * dx + dy * dy <= 1) put(xx, yy, c);
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGBA): void {
  fillEllipse(cx, cy, r, r, c);
}

function roundedRect(x: number, y: number, w: number, h: number, r: number, c: RGBA): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  for (const [cx, cy] of [
    [x + r, y + r], [x + w - r, y + r], [x + r, y + h - r], [x + w - r, y + h - r],
  ] as const)
    fillCircle(cx, cy, r, c);
}

function fillPolygon(points: ReadonlyArray<readonly [number, number]>, c: RGBA): void {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let yy = Math.floor(minY * SS); yy <= Math.ceil(maxY * SS); yy++) {
    for (let xx = Math.floor(minX * SS); xx <= Math.ceil(maxX * SS); xx++) {
      const x = xx / SS, y = yy / SS;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      if (inside) put(xx, yy, c);
    }
  }
}

function fillTriangle(
  a: readonly [number, number],
  b: readonly [number, number],
  d: readonly [number, number],
  c: RGBA,
): void {
  fillPolygon([a, b, d], c);
}

function thickLine(
  x1: number, y1: number, x2: number, y2: number, width: number, c: RGBA,
): void {
  const r = width / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const x0 = Math.floor((Math.min(x1, x2) - r) * SS);
  const x1b = Math.ceil((Math.max(x1, x2) + r) * SS);
  const y0 = Math.floor((Math.min(y1, y2) - r) * SS);
  const y1b = Math.ceil((Math.max(y1, y2) + r) * SS);
  for (let yy = y0; yy <= y1b; yy++) {
    for (let xx = x0; xx <= x1b; xx++) {
      const x = xx / SS, y = yy / SS;
      let t = ((x - x1) * dx + (y - y1) * dy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - (x1 + t * dx), ey = y - (y1 + t * dy);
      if (ex * ex + ey * ey <= r * r) put(xx, yy, c);
    }
  }
}

// ---- palette: warm room, orange cat against a deep teal rug ----
const WALL = rgb(250, 236, 205);
const WALL_SHADE = rgb(240, 219, 180);
const FLOOR = rgb(150, 98, 58);
const FLOOR_DARK = rgb(122, 77, 44);
const RUG = rgb(30, 104, 108);
const RUG_RING = rgb(222, 168, 66);
const ORANGE = rgb(240, 140, 42);
const ORANGE_DARK = rgb(204, 102, 26);
const OUTLINE = rgb(92, 52, 28);
const CREAM = rgb(255, 244, 224);
const WHITE = rgb(255, 255, 255);
const INK = rgb(36, 28, 24);
const PINK = rgb(246, 132, 162);
const PINK_DEEP = rgb(228, 82, 128);
const BLUE = rgb(48, 108, 192);
const BLUE_LIGHT = rgb(116, 172, 230);
const BLUE_DARK = rgb(30, 72, 138);
const SOIL = rgb(98, 63, 38);
const SOIL_DARK = rgb(68, 42, 24);
const SOIL_LIGHT = rgb(134, 94, 58);
const GREEN = rgb(70, 172, 74);
const GREEN_DARK = rgb(42, 120, 52);
const WOOD = rgb(202, 152, 94);
const WOOD_DARK = rgb(138, 96, 54);

// ---- room: cream wall, wooden floor, oval rug ----
fillRect(0, 0, SIZE, 636, WALL);
fillRect(0, 548, SIZE, 88, WALL_SHADE); // wainscot band
fillRect(0, 628, SIZE, 16, WOOD_DARK); // baseboard
fillRect(0, 644, SIZE, SIZE - 644, FLOOR);
for (let i = 0; i < 6; i++) fillRect(0, 702 + i * 56, SIZE, 5, FLOOR_DARK);
for (const x of [150, 380, 610, 840]) fillRect(x, 644, 5, SIZE - 644, FLOOR_DARK);
// soft window-light patch on the wall, upper right
fillPolygon([[700, 60], [964, 60], [964, 330], [790, 330]], rgb(252, 242, 216));

fillEllipse(512, 852, 466, 146, RUG_RING);
fillEllipse(512, 852, 440, 128, RUG);
fillEllipse(512, 852, 392, 104, rgb(36, 118, 120));

// ---- smashed blue vase, spilled soil, fallen flowers (right) ----
// soil mound with deterministic speckle texture
fillEllipse(796, 810, 180, 56, SOIL);
fillEllipse(744, 784, 112, 42, SOIL);
fillEllipse(848, 788, 98, 38, SOIL_DARK);
for (let i = 0; i < 46; i++) {
  const x = 646 + ((i * 67) % 300);
  const y = 764 + ((i * 41) % 78);
  fillCircle(x, y, 4 + (i % 3) * 2, i % 2 ? SOIL_LIGHT : SOIL_DARK);
}
fillCircle(688, 806, 17, SOIL_DARK);
fillCircle(896, 818, 14, SOIL_DARK);

// bold triangular shards with white glaze highlights
fillPolygon([[656, 820], [740, 692], [800, 814]], BLUE); // main body shard
fillPolygon([[696, 820], [750, 732], [790, 820]], BLUE_LIGHT);
thickLine(716, 780, 748, 716, 12, WHITE);
fillPolygon([[808, 820], [910, 718], [944, 828]], BLUE_DARK); // neck shard
fillPolygon([[848, 820], [906, 754], [930, 828]], BLUE);
thickLine(874, 796, 902, 750, 10, WHITE);
fillPolygon([[600, 834], [662, 774], [688, 842]], BLUE_LIGHT); // small shard
fillPolygon([[928, 856], [984, 812], [998, 864]], BLUE); // small shard
fillPolygon([[724, 856], [772, 818], [796, 862]], BLUE_DARK); // small shard
fillEllipse(758, 692, 50, 17, BLUE_DARK); // tipped vase mouth
fillEllipse(758, 692, 35, 11, INK);

// fallen pink flowers lying in the soil
function flower(cx: number, cy: number, r: number): void {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    fillCircle(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.68, r * 0.74, PINK);
  }
  fillCircle(cx, cy, r * 0.56, RUG_RING);
  fillCircle(cx, cy, r * 0.3, PINK_DEEP);
}
thickLine(740, 712, 656, 786, 10, GREEN_DARK);
thickLine(818, 726, 900, 796, 10, GREEN_DARK);
thickLine(786, 752, 806, 830, 9, GREEN_DARK);
flower(640, 800, 33);
flower(912, 812, 37);
flower(812, 852, 28);

// ---- the cat: large, upright, perfectly composed, left of centre ----
// dark silhouette pass first, so the shape reads at thumbnail size
fillEllipse(356, 648, 182, 224, OUTLINE);
fillCircle(356, 388, 170, OUTLINE);
fillTriangle([232, 368], [268, 196], [362, 322], OUTLINE);
fillTriangle([480, 368], [444, 196], [350, 322], OUTLINE);

// tail curled neatly around the base, striped
for (let i = 0; i <= 28; i++) {
  const t = i / 28;
  const a = Math.PI * (0.98 - 0.9 * t);
  const x = 356 + Math.cos(a) * 208;
  const y = 820 + Math.sin(a) * 54;
  fillCircle(x, y, 34, OUTLINE);
}
for (let i = 0; i <= 28; i++) {
  const t = i / 28;
  const a = Math.PI * (0.98 - 0.9 * t);
  const x = 356 + Math.cos(a) * 208;
  const y = 820 + Math.sin(a) * 54;
  fillCircle(x, y, 27, i % 7 < 3 ? ORANGE_DARK : ORANGE);
}

// body, chest and haunches
fillEllipse(356, 648, 172, 216, ORANGE);
fillEllipse(356, 686, 106, 154, CREAM);
fillEllipse(216, 802, 78, 60, ORANGE);
fillEllipse(496, 802, 78, 60, ORANGE);
for (const y of [556, 604, 652]) {
  thickLine(212, y, 272, y + 18, 16, ORANGE_DARK);
  thickLine(500, y, 440, y + 18, 16, ORANGE_DARK);
}

// front legs side by side: one paw white and clean, one still muddy
roundedRect(276, 680, 56, 154, 26, ORANGE);
roundedRect(380, 680, 56, 154, 26, ORANGE);
fillEllipse(304, 842, 48, 28, WHITE); // clean paw
for (const dx of [-18, 0, 18]) thickLine(304 + dx, 824, 304 + dx, 844, 5, INK);
fillEllipse(408, 842, 48, 28, SOIL); // muddy paw
fillCircle(384, 830, 16, SOIL_DARK);
fillCircle(432, 852, 13, SOIL_DARK);
fillCircle(408, 806, 15, SOIL); // soil smeared up the leg
fillCircle(396, 772, 10, SOIL_DARK);
fillCircle(422, 742, 8, SOIL);

// upright ears with pink inners
fillTriangle([242, 360], [276, 210], [360, 322], ORANGE);
fillTriangle([470, 360], [436, 210], [352, 322], ORANGE);
fillTriangle([270, 336], [290, 252], [338, 316], PINK);
fillTriangle([442, 336], [422, 252], [374, 316], PINK);

// head, muzzle, stripes
fillCircle(356, 388, 160, ORANGE);
fillEllipse(356, 456, 100, 74, CREAM);
for (const dx of [-54, 0, 54]) thickLine(356 + dx, 244, 356 + dx, 296, 15, ORANGE_DARK);
thickLine(208, 424, 264, 436, 13, ORANGE_DARK);
thickLine(504, 424, 448, 436, 13, ORANGE_DARK);

// big round plain eyes staring straight at the camera
for (const cx of [294, 418]) {
  fillCircle(cx, 390, 45, WHITE);
  fillCircle(cx, 395, 27, INK);
  fillCircle(cx - 10, 380, 10, WHITE);
}
// raised, innocent brows
thickLine(254, 324, 334, 310, 12, ORANGE_DARK);
thickLine(458, 324, 378, 310, 12, ORANGE_DARK);

// nose, small mouth, whiskers
fillTriangle([334, 450], [378, 450], [356, 474], PINK_DEEP);
thickLine(356, 474, 356, 488, 6, INK);
thickLine(356, 488, 330, 500, 6, INK);
thickLine(356, 488, 382, 500, 6, INK);
for (const s of [-1, 1]) {
  thickLine(356 + s * 74, 456, 356 + s * 178, 438, 5, WHITE);
  thickLine(356 + s * 74, 476, 356 + s * 172, 484, 5, WHITE);
}

// one green leaf stuck on top of the head
fillPolygon([[350, 236], [404, 150], [488, 124], [470, 212], [398, 250]], GREEN);
thickLine(362, 236, 468, 142, 8, GREEN_DARK);
thickLine(352, 238, 340, 264, 8, GREEN_DARK);
fillCircle(430, 178, 7, GREEN_DARK);

// ---- muddy pawprints trailing from the vase, past the cat ----
function pawprint(cx: number, cy: number, s: number, flip: number): void {
  fillEllipse(cx, cy, 19 * s, 14 * s, SOIL);
  for (const [dx, dy] of [[-20, -15], [-7, -22], [8, -22], [20, -14]] as const)
    fillCircle(cx + dx * s * flip, cy + dy * s, 7 * s, SOIL);
}
pawprint(652, 878, 1.05, 1);
pawprint(562, 902, 1.1, -1);
pawprint(468, 876, 1.05, 1);
pawprint(378, 904, 1.12, -1);
pawprint(286, 880, 1.05, 1);
pawprint(196, 906, 1.1, -1);

// ---- little wooden sign on the floor in front: NOT GUILTY ----
const GLYPHS: Record<string, string[]> = {
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};
roundedRect(206, 922, 612, 86, 14, OUTLINE); // sign edge
roundedRect(214, 930, 596, 70, 10, WOOD);
thickLine(232, 942, 792, 942, 5, WOOD_DARK);
thickLine(232, 988, 792, 988, 5, WOOD_DARK);
fillCircle(240, 965, 7, WOOD_DARK); // nail heads
fillCircle(784, 965, 7, WOOD_DARK);
{
  const text = "NOT GUILTY";
  const cell = 8;
  const glyphW = 5 * cell, gap = 10;
  const totalW = text.length * glyphW + (text.length - 1) * gap;
  let gx = 512 - totalW / 2;
  const gy = 930 + (70 - 7 * cell) / 2;
  for (const ch of text) {
    const rows = GLYPHS[ch];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (rows[r][col] === "#")
          fillRect(gx + col * cell, gy + r * cell, cell, cell, INK);
    gx += glyphW + gap;
  }
}

// ---- downsample the supersampled buffer to 1024x1024 ----
const out = new Uint8Array(SIZE * SIZE * 4);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const oi = (y * SIZE + x) * 4;
    for (let ch = 0; ch < 4; ch++) {
      let sum = 0;
      for (let dy = 0; dy < SS; dy++)
        for (let dx = 0; dx < SS; dx++)
          sum += px[((y * SS + dy) * W + x * SS + dx) * 4 + ch];
      out[oi + ch] = Math.round(sum / (SS * SS));
    }
  }
}

// ---- PNG encoder: signature, IHDR, IDAT, IEND, table-driven CRC32 ----
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const buf = new Uint8Array(12 + data.length);
  const view = new DataView(buf.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) buf[4 + i] = type.charCodeAt(i);
  buf.set(data, 8);
  view.setUint32(8 + data.length, crc32(buf.subarray(4, 8 + data.length)));
  return buf;
}

const ihdr = new Uint8Array(13);
{
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, SIZE);
  view.setUint32(4, SIZE);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // no interlace
}
const raw = new Uint8Array(SIZE * (1 + SIZE * 4));
for (let y = 0; y < SIZE; y++) {
  raw[y * (1 + SIZE * 4)] = 0; // per-scanline filter: none
  raw.set(out.subarray(y * SIZE * 4, (y + 1) * SIZE * 4), y * (1 + SIZE * 4) + 1);
}
const parts = [
  new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
];
const png = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
{
  let off = 0;
  for (const p of parts) {
    png.set(p, off);
    off += p.length;
  }
}

// ---- output directory: MAKEFUN_OUTPUT_DIR, else /output, else entry dir ----
const entryDir = dirname(fileURLToPath(import.meta.url));
function usable(dir: string): boolean {
  try {
    mkdirSync(dir, { recursive: true });
    accessSync(dir, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
const envDir = process.env.MAKEFUN_OUTPUT_DIR;
const outputDir =
  envDir && usable(envDir) ? envDir : usable("/output") ? "/output" : entryDir;
writeFileSync(join(outputDir, "entry.png"), png);
console.log(`wrote ${join(outputDir, "entry.png")} (${png.length} bytes)`);
