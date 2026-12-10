import '../style.css';
import { SERIES, getSeries, PALETTES, WHEELS, $, randomCode } from '../shared.js';
import { applyTheme, mountCar, toast, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, urlWithParams } from '../layout.js';

const params = new URLSearchParams(location.search);
/**
 * hash 兜底参数：静态服务器可能把 /x.html?a=1 301 到 /x 并丢弃 query，
 * 而 hash 会被保留，因此站内链接会把参数同时写进两处。
 */
const hashRaw = location.hash.replace(/^#/, '');
const hashParams = new URLSearchParams(hashRaw);
const param = (key) => params.get(key) ?? hashParams.get(key);

/** 兼容旧式 #M3 形式的锚点（无 “=” 时视为车型 key） */
const legacyHashModel = hashRaw && !hashRaw.includes('=') ? decodeURIComponent(hashRaw) : '';

const state = {
  seriesId: SERIES.some((s) => s.id === param('series')) ? param('series') : seriesFromUrl(),
  modelKey: param('model') || legacyHashModel || '',
  palette: param('paint') || PALETTES[0].key,
  wheel: param('wheel') || WHEELS[0].key,
};

if (!PALETTES.some((p) => p.key === state.palette)) state.palette = PALETTES[0].key;
if (!WHEELS.some((w) => w.key === state.wheel)) state.wheel = WHEELS[0].key;

const cur = () => getSeries(state.seriesId);
const modelOf = (series) =>
  series.models.find((m) => m.key === state.modelKey) ||
  series.models[Math.min(1, series.models.length - 1)];

/** 把当前配置同步到地址栏（query 与 hash 双写，见 urlWithParams 注释） */
function updateUrl(series, model) {
  const qs = new URLSearchParams({
    series: series.id,
    model: model.key,
    paint: state.palette,
    wheel: state.wheel,
  }).toString();
  history.replaceState(null, '', `?${qs}#${qs}`);
}

const GUIDE = [
  { t: '纯色漆与金属漆', d: '纯色漆（如雪山白、多伦多红）色彩纯粹，补漆成本较低；金属漆在光照下呈现细腻的金属颗粒，二手交易时接受度更高，但需加价选装。' },
  { t: '哑光漆需谨慎选择', d: '冰霜银一类哑光漆具有较强辨识度，但只能手工清洗、不可打蜡，且补漆难度较高，更适合具备固定车库条件的使用者。' },
  { t: '深色与浅色的视觉差异', d: '同一车型采用深色漆（蓝宝石黑、德拉维特灰）时，视觉上更为紧凑、更具力量感；浅色漆则使车身轮廓显得更为舒展。' },
  { t: '轮毂尺寸的实际影响', d: '大尺寸轮毂视觉上更具运动感，但胎壁更薄，对细碎振动的过滤能力相应下降。日常通勤建议选择 18–19 英寸，若以姿态为优先，可考虑 20 英寸。' },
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

  // 参数同时写进 query 与 hash（原因见 urlWithParams 注释）
  $('#cfgBook').href = urlWithParams('booking.html', {
    series: series.id,
    model: model.key,
    paint: state.palette,
    wheel: state.wheel,
  });

  updateUrl(series, model);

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
    const hp = new URLSearchParams(location.hash.replace(/^#/, ''));
    const next = hp.get('model');
    if (next && next !== state.modelKey) {
      state.modelKey = next;
      sync();
    }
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
