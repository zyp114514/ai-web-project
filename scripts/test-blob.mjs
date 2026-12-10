/** 暗块检测校验 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng, sampleCornerColor } from './lib/png.mjs';
import { detectWheelsByBlob } from './lib/blob.mjs';

const DIR = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');

function drawBox(img, c, rgb) {
  const x0 = Math.round(c.cx - c.r), x1 = Math.round(c.cx + c.r);
  const y0 = Math.round(c.cy - c.r), y1 = Math.round(c.cy + c.r);
  for (let x = x0; x <= x1; x++) {
    for (const y of [y0, y1]) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const i = (y * img.width + x) * 4;
      img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
    }
  }
  for (let y = y0; y <= y1; y++) {
    for (const x of [x0, x1]) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const i = (y * img.width + x) * 4;
      img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
    }
  }
}

let ok = 0;
for (const f of process.argv.slice(2)) {
  const file = path.join(DIR, f);
  if (!fs.existsSync(file)) { console.log(`${f} 不存在`); continue; }
  const img = decodePng(fs.readFileSync(file));
  const bg = sampleCornerColor(img);
  const found = detectWheelsByBlob(img, { bg });
  if (!found) { console.log(`${f}  未识别`); continue; }
  const [l, r] = found;
  console.log(`${f}  左(${l.cx.toFixed(0)},${l.cy.toFixed(0)},r${l.r.toFixed(0)} ${l.w}x${l.h})  右(${r.cx.toFixed(0)},${r.cy.toFixed(0)},r${r.r.toFixed(0)} ${r.w}x${r.h})`);
  drawBox(img, l, [255, 40, 40]);
  drawBox(found && img, r, [255, 40, 40]);
  fs.writeFileSync(path.join(OUT, `b-${f}`), encodePng(img.width, img.height, img.data));
  ok++;
}
console.log(`${ok} 张`);
