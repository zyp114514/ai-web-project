/**
 * 用车生图模型（默认按火山方舟 Seedream 接口）生成系列车辆图片。
 *
 * 设计原则：
 * - 密钥只从环境变量读取，绝不写进仓库
 * - 复用 src/data.js 的系列与车型，保证提示词与站点内容一致
 * - 失败可重试、可续跑（已存在的文件默认跳过，--force 覆盖）
 * - 生成的图放进 src/assets/pictures/，由 Vite 自动打进构建
 *
 * 用法：
 *   set ARK_API_KEY=你的key            (PowerShell: $env:ARK_API_KEY="...")
 *   node scripts/gen-images.mjs --dry-run          先看会生成哪些、用什么提示词
 *   node scripts/gen-images.mjs --series=m,x       只生成指定系列
 *   node scripts/gen-images.mjs --only-hero        只生成每系列一张主视觉
 *   node scripts/gen-images.mjs --force            覆盖已有文件
 *
 * 可选环境变量：
 *   ARK_BASE_URL     默认 https://ark.cn-beijing.volces.com/api/v3
 *   SEEDREAM_MODEL   模型 ID，默认 doubao-seedream-5-0-pro-260628
 *   IMAGE_SIZE       默认 2048x1152（宽幅，适合网页主视觉）
 *   CONCURRENCY      并发数，默认 2
 */
import fs from 'node:fs';
import path from 'node:path';
import { SERIES } from '../src/data.js';

const API_KEY = process.env.ARK_API_KEY || process.env.SEEDREAM_API_KEY || '';
const BASE_URL = (process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/$/, '');
const MODEL = process.env.SEEDREAM_MODEL || 'doubao-seedream-5-0-pro-260628';
const SIZE = process.env.IMAGE_SIZE || '2048x1152';
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY || 2));

const OUT_DIR = path.resolve('src/assets/pictures');

/* ------------------------------------------------------------------ */
/* 参数                                                                */
/* ------------------------------------------------------------------ */

const argv = process.argv.slice(2);
const has = (flag) => argv.includes(flag);
const valueOf = (name) => {
  const hit = argv.find((a) => a.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : '';
};

const dryRun = has('--dry-run');
const force = has('--force');
const onlyHero = has('--only-hero');
const seriesFilter = valueOf('--series')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

/* ------------------------------------------------------------------ */
/* 提示词                                                              */
/* ------------------------------------------------------------------ */

const BODY_PHRASE = {
  sedan: '四门运动轿车，修长的引擎盖，三厢车身比例',
  coupe: '双门轿跑，低趴溜背车顶，宽后轮距',
  wagon: '旅行车，平直延伸的车顶与方形尾门',
  suv: '中大型 SUV，高车身、直立的车头、大尺寸轮拱',
  hatch: '紧凑型掀背车，短前悬、收尾利落',
  roadster: '双座敞篷跑车，敞开车顶，长引擎盖短车尾',
};

/** 每个系列的视觉基调，让六组图片气质不同 */
const MOOD = {
  m: '深色摄影棚，强烈边缘轮廓光，车漆反射冷调高光，略带赛道气质的低角度',
  i: '干净的未来感场景，冷青色环境光，柔和的玻璃反射，雾面地面',
  x: '户外山野黄昏，暖琥珀色侧逆光，地面有极细的尘土与草影',
  classic: '米白色无影棚，柔和均匀的顶光，古典沉稳，画面留白多',
  z: '日落海岸，粉紫色天空的余晖，车身有暖色反光，空气中带一点海雾',
  alpine: '深绿调的室内会所，金色暖光勾勒车顶线条，克制的奢华感',
};

function buildPrompt(series, model) {
  const body = BODY_PHRASE[model.body] || BODY_PHRASE.sedan;
  const mood = MOOD[series.id] || '纯净影棚背景，柔和的顶光';
  const paint = paintName(model.color);

  return [
    `一辆德系豪华${body}，车身漆色为${paint}，四分之三前侧视角，车头朝画面右前方。`,
    `环境：${mood}。`,
    '写实汽车摄影，超广角轻微透视，金属漆面有清晰的高光反射，轮胎与地面接触自然，',
    '整车完整入画、比例正常、轮毂结构合理。',
    '画面中不出现任何真实品牌标志、徽标或文字（车标位置留空即可）。',
  ].join('');
}

function paintName(hex) {
  const h = String(hex || '').toLowerCase();
  const table = {
    '#b5121b': '深红色金属漆',
    '#1f6feb': '亮蓝色金属漆',
    '#2a2a30': '哑光炭黑漆',
    '#6b7280': '中性灰金属漆',
    '#d8e6e4': '浅银白珠光漆',
    '#7cf2e0': '淡青珍珠漆',
    '#1c3b52': '深蓝金属漆',
    '#0f2a3a': '近黑的深蓝漆',
    '#e8e3d8': '米白珠光漆',
    '#5d6b4a': '橄榄绿金属漆',
    '#7b5a3a': '棕铜金属漆',
    '#2c2a27': '哑光黑褐漆',
    '#1c69d4': '宝马蓝金属漆',
    '#2b2f36': '石墨灰金属漆',
    '#cdb68a': '香槟金金属漆',
    '#f2f2f2': '珍珠白漆',
    '#9aa7b0': '银灰金属漆',
    '#b0202e': '酒红金属漆',
    '#e6e1d3': '象牙白漆',
    '#3fb8c9': '青蓝金属漆',
    '#1f4a33': '英伦绿金属漆',
    '#5b3a2e': '深棕铜漆',
  };
  return table[h] || '中性金属漆';
}

/* ------------------------------------------------------------------ */
/* 任务清单                                                            */
/* ------------------------------------------------------------------ */

const jobs = [];
for (const series of SERIES) {
  if (seriesFilter.length && !seriesFilter.includes(series.id)) continue;

  if (!onlyHero) {
    for (const m of series.models) {
      jobs.push({
        file: `${series.id}__${m.key}.jpg`,
        prompt: buildPrompt(series, m),
        meta: `${series.cn} · ${m.name}`,
      });
    }
  }

  // 每个系列一张主视觉（用该系列第二款车，通常是代表车型）
  const hero = series.models[Math.min(1, series.models.length - 1)];
  jobs.push({
    file: `${series.id}__hero.jpg`,
    prompt: `${buildPrompt(series, hero)} 构图更宽，为网页主视觉预留左右留白。`,
    meta: `${series.cn} · 主视觉`,
  });
}

const pending = jobs.filter((j) => force || !fs.existsSync(path.join(OUT_DIR, j.file)));

/* ------------------------------------------------------------------ */
/* 执行                                                                */
/* ------------------------------------------------------------------ */

if (dryRun) {
  console.log(`[dry-run] 模型: ${MODEL}`);
  console.log(`[dry-run] 尺寸: ${SIZE}   输出: src/assets/pictures/`);
  console.log(`[dry-run] 计划生成 ${jobs.length} 张，其中待生成 ${pending.length} 张（其余已存在）\n`);
  for (const j of jobs) {
    const exists = fs.existsSync(path.join(OUT_DIR, j.file));
    console.log(`${exists && !force ? '· 已存在' : '＋ 待生成'}  ${j.file}   (${j.meta})`);
    console.log(`    ${j.prompt}\n`);
  }
  process.exit(0);
}

if (!API_KEY) {
  console.error(`
缺少 API Key。

请先设置环境变量（PowerShell）：
  $env:ARK_API_KEY = "你的火山方舟 API Key"
然后重跑：
  node scripts/gen-images.mjs --dry-run     # 先确认提示词
  node scripts/gen-images.mjs               # 正式生成

可选：
  $env:SEEDREAM_MODEL = "你的模型 ID"        # 默认 ${MODEL}
  $env:IMAGE_SIZE = "2048x1152"

说明：模型 ID 以你账号实际开通的为准，可在火山方舟控制台的「模型广场 / 开通管理」里查看。
`);
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

async function generate(job) {
  const body = {
    model: MODEL,
    prompt: job.prompt,
    size: SIZE,
    response_format: 'url',
    watermark: false,
  };

  let lastErr = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${BASE_URL}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify(body),
      });

      const text = await res.text();
      if (!res.ok) {
        lastErr = `HTTP ${res.status}: ${text.slice(0, 300)}`;
        // 4xx 一般是参数/鉴权问题，重试无意义
        if (res.status >= 400 && res.status < 500) break;
        await sleep(1500 * attempt);
        continue;
      }

      let json;
      try {
        json = JSON.parse(text);
      } catch {
        lastErr = `返回不是 JSON: ${text.slice(0, 200)}`;
        break;
      }

      const item = (json.data && json.data[0]) || (json.images && json.images[0]) || null;
      if (!item) {
        lastErr = `返回里没有图片: ${text.slice(0, 300)}`;
        break;
      }

      let buf;
      if (item.url) {
        const img = await fetch(item.url);
        if (!img.ok) {
          lastErr = `下载图片失败 HTTP ${img.status}`;
          break;
        }
        buf = Buffer.from(await img.arrayBuffer());
      } else if (item.b64_json) {
        buf = Buffer.from(item.b64_json, 'base64');
      } else {
        lastErr = '返回结构里既没有 url 也没有 b64_json';
        break;
      }

      fs.writeFileSync(path.join(OUT_DIR, job.file), buf);
      return { ok: true, bytes: buf.length };
    } catch (err) {
      lastErr = String(err && err.message ? err.message : err);
      await sleep(1500 * attempt);
    }
  }
  return { ok: false, error: lastErr };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

let okCount = 0;
let failCount = 0;
const failures = [];

async function worker(queue, index) {
  while (queue.length) {
    const job = queue.shift();
    const no = jobs.indexOf(job) + 1;
    process.stdout.write(`[${no}/${jobs.length}] ${job.file} … `);
    const r = await generate(job);
    if (r.ok) {
      okCount++;
      console.log(`完成 (${(r.bytes / 1024).toFixed(0)} KB)`);
    } else {
      failCount++;
      failures.push({ file: job.file, error: r.error });
      console.log(`失败：${r.error}`);
    }
  }
}

console.log(`模型: ${MODEL}`);
console.log(`尺寸: ${SIZE}   并发: ${CONCURRENCY}`);
console.log(`待生成: ${pending.length} / ${jobs.length}\n`);

if (!pending.length) {
  console.log('没有需要生成的图片。用 --force 覆盖已有文件。');
  process.exit(0);
}

const queue = [...pending];
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, (_, i) => worker(queue, i)));

console.log(`\n完成：成功 ${okCount}，失败 ${failCount}`);
if (failures.length) {
  console.log('失败的项：');
  for (const f of failures) console.log(`  - ${f.file}: ${f.error}`);
}
console.log(`\n图片已写入 src/assets/pictures/`);
console.log('下一步：npm run build（Vite 会把它们打包进 dist/assets）');
process.exit(failCount ? 1 : 0);
