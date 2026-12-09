/**
 * 草稿预览工具：把一个 car.js 模块渲染成一张对比图，方便人/agent 直接看图改进。
 *
 * 用法：node scripts/preview-draft.mjs <draft-name>
 *   - 读取 .drafts/<draft-name>/car.js，调用导出的 carSvg(o) 得到 SVG 字符串
 *   - 生成 .drafts/<draft-name>/preview.html（自包含，内联 SVG，file:// 可直接打开）
 *   - 用无头 Edge 截图到 .drafts/<draft-name>/preview.png
 *
 * 约定：car.js 必须导出 carSvg(options) -> string
 *   options = {
 *     body:  'sedan' | 'coupe' | 'wagon' | 'suv' | 'hatch' | 'roadster',
 *     color: '#rrggbb'   车身漆色
 *     light: '#rrggbb'   与主题联动的光晕/灯色
 *     accent:'#rrggbb'   系列强调色
 *     stripe:'m' | 'i' | null   车侧装饰条
 *     spokes: number     轮毂辐条数
 *   }
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const name = process.argv[2];
if (!name) {
  console.error('用法: node scripts/preview-draft.mjs <draft-name>');
  process.exit(1);
}

const dir = path.resolve('.drafts', name);
const entry = path.join(dir, 'car.js');
if (!fs.existsSync(entry)) {
  console.error(`找不到 ${entry}`);
  process.exit(1);
}

const mod = await import(pathToFileURL(entry).href + `?t=${Date.now()}`);
const carSvg = mod.carSvg || mod.default;
if (typeof carSvg !== 'function') {
  console.error('car.js 必须导出函数 carSvg(options) -> string');
  process.exit(1);
}

// 覆盖 6 种车身 + 主要系列配色
const CASES = [
  { label: 'sedan · 宝马蓝（经典）', o: { body: 'sedan', color: '#1c69d4', light: '#1c69d4', accent: '#1c69d4', stripe: null } },
  { label: 'coupe · 熔岩红（M）', o: { body: 'coupe', color: '#b5121b', light: '#e22718', accent: '#e22718', stripe: 'm' } },
  { label: 'wagon · 布鲁克林灰', o: { body: 'wagon', color: '#7d8084', light: '#d6b777', accent: '#d6b777', stripe: null } },
  { label: 'suv · 森林绿（X）', o: { body: 'suv', color: '#2c3a2e', light: '#e8a13c', accent: '#e8a13c', stripe: null } },
  { label: 'hatch · 薄荷青（i）', o: { body: 'hatch', color: '#d8e6e4', light: '#00c9b7', accent: '#00c9b7', stripe: 'i' } },
  { label: 'roadster · 雪山白（Z）', o: { body: 'roadster', color: '#e6e1d3', light: '#f28fa8', accent: '#f28fa8', stripe: null } },
  { label: 'sedan · 纯黑（哑光）', o: { body: 'sedan', color: '#14161c', light: '#7cf2e0', accent: '#00c9b7', stripe: null } },
  { label: 'suv · 香槟金（Alpina）', o: { body: 'suv', color: '#cdb68a', light: '#d6b777', accent: '#d6b777', stripe: null } },
];

let cells = '';
for (const [i, c] of CASES.entries()) {
  let svg = '';
  try {
    svg = carSvg(c.o);
  } catch (err) {
    svg = `<pre style="color:#ff6b6b;font:12px monospace;white-space:pre-wrap">渲染出错:\n${String(err && err.stack ? err.stack : err)}</pre>`;
  }
  cells += `
    <figure class="cell">
      <figcaption>#${i + 1} ${c.label}</figcaption>
      <div class="stage">${svg}</div>
    </figure>`;
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${name} · 车模预览</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 28px;
    background: #0b0b0e; color: #e8e8ec;
    font: 13px/1.6 'Segoe UI', 'Microsoft YaHei', sans-serif;
  }
  h1 { font-size: 15px; letter-spacing: .18em; text-transform: uppercase; color: #8b8b96; margin: 0 0 20px; font-weight: 500; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .cell {
    margin: 0; border: 1px solid rgba(255,255,255,.1); border-radius: 8px;
    background: linear-gradient(180deg, #14141a, #0e0e12); overflow: hidden;
  }
  figcaption {
    padding: 8px 12px; font-size: 11.5px; letter-spacing: .08em; color: #9a9aa5;
    border-bottom: 1px solid rgba(255,255,255,.07); background: rgba(255,255,255,.02);
  }
  .stage { padding: 10px 8px 4px; }
  .stage svg { width: 100%; height: auto; display: block; overflow: visible; }
</style>
</head>
<body>
  <h1>${name} · 车模草稿预览（8 组）</h1>
  <div class="grid">${cells}</div>
</body>
</html>`;

fs.writeFileSync(path.join(dir, 'preview.html'), html, 'utf8');

const png = path.join(dir, 'preview.png');
fs.rmSync(png, { force: true });
const edge = spawn(EDGE, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--hide-scrollbars',
  '--window-size=1320,2600',
  '--virtual-time-budget=3000',
  `--screenshot=${png}`,
  pathToFileURL(path.join(dir, 'preview.html')).href,
], { stdio: 'ignore' });

await new Promise((resolve) => edge.on('exit', resolve));

if (fs.existsSync(png)) {
  const kb = (fs.statSync(png).size / 1024).toFixed(0);
  console.log(`OK  预览已生成: .drafts/${name}/preview.png (${kb} KB)`);
  console.log(`    HTML:      .drafts/${name}/preview.html`);
} else {
  console.error('截图失败：未生成 preview.png');
  process.exit(1);
}
