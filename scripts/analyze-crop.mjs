/**
 * 统计所有车体图中车身的包围盒（相对坐标），用于确定安全的裁切量。
 * 只读取像素，不改图。
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, sampleCornerColor } from './lib/png.mjs';

const DIR = path.resolve('src/assets/pictures');
const files = fs.readdirSync(DIR).filter((f) => f.startsWith('body__') && f.endsWith('.png'));

let minTop = 1;
let minLeft = 1;
let maxBottom = 0;
let maxRight = 0;
const rows = [];

for (const f of files) {
  const img = decodePng(fs.readFileSync(path.join(DIR, f)));
  const [br, bg, bb] = sampleCornerColor(img);
  const { width, height, data } = img;

  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const d = Math.abs(data[i] - br) + Math.abs(data[i + 1] - bg) + Math.abs(data[i + 2] - bb);
      if (d <= 40) continue; // 背景
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) continue;

  const t = y0 / height;
  const b = y1 / height;
  const l = x0 / width;
  const r = x1 / width;
  rows.push({ f, top: +t.toFixed(3), bottom: +b.toFixed(3), left: +l.toFixed(3), right: +r.toFixed(3) });
  minTop = Math.min(minTop, t);
  maxBottom = Math.max(maxBottom, b);
  minLeft = Math.min(minLeft, l);
  maxRight = Math.max(maxRight, r);
}

rows.sort((a, b) => a.top - b.top);
console.log(`共 ${rows.length} 张车体图`);
console.log(`车身最高点 top=${minTop.toFixed(3)}，最低点 bottom=${maxBottom.toFixed(3)}`);
console.log(`水平范围 left=${minLeft.toFixed(3)}，right=${maxRight.toFixed(3)}`);

const byModel = {};
for (const r of rows) {
  const parts = r.f.replace('.png', '').split('__');
  const id = `${parts[1]}:${parts[2]}`;
  if (!byModel[id]) byModel[id] = { top: 1, bottom: 0 };
  byModel[id].top = Math.min(byModel[id].top, r.top);
  byModel[id].bottom = Math.max(byModel[id].bottom, r.bottom);
}

console.log('\n按车型（top 最小 / bottom 最大）：');
for (const [k, v] of Object.entries(byModel).sort((a, b) => a[1].top - b[1].top)) {
  const cut = v.top < 0.19 ? '  ← 会被当前裁切切到' : '';
  console.log(`  ${k.padEnd(14)} top=${v.top.toFixed(3)}  bottom=${v.bottom.toFixed(3)}${cut}`);
}
