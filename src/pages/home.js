import '../style.css';
import { SERIES, getSeries, PALETTES, WHEELS, $ } from '../shared.js';
import { applyTheme, mountVisual, mountComposite, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, seriesHref, urlWithParams } from '../layout.js';
import { pictureFor } from '../pictures.js';
import { TECH, BUYING_STEPS } from '../site.js';

const state = {
  seriesId: seriesFromUrl(),
  palette: PALETTES[0].key,
  wheel: WHEELS[0].key,
};

const cur = () => getSeries(state.seriesId);

/* ---------- 主视觉：按系列切换的文案 ---------- */

function renderHeroText(series) {
  $('#heroKicker').textContent = series.hero.kicker;
  $('#heroCn').textContent = series.cn;
  $('#heroName').textContent = series.name;
  $('#heroTagline').textContent = series.tagline;
  $('#heroCaption').textContent = series.hero.caption;
  $('#heroCode').textContent = series.code;
  // 「3·5·7」这类较长的代号需要缩小水印字号，避免压到文案
  $('#heroCode').dataset.long = String(series.code.length > 2);

  const detail = $('#heroDetail');
  if (detail) detail.href = seriesHref(series.id, `series/${series.page}`);

  const hero = $('#hero');
  hero.classList.remove('is-enter');
  void hero.offsetWidth;
  hero.classList.add('is-enter');
}

/* ---------- 主视觉右侧：车型 Coverflow ---------- */

let cfIndex = 0;
let cfCount = 0;
let cfTimer = null;
let cfPaused = false;

/** 每张卡片按与当前索引的距离计算位移、缩放与旋转，形成 Coverflow */
function layoutCoverflow() {
  const slides = [...document.querySelectorAll('#coverflow .cf-slide')];
  slides.forEach((el, i) => {
    const d = i - cfIndex;
    const ad = Math.abs(d);
    const clamped = Math.max(-2, Math.min(2, d));

    const x = clamped * 28;                      // 水平位移（百分比）
    const scale = 1 - Math.min(ad, 2) * 0.17;    // 越远越小
    const rotY = clamped * -28;                  // 侧向卡片向内旋转
    const opacity = ad > 2 ? 0 : 1 - ad * 0.28;

    el.style.transform = `translate(-50%, -50%) translateX(${x}%) scale(${scale}) rotateY(${rotY}deg)`;
    el.style.opacity = String(opacity);
    // 当前卡片必须压在最上层；两侧按距离递减，避免旋转后的边缘互相穿插
    el.style.zIndex = String(ad === 0 ? 30 : ad === 1 ? 20 : 10);
    el.style.pointerEvents = ad > 2 ? 'none' : '';
    el.classList.toggle('is-active', d === 0);
    el.setAttribute('aria-hidden', String(d !== 0));
  });

  document.querySelectorAll('#cfDots .cf-dot').forEach((b, i) => {
    const on = i === cfIndex;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
}

function goTo(index) {
  if (!cfCount) return;
  cfIndex = (index + cfCount) % cfCount;
  layoutCoverflow();
}

function startAuto() {
  stopAuto();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cfTimer = setInterval(() => {
    if (!cfPaused && !document.hidden) goTo(cfIndex + 1);
  }, 4200);
}

function stopAuto() {
  if (cfTimer) clearInterval(cfTimer);
  cfTimer = null;
}

/** 按当前系列重建卡片流：同系列的每款车型各一张 */
function renderCoverflow(series) {
  const wrap = $('#coverflow');
  const dots = $('#cfDots');
  if (!wrap) return;

  cfIndex = 0;
  cfCount = series.models.length;

  wrap.replaceChildren(
    ...series.models.map((m, i) => {
      const fig = document.createElement('figure');
      fig.className = 'cf-slide';
      fig.dataset.index = String(i);

      const url = pictureFor(series.id, m.key);
      fig.innerHTML = `
        <div class="cf-shot">${
          url ? `<img src="${url}" alt="${series.cn} ${m.name}" loading="lazy" decoding="async">` : '<div class="img-placeholder">暂无图片</div>'
        }</div>
        <figcaption><b>${m.name}</b><span>${m.spec}</span></figcaption>`;

      fig.addEventListener('click', () => {
        if (i === cfIndex) {
          location.href = `${seriesHref(series.id, `series/${series.page}`)}#${m.key}`;
        } else {
          goTo(i);
        }
      });
      return fig;
    })
  );

  dots.replaceChildren(
    ...series.models.map((m, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cf-dot';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `切换到 ${m.name}`);
      b.addEventListener('click', () => {
        goTo(i);
        startAuto();
      });
      return b;
    })
  );

  layoutCoverflow();
  startAuto();
}

function initCoverflowControls() {
  $('#cfPrev')?.addEventListener('click', () => {
    goTo(cfIndex - 1);
    startAuto();
  });
  $('#cfNext')?.addEventListener('click', () => {
    goTo(cfIndex + 1);
    startAuto();
  });

  const stage = $('#heroStage');
  stage?.addEventListener('mouseenter', () => (cfPaused = true));
  stage?.addEventListener('mouseleave', () => (cfPaused = false));
  stage?.addEventListener('focusin', () => (cfPaused = true));
  stage?.addEventListener('focusout', () => (cfPaused = false));

  // 页面不可见时停止轮播，回来再启动
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAuto();
    else startAuto();
  });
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
  renderHeroText(series);
  renderCoverflow(series);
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
      mountVisual(visual, s, s.models[0]);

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
  const el = mountComposite($('#homeCfgCar'), series, model, { palette: state.palette, wheel: state.wheel });
  if (el) el.classList.add('car-enter');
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
  renderHeroText(series);
  renderCoverflow(series);
  initCoverflowControls();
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
