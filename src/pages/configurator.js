import '../style.css';
import { SERIES, getSeries, PALETTES, WHEELS, $, randomCode } from '../shared.js';
import { applyTheme, mountCar, toast, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml } from '../layout.js';

const params = new URLSearchParams(location.search);

const state = {
  seriesId: seriesFromUrl(),
  modelKey: '',
  palette: params.get('paint') || PALETTES[0].key,
  wheel: params.get('wheel') || WHEELS[0].key,
};

if (!PALETTES.some((p) => p.key === state.palette)) state.palette = PALETTES[0].key;
if (!WHEELS.some((w) => w.key === state.wheel)) state.wheel = WHEELS[0].key;

const cur = () => getSeries(state.seriesId);
const modelOf = (series) => {
  const byHash = location.hash.replace('#', '');
  const want = state.modelKey || byHash;
  return series.models.find((m) => m.key === want) || series.models[Math.min(1, series.models.length - 1)];
};

const GUIDE = [
  { t: '纯色 vs 金属漆', d: '纯色（如雪山白、多伦多红）颜色纯粹，补漆成本低；金属漆在阳光下有细闪，转手时更受欢迎，但要加价选装。' },
  { t: '哑光漆要慎选', d: '冰霜银这类哑光漆很有存在感，但只能手洗、不能打蜡、补漆难度高。适合有固定车库的人。' },
  { t: '深色显小、浅色显大', d: '同一台车，深色（蓝宝石黑、德拉维特灰）会显得更紧凑、更有力量；浅色会让车身轮廓更舒展。' },
  { t: '轮毂影响的不只是颜值', d: '大尺寸轮毂视觉更运动，但胎壁更薄、过滤碎振的能力更差。日常通勤建议 18–19 英寸，追求姿态再上 20 英寸。' },
];

/* ---------- 渲染 ---------- */

function wheelIcon(spokes) {
  let lines = '';
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    lines += `<line x1="${20 + Math.cos(a) * 4}" y1="${20 + Math.sin(a) * 4}" x2="${20 + Math.cos(a) * 15}" y2="${20 + Math.sin(a) * 15}" />`;
  }
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="20" r="3.5" fill="currentColor"/><g stroke="currentColor" stroke-width="${spokes >= 18 ? 1 : 2}" stroke-linecap="round">${lines}</g></svg>`;
}

function initControls() {
  // 系列
  $('#seriesMini').replaceChildren(
    ...SERIES.map((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `mini${s.id === state.seriesId ? ' is-on' : ''}`;
      b.textContent = s.cn;
      b.dataset.id = s.id;
      b.addEventListener('click', () => {
        state.seriesId = s.id;
        state.modelKey = '';
        location.hash = '';
        applyTheme(getSeries(s.id));
        sync();
      });
      return b;
    })
  );

  // 漆面
  $('#swatches').replaceChildren(
    ...PALETTES.map((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.dataset.key = p.key;
      b.title = `${p.name} · ${p.type} · ${p.note}`;
      b.innerHTML = `<i style="background:${p.hex}"></i><span>${p.name}</span>`;
      b.addEventListener('click', () => {
        state.palette = p.key;
        sync();
      });
      return b;
    })
  );

  // 轮毂
  $('#wheelOpts').replaceChildren(
    ...WHEELS.map((w) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wheel-btn';
      b.dataset.key = w.key;
      b.innerHTML = `<span class="wheel-ico">${wheelIcon(w.spokes)}</span><b>${w.name}</b><small>${w.d}</small>`;
      b.addEventListener('click', () => {
        state.wheel = w.key;
        sync();
      });
      return b;
    })
  );

  $('#cfgReset').addEventListener('click', () => {
    state.palette = PALETTES[0].key;
    state.wheel = WHEELS[0].key;
    state.seriesId = 'm';
    state.modelKey = '';
    location.hash = '';
    applyTheme(getSeries('m'));
    sync();
    toast('已重置为默认配置');
  });

  $('#cfgSave').addEventListener('click', () => {
    const series = cur();
    const model = modelOf(series);
    const pal = PALETTES.find((p) => p.key === state.palette);
    const wh = WHEELS.find((w) => w.key === state.wheel);
    const code = `BMW-${randomCode(6)}`;
    toast(`配置单 ${code}：${series.cn} · ${model.key} · ${pal.name} · ${wh.name}`);
  });

  $('#guide').innerHTML = GUIDE.map((g) => `<div class="point"><h4>${g.t}</h4><p>${g.d}</p></div>`).join('');
}

function sync() {
  const series = cur();
  const model = modelOf(series);
  state.modelKey = model.key;

  // 车型
  $('#modelMini').replaceChildren(
    ...series.models.map((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `mini${m.key === model.key ? ' is-on' : ''}`;
      b.textContent = m.key;
      b.addEventListener('click', () => {
        state.modelKey = m.key;
        history.replaceState(null, '', `?series=${series.id}#${m.key}`);
        sync();
      });
      return b;
    })
  );
  document.querySelectorAll('#seriesMini .mini').forEach((b) =>
    b.classList.toggle('is-on', b.dataset.id === series.id)
  );

  const pal = PALETTES.find((p) => p.key === state.palette);
  const wh = WHEELS.find((w) => w.key === state.wheel);
  document.querySelectorAll('#swatches .swatch').forEach((b) => {
    const on = b.dataset.key === state.palette;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('#wheelOpts .wheel-btn').forEach((b) => {
    const on = b.dataset.key === state.wheel;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });

  $('#cfgBadge').textContent = model.name;
  $('#cfgPaint').textContent = pal.name;
  $('#cfgWheel').textContent = wh.name;
  $('#cfgSeries').textContent = series.cn;
  $('#paletteHint').textContent = pal.note;
  $('#cfgSummary').innerHTML = `
    <div><span>系列</span><b>${series.cn}</b></div>
    <div><span>车型</span><b>${model.name}</b></div>
    <div><span>漆面</span><b>${pal.name} · ${pal.type}</b></div>
    <div><span>轮毂</span><b>${wh.name} · ${wh.d}</b></div>
    <div class="summary-spec"><span>动力</span><b>${model.spec}</b></div>`;

  $('#cfgBook').href =
    `booking.html?series=${series.id}&model=${encodeURIComponent(model.key)}&paint=${state.palette}&wheel=${state.wheel}`;

  const svg = mountCar($('#cfgCar'), series, model, { palette: state.palette, wheel: state.wheel });
  if (svg) svg.classList.add('car-enter');
}

function boot() {
  mountChrome('configurator');
  stampYear();

  const series = cur();
  applyTheme(series);

  $('#crumbs').outerHTML = crumbsHtml([
    { label: '首页', href: 'index.html' },
    { label: '系列', href: 'series.html' },
    { label: '车身配置器' },
  ]);

  initControls();
  sync();

  window.addEventListener('hashchange', () => {
    state.modelKey = location.hash.replace('#', '');
    sync();
  });

  initNav();
  initReveal();
  hideBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
