/**
 * 对照图 v2：同时画出当前坐标（红圆）与暗块法结果（绿框），便于判断哪种更准。
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng, sampleCornerColor } from './lib/png.mjs';
import { detectWheelsByBlob } from './lib/blob.mjs';

const DIR = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');
const geometry = JSON.parse(fs.readFileSync(path.join(DIR, 'wheels.json'), 'utf8'));

const [outName, ...keys] = process.argv.slice(2);
const COLS = 2;
const CELL_W = 540;
const CELL_H = 315;
const rows = Math.ceil(keys.length / COLS);
const sheetW = COLS * CELL_W;
const sheetH = rows * CELL_H;
const sheet = new Uint8Array(sheetW * sheetH * 4);

function setPx(cx0, cy0, x, y, rgb) {
  if (x < 0 || y < 0 || x >= CELL_W || y >= CELL_H) return;
  const o = ((cy0 + y) * sheetW + cx0 + x) * 4;
  sheet[o] = rgb[0]; sheet[o + 1] = rgb[1]; sheet[o + 2] = rgb[2]; sheet[o + 3] = 255;
}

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
      const srcX = Math.min(width - 1, Math.floor(x * sx));
      const srcY = Math.min(height - 1, Math.floor(y * sy));
      const i = (srcY * width + srcX) * 4;
      const o = ((cy0 + y) * sheetW + cx0 + x) * 4;
      sheet[o] = data[i]; sheet[o + 1] = data[i + 1]; sheet[o + 2] = data[i + 2]; sheet[o + 3] = 255;
    }
  }

  const wheels = geometry[key];
  if (wheels) {
    for (const w of wheels) {
      const cx = (w.x * width) / sx;
      const cy = (w.y * height) / sy;
      const rr = (w.r * width) / sx;
      for (let a = 0; a < Math.PI * 2; a += 0.01) {
        setPx(cx0, cy0, Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), [255, 40, 40]);
      }
    }
  }

  const bg = sampleCornerColor(img);
  const found = detectWheelsByBlob(img, { bg });
  if (found) {
    for (const b of found) {
      const cx = b.cx / sx;
      const cy = b.cy / sy;
      const hw = (b.w / 2) / sx;
      const hh = (b.h / 2) / sy;
      for (let t = -1; t <= 1; t++) {
        for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
          setPx(cx0, cy0, x, Math.round(cy - hh + t), [0, 210, 90]);
          setPx(cx0, cy0, x, Math.round(cy + hh + t), [0, 210, 90]);
        }
        for (let y = Math.round(cy - hh); y <= Math.round(cy + hh); y++) {
          setPx(cx0, cy0, Math.round(cx - hw + t), y, [0, 210, 90]);
          setPx(cx0, cy0, Math.round(cx + hw + t), y, [0, 210, 90]);
        }
      }
    }
  }
}

keys.forEach((k, i) => drawCell(k, i));
fs.writeFileSync(path.join(OUT, outName), encodePng(sheetW, sheetH, sheet));
console.log('已输出', outName);
