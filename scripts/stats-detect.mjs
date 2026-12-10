/** 统计暗块法与接地圆法在各图上的成功率 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, sampleCornerColor } from './lib/png.mjs';
import { detectWheelsByBlob } from './lib/blob.mjs';
import { detectWheelsByGround } from './lib/ground.mjs';

const DIR = path.resolve('src/assets/pictures');
const files = fs.readdirSync(DIR).filter((f) => f.startsWith('body__') && f.endsWith('.png'));

let blobOk = 0, groundOk = 0, both = 0, neither = 0;
const blobFail = [];
const groundFail = [];

for (const f of files) {
  const img = decodePng(fs.readFileSync(path.join(DIR, f)));
  const bg = sampleCornerColor(img);
  const b = detectWheelsByBlob(img, { bg });
  const g = detectWheelsByGround(img, { bg });
  if (b) blobOk++; else blobFail.push(f);
  if (g) groundOk++; else groundFail.push(f);
  if (b && g) both++;
  if (!b && !g) neither++;
}

console.log(`共 ${files.length} 张`);
console.log(`暗块法成功 ${blobOk}，接地法成功 ${groundOk}，两者都成功 ${both}，都失败 ${neither}`);
console.log(`\n暗块法失败（${blobFail.length}）：`);
for (const f of blobFail.slice(0, 15)) console.log('  ' + f);
if (blobFail.length > 15) console.log(`  …还有 ${blobFail.length - 15} 张`);
