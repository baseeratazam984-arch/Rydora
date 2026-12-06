import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");
mkdirSync(outDir, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function hex(value) {
  const clean = value.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const DARK = hex("#164E63");
const GOLD = hex("#00BFA6");
const GOLD_LIGHT = hex("#7FE9D8");
const GOLD_DARK = hex("#00BFA6");

function insideRoundedRect(x, y, left, top, right, bottom, radius) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const cx = Math.min(Math.max(x, left + radius), right - radius);
  const cy = Math.min(Math.max(y, top + radius), bottom - radius);
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  let t = length ? ((px - ax) * dx + (py - ay) * dy) / length : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function render(size, { maskable = false } = {}) {
  const ss = 3;
  const S = size * ss;
  const buffer = Buffer.alloc(S * S * 4);

  const margin = maskable ? S * 0.05 : S * 0.055;
  const radius = S * (maskable ? 0.22 : 0.23);
  const left = margin;
  const top = margin;
  const right = S - margin;
  const bottom = S - margin;
  const border = S * 0.018;

  function put(x, y, color, alpha = 1) {
    const index = (y * S + x) * 4;
    buffer[index] = Math.round(color[0]);
    buffer[index + 1] = Math.round(color[1]);
    buffer[index + 2] = Math.round(color[2]);
    buffer[index + 3] = Math.round(alpha * 255);
  }

  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;

      if (!insideRoundedRect(px, py, left, top, right, bottom, radius)) {
        if (maskable) put(x, y, DARK);
        continue;
      }

      put(x, y, DARK);

      const inner = insideRoundedRect(px, py, left + border, top + border, right - border, bottom - border, radius - border);
      if (!inner) {
        put(x, y, GOLD);
        continue;
      }

      const u = px / S;
      const v = py / S;
      const goldColor = mix(GOLD_LIGHT, GOLD_DARK, Math.min(1, Math.max(0, (v - 0.2) / 0.6)));

      // R stem
      const inStem = u >= 0.305 && u <= 0.425 && v >= 0.245 && v <= 0.775;
      // R bowl (ring, left side removed so it connects to stem)
      const bowlX = u - 0.5;
      const bowlY = v - 0.385;
      const bowlDist = Math.hypot(bowlX, bowlY);
      const inBowl =
        bowlDist <= 0.155 &&
        bowlDist >= 0.072 &&
        u >= 0.405 &&
        v >= 0.23 &&
        v <= 0.54;
      // Middle crossbar
      const inBar = u >= 0.405 && u <= 0.535 && v >= 0.455 && v <= 0.535;
      // Diagonal leg
      const legDist = distanceToSegment(u, v, 0.505, 0.5, 0.705, 0.775);
      const inLeg = legDist <= 0.061 && u >= 0.46 && v >= 0.47;

      if (inStem || inBowl || inBar || inLeg) {
        put(x, y, goldColor);
      }
    }
  }

  // Downsample with box filter.
  const output = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const index = ((y * ss + sy) * S + (x * ss + sx)) * 4;
          r += buffer[index];
          g += buffer[index + 1];
          b += buffer[index + 2];
          a += buffer[index + 3];
        }
      }
      const count = ss * ss;
      const index = (y * size + x) * 4;
      output[index] = Math.round(r / count);
      output[index + 1] = Math.round(g / count);
      output[index + 2] = Math.round(b / count);
      output[index + 3] = Math.round(a / count);
    }
  }

  return encodePng(size, size, output);
}

function encodeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const directory = Buffer.alloc(16 * images.length);
  let offset = 6 + 16 * images.length;
  images.forEach((image, index) => {
    const entry = index * 16;
    const dimension = image.size >= 256 ? 0 : image.size;
    directory[entry] = dimension;
    directory[entry + 1] = dimension;
    directory[entry + 2] = 0;
    directory[entry + 3] = 0;
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(image.data.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += image.data.length;
  });

  return Buffer.concat([header, directory, ...images.map((image) => image.data)]);
}

const targets = [
  ["icon-192.png", 192, {}],
  ["icon-512.png", 512, {}],
  ["maskable-512.png", 512, { maskable: true }],
  ["apple-touch-icon.png", 180, { maskable: true }],
  ["icon-96.png", 96, {}],
  ["icon-72.png", 72, {}],
];

for (const [name, size, options] of targets) {
  writeFileSync(join(outDir, name), render(size, options));
  console.log(`generated public/icons/${name} (${size}x${size})`);
}

writeFileSync(
  join(root, "public", "favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="#164E63" stroke="#00BFA6"/><rect x="4" y="4" width="40" height="40" rx="11" fill="none" stroke="#00BFA6" stroke-opacity=".5"/><path d="M16 35V14h10.4a6.6 6.6 0 0 1 0 13.2H20.4" fill="none" stroke="#00BFA6" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M25.2 27.2 34 35" fill="none" stroke="#00BFA6" stroke-width="4.2" stroke-linecap="round"/></svg>`,
);
console.log("generated public/favicon.svg");

writeFileSync(
  join(root, "src", "app", "favicon.ico"),
  encodeIco([48, 32, 16].map((size) => ({ size, data: render(size) }))),
);
console.log("generated src/app/favicon.ico (48/32/16)");
