/**
 * 对照图：把若干张车体图与当前检测到的圆拼成一张网格图，便于一次性核对偏移。
 * 用法：node scripts/contact-sheet.mjs out.png "series:model:paint" ...
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng } from './lib/png.mjs';

const DIR = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');
const geometry = JSON.parse(fs.readFileSync(path.join(DIR, 'wheels.json'), 'utf8'));

const [outName, ...keys] = process.argv.slice(2);
if (!outName || !keys.length) {
  console.error('用法: node scripts/contact-sheet.mjs out.png "series:model:paint" ...');
  process.exit(1);
}

const COLS = 2;
const CELL_W = 540;
const CELL_H = 315;
const rows = Math.ceil(keys.length / COLS);

const sheetW = COLS * CELL_W;
const sheetH = rows * CELL_H;
const sheet = new Uint8Array(sheetW * sheetH * 4);

/** 把源图缩放到单元格内（面积平均），并画上圆 */
function drawCell(key, index) {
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
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      const x0 = Math.floor(x * sx);
      const y0 = Math.floor(y * sy);
      const x1 = Math.min(width, Math.max(x0 + 1, Math.floor((x + 1) * sx)));
      const y1 = Math.min(height, Math.max(y0 + 1, Math.floor((y + 1) * sy)));
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * width + xx) * 4;
          r += data[i]; g += data[i + 1]; b += data[i + 2]; a += data[i + 3];
          n++;
        }
      }
      const o = ((cy0 + y) * sheetW + cx0 + x) * 4;
      sheet[o] = r / n;
      sheet[o + 1] = g / n;
      sheet[o + 2] = b / n;
      sheet[o + 3] = a / n || 255;
    }
  }

  const wheels = geometry[key];
  if (!wheels) return;

  for (const w of wheels) {
    const cx = (w.x * width) / sx;
    const cy = (w.y * height) / sy;
    const rr = (w.r * width) / sx;
    for (let a = 0; a < Math.PI * 2; a += 0.01) {
      for (let t = -1; t <= 1; t += 0.5) {
        const px = Math.round(cx + Math.cos(a) * (rr + t));
        const py = Math.round(cy + Math.sin(a) * (rr + t));
        if (px < 0 || py < 0 || px >= CELL_W || py >= CELL_H) continue;
        const o = ((cy0 + py) * sheetW + cx0 + px) * 4;
        sheet[o] = 255; sheet[o + 1] = 30; sheet[o + 2] = 30; sheet[o + 3] = 255;
      }
    }
    // 十字
    for (let t = -6; t <= 6; t++) {
      for (const [px, py] of [[Math.round(cx + t), Math.round(cy)], [Math.round(cx), Math.round(cy + t)]]) {
        if (px < 0 || py < 0 || px >= CELL_W || py >= CELL_H) continue;
        const o = ((cy0 + py) * sheetW + cx0 + px) * 4;
        sheet[o] = 255; sheet[o + 1] = 30; sheet[o + 2] = 30; sheet[o + 3] = 255;
      }
    }
  }
}

keys.forEach((k, i) => drawCell(k, i));

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, outName), encodePng(sheetW, sheetH, sheet));
console.log(`已输出 ${path.join(OUT, outName)}  (${keys.length} 格，顺序同命令行参数)`);
