/**
 * 为每张车体图单独生成轮位坐标。
 *
 * 直接对每张图做检测并不可靠（深色漆尤其差），但同一车型的各漆面图
 * 结构完全一致：车身在画面里的位置会平移、缩放，形状不变。
 *
 * 因此分两步：
 *   1) 每个车型挑一张检测置信度最高的图，得到它的绝对轮位与车身包围盒，
 *      换算成「相对包围盒的比例」——这组比例对同车型是通用的；
 *   2) 对每张图单独测量车身包围盒，再用比例反算回绝对坐标。
 *
 * 包围盒只依赖「车 vs 纯色背景」的对比，与车漆明暗无关，因此对深色车同样可靠。
 *
 * 用法：node scripts/geometry-per-image.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, sampleCornerColor } from './lib/png.mjs';
import { detectWheelsByGround } from './lib/ground.mjs';
import { detectWheelsByBlob } from './lib/blob.mjs';
import { refineWheelLocal } from './lib/refine.mjs';

const DIR = path.resolve('src/assets/pictures');
const files = fs.readdirSync(DIR).filter((f) => f.startsWith('body__') && f.endsWith('.png'));

/** 车身包围盒：只依赖与背景的色差，与车漆明暗无关 */
function carBox(img, bg) {
  const { width, height, data } = img;
  const colCount = new Int32Array(width);
  const rowCount = new Int32Array(height);
  const TOL = 24;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const d =
        Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
      if (d <= TOL) continue;
      colCount[x]++;
      rowCount[y]++;
    }
  }

  // 忽略零星噪点：至少 3 个像素才算车体
  let minX = 0;
  let maxX = width - 1;
  while (minX < width && colCount[minX] < 3) minX++;
  while (maxX > minX && colCount[maxX] < 3) maxX--;
  let minY = 0;
  let maxY = height - 1;
  while (minY < height && rowCount[minY] < 3) minY++;
  while (maxY > minY && rowCount[maxY] < 3) maxY--;

  if (maxX - minX < width * 0.3) return null;
  return { minX, maxX, minY, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

const groups = {};
let boxed = 0;

for (const f of files) {
  const m = f.match(/^body__([a-z]+)__([A-Za-z0-9]+)__([a-z]+)\.png$/);
  if (!m) continue;
  const [, series, model, paint] = m;
  const id = `${series}:${model}`;

  const img = decodePng(fs.readFileSync(path.join(DIR, f)));
  const bg = sampleCornerColor(img);
  const box = carBox(img, bg);
  if (!box) {
    console.log(`跳过 ${f}：无法确定车身范围`);
    continue;
  }
  boxed++;

  const ground = detectWheelsByGround(img, { bg });
  const blob = detectWheelsByBlob(img, { bg });

  let wheels = ground;
  if (ground && blob) {
    const rG = ground[0].r;
    const rB = (blob[0].r + blob[1].r) / 2;
    if (Math.abs(rG - rB) < rG * 0.12) {
      wheels = ground.map((w, i) => ({
        cx: (w.cx + blob[i].cx) / 2,
        cy: (w.cy + blob[i].cy) / 2,
        r: (w.r + rB) / 2,
      }));
    }
  }

  // 局部收敛：接地法的半径系统性偏大，用轮胎外缘的环内外对比度收紧
  if (wheels) {
    wheels = wheels.map((w) => {
      const r = refineWheelLocal(img, w);
      return { cx: r.cx, cy: r.cy, r: r.r };
    });
  }

  const score = ground ? (ground[0].score + ground[1].score) / 2 : 0;

  (groups[id] ||= []).push({ paint, file: f, box, wheels, score, width: img.width, height: img.height });
}

const geometry = {};
const perImage = {};
let fallbacks = 0;
const report = [];

for (const [id, list] of Object.entries(groups)) {
  const withWheels = list.filter((x) => x.wheels);
  if (!withWheels.length) {
    console.log(`${id.padEnd(14)} 无可用测量，跳过`);
    continue;
  }

  // 取置信度最高的几张作为基准，用相对坐标的中位数抵消单张测量噪声
  withWheels.sort((a, b) => b.score - a.score);
  const tops = withWheels.slice(0, Math.min(3, withWheels.length));

  const rels = tops.map((item) =>
    item.wheels.map((w) => ({
      rx: (w.cx - item.box.minX) / item.box.w,
      ry: (w.cy - item.box.minY) / item.box.h,
      rr: w.r / item.box.w,
    }))
  );

  const median = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };

  const rel = [0, 1].map((i) => ({
    rx: median(rels.map((r) => r[i].rx)),
    ry: median(rels.map((r) => r[i].ry)),
    rr: median(rels.map((r) => r[i].rr)),
  }));

  const ref = tops[0];

  geometry[id] = ref.wheels.map((w) => ({
    x: +(w.cx / ref.width).toFixed(4),
    y: +(w.cy / ref.height).toFixed(4),
    r: +(w.r / ref.width).toFixed(4),
  }));

  // 逐图：优先用本图直接测得的坐标，但必须与基准换算出的位置吻合，
  // 否则说明这张测错了（例如深色漆把左轮量到了车尾），改用基准换算值
  for (const item of list) {
    const expected = rel.map((v) => ({
      cx: item.box.minX + v.rx * item.box.w,
      cy: item.box.minY + v.ry * item.box.h,
      r: v.rr * item.box.w,
    }));

    let chosen = expected;
    let direct = false;
    if (item.wheels) {
      const deviates = item.wheels.some((w, i) => {
        const e = expected[i];
        return Math.hypot(w.cx - e.cx, w.cy - e.cy) > 30;
      });
      if (!deviates) {
        chosen = item.wheels;
        direct = true;
      }
    }

    perImage[`${id}:${item.paint}`] = chosen.map((w) => ({
      x: +(w.cx / item.width).toFixed(4),
      y: +(w.cy / item.height).toFixed(4),
      r: +(w.r / item.width).toFixed(4),
    }));
    if (!direct) fallbacks++;
  }

  report.push({
    id,
    refPaint: ref.paint,
    score: ref.score.toFixed(0),
    spreadX: (Math.max(...list.map((x) => x.box.minX)) - Math.min(...list.map((x) => x.box.minX))).toFixed(0),
    spreadW: (Math.max(...list.map((x) => x.box.w)) - Math.min(...list.map((x) => x.box.w))).toFixed(0),
  });
}

fs.writeFileSync(path.join(DIR, 'geometry.json'), `${JSON.stringify(geometry, null, 0)}\n`);
fs.writeFileSync(path.join(DIR, 'wheels.json'), `${JSON.stringify(perImage, null, 0)}\n`);

console.log(`\n车型 ${Object.keys(geometry).length} 个，逐图坐标 ${Object.keys(perImage).length} 条，包围盒成功 ${boxed}/${files.length}`);
console.log(`其中 ${fallbacks} 张使用了基准换算（直接测量缺失或偏离过大）`);
console.log('\n各车型基准图与包围盒差异：');
for (const r of report) {
  console.log(`  ${r.id.padEnd(14)} 基准 ${r.refPaint.padEnd(10)} 分 ${r.score.padStart(3)}  左边界差异 ${r.spreadX}px  宽度差异 ${r.spreadW}px`);
}
