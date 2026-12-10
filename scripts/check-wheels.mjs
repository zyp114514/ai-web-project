/** 检查 wheels.json 中坐标是否落在合理区间 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('src/assets/pictures');
const data = JSON.parse(fs.readFileSync(path.join(DIR, 'wheels.json'), 'utf8'));

const keys = Object.keys(data);
let bad = [];

for (const k of keys) {
  const [l, r] = data[k];
  const problems = [];
  if (l.x < 0.12 || l.x > 0.36) problems.push(`左轮 x=${l.x}`);
  if (r.x < 0.62 || r.x > 0.9) problems.push(`右轮 x=${r.x}`);
  if (l.y < 0.55 || l.y > 0.82) problems.push(`左轮 y=${l.y}`);
  if (r.y < 0.55 || r.y > 0.82) problems.push(`右轮 y=${r.y}`);
  if (l.r < 0.045 || l.r > 0.1) problems.push(`r=${l.r}`);
  if (Math.abs(l.y - r.y) > 0.035) problems.push(`左右高度差 ${(l.y - r.y).toFixed(3)}`);
  if (problems.length) bad.push(`${k}  ${problems.join('，')}`);
}

console.log(`共 ${keys.length} 条逐图坐标`);
console.log(`异常 ${bad.length} 条`);
for (const b of bad.slice(0, 20)) console.log(`  ${b}`);

const rs = keys.flatMap((k) => [data[k][0].r, data[k][1].r]);
const avg = rs.reduce((a, b) => a + b, 0) / rs.length;
console.log(`\n半径范围 ${Math.min(...rs).toFixed(4)} – ${Math.max(...rs).toFixed(4)}，平均 ${avg.toFixed(4)}`);
