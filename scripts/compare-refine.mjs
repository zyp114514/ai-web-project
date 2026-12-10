/** 对比：当前坐标（红）与局部收敛结果（蓝） */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng } from './lib/png.mjs';
import { refineWheelLocal } from './lib/refine.mjs';

const DIR = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');
const geometry = JSON.parse(fs.readFileSync(path.join(DIR, 'wheels.json'), 'utf8'));

const [outName, ...keys] = process.argv.slice(2);
const COLS = 2;
const CELL_W = 540;
const CELL_H = 315;
const rows = Math.ceil(keys.length / COLS);
const W = COLS * CELL_W;
const H = rows * CELL_H;
const sheet = new Uint8Array(W * H * 4);

const setPx = (cx0, cy0, x, y, rgb) => {
  if (x < 0 || y < 0 || x >= CELL_W || y >= CELL_H) return;
  const o = ((cy0 + y) * W + cx0 + x) * 4;
  sheet[o] = rgb[0]; sheet[o + 1] = rgb[1]; sheet[o + 2] = rgb[2]; sheet[o + 3] = 255;
};

const results = [];

keys.forEach((key, index) => {
  const [series, model, paint] = key.split(':');
  const file = path.join(DIR, `body__${series}__${model}__${paint}.png`);
  if (!fs.existsSync(file)) return;
  const img = decodePng(fs.readFileSync(file));
  const { width, height, data } = img;
  const sx = width / CELL_W;
  const sy = height / CELL_H;
  const cx0 = (index % COLS) * CELL_W;
  const cy0 = Math.floor(index / COLS) * CELL_H;

  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      const srcX = Math.min(width - 1, Math.floor(x * sx));
      const srcY = Math.min(height - 1, Math.floor(y * sy));
      const i = (srcY * width + srcX) * 4;
      const o = ((cy0 + y) * W + cx0 + x) * 4;
      sheet[o] = data[i]; sheet[o + 1] = data[i + 1]; sheet[o + 2] = data[i + 2]; sheet[o + 3] = 255;
    }
  }

  const wheels = geometry[key];
  if (!wheels) return;

  const refined = wheels.map((w) =>
    refineWheelLocal(img, { cx: w.x * width, cy: w.y * height, r: w.r * width })
  );
  results.push({ key, before: wheels, after: refined });

  wheels.forEach((w, i) => {
    const cx = (w.x * width) / sx;
    const cy = (w.y * height) / sy;
    const rr = (w.r * width) / sx;
    for (let a = 0; a < Math.PI * 2; a += 0.012) {
      setPx(cx0, cy0, Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), [255, 60, 60]);
    }
    const c2 = refined[i];
    for (let a = 0; a < Math.PI * 2; a += 0.012) {
      setPx(cx0, cy0, Math.round(c2.cx / sx + Math.cos(a) * (c2.r / sx)), Math.round(c2.cy / sy + Math.sin(a) * (c2.r / sy)), [60, 160, 255]);
    }
  });
});

fs.writeFileSync(path.join(OUT, outName), encodePng(W, H, sheet));

for (const r of results) {
  const b = (v) => `(${(v.x).toFixed(3)},${(v.y).toFixed(3)},r${(v.r).toFixed(3)})`;
  const a = (v) => `(${v.cx.toFixed(0)},${v.cy.toFixed(0)},r${v.r.toFixed(0)})`;
  console.log(`${r.key}  原 ${b(r.before[0])} / ${b(r.before[1])}   精修 ${a(r.after[0])} / ${a(r.after[1])}`);
}
console.log('已输出', outName);
