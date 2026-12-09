import '../style.css';
import { SERIES, getSeries, $ } from '../shared.js';
import { applyTheme, mountCar, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, seriesHref } from '../layout.js';
import { TIMELINE } from '../shared.js';

const DNA = [
  {
    t: '双肾格栅',
    d: '1933 年 BMW 303 首次使用两段式竖格栅。此后九十多年，它时而变大、时而变窄、时而封闭，但从未消失。',
  },
  {
    t: 'Hofmeister Kink',
    d: '1961 年 Neue Klasse 的 C 柱上出现了一个向前弯折的拐角，由设计师 Wilhelm Hofmeister 命名，至今仍是家族印记。',
  },
  {
    t: '后轮驱动',
    d: '除部分入门车型外，宝马坚持前置后驱布局，带来接近 50:50 的前后配重与精准的车头指向。',
  },
  {
    t: '直列六缸',
    d: '从 1917 年的飞机发动机到今天的 B58 / S58，直六是宝马最具代表性的发动机形式。',
  },
  {
    t: '短前悬',
    d: '发动机纵置、座舱后移，带来短前悬与长引擎盖——运动比例的核心来源。',
  },
  {
    t: '蓝白圆标',
    d: '蓝白配色常被解释为“旋转的螺旋桨”，官方说法是来自巴伐利亚州旗的蓝白色。',
  },
];

const MILESTONES = [
  { series: 'classic', key: '3', note: 'E21 · 1975', desc: '第一代 3 系接棒 02 系列，从此成为全球运动轿车的标尺。' },
  { series: 'x', key: 'X5', note: 'E53 · 1999', desc: '第一代 X5 创造了 SAV 这个词，把越野能力与公路操控合为一体。' },
  { series: 'm', key: 'M3', note: 'E30 · 1986', desc: '首款 M3 为 homologation 而生，成为整个 M 系列的精神源头。' },
  { series: 'i', key: 'i3', note: '2013', desc: '以碳纤维车身与 LifeDrive 架构，重新思考一台城市电动车该长什么样。' },
  { series: 'z', key: 'Z8', note: '1999', desc: '新千年的收藏级敞篷跑车，至今仍被认为是最美的宝马之一。' },
  { series: 'alpine', key: 'B8', note: '2022', desc: 'Alpina 的最后一批独立车型之一，代表手工调校时代的尾声。' },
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
      mountCar(visual, s, model, {});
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
