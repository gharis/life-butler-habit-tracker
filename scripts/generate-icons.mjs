import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve('public/icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createPng(size, maskable = false) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * (maskable ? 0.34 : 0.42);
  const innerR = size * (maskable ? 0.25 : 0.31);

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);

      let r = 245, g = 239, b = 226, a = 255;

      if (dist <= outerR && dist >= innerR) {
        r = 180; g = 137; b = 28;
      } else if (dist < innerR) {
        r = 252; g = 251; b = 247;
        const nx = dx / innerR;
        const ny = dy / innerR;
        const d1 = Math.abs(ny - (nx + 0.15)) < 0.16 && nx >= -0.45 && nx <= -0.05;
        const d2 = Math.abs(ny - (-nx + 0.05)) < 0.16 && nx >= -0.08 && nx <= 0.48;
        if (d1 || d2) {
          r = 22; g = 163; b = 74;
        }
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), createPng(192, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), createPng(512, false));
fs.writeFileSync(path.join(outDir, 'maskable-512x512.png'), createPng(512, true));
console.log('Generated PWA PNG icons in public/icons/');