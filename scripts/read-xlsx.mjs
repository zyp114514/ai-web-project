/** 解析 xlsx（最小实现）：读取 sharedStrings 与 sheet1，输出二维表 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('_xlsx/unz');

const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, '&');

const sharedXml = fs.readFileSync(path.join(ROOT, 'xl/sharedStrings.xml'), 'utf8');
const shared = [];
for (const m of sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
  const text = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decode(t[1])).join('');
  shared.push(text);
}

const sheet = fs.readFileSync(path.join(ROOT, 'xl/worksheets/sheet1.xml'), 'utf8');
const rows = [];

for (const rm of sheet.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
  const rowIndex = Number(rm[1]);
  const cells = {};
  for (const cm of rm[2].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)) {
    const attrs = cm[1];
    const ref = /r="([A-Z]+)\d+"/.exec(attrs)?.[1];
    const type = /t="([^"]+)"/.exec(attrs)?.[1];
    const vm = /<v>([\s\S]*?)<\/v>/.exec(cm[2]);
    const ism = /<is>([\s\S]*?)<\/is>/.exec(cm[2]);
    let value = '';
    if (type === 's' && vm) value = shared[Number(vm[1])] ?? '';
    else if (type === 'inlineStr' && ism) value = decode(ism[1].replace(/<[^>]+>/g, ''));
    else if (vm) value = decode(vm[1]);
    if (ref) cells[ref] = value;
  }
  rows[rowIndex] = cells;
}

const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
console.log(`共 ${rows.filter(Boolean).length} 行\n`);
for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  if (!r) continue;
  const line = cols.map((c) => (r[c] ?? '').trim()).filter((v) => v !== '');
  if (line.length) console.log(`${String(i).padStart(2)} | ${line.join(' | ')}`);
}
