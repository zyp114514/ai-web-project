import '../style.css';
import { SERIES, getSeries, $ } from '../shared.js';
import { applyTheme, mountVisual, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, seriesHref } from '../layout.js';

const CHOSER = [
  { t: '注重驾驶乐趣', d: 'M 系列为首选。后轮驱动、直列六缸与赛道化调校，其代价是舒适性有所让步。', series: 'm' },
  { t: '关注用车成本与科技配置', d: 'i 系列为首选。纯电驱动、低噪音与智能座舱，适合城市通勤及固定路线。', series: 'i' },
  { t: '长途出行频繁、家庭成员较多', d: 'X 系列为首选。坐姿更高、通过性更强，X7 可提供七个座位。', series: 'x' },
  { t: '倾向稳妥、经典而不张扬', d: '3 / 5 / 7 系为首选。后驱轿车的比例最为纯粹，长期保值表现亦较优。', series: 'classic' },
  { t: '偏好个性化的驾驶体验', d: 'Z 系列为首选。双座敞篷布局，以驾驶感受而非实用性为取向。', series: 'z' },
  { t: '追求低调的独特性', d: 'Alpina 为首选。手工调校、限量生产，辨识度高而外观克制。', series: 'alpine' },
];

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
      mountVisual(visual, s, s.models[Math.min(1, s.models.length - 1)]);
      const body = document.createElement('div');
      body.className = 'sc-body';
      body.innerHTML = `
        <div class="sc-top"><span class="sc-dot"></span><h3>${s.cn}</h3></div>
        <span class="sc-en">${s.name} · ${s.models.length} 款</span>
        <p class="sc-tag">${s.tagline}</p>
        <p class="sc-tag" style="font-size: 12.5px; opacity: .8">${s.hero.caption}</p>
        <span class="sc-more">进入系列 <span aria-hidden="true">→</span></span>`;
      a.append(visual, body);
      return a;
    })
  );
}

function renderChooser() {
  const wrap = $('#chooser');
  wrap.replaceChildren(
    ...CHOSER.map((c) => {
      const s = getSeries(c.series);
      const a = document.createElement('a');
      a.className = 'point';
      a.href = seriesHref(s.id, `series/${s.page}`);
      a.style.textDecoration = 'none';
      a.style.borderLeft = `3px solid ${s.color}`;
      a.innerHTML = `<h4>${c.t}</h4><p>${c.d}</p>`;
      return a;
    })
  );
}

function renderAllModels() {
  const rows = SERIES.flatMap((s) => s.models.map((m) => ({ s, m })));
  $('#totalModels').textContent = String(rows.length);
  const table = $('#allModels');
  table.innerHTML = `
    <thead><tr><th>车型</th><th>系列</th><th>车身</th><th>功率</th><th>0-100 km/h</th><th>最高车速</th></tr></thead>
    <tbody>
      ${rows
        .map(
          ({ s, m }) => `
        <tr>
          <td><a href="${seriesHref(s.id, `series/${s.page}`)}#${m.key}" style="text-decoration:none;color:var(--accent)">${m.name}</a></td>
          <td><b>${s.cn}</b></td>
          <td>${m.spec}</td>
          <td><b>${m.power}</b> <em>马力</em></td>
          <td><b>${m.accel}</b> <em>秒</em></td>
          <td><b>${m.top}</b> <em>km/h</em></td>
        </tr>`
        )
        .join('')}
    </tbody>`;
}

function boot() {
  mountChrome('series');
  stampYear();

  // 系列总览默认用 3/5/7 系的古典主题，也允许 ?series= 覆盖
  const series = getSeries(seriesFromUrl('classic'));
  applyTheme(series);

  $('#crumbs').outerHTML = crumbsHtml([
    { label: '首页', href: 'index.html' },
    { label: '系列总览' },
  ]);

  renderSeriesCards();
  renderChooser();
  renderAllModels();

  initNav();
  initReveal();
  hideBoot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
