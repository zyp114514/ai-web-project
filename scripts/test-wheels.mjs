/**
 * 轮位检测调试：读一张车体图，标出检测到的车轮位置，输出调试图。
 * 用法：node scripts/test-wheels.mjs <图片路径> [输出路径]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng } from './lib/png.mjs';
import { detectWheels, normalizeWheels } from './lib/wheels.mjs';

const input = process.argv[2];
if (!input) {
  console.error('用法: node scripts/test-wheels.mjs <图片路径> [输出路径]');
  process.exit(1);
}
const output = process.argv[3] || path.join('comfy-output', 'wheels-debug.png');

const img = decodePng(fs.readFileSync(input));
const wheels = detectWheels(img);

if (!wheels) {
  console.log('未检测到车轮（可能车身过暗或构图异常）');
  process.exit(2);
}

const norm = normalizeWheels(wheels, img.width, img.height);
console.log(`图像 ${img.width}x${img.height}`);
wheels.forEach((w, i) => {
  console.log(`  轮 ${i === 0 ? '左' : '右'}: 中心 (${w.cx.toFixed(0)}, ${w.cy.toFixed(0)}) 半径 ${w.r.toFixed(0)}`);
});
console.log('归一化:', JSON.stringify(norm));

// 画标记：红色外圈 + 十字
const { width, height, data } = img;
const put = (x, y, rgb) => {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const i = (y * width + x) * 4;
  data[i] = rgb[0];
  data[i + 1] = rgb[1];
  data[i + 2] = rgb[2];
  data[i + 3] = 255;
};

for (const w of wheels) {
  const steps = Math.ceil(2 * Math.PI * w.r);
  for (let s = 0; s < steps; s++) {
    const a = (s / steps) * Math.PI * 2;
    for (let d = -1; d <= 1; d++) {
      put(Math.round(w.cx + Math.cos(a) * (w.r + d)), Math.round(w.cy + Math.sin(a) * (w.r + d)), [255, 40, 40]);
    }
  }
  for (let k = -6; k <= 6; k++) {
    put(Math.round(w.cx + k), Math.round(w.cy), [255, 220, 0]);
    put(Math.round(w.cx), Math.round(w.cy + k), [255, 220, 0]);
  }
}

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, encodePng(width, height, data));
console.log('调试图已写入:', output);
