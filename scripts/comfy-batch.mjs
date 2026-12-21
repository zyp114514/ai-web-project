/**
 * 用本机 ComfyUI 批量生成全站车辆图片。
 *
 * 配置器的组合量很大（车型 × 漆面 × 轮毂），若每种组合都单独出图代价过高。
 * 因此拆成两类素材，由前端合成：
 *   body   车体：按「车型 × 漆面」生成，正侧视图，透明背景
 *   wheel  轮毂：按尺寸生成 3 张，正侧视图，透明背景
 * 合成时用 geometry.json 里记录的轮位坐标把轮毂盖到车体上，即可得到
 * 「车型 × 漆面 × 轮毂」的全部组合效果。
 *
 * 另外两类用于其他页面：
 *   model  系列页车型卡片：3/4 前侧视图
 *   hero   系列主视觉：宽幅 3/4 视图
 *
 * 用法：
 *   node scripts/comfy-batch.mjs --kind=wheel           3 张轮毂
 *   node scripts/comfy-batch.mjs --kind=body --limit=4  试跑车体
 *   node scripts/comfy-batch.mjs --kind=body            全量（可断点续跑）
 *   node scripts/comfy-batch.mjs --kind=model
 *   node scripts/comfy-batch.mjs --kind=hero
 *
 * 选项：--limit=N --force --steps=N --size=WxH --server=URL
 */
import fs from 'node:fs';
import path from 'node:path';
import { SERIES, PALETTES, WHEELS } from '../src/data.js';
import { decodePng, encodePng, removeBackground, trimTransparent, sampleCornerColor } from './lib/png.mjs';
import { detectWheels, normalizeWheels } from './lib/wheels.mjs';

/* ------------------------------------------------------------------ */
/* 参数                                                                */
/* ------------------------------------------------------------------ */

const argv = process.argv.slice(2);
const valueOf = (k) => {
  const hit = argv.find((a) => a.startsWith(`--${k}=`));
  return hit ? hit.slice(k.length + 3) : '';
};
const has = (f) => argv.includes(`--${f}`);

const KIND = valueOf('kind') || 'body';
const LIMIT = Number(valueOf('limit') || 0);
const FORCE = has('force');
const STEPS = Number(valueOf('steps') || 14);
const SERVER = (valueOf('server') || 'http://127.0.0.1:8188').replace(/\/$/, '');
/** 只处理某个漆面（如 --paint=sapphire） */
const PAINT = valueOf('paint');
/** 把结果写到指定路径而不是素材目录（用于先出样张确认） */
const OUT_PATH = valueOf('out');
const [W, H] = (valueOf('size') || '640x384').split('x').map(Number);

const OUT_DIR = path.resolve('src/assets/pictures');
const STATE_DIR = path.resolve('comfy-output');
const GEOMETRY_FILE = path.join(OUT_DIR, 'geometry.json');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(STATE_DIR, { recursive: true });

/* ------------------------------------------------------------------ */
/* 提示词                                                              */
/* ------------------------------------------------------------------ */

const BODY_SIDE = {
  sedan: 'four-door sedan',
  coupe: 'two-door coupe with a fastback roofline',
  wagon: 'station wagon with an extended flat roof',
  suv: 'tall sport utility vehicle',
  hatch: 'compact five-door hatchback',
  roadster: 'two-seat convertible with the roof down',
};

const BODY_34 = {
  sedan: 'four-door luxury sedan',
  coupe: 'two-door luxury coupe',
  wagon: 'luxury station wagon',
  suv: 'large luxury SUV',
  hatch: 'compact luxury hatchback',
  roadster: 'two-seat convertible roadster',
};

const PAINT_EN = {
  alpine: 'alpine white pearl',
  // 蓝宝石黑：以碳黑为主，但在高光与棱线处带可见的深藏蓝
  sapphire:
    'deep midnight blue-black metallic, black paint with a noticeable dark navy undertone, ' +
    'very dark and low saturation but clearly blue-tinted in the highlights and along body lines, ' +
    'glossy black clearcoat',
  portimao: 'portimao blue metallic',
  isle: 'isle of man green metallic',
  toronto: 'toronto red solid',
  brooklyn: 'brooklyn grey metallic',
  frozen: 'frozen silver matte',
  dravit: 'dravit grey metallic',
};

/** 个别漆面需要额外的负向词，避免偏色 */
const PAINT_NEG = {
  sapphire: 'bright blue paint, medium blue bodywork, royal blue, saturated blue, cyan tint, purple hue',
};

const MOOD = {
  m: 'dark neutral studio, crisp rim light',
  i: 'clean futuristic studio, cool cyan ambient light',
  x: 'warm outdoor dusk light, subtle dust in the air',
  classic: 'soft daylight cyclorama, minimal and calm',
  z: 'sunset coastal light, soft pastel atmosphere',
  alpine: 'warm interior-like lighting, quiet luxury',
};

/* ------------------------------------------------------------------ */
/* 背景色：按系列主题强调色调出中性影棚底色                              */
/* ------------------------------------------------------------------ */

const hexToRgb = (hex) => {
  const h = String(hex).replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

/** 配置器统一使用的中性影棚灰色背景 */
const STUDIO_GRAY = '#6B6E74';

/** 中性底与主题强调色混合，得到既带系列气质、又能衬托车身明暗的纯色背景 */
function backdropOf(series) {
  return STUDIO_GRAY;
}

/** 车体：正侧视图 + 系列主题色纯色背景（不再做任何后期改图） */
function bodyPrompt(series, model, pal) {
  const bg = backdropOf(series);
  return [
    `product catalogue photograph of a German luxury ${BODY_SIDE[model.body] || BODY_SIDE.sedan},`,
    'perfect side profile view, car facing right, camera exactly horizontal at mid-body height,',
    'orthographic-like rendering with no perspective distortion,',
    `bodywork painted ${PAINT_EN[pal.key] || 'metallic paint'},`,
    'the greenhouse must be fully glazed: dark tinted windshield, dark tinted side windows and rear quarter glass,',
    'visible glass reflections and chrome window trim, windows clearly darker than the body paint,',
    'plain dark alloy wheels,',
    'even soft studio lighting, clean body reflections,',
    `background is a completely flat, uniform solid color ${bg},`,
    'no gradient, no vignette, no ground shadow, no floor reflection,',
    'no text, no badge, no logo, no emblem, entire car visible with margin around it.',
  ].join(' ');
}

/** 三种轮毂的差异不能只靠辐条数量，胎壁厚度与表面处理才是直观的「尺寸感」 */
const WHEEL_STYLE = {
  18: 'ten-spoke turbine-style rim in bright silver, comfort tyre with a tall thick sidewall',
  19: 'five twin-spoke sport rim in dark gunmetal grey, low profile tyre with a medium sidewall',
  20: 'twenty-spoke forged lightweight rim in polished two-tone silver and black, very low profile tyre with a thin sidewall',
};

/** 轮毂：单品正视图，透出刹车盘与卡钳，不要任何标识 */
function wheelPrompt(wh) {
  return [
    'studio product photograph of a single car wheel,',
    'perfectly circular, viewed straight from the side, centered,',
    `${WHEEL_STYLE[wh.key] || `${wh.spokes}-spoke silver alloy rim`}, black rubber tire,`,
    'behind the spokes a vented steel brake disc and a red brake caliper are clearly visible,',
    'flat even lighting, sharp focus, high detail on the brake assembly,',
    'plain smooth rim center cap with no marking,',    'background is a completely flat, uniform medium gray (#7A7A7A) backdrop,',
    'no logo, no emblem, no badge, no text, no shadow, no reflection, the whole wheel visible with margin.',
  ].join(' ');
}

const NEG_SIDE = [
  'three-quarter view', 'angled view', 'front view', 'rear view', 'tilted camera',
  'perspective distortion', 'ground shadow', 'floor reflection', 'gradient background',
  'landscape', 'scenery', 'people', 'text', 'letters', 'logo', 'emblem', 'watermark',
  'license plate', 'cropped', 'cut off', 'multiple cars', 'blurry', 'low resolution',
  'magenta', 'pink tint', 'green screen',
].join(', ');

const NEG_WHEEL = [
  'car body', 'two wheels', 'angled view', 'perspective', 'shadow', 'reflection',
  'gradient background', 'text', 'logo', 'emblem', 'badge', 'brand mark', 'letters',
  'watermark', 'cropped', 'blurry', 'oval',
].join(', ');

/** 车型图与主视觉共用：强调真实感，明确 BMW 式前脸，并排除任何品牌标识 */
function modelPrompt(series, model, pal) {
  return [
    `professional automotive photograph of a German luxury ${BODY_34[model.body] || BODY_34.sedan},`,
    'dynamic three-quarter front view, full car in frame,',
    'front end uses a twin-kidney grille: two separate vertical kidney-shaped openings side by side,',
    'slim horizontal LED headlights, Hofmeister kink in the rear side window line,',
    `bodywork painted ${PAINT_EN[pal.key] || 'metallic paint'},`,
    `environment: ${MOOD[series.id] || 'clean studio'},`,
    'shot on a full-frame camera, 50mm lens, realistic reflections and shadows,',
    'dark tinted glass on windshield and side windows with realistic reflections,',
    'sharp focus, ultra detailed, commercial car advertisement lighting,',
    'the grille and body carry no badge, no emblem, no hood ornament, no lettering,',
    'no text, no license plate, no watermark, no brand logo.',
  ].join(' ');
}

const NEG_34 = [
  'logo', 'emblem', 'badge', 'brand mark', 'hood ornament', 'text', 'letters',
  'watermark', 'license plate',
  'single-frame grille', 'chrome slat grille', 'horizontal grille slats', 'three-pointed star',
  'limousine', 'distorted wheels', 'deformed body', 'warped windshield', 'extra wheels',
  'multiple cars', 'blurry', 'low resolution', 'cropped', 'flat illustration',
].join(', ');

/* ------------------------------------------------------------------ */
/* 任务清单                                                            */
/* ------------------------------------------------------------------ */

function seedOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 900000000 + 1000000;
}

const jobs = [];

if (KIND === 'body') {
  for (const series of SERIES) {
    for (const model of series.models) {
      for (const pal of PALETTES) {
        jobs.push({
          file: `body__${series.id}__${model.key}__${pal.key}.png`,
          prompt: bodyPrompt(series, model, pal),
          negative: PAINT_NEG[pal.key] ? `${NEG_SIDE}, ${PAINT_NEG[pal.key]}` : NEG_SIDE,
          seed: seedOf(`${series.id}:${model.key}`),
          alpha: false,
          flatBg: STUDIO_GRAY,
          steps: 22,
          size: [768, 448],
          paint: pal.key,
          modelId: `${series.id}:${model.key}`,
          label: `${series.cn} ${model.key} ${pal.name}`,
        });
      }
    }
  }
} else if (KIND === 'wheel') {
  for (const wh of WHEELS) {
    jobs.push({
      file: `wheel__${wh.key}.png`,
      prompt: wheelPrompt(wh),
      negative: NEG_WHEEL,
      seed: seedOf(`wheel:${wh.key}`),
      alpha: true,
      square: true,
      label: `轮毂 ${wh.name}`,
    });
  }
} else if (KIND === 'model') {
  for (const series of SERIES) {
    for (const model of series.models) {
      const pal = PALETTES.find((p) => p.key === 'sapphire') || PALETTES[0];
      jobs.push({
        file: `${series.id}__${model.key}.png`,
        prompt: modelPrompt(series, model, pal),
        negative: PAINT_NEG[pal.key] ? `${NEG_34}, ${PAINT_NEG[pal.key]}` : NEG_34,
        seed: seedOf(`${series.id}:${model.key}:model`),
        alpha: false,
        steps: 30,
        paint: pal.key,
        label: `${series.cn} ${model.key}`,
      });
    }
  }
} else if (KIND === 'hero') {
  for (const series of SERIES) {
    const model = series.models[Math.min(1, series.models.length - 1)];
    const pal = PALETTES.find((p) => p.key === 'sapphire') || PALETTES[0];
    jobs.push({
      file: `${series.id}__hero.png`,
      prompt: [
        modelPrompt(series, model, pal),
        'cinematic wide shot, low camera angle, generous empty space on both sides,',
        'photorealistic, crisp paint reflections, physically accurate lighting, high dynamic range.',
      ].join(' '),
      negative: `${NEG_34}, cartoon, cgi, plastic look, overexposed, distorted proportions${
        PAINT_NEG[pal.key] ? `, ${PAINT_NEG[pal.key]}` : ''
      }`,
      seed: seedOf(`${series.id}:hero`),
      alpha: false,
      wide: true,
      steps: 44,
      cfg: 4.2,
      hd: true,
      paint: pal.key,
      label: `${series.cn} 主视觉`,
    });
  }
} else if (KIND === 'geometry') {
  // 仅做轮位回填：对缺少坐标的车型，用已生成的车体图补测（优先浅色漆）
  for (const series of SERIES) {
    for (const model of series.models) {
      jobs.push({
        file: `__geometry__${series.id}__${model.key}`,
        label: `${series.cn} ${model.key}`,
        probe: true,
        seriesId: series.id,
        modelKey: model.key,
      });
    }
  }
} else {
  console.error(`未知 --kind=${KIND}，可选 body / wheel / model / hero / geometry`);
  process.exit(1);
}

const selected = PAINT ? jobs.filter((j) => j.paint === PAINT) : jobs;
if (PAINT && !selected.length) {
  console.error(`没有漆面为 ${PAINT} 的任务`);
  process.exit(1);
}
const pending = selected.filter((j) => FORCE || !fs.existsSync(path.join(OUT_DIR, j.file)));
const queue = LIMIT ? pending.slice(0, LIMIT) : pending;

/* ------------------------------------------------------------------ */
/* ComfyUI 调用                                                        */
/* ------------------------------------------------------------------ */

function workflow(job) {
  return {
    '1': { class_type: 'UNETLoader', inputs: { unet_name: 'qwen_image_2.1_int8_convrot.safetensors', weight_dtype: 'default' } },
    '2': { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen3vl_8b_bf16.safetensors', type: 'qwen_image' } },
    '3': { class_type: 'VAELoader', inputs: { vae_name: 'qwen_image_2.1_vae_bf16.safetensors' } },
    '4': { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: job.prompt } },
    '5': { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: job.negative } },
    '6': { class_type: 'EmptySD3LatentImage', inputs: {
      width: job.size ? job.size[0] : job.square ? 512 : job.hd ? 1280 : job.wide ? 1024 : W,
      height: job.size ? job.size[1] : job.square ? 512 : job.hd ? 720 : job.wide ? 576 : H,
      batch_size: 1,
    } },
    '7': { class_type: 'KSampler', inputs: {
      model: ['1', 0], positive: ['4', 0], negative: ['5', 0], latent_image: ['6', 0],
      seed: job.seed, steps: job.steps || STEPS, cfg: job.cfg || 3.5,
      sampler_name: 'euler', scheduler: 'simple', denoise: 1.0,
    } },
    '8': { class_type: 'VAEDecode', inputs: { samples: ['7', 0], vae: ['3', 0] } },
    '9': { class_type: 'SaveImage', inputs: { images: ['8', 0], filename_prefix: 'bmw_batch' } },
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function generate(job) {
  const res = await fetch(`${SERVER}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: workflow(job),
      client_id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    }),
  });
  if (!res.ok) throw new Error(`提交失败 HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const { prompt_id: pid } = await res.json();

  const deadline = Date.now() + 10 * 60 * 1000;
  let entry = null;
  while (Date.now() < deadline) {
    await sleep(1200);
    const hist = await (await fetch(`${SERVER}/history/${pid}`)).json();
    if (hist[pid]) { entry = hist[pid]; break; }
  }
  if (!entry) throw new Error('生成超时');
  if (!entry.status?.completed) throw new Error(`生成失败: ${JSON.stringify(entry.status?.messages || {}).slice(0, 200)}`);

  const img = entry.outputs['9'].images[0];
  const url = `${SERVER}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder)}&type=${img.type}`;
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());

  const decoded = decodePng(buf);

  // 车体：不做任何改图，直接用生成结果；仅做轮位分析（只读，不改像素）
  if (job.flatBg) {
    const bg = sampleCornerColor(decoded);
    const found = detectWheels(decoded, { bg });
    const wheels = found ? normalizeWheels(found, decoded.width, decoded.height) : null;
    return { buf, wheels, size: [decoded.width, decoded.height] };
  }

  // 轮毂：仍是小物件，抠成透明后叠在车体上，边缘问题不明显
  if (job.alpha) {
    removeBackground(decoded, { tolerance: 32, feather: false });
    const trimmed = trimTransparent(decoded, 8);
    return { buf: encodePng(trimmed.width, trimmed.height, trimmed.data), size: [trimmed.width, trimmed.height] };
  }

  return { buf };
}

/* ------------------------------------------------------------------ */
/* 几何数据                                                            */
/* ------------------------------------------------------------------ */

function readGeometry() {
  if (!fs.existsSync(GEOMETRY_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(GEOMETRY_FILE, 'utf8')); } catch { return {}; }
}

function writeGeometry(geo) {
  const sorted = Object.fromEntries(Object.entries(geo).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(GEOMETRY_FILE, `${JSON.stringify(sorted, null, 2)}\n`);
}

/* ------------------------------------------------------------------ */
/* 主循环                                                              */
/* ------------------------------------------------------------------ */

const stateFile = path.join(STATE_DIR, `batch-${KIND}.json`);
const state = fs.existsSync(stateFile)
  ? JSON.parse(fs.readFileSync(stateFile, 'utf8'))
  : { kind: KIND, done: 0, failed: [] };
state.failed = [];

console.log(`类型 ${KIND} | 总任务 ${jobs.length} | 待生成 ${queue.length} | 步数 ${STEPS}`);
if (!queue.length) {
  console.log('没有需要生成的图片。加 --force 可覆盖。');
  process.exit(0);
}

const geometry = readGeometry();
const t0 = Date.now();
let ok = 0;
const failures = [];

/** geometry 模式：不调 ComfyUI，直接从已有车体图补测轮位 */
if (KIND === 'geometry') {
  let filled = 0;
  for (const job of jobs) {
    const id = `${job.seriesId}:${job.modelKey}`;
    if (geometry[id]) continue;
    const candidates = PALETTES.map((p) => `body__${job.seriesId}__${job.modelKey}__${p.key}.png`)
      .map((f) => path.join(OUT_DIR, f))
      .filter((f) => fs.existsSync(f));
    for (const file of candidates) {
      try {
        const img = decodePng(fs.readFileSync(file));
        const series = SERIES.find((s) => s.id === job.seriesId);
        const found = detectWheels(img, { bg: sampleCornerColor(img) });
        if (found) {
          geometry[id] = normalizeWheels(found, img.width, img.height);
          writeGeometry(geometry);
          filled++;
          console.log(`  ${job.label} ← ${path.basename(file)}`);
          break;
        }
      } catch { /* 跳过异常文件 */ }
    }
  }
  console.log(`\n轮位回填完成：新增 ${filled} 个车型，现有 ${Object.keys(geometry).length} 个`);
  process.exit(0);
}

for (let i = 0; i < queue.length; i++) {
  const job = queue[i];
  const started = Date.now();
  process.stdout.write(`[${i + 1}/${queue.length}] ${job.label} … `);
  try {
    const { buf, wheels, size } = await generate(job);

    // 样张模式：只写到指定路径，不动素材目录与坐标
    if (OUT_PATH) {
      fs.writeFileSync(OUT_PATH, buf);
      ok++;
      const sec = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`${(buf.length / 1024).toFixed(0)} KB / ${sec}s → ${OUT_PATH}`);
      continue;
    }

    fs.writeFileSync(path.join(OUT_DIR, job.file), buf);

    if (wheels && job.modelId) {
      geometry[job.modelId] = wheels;
      writeGeometry(geometry);
    }

    ok++;
    const sec = ((Date.now() - started) / 1000).toFixed(1);
    const elapsed = (Date.now() - t0) / 1000;
    const eta = ((elapsed / (i + 1)) * (queue.length - i - 1)) / 60;
    const tag = wheels ? ' 轮位已记录' : KIND === 'body' ? ' 轮位未识别' : '';
    console.log(`${(buf.length / 1024).toFixed(0)} KB / ${sec}s${tag} · 剩余约 ${eta.toFixed(0)} 分钟`);
    if (size) state.lastSize = size;
    fs.writeFileSync(stateFile, JSON.stringify({ kind: KIND, done: (state.done || 0) + ok, failed: failures }, null, 2));
  } catch (err) {
    failures.push({ file: job.file, error: String(err.message || err) });
    console.log(`失败：${String(err.message || err).slice(0, 120)}`);
  }
}

console.log(`\n完成：成功 ${ok}，失败 ${failures.length}，用时 ${((Date.now() - t0) / 60000).toFixed(1)} 分钟`);
if (failures.length) {
  for (const f of failures.slice(0, 10)) console.log(`  ${f.file}: ${f.error}`);
}
console.log('产物目录：src/assets/pictures/');
process.exit(failures.length ? 1 : 0);
