import '../style.css';
import { SERIES, getSeries, $ } from '../shared.js';
import { applyTheme, mountVisual, initNav, initReveal, hideBoot, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, urlWithParams } from '../layout.js';

/** 当前系列 id 来自 <body data-series-page="m"> */
const seriesId = document.body.dataset.seriesPage || SERIES[0].id;
const series = getSeries(seriesId);

const BODY_CN = {
  sedan: '四门轿车',
  coupe: '双门轿跑',
  wagon: '旅行车',
  suv: 'SUV / SAV',
  hatch: '掀背车',
  roadster: '双座敞篷',
};

function money(n) {
  return n.toLocaleString('zh-CN');
}

/* ---------- 头部 ---------- */

function renderHead() {
  // 面包屑与头部一起渲染：模板里 #crumbs 在 #pageHead 内部，
  // 先单独替换会随 innerHTML 覆盖一起丢失。
  $('#pageHead').innerHTML = `
    <div class="bg-code" aria-hidden="true">${series.code}</div>
    <div class="wrap">
      ${crumbsHtml([
        { label: '首页', href: 'index.html' },
        { label: '系列', href: 'series.html' },
        { label: series.cn },
      ])}
      <p class="eyebrow">${series.hero.kicker}</p>
      <h1>${series.cn}</h1>
      <p class="lead">${series.tagline}。${series.intro}</p>
      <div class="hero-actions" style="margin-top: 26px">
        <a class="btn btn-primary" href="${urlWithParams('booking.html', { series: series.id, model: series.models[0].key })}">预约试驾</a>
        <a class="btn btn-ghost" href="${urlWithParams('configurator.html', { series: series.id, model: series.models[0].key })}">配置这台车</a>
      </div>
    </div>`;
  document.title = `${series.cn} · ${series.tagline} · BMW 系列体验馆`;
}

/* ---------- 主视觉 ---------- */

function renderHero() {
  const heroModel = series.models[Math.min(1, series.models.length - 1)];
  const el = mountVisual($('#seriesHeroCar'), series, heroModel, {}, 'hero');
  if (el) el.classList.add('car-enter');
  $('#heroMeta').innerHTML = `
    <span>${series.code}</span><span class="dot">·</span><span>${series.name}</span><span class="dot">·</span><span>${series.models.length} 款车型</span>`;
}

/* ---------- 数据条 ---------- */

function renderStats() {
  const models = series.models;
  // 只看当前系列的车型，避免把跨系列的最大值算进来
  const maxPower = Math.max(...models.map((m) => m.power));
  const fastest = models.reduce((a, b) => (Number(a.accel) <= Number(b.accel) ? a : b));
  const totalSeats = Math.max(...models.map((m) => m.seats));
  $('#stats').innerHTML = `
    <div class="stat"><b>${models.length}</b><span>在售车型</span></div>
    <div class="stat"><b>${money(maxPower)}</b><span>系列最高功率（马力）</span></div>
    <div class="stat"><b>${fastest.accel}<small style="font-size:.45em"> s</small></b><span>最快零百 · ${fastest.key}</span></div>
    <div class="stat"><b>${totalSeats}</b><span>最多座位数</span></div>`;
}

/* ---------- 设计语言 ---------- */

function renderDesign() {
  $('#designTitle').textContent = series.design.title;
  $('#designText').textContent = series.design.text;
  $('#designPoints').innerHTML = series.design.points
    .map((p) => `<div class="point"><h4>${p.t}</h4><p>${p.d}</p></div>`)
    .join('');
}

/* ---------- 车型列表 ---------- */

function renderModels() {
  const host = $('#modelList');
  host.replaceChildren(
    ...series.models.map((m, i) => {
      const row = document.createElement('article');
      row.className = 'model-showcase';
      row.id = m.key;
      row.style.setProperty('--c', series.color);

      const visual = document.createElement('div');
      visual.className = 'ms-visual';
      mountVisual(visual, series, m, {});

      const body = document.createElement('div');
      body.className = 'ms-body';
      body.innerHTML = `
        <p class="ms-kicker">Model ${String(i + 1).padStart(2, '0')} · ${BODY_CN[m.body] || m.body}</p>
        <h3>${m.name}</h3>
        <p class="ms-desc">${m.desc}</p>
        <div class="ms-chips">
          <span class="chip">${m.spec}</span>
          <span class="chip">0-100 ${m.accel}s</span>
          <span class="chip">极速 ${m.top} km/h</span>
          <span class="chip">${m.seats} 座</span>
        </div>
        <table class="spec-table" style="margin-top: 6px">
          <tbody>
            <tr><th>最大功率</th><td><b>${m.power}</b><em>马力</em></td></tr>
            <tr><th>最大扭矩</th><td><b>${money(m.torque)}</b><em>N·m</em></td></tr>
            <tr><th>0-100 km/h</th><td><b>${m.accel}</b><em>秒</em></td></tr>
          </tbody>
        </table>
        <div class="ms-actions">
          <a class="btn btn-sm btn-primary" href="${urlWithParams('configurator.html', { series: series.id, model: m.key })}">配置这台车</a>
          <a class="btn btn-sm btn-ghost" href="${urlWithParams('booking.html', { series: series.id, model: m.key })}">预约试驾</a>
        </div>`;
      row.append(visual, body);
      return row;
    })
  );
}

/* ---------- 特质 / 配色说明 ---------- */

function renderTraits() {
  $('#traits').innerHTML = series.traits
    .map(
      (t, i) =>
        `<div class="trait"><span class="trait-num">0${i + 1}</span><h4>${t.t}</h4><p>${t.d}</p></div>`
    )
    .join('');
}

function renderPalette() {
  $('#paletteNote').textContent = series.paletteNote;
  const sw = $('#paletteSwatches');
  sw.replaceChildren(
    ...series.models.map((m) => {
      const d = document.createElement('div');
      d.className = 'point';
      d.innerHTML = `<h4 style="display:flex;align-items:center;gap:8px">
          <i style="width:14px;height:14px;border-radius:50%;background:${m.color};display:inline-block"></i>${m.key}
        </h4><p>${m.name}</p>`;
      return d;
    })
  );
}

/* ---------- 上一 / 下一系列 ---------- */

function renderPager() {
  const idx = SERIES.findIndex((s) => s.id === series.id);
  const prev = SERIES[(idx - 1 + SERIES.length) % SERIES.length];
  const next = SERIES[(idx + 1) % SERIES.length];
  $('#pager').innerHTML = `
    <a class="pager-link" href="${prev.page}">
      <span class="pager-dir">← 上一个系列</span>
      <b>${prev.cn}</b><small>${prev.name}</small>
    </a>
    <a class="pager-link" href="${next.page}" style="text-align:right">
      <span class="pager-dir">下一个系列 →</span>
      <b>${next.cn}</b><small>${next.name}</small>
    </a>`;
}

function boot() {
  mountChrome('series');
  stampYear();
  applyTheme(series);

  renderHead();
  renderHero();
  renderStats();
  renderDesign();
  renderModels();
  renderTraits();
  renderPalette();
  renderPager();

  initNav();
  initReveal();
  hideBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
