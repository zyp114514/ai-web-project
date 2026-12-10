/**
 * 极简 PNG 编解码 + 背景移除（纯 Node 实现，仅依赖内置 zlib）。
 * 只支持 8 位深、非隔行的 RGB / RGBA 真彩色 PNG —— ComfyUI 的输出即属此类。
 */
import zlib from 'node:zlib';

/* ------------------------------------------------------------------ */
/* 解码                                                                */
/* ------------------------------------------------------------------ */

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/** 解码为 RGBA（每像素 4 字节） */
export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('不是 PNG');
  let off = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];

  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    off += 12 + len;
  }

  if (bitDepth !== 8) throw new Error(`不支持的位深 ${bitDepth}`);
  if (interlace !== 0) throw new Error('不支持隔行 PNG');
  const srcCh = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!srcCh) throw new Error(`不支持的颜色类型 ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * srcCh;
  const out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  let p = 0;

  for (let y = 0; y < height; y++) {
    const filter = raw[p++];
    const line = raw.subarray(p, p + stride);
    p += stride;
    const cur = new Uint8Array(stride);

    for (let i = 0; i < stride; i++) {
      const a = i >= srcCh ? cur[i - srcCh] : 0;
      const b = prev[i];
      const c = i >= srcCh ? prev[i - srcCh] : 0;
      const x = line[i];
      let v;
      switch (filter) {
        case 0: v = x; break;
        case 1: v = x + a; break;
        case 2: v = x + b; break;
        case 3: v = x + ((a + b) >> 1); break;
        case 4: v = x + paeth(a, b, c); break;
        default: throw new Error(`未知过滤类型 ${filter}`);
      }
      cur[i] = v & 0xff;
    }

    for (let x = 0; x < width; x++) {
      const s = x * srcCh;
      const d = (y * width + x) * 4;
      out[d] = cur[s];
      out[d + 1] = cur[s + 1];
      out[d + 2] = cur[s + 2];
      out[d + 3] = srcCh === 4 ? cur[s + 3] : 255;
    }
    prev = cur;
  }

  return { width, height, data: out };
}

/* ------------------------------------------------------------------ */
/* 编码                                                                */
/* ------------------------------------------------------------------ */

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/** 将 RGBA 编码为 PNG */
export function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------------------------------------------ */
/* 背景移除                                                            */
/* ------------------------------------------------------------------ */

/**
 * 从左/右/上边缘做泛洪，把与背景色接近的连通区域置为透明。
 *
 * 说明：底部边缘通常有车影与轮胎接地，故不从底部取样，
 * 但仍允许泛洪从底部边缘进入，以免车底残留一圈背景。
 */
export function removeBackground({ width, height, data }, { tolerance = 30, feather = true } = {}) {
  const at = (x, y) => (y * width + x) * 4;

  // 取样背景色：四角与上边缘中点的均值
  const samples = [[2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3], [width >> 1, 2]];
  let r = 0, g = 0, b = 0;
  for (const [x, y] of samples) {
    const i = at(x, y);
    r += data[i]; g += data[i + 1]; b += data[i + 2];
  }
  r /= samples.length; g /= samples.length; b /= samples.length;

  const near = (i) =>
    Math.abs(data[i] - r) <= tolerance &&
    Math.abs(data[i + 1] - g) <= tolerance &&
    Math.abs(data[i + 2] - b) <= tolerance;

  const visited = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    if (!near(p * 4)) return;
    visited[p] = 1;
    stack.push(p);
  };

  for (let x = 0; x < width; x++) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y++) { push(0, y); push(width - 1, y); }

  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    const y = (p / width) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  // 背景置透明
  const isBg = visited;
  for (let p = 0; p < width * height; p++) {
    if (isBg[p]) data[p * 4 + 3] = 0;
  }

  if (feather) {
    // 与透明区相邻、且仍然接近背景色的像素给半透明，弱化硬边
    const edges = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        if (isBg[p]) continue;
        const adj =
          (x > 0 && isBg[p - 1]) || (x < width - 1 && isBg[p + 1]) ||
          (y > 0 && isBg[p - width]) || (y < height - 1 && isBg[p + width]);
        if (!adj) continue;
        const i = p * 4;
        const d = Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b);
        if (d < tolerance * 2.2) edges.push(i);
      }
    }
    for (const i of edges) data[i + 3] = 110;
  }

  return { width, height, data };
}

/**
 * 取样图像四角与上边缘中点的平均色，作为纯色背景的估计值。
 * 只读取像素，不修改图像。
 */
export function sampleCornerColor({ width, height, data }) {
  const at = (x, y) => (y * width + x) * 4;
  const samples = [[2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3], [width >> 1, 2]];
  let r = 0, g = 0, b = 0;
  for (const [x, y] of samples) {
    const i = at(x, y);
    r += data[i]; g += data[i + 1]; b += data[i + 2];
  }
  return [Math.round(r / samples.length), Math.round(g / samples.length), Math.round(b / samples.length)];
}

/**
 * 裁掉四周全透明的留白，返回新的 RGBA（保持原图坐标系裁剪） */
export function trimTransparent({ width, height, data }, pad = 8) {
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { width, height, data };

  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const src = ((minY + y) * width + minX) * 4;
    out.set(data.subarray(src, src + w * 4), y * w * 4);
  }
  return { width: w, height: h, data: out };
}
