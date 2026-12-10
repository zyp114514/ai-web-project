import '../style.css';
import { SERIES, getSeries, PALETTES, WHEELS, $ } from '../shared.js';
import { applyTheme, mountCar, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, seriesHref, urlWithParams } from '../layout.js';
import { TECH, BUYING_STEPS } from '../site.js';

const state = {
  seriesId: seriesFromUrl(),
  palette: PALETTES[0].key,
  wheel: WHEELS[0].key,
};

const cur = () => getSeries(state.seriesId);

/* ---------- 主视觉 ---------- */

function renderHero(series) {
  $('#heroKicker').textContent = series.hero.kicker;
  $('#heroCn').textContent = series.cn;
  $('#heroName').textContent = series.name;
  $('#heroTagline').textContent = series.tagline;
  $('#heroCaption').textContent = series.hero.caption;
  $('#heroCode').textContent = series.code;

  const detail = $('#heroDetail');
  detail.href = seriesHref(series.id, `series/${series.page}`);

  const hero = $('#hero');
  hero.classList.remove('is-enter');
  void hero.offsetWidth;
  hero.classList.add('is-enter');

  const model = series.models[Math.min(1, series.models.length - 1)];
  const svg = mountCar($('#heroCar'), series, model, { palette: state.palette, wheel: state.wheel });
  if (svg) svg.classList.add('car-enter');

  $('#heroLegend').innerHTML = series.models
    .map(
      (m) =>
        `<a class="legend-pill${m.key === model.key ? ' is-on' : ''}" href="${seriesHref(series.id, `series/${series.page}`)}#${m.key}">${m.key}</a>`
    )
    .join('');
}

/* ---------- 切换器 ---------- */

function initSwitcher() {
  const wrap = $('#switcher');
  wrap.replaceChildren(
    ...SERIES.map((s, i) => {
      const a = document.createElement('a');
      a.className = 'sw-btn';
      a.href = `?series=${s.id}`;
      a.dataset.id = s.id;
      a.style.setProperty('--c', s.color);
      a.setAttribute('role', 'tab');
      a.innerHTML = `
        <span class="sw-dot" style="background:${s.color}"></span>
        <span class="sw-text"><b>${s.cn}</b><small>${s.name}</small></span>
        <kbd>${i + 1}</kbd>`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        select(s.id);
      });
      return a;
    })
  );

  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= SERIES.length) select(SERIES[n - 1].id);
  });
}

function syncSwitcher() {
  document.querySelectorAll('#switcher .sw-btn').forEach((a) => {
    const on = a.dataset.id === state.seriesId;
    a.classList.toggle('is-active', on);
    a.setAttribute('aria-selected', String(on));
  });
}

function select(id) {
  if (id === state.seriesId) return;
  state.seriesId = id;
  const series = cur();
  state.palette = PALETTES[0].key;
  state.wheel = WHEELS[0].key;

  applyTheme(series);
  syncSwitcher();
  renderHero(series);
  renderCfgPreview(series);
  renderSeriesCards();

  // 只更新地址栏，不刷新页面
  history.replaceState(null, '', `?series=${id}`);
  document.title = `BMW ${series.cn} · 系列体验馆`;
}

/* ---------- 系列卡片 ---------- */

function renderSeriesCards() {
  const grid = $('#seriesGrid');
  grid.replaceChildren(
    ...SERIES.map((s) => {
      const a = document.createElement('a');
      a.className = 'series-card';
      a.href = seriesHref(s.id, `series/${s.page}`);
      a.style.setProperty('--c', s.color);

      const visual = document.createElement('div');
      visual.className = 'sc-visual';
      mountCar(visual, s, s.models[0], {});

      const body = document.createElement('div');
      body.className = 'sc-body';
      body.innerHTML = `
        <div class="sc-top"><span class="sc-dot"></span><h3>${s.cn}</h3></div>
        <span class="sc-en">${s.name}</span>
        <p class="sc-tag">${s.tagline}</p>
        <span class="sc-more">查看系列 <span aria-hidden="true">→</span></span>
      `;
      a.append(visual, body);
      return a;
    })
  );
}

/* ---------- 技术亮点 / 流程 ---------- */

function renderTech() {
  $('#techPoints').innerHTML = TECH.map(
    (t) => `<div class="point"><h4>${t.t}</h4><p>${t.d}</p></div>`
  ).join('');
}

function renderSteps() {
  $('#steps').innerHTML = BUYING_STEPS.map(
    (s) => `<div class="step"><div class="n">${s.n}</div><h4>${s.t}</h4><p>${s.d}</p></div>`
  ).join('');
}

/* ---------- 配置预览 ---------- */

function renderCfgPreview(series) {
  const model = series.models[Math.min(1, series.models.length - 1)];
  const svg = mountCar($('#homeCfgCar'), series, model, { palette: state.palette, wheel: state.wheel });
  if (svg) svg.classList.add('car-enter');
  $('#homeCfgBadge').textContent = model.name;
  const stage = $('#homeCfgCar').closest('.cfg-stage');
  if (stage) stage.dataset.series = series.id;
}

/* ---------- 启动 ---------- */

function boot() {
  mountChrome('home');
  stampYear();

  const series = cur();
  applyTheme(series);
  if (state.seriesId !== SERIES[0].id) {
    // 分享链接：首尾标题跟随主题
    document.title = `BMW ${series.cn} · 系列体验馆`;
  }

  initSwitcher();
  syncSwitcher();
  renderHero(series);
  renderSeriesCards();
  renderTech();
  renderSteps();
  renderCfgPreview(series);

  initNav();
  initReveal();
  hideBoot();

  // 配置预览点击跳配置器
  $('#homeCfgCar')?.closest('.cfg-stage')?.addEventListener('click', () => {
    location.href = urlWithParams('configurator.html', { series: series.id });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
