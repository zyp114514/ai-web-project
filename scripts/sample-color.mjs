/** 采样指定图片中车身漆面的颜色，输出十六进制色值 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, sampleCornerColor } from './lib/png.mjs';

const file = process.argv[2];
const img = decodePng(fs.readFileSync(path.resolve(file)));
const { width, height, data } = img;
const bg = sampleCornerColor(img);

const hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const isBg = (i) =>
  Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 30;

// 车门区域：避开玻璃（上方）与轮胎（下方），取车身中段
const x0 = Math.round(width * 0.42);
const x1 = Math.round(width * 0.62);
const y0 = Math.round(height * 0.58);
const y1 = Math.round(height * 0.76);

const px = [];
for (let y = y0; y < y1; y++) {
  for (let x = x0; x < x1; x++) {
    const i = (y * width + x) * 4;
    if (isBg(i)) continue;
    px.push([data[i], data[i + 1], data[i + 2]]);
  }
}

const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
px.sort((a, b) => lum(a) - lum(b));

const pick = (p) => px[Math.floor(px.length * p)];
const avg = px.reduce((a, c) => [a[0] + c[0] / px.length, a[1] + c[1] / px.length, a[2] + c[2] / px.length], [0, 0, 0]);

console.log(`样本 ${px.length} 像素（车门区域）`);
console.log(`中位数        ${hex(...pick(0.5))}`);
console.log(`平均值        ${hex(...avg)}`);
console.log(`暗部（10%）   ${hex(...pick(0.1))}`);
console.log(`亮部（90%）   ${hex(...pick(0.9))}`);

const c = pick(0.5);
console.log(`\n色相/饱和度：R=${c[0]} G=${c[1]} B=${c[2]}，蓝偏移 ${(c[2] - Math.max(c[0], c[1])).toFixed(0)}（越大越蓝）`);
