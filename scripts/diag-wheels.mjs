/**
 * 轮位识别诊断：打印一张车体图中所有候选连通块的统计，便于调整阈值。
 * 用法：node scripts/diag-wheels.mjs <图片路径>
 */
import fs from 'node:fs';
import { decodePng } from './lib/png.mjs';

const file = process.argv[2];
if (!file) {
  console.error('用法: node scripts/diag-wheels.mjs <图片路径>');
  process.exit(1);
}

const { width, height, data } = decodePng(fs.readFileSync(file));
console.log(`图像 ${width}x${height}`);

for (const dark of [60, 80, 90, 110, 130]) {
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (data[i + 3] < 40) continue;
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum < dark) mask[p] = 1;
  }

  // 连通域
  const seen = new Uint8Array(width * height);
  const comps = [];
  const stack = [];
  for (let s = 0; s < width * height; s++) {
    if (!mask[s] || seen[s]) continue;
    seen[s] = 1; stack.length = 0; stack.push(s);
    let area = 0, minX = width, maxX = -1, minY = height, maxY = -1;
    while (stack.length) {
      const p = stack.pop();
      const x = p % width, y = (p / width) | 0;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x > 0 && mask[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (x < width - 1 && mask[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (y > 0 && mask[p - width] && !seen[p - width]) { seen[p - width] = 1; stack.push(p - width); }
      if (y < height - 1 && mask[p + width] && !seen[p + width]) { seen[p + width] = 1; stack.push(p + width); }
    }
    comps.push({ area, minX, maxX, minY, maxY });
  }

  const cand = comps
    .map((c) => {
      const w = c.maxX - c.minX + 1;
      const h = c.maxY - c.minY + 1;
      return { ...c, w, h, aspect: +(w / h).toFixed(2), cy: +((c.minY + c.maxY) / 2).toFixed(0), areaPct: +((c.area / (width * height)) * 100).toFixed(2) };
    })
    .filter((c) => c.cy > height * 0.35 && c.areaPct > 0.2)
    .sort((a, b) => b.area - a.area)
    .slice(0, 5);

  console.log(`\n阈值 lum<${dark}：候选 ${comps.length} 个连通域，下半部大块：`);
  for (const c of cand) {
    console.log(`  area=${c.areaPct}%  bbox=${c.w}x${c.h}  aspect=${c.aspect}  cy=${c.cy}  y范围=${c.minY}..${c.maxY}`);
  }
}
