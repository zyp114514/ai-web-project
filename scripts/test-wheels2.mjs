/**
 * 轮位检测的可视化校验：在图上画出检测到的圆，肉眼确认是否对准车轮。
 * 用法：node scripts/test-wheels2.mjs <文件名> [输出名] ...
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng, sampleCornerColor } from './lib/png.mjs';
import { detectWheels, normalizeWheels } from './lib/wheels.mjs';

const DIR = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const files = args.filter((a) => a.endsWith('.png'));
if (!files.length) {
  console.error('请提供图片文件名');
  process.exit(1);
}

function drawRing(img, cx, cy, r, rgb) {
  const step = 0.02;
  for (let a = 0; a < Math.PI * 2; a += step) {
    for (let t = -1.4; t <= 1.4; t += 0.7) {
      const x = Math.round(cx + Math.cos(a) * (r + t));
      const y = Math.round(cy + Math.sin(a) * (r + t));
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const i = (y * img.width + x) * 4;
      img.data[i] = rgb[0];
      img.data[i + 1] = rgb[1];
      img.data[i + 2] = rgb[2];
      img.data[i + 3] = 255;
    }
  }
  // 十字标记轮心
  for (let t = -8; t <= 8; t++) {
    const xs = [[cx + t, cy], [cx, cy + t]];
    for (const [x, y] of xs) {
      const xi = Math.round(x);
      const yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= img.width || yi >= img.height) continue;
      const i = (yi * img.width + xi) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 40;
      img.data[i + 2] = 40;
      img.data[i + 3] = 255;
    }
  }
}

let ok = 0;
for (const f of files) {
  const file = path.join(DIR, f);
  if (!fs.existsSync(file)) {
    console.log(`${f}  文件不存在`);
    continue;
  }
  const img = decodePng(fs.readFileSync(file));
  const bg = sampleCornerColor(img);
  const found = detectWheels(img, { bg });

  if (!found) {
    console.log(`${f}  未识别`);
    continue;
  }

  const [l, r] = found;
  console.log(
    `${f}  左(${l.cx.toFixed(0)}, ${l.cy.toFixed(0)}, r${l.r.toFixed(0)})  右(${r.cx.toFixed(0)}, ${r.cy.toFixed(0)}, r${r.r.toFixed(0)})  ` +
      `归一化 ${JSON.stringify(normalizeWheels(found, img.width, img.height))}`
  );
  drawRing(img, l.cx, l.cy, l.r, [255, 40, 40]);
  drawRing(img, r.cx, r.cy, r.r, [255, 40, 40]);

  const out = path.join(OUT, `chk-${f}`);
  fs.writeFileSync(out, encodePng(img.width, img.height, img.data));
  ok++;
}

console.log(`\n已输出 ${ok} 张校验图到 comfy-output/`);
