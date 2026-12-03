import assert from "node:assert/strict";
import test from "node:test";
import { inflateSync } from "node:zlib";
import { canEncodeIndexedPng, encodeIndexedPng, quantizeRgba } from "../app/indexed-png.js";

function rgbaImage(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const [r, g, b] = paint(x, y); const offset = (y * width + x) * 4;
    data[offset] = r; data[offset + 1] = g; data[offset + 2] = b; data[offset + 3] = 255;
  }
  return data;
}

function readChunks(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = []; let offset = 8;
  while (offset < bytes.length) {
    const length = view.getUint32(offset);
    chunks.push({ type: String.fromCharCode(...bytes.subarray(offset + 4, offset + 8)), data: bytes.subarray(offset + 8, offset + 8 + length) });
    offset += 12 + length;
  }
  return chunks;
}

test("few-color images keep their exact colors in the palette", () => {
  const image = rgbaImage(4, 2, (x) => (x < 2 ? [35, 69, 63] : [255, 249, 234]));
  const { palette, indices } = quantizeRgba(image);
  assert.equal(palette.length, 6);
  const colorAt = (pixel) => Array.from(palette.subarray(indices[pixel] * 3, indices[pixel] * 3 + 3));
  assert.deepEqual(colorAt(0), [35, 69, 63]);
  assert.deepEqual(colorAt(7), [255, 249, 234]);
});

test("colors beyond the palette size map to the nearest kept color", () => {
  // 크게 칠한 두 색과, 그 사이 드문 중간색 하나. 팔레트를 2색으로 제한하면 중간색은 가까운 쪽으로 간다.
  const image = rgbaImage(10, 10, (x, y) => (x === 0 && y === 0 ? [240, 240, 240] : x < 5 ? [0, 0, 0] : [255, 255, 255]));
  const { palette, indices } = quantizeRgba(image, 2);
  assert.equal(palette.length, 6);
  assert.deepEqual(Array.from(palette.subarray(indices[0] * 3, indices[0] * 3 + 3)), [255, 255, 255]);
});

test("encodes a valid 8-bit palette PNG whose pixels round-trip", async () => {
  assert.equal(canEncodeIndexedPng(), true);
  const width = 3; const height = 2;
  const palette = Uint8Array.of(10, 20, 30, 200, 100, 50);
  const indices = Uint8Array.of(0, 1, 0, 1, 1, 0);
  const png = await encodeIndexedPng(width, height, palette, indices);
  assert.deepEqual(Array.from(png.subarray(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const chunks = readChunks(png);
  assert.deepEqual(chunks.map((chunk) => chunk.type), ["IHDR", "PLTE", "IDAT", "IEND"]);
  const header = new DataView(chunks[0].data.buffer, chunks[0].data.byteOffset, 13);
  assert.equal(header.getUint32(0), width);
  assert.equal(header.getUint32(4), height);
  assert.deepEqual(Array.from(chunks[0].data.subarray(8)), [8, 3, 0, 0, 0]);
  assert.deepEqual(Array.from(chunks[1].data), Array.from(palette));
  assert.deepEqual(Array.from(inflateSync(chunks[2].data)), [0, 0, 1, 0, 0, 1, 1, 0]);
});
