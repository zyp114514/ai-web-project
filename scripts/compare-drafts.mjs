/**
 * 横向对比：把多个车模草稿渲染同一批用例，拼成一张对比图。
 *
 * 用法：node scripts/compare-drafts.mjs [draft1 draft2 ...]
 *   不给参数时，自动扫描 .drafts/*​/car.js
 * 输出：.preview/compare-drafts.html / compare-drafts.png
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT = path.resolve('.preview');

let names = process.argv.slice(2);
if (!names.length) {
  names = fs
    .readdirSync(path.resolve('.drafts'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join('.drafts', d.name, 'car.js')))
    .map((d) => d.name);
}

if (!names.length) {
  console.error('没有找到任何 .drafts/<name>/car.js');
  process.exit(1);
}

const CASES = [
  { label: '轿车 · 宝马蓝', o: { body: 'sedan', color: '#1c69d4', light: '#1c69d4', accent: '#1c69d4', stripe: null, spokes: 10 } },
  { label: '轿跑 · 熔岩红 M', o: { body: 'coupe', color: '#b5121b', light: '#e22718', accent: '#e22718', stripe: 'm', spokes: 5 } },
  { label: 'SUV · 深色', o: { body: 'suv', color: '#2c2a27', light: '#e8a13c', accent: '#e8a13c', stripe: null, spokes: 20 } },
  { label: '敞篷 · 雪山白', o: { body: 'roadster', color: '#e6e1d3', light: '#f28fa8', accent: '#f28fa8', stripe: null, spokes: 10 } },
];

const loaded = [];
for (const name of names) {
  const entry = path.resolve('.drafts', name, 'car.js');
  let carSvg = null;
  let err = '';
  try {
    const mod = await import(pathToFileURL(entry).href + `?t=${Date.now()}`);
    carSvg = mod.carSvg || mod.default;
    if (typeof carSvg !== 'function') err = '未导出 carSvg 函数';
  } catch (e) {
    err = String(e.message || e);
  }
  loaded.push({ name, carSvg, err });
}

const head = loaded.map((d) => `<th>${d.name}</th>`).join('');
const rows = CASES.map((c, ci) => {
  const cells = loaded
    .map((d) => {
      if (!d.carSvg) {
        return `<td><pre style="color:#ff7b7b;font:11px monospace;white-space:pre-wrap">加载失败: ${escapeHtml(d.err)}</pre></td>`;
      }
      let svg = '';
      try {
        svg = d.carSvg({ ...c.o });
      } catch (e) {
        svg = `<pre style="color:#ff7b7b;font:11px monospace;white-space:pre-wrap">渲染出错: ${escapeHtml(String(e && e.stack ? e.stack : e))}</pre>`;
      }
      return `<td><div class="stage">${svg}</div></td>`;
    })
    .join('');
  return `<tr><th class="rowhead">#${ci + 1} ${escapeHtml(c.label)}</th>${cells}</tr>`;
}).join('');

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" /><title>车模草稿对比</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #0b0b0e; color: #e8e8ec;
         font: 13px/1.6 'Segoe UI', 'Microsoft YaHei', sans-serif; }
  h1 { font-size: 14px; letter-spacing: .2em; text-transform: uppercase; color: #8b8b96;
       margin: 0 0 18px; font-weight: 500; }
  table { width: 100%; border-collapse: separate; border-spacing: 10px; }
  th { font-size: 12px; letter-spacing: .1em; color: #b9b9c4; padding: 8px 6px;
       text-align: left; border-bottom: 1px solid rgba(255,255,255,.12); font-weight: 500; }
  .rowhead { color: #8b8b96; font-weight: 400; width: 150px; vertical-align: middle;
             border-bottom: 1px solid rgba(255,255,255,.06); }
  td { padding: 0; vertical-align: top; border-bottom: 1px solid rgba(255,255,255,.06); }
  .stage { padding: 8px 4px; }
  .stage svg { width: 100%; height: auto; display: block; overflow: visible; }
</style></head>
<body>
  <h1>车模草稿横向对比 · ${loaded.length} 个方案 × ${CASES.length} 组用例</h1>
  <table><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>
</body></html>`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'compare-drafts.html'), html, 'utf8');

const png = path.join(OUT, 'compare-drafts.png');
const width = 480 * loaded.length + 200;
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--window-size=${width},1500`,
  '--virtual-time-budget=3000',
  `--screenshot=${png}`,
  pathToFileURL(path.join(OUT, 'compare-drafts.html')).href,
], { stdio: 'ignore' });
await new Promise((r) => edge.on('exit', r));

console.log(`方案: ${loaded.map((d) => d.name).join(' / ')}`);
console.log(fs.existsSync(png) ? `对比图: .preview/compare-drafts.png` : '截图失败');
