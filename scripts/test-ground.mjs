/** 接地约束检测的校验：画圆并输出 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng, sampleCornerColor } from './lib/png.mjs';
import { detectWheelsByGround } from './lib/ground.mjs';

const DIR = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');
const priors = JSON.parse(fs.readFileSync(path.join(DIR, 'geometry.json'), 'utf8'));

function drawRing(img, cx, cy, r, rgb) {
  for (let a = 0; a < Math.PI * 2; a += 0.015) {
    const x = Math.round(cx + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r);
    if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
    const i = (y * img.width + x) * 4;
    img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
  }
  for (let t = -10; t <= 10; t++) {
    for (const [x, y] of [[cx + t, cy], [cx, cy + t]]) {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= img.width || yi >= img.height) continue;
      const i = (yi * img.width + xi) * 4;
      img.data[i] = 255; img.data[i + 1] = 40; img.data[i + 2] = 40; img.data[i + 3] = 255;
    }
  }
}

const t0 = Date.now();
let ok = 0;
for (const f of process.argv.slice(2)) {
  const file = path.join(DIR, f);
  if (!fs.existsSync(file)) { console.log(`${f} 不存在`); continue; }
  const img = decodePng(fs.readFileSync(file));
  const bg = sampleCornerColor(img);
  const m = f.match(/^body__([a-z]+)__([A-Za-z0-9]+)__([a-z]+)\.png$/);
  const prior = m ? priors[`${m[1]}:${m[2]}`] : null;
  const rPrior = prior && prior[0] ? prior[0].r * img.width : null;

  const s = Date.now();
  const found = detectWheelsByGround(img, { bg, rPrior });
  const ms = Date.now() - s;
  if (!found) { console.log(`${f}  未识别 (${ms}ms)`); continue; }

  const [l, r] = found;
  console.log(`${f}  左(${l.cx},${l.cy.toFixed(0)},r${l.r.toFixed(0)}) 右(${r.cx},${r.cy.toFixed(0)},r${r.r.toFixed(0)}) 分 ${l.score.toFixed(0)}/${r.score.toFixed(0)} ${ms}ms`);
  drawRing(img, l.cx, l.cy, l.r, [255, 40, 40]);
  drawRing(img, r.cx, r.cy, r.r, [255, 40, 40]);
  fs.writeFileSync(path.join(OUT, `g-${f}`), encodePng(img.width, img.height, img.data));
  ok++;
}
console.log(`\n${ok} 张，${((Date.now() - t0) / 1000).toFixed(1)}s`);
