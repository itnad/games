// 색이 적은 그림(단색 배경 + 글자)을 256색 인덱스 PNG로 만든다. 브라우저 캔버스의 PNG는 32비트 색이라
// 1080×1350 공유 카드가 150KB를 넘지만, 팔레트로 줄이면 같은 화면이 수십 KB로 줄어든다.

/**
 * RGBA 픽셀을 최대 maxColors 색 팔레트와 픽셀별 팔레트 번호로 바꾼다. 투명도는 버린다(불투명 그림 전용).
 * 채널당 5비트로 묶은 칸 가운데 많이 쓰인 칸을 팔레트로 고르고, 나머지 칸은 가장 가까운 팔레트 색으로 보낸다.
 * @param {Uint8ClampedArray | Uint8Array} rgba
 * @param {number} [maxColors]
 */
export function quantizeRgba(rgba, maxColors = 256) {
  const pixelCount = rgba.length >> 2;
  const keys = new Uint16Array(pixelCount);
  const counts = new Uint32Array(32768);
  const sums = new Float64Array(32768 * 3);
  for (let pixel = 0, offset = 0; pixel < pixelCount; pixel += 1, offset += 4) {
    const r = rgba[offset]; const g = rgba[offset + 1]; const b = rgba[offset + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    keys[pixel] = key; counts[key] += 1;
    sums[key * 3] += r; sums[key * 3 + 1] += g; sums[key * 3 + 2] += b;
  }
  const used = [];
  for (let key = 0; key < 32768; key += 1) if (counts[key]) used.push(key);
  used.sort((left, right) => counts[right] - counts[left]);
  const chosen = used.slice(0, Math.max(1, Math.min(256, maxColors)));
  const palette = new Uint8Array(chosen.length * 3);
  chosen.forEach((key, index) => {
    for (let channel = 0; channel < 3; channel += 1) palette[index * 3 + channel] = Math.round(sums[key * 3 + channel] / counts[key]);
  });
  const lookup = new Uint8Array(32768);
  chosen.forEach((key, index) => { lookup[key] = index; });
  for (const key of used.slice(chosen.length)) {
    const r = sums[key * 3] / counts[key]; const g = sums[key * 3 + 1] / counts[key]; const b = sums[key * 3 + 2] / counts[key];
    let best = 0; let bestDistance = Infinity;
    for (let index = 0; index < chosen.length; index += 1) {
      const dr = r - palette[index * 3]; const dg = g - palette[index * 3 + 1]; const db = b - palette[index * 3 + 2];
      const distance = dr * dr * 3 + dg * dg * 4 + db * db * 2;
      if (distance < bestDistance) { bestDistance = distance; best = index; }
    }
    lookup[key] = best;
  }
  const indices = new Uint8Array(pixelCount);
  for (let pixel = 0; pixel < pixelCount; pixel += 1) indices[pixel] = lookup[keys[pixel]];
  return { palette, indices };
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index += 1) crc = CRC_TABLE[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let index = 0; index < 4; index += 1) chunk[4 + index] = type.charCodeAt(index);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

/** zlib 압축을 쓸 수 있는 환경(CompressionStream "deflate")인지. */
export function canEncodeIndexedPng() {
  return typeof CompressionStream === "function";
}

/**
 * 팔레트 PNG 바이트를 만든다.
 * @param {number} width
 * @param {number} height
 * @param {Uint8Array} palette RGB 3바이트씩
 * @param {Uint8Array} indices 픽셀별 팔레트 번호(width × height)
 */
export async function encodeIndexedPng(width, height, palette, indices) {
  const raw = new Uint8Array(height * (width + 1));
  for (let row = 0; row < height; row += 1) raw.set(indices.subarray(row * width, (row + 1) * width), row * (width + 1) + 1);
  const compressed = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width); view.setUint32(4, height);
  header[8] = 8; header[9] = 3; // 8비트 팔레트 색
  const parts = [
    Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
    pngChunk("IHDR", header),
    pngChunk("PLTE", palette),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", new Uint8Array(0)),
  ];
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
