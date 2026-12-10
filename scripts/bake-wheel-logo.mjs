/**
 * 把圆形徽标烘焙进轮毂图中心（直接改像素，输出 PNG）。
 * 运行时因此不需要再叠加任何矢量素材。
 *
 * 用法：node scripts/bake-wheel-logo.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng } from './lib/png.mjs';

const DIR = path.resolve('src/assets/pictures');
const files = fs.readdirSync(DIR).filter((f) => f.startsWith('wheel__') && f.endsWith('.png'));

const BLUE = [28, 105, 212];
const WHITE = [242, 242, 240];
const BLACK = [11, 11, 13];

/** 把徽标画到 (cx, cy)、半径 r 的位置 */
function drawRoundel(img, cx, cy, r) {
  const { width, height, data } = img;
  const x0 = Math.max(0, Math.floor(cx - r - 1));
  const x1 = Math.min(width - 1, Math.ceil(cx + r + 1));
  const y0 = Math.max(0, Math.floor(cy - r - 1));
  const y1 = Math.min(height - 1, Math.ceil(cy + r + 1));

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;

      // 覆盖率，用于边缘抗锯齿
      const cover = Math.min(1, Math.max(0, r - d));

      let color;
      if (d > r * 0.9) color = BLACK;              // 外圈黑边
      else if (d > r * 0.8) color = WHITE;         // 白环
      else if (d > r * 0.72) color = BLACK;        // 内圈细黑线
      else color = dx * dy < 0 ? BLUE : WHITE;     // 蓝白四等分

      const i = (y * width + x) * 4;
      const a = data[i + 3] / 255;
      if (a < 0.05) continue; // 轮外（透明处）不画

      // 与原像素混合
      const mix = cover;
      data[i] = data[i] * (1 - mix) + color[0] * mix;
      data[i + 1] = data[i + 1] * (1 - mix) + color[1] * mix;
      data[i + 2] = data[i + 2] * (1 - mix) + color[2] * mix;
      data[i + 3] = 255;
    }
  }
}

let done = 0;
for (const f of files) {
  const img = decodePng(fs.readFileSync(path.join(DIR, f)));
  const { width, height, data } = img;

  // 找到轮毂实际范围（不透明像素）
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 16) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) continue;

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const wheelR = Math.min(maxX - minX, maxY - minY) / 2;
  const logoR = wheelR * 0.15;

  drawRoundel(img, cx, cy, logoR);

  // 直接覆盖可能失败（文件被其他进程以内存映射方式打开），改为重命名替换
  const target = path.join(DIR, f);
  const tmp = `${target}.new`;
  const bak = `${target}.bak`;
  fs.writeFileSync(tmp, encodePng(width, height, data));
  try {
    fs.renameSync(target, bak);
  } catch {
    /* 允许失败：tmp 仍可覆盖目标 */
  }
  fs.renameSync(tmp, target);
  try {
    fs.unlinkSync(bak);
  } catch {
    /* 旧文件仍被占用时留作 .bak，不影响构建 */
  }

  done++;
  console.log(`${f}  轮心 (${cx.toFixed(0)}, ${cy.toFixed(0)})  轮径 ${(wheelR * 2).toFixed(0)}px  徽标半径 ${logoR.toFixed(1)}px`);
}

console.log(`\n已处理 ${done} 张轮毂图`);
