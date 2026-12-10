/**
 * 合成预览：把若干「车型 × 漆面」与三种轮毂合成到一张对比图，人工检查对位。
 * 用法：node scripts/preview-composite.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PIC = path.resolve('src/assets/pictures');
const OUT = path.resolve('comfy-output');
fs.mkdirSync(OUT, { recursive: true });

const geometry = JSON.parse(fs.readFileSync(path.join(PIC, 'geometry.json'), 'utf8'));

const CASES = [
  ['m', 'M3', 'alpine', '19'],
  ['m', 'M3', 'sapphire', '19'],
  ['m', 'M3', 'toronto', '20'],
  ['x', 'X5', 'alpine', '18'],
  ['x', 'X5', 'dravit', '20'],
  ['z', 'Z4', 'alpine', '19'],
  ['classic', '3', 'sapphire', '19'],
  ['i', 'iX', 'isle', '20'],
];

const cells = CASES.map(([series, model, paint, wheel]) => {
  const geo = geometry[`${series}:${model}`];
  const bodyFile = `body__${series}__${model}__${paint}.png`;
  if (!geo || !fs.existsSync(path.join(PIC, bodyFile))) {
    return `<figure class="cell"><figcaption>${series} ${model} ${paint} — 缺素材</figcaption></figure>`;
  }
  return `<figure class="cell">
      <figcaption>${series} · ${model} · ${paint} · 轮毂 ${wheel}</figcaption>
      <div class="stage">
        <img class="bd" src="file:///${path.join(PIC, bodyFile).replace(/\\/g, '/')}">
        ${geo
          .map(
            (g) =>
              `<img class="wh" src="file:///${path.join(PIC, `wheel__${wheel}.png`).replace(/\\/g, '/')}" style="left:${g.x * 100}%;top:${g.y * 100}%;width:${g.r * 2 * 100}%">`
          )
          .join('')}
      </div>
    </figure>`;
}).join('');

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>合成对位检查</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; padding:20px; background:#0b0b0e; color:#ddd; font:13px/1.6 "Segoe UI",sans-serif; }
  h1 { font-size:13px; letter-spacing:.2em; color:#8b8b96; font-weight:500; margin:0 0 16px; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  .cell { margin:0; background:#14141a; border:1px solid rgba(255,255,255,.09); border-radius:8px; overflow:hidden; }
  figcaption { padding:7px 11px; font-size:11.5px; color:#9a9aa5; border-bottom:1px solid rgba(255,255,255,.07); }
  .stage { position:relative; padding:8px; }
  .stage img.bd { display:block; width:100%; height:auto; }
  .stage img.wh { position:absolute; transform:translate(-50%,-50%); }
</style></head><body>
<h1>车体 + 轮毂 合成对位检查（几何按车型共享）</h1>
<div class="grid">${cells}</div>
</body></html>`;

const file = path.join(OUT, 'composite-check.html');
fs.writeFileSync(file, html);

const png = path.join(OUT, 'composite-check.png');
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--window-size=1400,2200', '--virtual-time-budget=4000',
  `--screenshot=${png}`, `file:///${file.replace(/\\/g, '/')}`,
], { stdio: 'ignore' });
await new Promise((r) => edge.on('exit', r));
console.log('saved:', png);
