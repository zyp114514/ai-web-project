import '../style.css';
import { SERIES, getSeries, $ } from '../shared.js';
import { applyTheme, mountCar, initNav, initReveal, hideBoot, seriesFromUrl, stampYear } from '../shared.js';
import { mountChrome, crumbsHtml, seriesHref } from '../layout.js';

const CHOSER = [
  { t: '想要驾驶乐趣', d: 'M 系列是答案。后驱、直六、赛道调校，代价是舒适性做了让步。', series: 'm' },
  { t: '在意用车成本与科技感', d: 'i 系列是答案。纯电、低噪音、智能座舱，适合城市与固定通勤。', series: 'i' },
  { t: '常跑长途、家里人多', d: 'X 系列是答案。更高坐姿、更强通过性，X7 还能带你一家七口。', series: 'x' },
  { t: '稳妥、经典、不张扬', d: '3 / 5 / 7 系是答案。最纯粹的后驱轿车比例，长期保值也更好。', series: 'classic' },
  { t: '想要一点自我', d: 'Z 系列是答案。敞篷、双座，不为了实用，只为了那口气。', series: 'z' },
  { t: '低调但要与众不同', d: 'Alpina 是答案。手工调校、限量生产，懂的人一眼就懂。', series: 'alpine' },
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
      mountCar(visual, s, s.models[Math.min(1, s.models.length - 1)], {});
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
