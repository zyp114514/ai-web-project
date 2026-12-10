import '../style.css';
import { SERIES, getSeries, $ } from '../shared.js';
import { applyTheme, mountVisual, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, seriesHref } from '../layout.js';
import { TIMELINE } from '../shared.js';

const DNA = [
  {
    t: '双肾格栅',
    d: '1933 年 BMW 303 首次采用两段式竖格栅。此后九十余年，格栅的尺寸与形态屡经变化，但这一元素始终保留。',
  },
  {
    t: 'Hofmeister Kink',
    d: '1961 年，Neue Klasse 的 C 柱上出现了一处向前弯折的拐角，由设计师 Wilhelm Hofmeister 命名，此后成为跨越数代的家族特征。',
  },
  {
    t: '后轮驱动',
    d: '除部分入门车型外，宝马坚持前置后驱布局，由此获得接近 50:50 的前后配重与明确的车头指向。',
  },
  {
    t: '直列六缸',
    d: '自 1917 年的航空发动机至今日的 B58 / S58，直列六缸是宝马最具代表性的发动机形式。',
  },
  {
    t: '短前悬',
    d: '发动机纵置、座舱后移，由此形成短前悬与长引擎盖，这是运动化比例的核心来源。',
  },
  {
    t: '蓝白圆标',
    d: '蓝白配色常被解释为“旋转的螺旋桨”，官方说明称其源自巴伐利亚州旗的蓝白色。',
  },
];

const MILESTONES = [
  { series: 'classic', key: '3', note: 'E21 · 1975', desc: '第一代 3 系接替 02 系列，此后长期作为全球运动轿车的参照标准。' },
  { series: 'x', key: 'X5', note: 'E53 · 1999', desc: '第一代 X5 创立 SAV 这一概念，将越野能力与公路操控结合于一体。' },
  { series: 'm', key: 'M3', note: 'E30 · 1986', desc: '首款 M3 为满足赛事认证要求而生，此后成为整个 M 系列的技术与精神源头。' },
  { series: 'i', key: 'i3', note: '2013', desc: '以碳纤维车身与 LifeDrive 架构，重新界定了城市电动车的形态。' },
  { series: 'z', key: 'Z8', note: '1999', desc: '新千年前后的收藏级敞篷跑车，至今仍被视为宝马设计中最具代表性的作品之一。' },
  { series: 'alpine', key: 'B8', note: '2022', desc: 'Alpina 独立运营时期的最后一批车型之一，标志着手工调校时代的尾声。' },
];

function renderTimeline() {
  $('#timeline').replaceChildren(
    ...TIMELINE.map((t) => {
      const li = document.createElement('li');
      li.className = 'tl-item';
      li.innerHTML = `
        <span class="tl-year">${t.year}</span>
        <span class="tl-node" aria-hidden="true"></span>
        <div class="tl-card"><h4>${t.title}</h4><p>${t.text}</p></div>`;
      return li;
    })
  );
}

function renderDNA() {
  $('#dna').innerHTML = DNA.map(
    (d, i) =>
      `<div class="trait"><span class="trait-num">${String(i + 1).padStart(2, '0')}</span><h4>${d.t}</h4><p>${d.d}</p></div>`
  ).join('');
}

function renderMilestones() {
  $('#milestones').replaceChildren(
    ...MILESTONES.map((m) => {
      const s = getSeries(m.series);
      const model = s.models.find((x) => x.key === m.key) || s.models[0];
      const card = document.createElement('article');
      card.className = 'model-card';
      const visual = document.createElement('div');
      visual.className = 'model-visual';
      mountVisual(visual, s, model);
      const body = document.createElement('div');
      body.className = 'model-body';
      body.innerHTML = `
        <div class="model-head"><h3>${model.name}</h3><span class="model-key">${m.note}</span></div>
        <p class="model-desc">${m.desc}</p>
        <p class="model-spec">${s.cn} · ${model.spec}</p>
        <a class="model-cta" href="${seriesHref(s.id, `series/${s.page}`)}#${model.key}">查看所属系列 <span aria-hidden="true">→</span></a>`;
      card.append(visual, body);
      return card;
    })
  );
}

function renderYears() {
  const now = new Date().getFullYear();
  document.querySelectorAll('[data-years-since]').forEach((el) => {
    const from = Number(el.dataset.yearsSince);
    if (Number.isFinite(from)) el.textContent = String(now - from);
  });
}

function boot() {
  mountChrome('heritage');
  stampYear();
  renderYears();

  const series = getSeries(seriesFromUrl('classic'));
  applyTheme(series);

  $('#crumbs').outerHTML = crumbsHtml([{ label: '首页', href: 'index.html' }, { label: '品牌历史' }]);

  renderTimeline();
  renderDNA();
  renderMilestones();

  initNav();
  initReveal();
  hideBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
