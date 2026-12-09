/**
 * 车身渲染引擎（v2）
 * ---------------------------------------------------------------
 * 纯 SVG、无图片依赖。车头朝右，坐标归一化到 1000 × 400 的侧视图。
 * 车身轮廓按 body 类型选择，再叠加双肾格栅、天使眼、轮毂等零件。
 * 换色只改渐变 stop 的颜色。
 */

const NS = 'http://www.w3.org/2000/svg';
let uidN = 0;

export function el(tag, attrs = {}, children = []) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) {
    const v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (!c) continue;
    e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

export function svgRoot(attrs, children) {
  return el('svg', { xmlns: NS, viewBox: '0 0 1000 400', ...attrs }, children);
}

/* ------------------------------------------------------------------ */
/* 颜色工具                                                             */
/* ------------------------------------------------------------------ */

function hexToRgb(hex) {
  const h = String(hex || '#888888').trim();
  const m = h.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const s = h.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  if (Number.isNaN(n)) return [136, 136, 136];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}
export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r + 255 * amt, g + 255 * amt, b + 255 * amt);
}
export function isLight(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

/* ------------------------------------------------------------------ */
/* 轮廓（车头朝右，尾在左）                                             */
/* ------------------------------------------------------------------ */

const BODY_PATH = {
  // 四门轿车：三厢，长引擎盖、短前悬
  sedan:
    'M30 292 L38 296 L898 296 L918 288 C940 282 956 266 960 244 ' +
    'C962 228 952 212 936 204 L868 188 L786 178 L716 166 C696 160 676 150 658 136 ' +
    'L606 98 C588 84 568 76 544 74 L392 78 C372 81 356 90 346 104 ' +
    'L318 146 C244 152 168 160 108 172 C82 178 62 186 50 196 C36 210 34 228 38 246 L36 274 Z',
  // 双门轿跑：低趴溜背
  coupe:
    'M30 292 L38 296 L898 296 L918 288 C940 282 956 266 960 244 ' +
    'C962 228 950 212 934 204 L866 188 L782 178 L710 166 C690 160 670 150 652 136 ' +
    'L596 96 C578 82 558 74 534 72 L378 76 C356 79 342 88 332 104 ' +
    'L304 146 C232 152 162 160 108 172 C82 178 62 186 50 196 C36 210 34 228 38 246 L36 274 Z',
  // 旅行车：尾部方正
  wagon:
    'M30 290 L38 296 L898 296 L918 288 C940 282 956 266 960 244 ' +
    'C962 228 952 212 936 204 L868 188 L786 178 L714 166 C694 160 674 150 656 136 ' +
    'L604 98 C586 84 566 76 544 76 L342 82 C318 84 300 94 288 112 ' +
    'L262 146 C196 154 146 162 104 172 C80 178 62 186 50 196 C36 210 34 228 38 246 L36 274 Z',
  // SUV：高车身、直立车头
  suv:
    'M30 280 L38 290 L896 290 L916 282 C940 274 956 258 960 236 ' +
    'C962 220 952 204 936 196 L870 180 L794 170 L718 156 C698 150 678 140 660 126 ' +
    'L608 88 C590 74 570 66 548 66 L386 70 C364 73 348 82 336 98 ' +
    'L308 138 C238 144 172 152 116 164 C88 170 66 178 52 188 C36 202 34 224 38 244 L36 262 Z',
  // 掀背：短尾
  hatch:
    'M64 292 L70 296 L898 296 L918 288 C940 282 956 266 960 244 ' +
    'C962 228 952 212 936 204 L868 188 L786 178 L716 166 C696 160 676 150 658 136 ' +
    'L606 98 C588 84 568 76 544 74 L392 78 C372 81 356 90 346 104 ' +
    'L318 146 C252 152 190 160 142 172 C112 180 88 190 78 204 C70 218 68 238 70 256 Z',
  // 敞篷：无车顶
  roadster:
    'M30 292 L38 296 L898 296 L918 288 C940 282 956 266 960 244 ' +
    'C962 228 952 212 936 204 L868 188 L786 178 L716 166 C696 160 676 150 658 136 ' +
    'L628 108 C612 92 596 84 578 84 L438 88 C408 91 384 102 366 120 ' +
    'L340 148 C270 156 200 168 132 180 C92 186 66 194 52 204 C38 218 36 236 40 254 L38 274 Z',
};

const GLASS_PATH = {
  sedan:
    'M362 116 L396 90 C410 82 424 78 440 78 L542 76 C560 78 574 86 588 98 L622 128 ' +
    'L560 118 L466 112 Z',
  coupe:
    'M346 116 L382 88 C398 80 414 76 430 76 L530 74 C548 76 562 84 576 98 L606 124 ' +
    'L548 114 L452 108 Z',
  wagon:
    'M298 116 L330 92 C346 84 362 82 378 82 L542 80 C560 82 574 90 588 100 L622 130 ' +
    'L538 118 L404 112 Z',
  suv:
    'M356 106 L388 82 C404 72 420 68 438 68 L538 68 C556 70 570 78 582 88 L616 116 ' +
    'L544 108 L448 104 Z',
  hatch:
    'M350 116 L384 90 C400 82 416 80 432 80 L534 78 C550 80 562 88 574 98 L600 126 ' +
    'L540 114 L450 108 Z',
  roadster:
    'M436 130 L462 110 C476 102 492 98 508 98 L570 96 C586 98 600 106 612 120 ' +
    'L628 132 L566 124 L486 120 Z',
};

/** 半透明涂装覆盖区，让玻璃与车顶整块带色 */
const BODY_ZONE = {
  sedan:
    'M30 292 L38 296 L898 296 L918 288 C940 282 956 266 960 244 C962 228 952 212 936 204 ' +
    'L868 188 L786 178 L716 166 C696 160 676 150 658 136 L606 98 C588 84 568 76 544 74 ' +
    'L392 78 C372 81 356 90 346 104 L318 146 C244 152 168 160 108 172 C82 178 62 186 50 196 ' +
    'C36 210 34 228 38 246 L36 274 Z',
  coupe:
    'M30 292 L38 296 L898 296 L918 288 C940 282 956 266 960 244 C962 228 950 212 934 204 ' +
    'L866 188 L782 178 L710 166 C690 160 670 150 652 136 L596 96 C578 82 558 74 534 72 ' +
    'L378 76 C356 79 342 88 332 104 L304 146 C232 152 162 160 108 172 C82 178 62 186 50 196 ' +
    'C36 210 34 228 38 246 L36 274 Z',
  wagon:
    'M30 290 L38 296 L898 296 L918 288 C940 282 956 266 960 244 C962 228 952 212 936 204 ' +
    'L868 188 L786 178 L714 166 C694 160 674 150 656 136 L604 98 C586 84 566 76 544 76 ' +
    'L342 82 C318 84 300 94 288 112 L262 146 C196 154 146 162 104 172 C80 178 62 186 50 196 ' +
    'C36 210 34 228 38 246 L36 274 Z',
  suv:
    'M30 280 L38 290 L896 290 L916 282 C940 274 956 258 960 236 C962 220 952 204 936 196 ' +
    'L870 180 L794 170 L718 156 C698 150 678 140 660 126 L608 88 C590 74 570 66 548 66 ' +
    'L386 70 C364 73 348 82 336 98 L308 138 C238 144 172 152 116 164 C88 170 66 178 52 188 ' +
    'C36 202 34 224 38 244 L36 262 Z',
  hatch:
    'M64 292 L70 296 L898 296 L918 288 C940 282 956 266 960 244 C962 228 952 212 936 204 ' +
    'L868 188 L786 178 L716 166 C696 160 676 150 658 136 L606 98 C588 84 568 76 544 74 ' +
    'L392 78 C372 81 356 90 346 104 L318 146 C252 152 190 160 142 172 C112 180 88 190 78 204 ' +
    'C70 218 68 238 70 256 Z',
  roadster:
    'M30 292 L38 296 L898 296 L918 288 C940 282 956 266 960 244 C962 228 952 212 936 204 ' +
    'L868 188 L786 178 L716 166 C696 160 676 150 658 136 L628 108 C612 92 596 84 578 84 ' +
    'L438 88 C408 91 384 102 366 120 L340 148 C270 156 200 168 132 180 C92 186 66 194 52 204 ' +
    'C38 218 36 236 40 254 L38 274 Z',
};

/** 轮子位置与半径 */
const WHEEL = {
  sedan: { front: [762, 300], rear: [232, 300], r: 74 },
  coupe: { front: [762, 300], rear: [232, 300], r: 74 },
  wagon: { front: [760, 300], rear: [228, 300], r: 74 },
  suv: { front: [762, 294], rear: [232, 294], r: 84 },
  hatch: { front: [766, 300], rear: [230, 300], r: 72 },
  roadster: { front: [762, 300], rear: [232, 300], r: 72 },
};

/** 前脸锚点（车头在右） */
const FACE = {
  sedan: { x: 918, y: 240, lampX: 846, lampY: 214 },
  coupe: { x: 918, y: 240, lampX: 846, lampY: 212 },
  wagon: { x: 918, y: 240, lampX: 846, lampY: 214 },
  suv: { x: 916, y: 230, lampX: 846, lampY: 204 },
  hatch: { x: 918, y: 240, lampX: 846, lampY: 212 },
  roadster: { x: 918, y: 240, lampX: 846, lampY: 212 },
};

/* ------------------------------------------------------------------ */
/* 零件                                                                 */
/* ------------------------------------------------------------------ */

function defs(id, { body, light, glass }) {
  const dark = shade(body, -0.16);
  const top = shade(body, 0.3);
  return el('defs', {}, [
    el('linearGradient', { id: `${id}-paint`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': shade(top, 0.1) }),
      el('stop', { offset: '.22', 'stop-color': top }),
      el('stop', { offset: '.46', 'stop-color': body }),
      el('stop', { offset: '.8', 'stop-color': dark }),
      el('stop', { offset: '1', 'stop-color': shade(body, -0.3) }),
    ]),
    el('linearGradient', { id: `${id}-glass`, x1: '0', y1: '0', x2: '.3', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': shade(glass, 0.22) }),
      el('stop', { offset: '.45', 'stop-color': glass }),
      el('stop', { offset: '1', 'stop-color': shade(glass, -0.12) }),
    ]),
    el('linearGradient', { id: `${id}-tire`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
      el('stop', { offset: '0', 'stop-color': '#202126' }),
      el('stop', { offset: '1', 'stop-color': '#08080a' }),
    ]),
    el('radialGradient', { id: `${id}-rim`, cx: '.4', cy: '.36', r: '.8' }, [
      el('stop', { offset: '0', 'stop-color': '#f3f5f7' }),
      el('stop', { offset: '.55', 'stop-color': '#aab1b9' }),
      el('stop', { offset: '1', 'stop-color': '#565c64' }),
    ]),
    el('radialGradient', { id: `${id}-lamp`, cx: '.5', cy: '.45', r: '.62' }, [
      el('stop', { offset: '0', 'stop-color': '#ffffff' }),
      el('stop', { offset: '.5', 'stop-color': light }),
      el('stop', { offset: '1', 'stop-color': shade(light, -0.3) }),
    ]),
    el('linearGradient', { id: `${id}-chrom`, x1: '0', y1: '0', x2: '1', y2: '0' }, [
      el('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': '.15' }),
      el('stop', { offset: '.45', 'stop-color': '#ffffff', 'stop-opacity': '.9' }),
      el('stop', { offset: '.6', 'stop-color': '#c9d0d8', 'stop-opacity': '.85' }),
      el('stop', { offset: '1', 'stop-color': '#ffffff', 'stop-opacity': '.2' }),
    ]),
    el('radialGradient', { id: `${id}-shadow`, cx: '.5', cy: '.5', r: '.5' }, [
      el('stop', { offset: '0', 'stop-color': '#000', 'stop-opacity': '.5' }),
      el('stop', { offset: '.55', 'stop-color': '#000', 'stop-opacity': '.2' }),
      el('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': '0' }),
    ]),
  ]);
}

function wheel(id, cx, cy, r, spokes) {
  const g = el('g', { transform: `translate(${cx} ${cy})` });
  g.appendChild(el('circle', { r: r + 3, fill: `url(#${id}-tire)` }));
  g.appendChild(el('circle', { r, fill: 'none', stroke: '#26282d', 'stroke-width': 1.5 }));
  g.appendChild(el('circle', { r: r * 0.76, fill: '#0d0e11' }));
  g.appendChild(el('circle', { r: r * 0.71, fill: `url(#${id}-rim)` }));

  const sw = spokes >= 18 ? 1.7 : spokes >= 10 ? 2.6 : 5.6;
  const spokesG = el('g', {
    stroke: '#3b4048',
    'stroke-width': sw,
    'stroke-linecap': 'round',
  });
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 - Math.PI / 2;
    const r0 = r * 0.16;
    const r1 = r * 0.64;
    spokesG.appendChild(
      el('line', {
        x1: Math.cos(a) * r0,
        y1: Math.sin(a) * r0,
        x2: Math.cos(a) * r1,
        y2: Math.sin(a) * r1,
      })
    );
  }
  g.appendChild(spokesG);
  // 轮圈内缘
  g.appendChild(el('circle', { r: r * 0.7, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': .8 }));

  // 中心 BMW 圆标
  g.appendChild(el('circle', { r: r * 0.23, fill: '#111' }));
  g.appendChild(el('circle', { r: r * 0.205, fill: '#f2f2f0' }));
  const q = r * 0.205;
  g.appendChild(el('path', { d: `M0 ${-q} A${q} ${q} 0 0 1 ${q} 0 L0 0 Z`, fill: '#1c69d4' }));
  g.appendChild(el('path', { d: `M0 ${q} A${q} ${q} 0 0 1 ${-q} 0 L0 0 Z`, fill: '#1c69d4' }));
  g.appendChild(el('circle', { r: q, fill: 'none', stroke: '#1c69d4', 'stroke-width': .6 }));

  // 高光
  g.appendChild(
    el('path', {
      d: `M${-r * 0.62} ${-r * 0.42} A${r * 0.76} ${r * 0.76} 0 0 1 ${-r * 0.1} ${-r * 0.74}`,
      fill: 'none',
      stroke: 'rgba(255,255,255,.45)',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
    })
  );
  return g;
}

/* ------------------------------------------------------------------ */
/* 主渲染函数                                                           */
/* ------------------------------------------------------------------ */

/**
 * @param {object} o
 * @param {'sedan'|'coupe'|'wagon'|'suv'|'hatch'|'roadster'} o.body
 * @param {string} o.color   车身颜色
 * @param {number|string} o.spokes 轮毂辐条数
 * @param {string} o.light   光晕颜色（与系列主题联动）
 * @param {string} o.accent  系列强调色
 * @param {'m'|'i'|null} o.stripe 装饰条
 */
export function renderCar(o = {}) {
  const bodyType = BODY_PATH[o.body] ? o.body : 'sedan';
  const color = o.color || '#1c69d4';
  const light = o.light || '#ffffff';
  const accent = o.accent || '#1c69d4';
  const spokes = Number(o.spokes) || 10;
  const id = `c${(++uidN).toString(36)}`;
  const w = WHEEL[bodyType];
  const face = FACE[bodyType];
  const glassColor = isLight(color) ? '#3a4a5a' : '#1d2b38';

  const svg = svgRoot({ viewBox: '-40 0 1080 400', role: 'img', 'aria-label': '车辆侧视图' }, [
    defs(id, { body: color, light, glass: glassColor }),
  ]);

  // 地面阴影与光晕
  svg.appendChild(el('ellipse', { cx: 500, cy: 330, rx: 470, ry: 26, fill: `url(#${id}-shadow)` }));
  svg.appendChild(el('ellipse', { cx: 500, cy: 320, rx: 420, ry: 14, fill: light, opacity: '.16' }));

  // 车身
  svg.appendChild(el('path', { d: BODY_PATH[bodyType], fill: `url(#${id}-paint)` }));

  // 车窗
  svg.appendChild(el('path', { d: GLASS_PATH[bodyType], fill: `url(#${id}-glass)` }));
  svg.appendChild(
    el('path', {
      d: GLASS_PATH[bodyType],
      fill: 'none',
      stroke: 'rgba(255,255,255,.32)',
      'stroke-width': 1.2,
    })
  );

  // 敞篷：座舱内衬 + 独立挡风玻璃
  if (bodyType === 'roadster') {
    svg.appendChild(el('path', { d: 'M420 126 L560 120 C520 128 470 132 420 126 Z', fill: 'rgba(0,0,0,.35)' }));
    svg.appendChild(
      el('path', {
        d: 'M628 108 L636 92 L668 96 L662 116 Z',
        fill: `url(#${id}-glass)`,
        stroke: 'rgba(255,255,255,.4)',
        'stroke-width': 1,
      })
    );
  }

  // 车顶高光
  const roofHighlights = {
    sedan: 'M362 116 C382 96 400 82 424 79 L542 77',
    coupe: 'M346 116 C366 94 386 80 412 77 L530 75',
    wagon: 'M298 116 C318 98 338 85 366 83 L542 81',
    suv: 'M356 106 C376 88 398 72 426 70 L538 69',
    hatch: 'M350 116 C370 96 392 84 418 81 L534 79',
    roadster: 'M436 130 L486 120 L570 96',
  };
  svg.appendChild(
    el('path', {
      d: roofHighlights[bodyType],
      fill: 'none',
      stroke: 'rgba(255,255,255,.35)',
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
    })
  );

  // 车身腰线（高光）
  svg.appendChild(
    el('path', {
      d: 'M70 198 C210 178 400 164 580 174 C690 181 800 196 930 236',
      fill: 'none',
      stroke: 'rgba(255,255,255,.2)',
      'stroke-width': 2,
    })
  );
  // 腰线下方的暗面
  svg.appendChild(
    el('path', {
      d: 'M52 264 C230 248 430 242 640 252 C770 258 870 266 946 274 L946 288 L52 288 Z',
      fill: '#000',
      opacity: '.12',
    })
  );
  // 门槛反光
  svg.appendChild(el('path', { d: 'M72 288 C250 292 470 292 890 290', fill: 'none', stroke: 'rgba(255,255,255,.12)', 'stroke-width': 2 }));

  // 车门缝
  svg.appendChild(el('path', { d: 'M446 150 L442 286', stroke: 'rgba(0,0,0,.3)', 'stroke-width': 1.2, fill: 'none' }));
  svg.appendChild(el('path', { d: 'M652 164 L656 288', stroke: 'rgba(0,0,0,.3)', 'stroke-width': 1.2, fill: 'none' }));
  // 门把手
  svg.appendChild(el('rect', { x: 486, y: 212, width: 46, height: 7, rx: 3.5, fill: `url(#${id}-chrom)`, opacity: '.85' }));
  svg.appendChild(el('rect', { x: 694, y: 216, width: 42, height: 7, rx: 3.5, fill: `url(#${id}-chrom)`, opacity: '.85' }));

  // 轮拱阴影
  [w.front, w.rear].forEach(([cx, cy]) => {
    svg.appendChild(el('circle', { cx, cy, r: w.r + 8, fill: '#000', opacity: '.45' }));
  });

  // 前保险杠与下扰流
  svg.appendChild(
    el('path', {
      d: `M${face.x - 22} 292 L${face.x + 34} 286 C${face.x + 40} 264 ${face.x + 30} 248 ${face.x + 12} 244 L${face.x - 20} 254 Z`,
      fill: shade(color, -0.34),
    })
  );
  // 后保险杠
  svg.appendChild(el('path', { d: 'M36 290 L38 294 L104 294 L108 286 L44 282 Z', fill: shade(color, -0.3) }));

  // 轮毂
  svg.appendChild(wheel(id, w.front[0], w.front[1], w.r, spokes));
  svg.appendChild(wheel(id, w.rear[0], w.rear[1], w.r, spokes));

  // 轮拱镀铬衬线
  if (bodyType === 'suv' || bodyType === 'wagon') {
    [w.front, w.rear].forEach(([cx]) => {
      svg.appendChild(el('path', {
        d: `M${cx - w.r - 6} 300 A${w.r + 6} ${w.r + 6} 0 0 1 ${cx + w.r + 6} 300`,
        fill: 'none',
        stroke: 'rgba(255,255,255,.14)',
        'stroke-width': 3,
      }));
    });
  }

  // 车身描边（柔化边缘）
  svg.appendChild(el('path', { d: BODY_ZONE[bodyType], fill: 'none', stroke: 'rgba(0,0,0,.3)', 'stroke-width': 2 }));

  // ---- 车头：双肾格栅 + 天使眼（朝右） ----
  const gx = face.x;
  const gy = face.y;
  // 天使眼大灯：内环 + 外环（朝右车头）
  svg.appendChild(el('ellipse', { cx: 868, cy: face.lampY + 14, rx: 46, ry: 20, fill: light, opacity: '.22' }));
  // 双肾
  svg.appendChild(
    el('rect', { x: gx - 18, y: gy - 14, width: 34, height: 40, rx: 9, fill: '#0b0c0f', stroke: `url(#${id}-chrom)`, 'stroke-width': 1.6 })
  );
  svg.appendChild(el('rect', { x: gx - 12, y: gy - 7, width: 11, height: 26, rx: 5, fill: 'none', stroke: '#5a6068', 'stroke-width': 1.2 }));
  svg.appendChild(el('rect', { x: gx + 1, y: gy - 7, width: 11, height: 26, rx: 5, fill: 'none', stroke: '#5a6068', 'stroke-width': 1.2 }));
  // 天使眼：外环 + 内点
  svg.appendChild(el('circle', { cx: face.lampX + 14, cy: face.lampY, r: 15, fill: `url(#${id}-lamp)` }));
  svg.appendChild(el('circle', { cx: face.lampX + 14, cy: face.lampY, r: 10.5, fill: 'none', stroke: '#fff', 'stroke-width': 2.2, opacity: '.92' }));
  svg.appendChild(el('circle', { cx: face.lampX + 14, cy: face.lampY, r: 4, fill: '#fff' }));
  // 大灯罩
  svg.appendChild(el('ellipse', { cx: face.lampX + 14, cy: face.lampY, rx: 20, ry: 16, fill: 'none', stroke: 'rgba(0,0,0,.35)', 'stroke-width': 1 }));
  // 雾灯
  svg.appendChild(el('rect', { x: gx - 6, y: gy + 34, width: 16, height: 5, rx: 2.5, fill: `url(#${id}-chrom)`, opacity: '.6' }));

  // 车尾灯（朝左）
  const tailY = bodyType === 'suv' ? 198 : 202;
  svg.appendChild(
    el('path', { d: `M40 ${tailY} L96 ${tailY - 4} L92 ${tailY + 20} L40 ${tailY + 24} Z`, fill: '#d6241b', opacity: '.92' })
  );
  svg.appendChild(el('path', { d: `M46 ${tailY + 5} L82 ${tailY + 2}`, stroke: '#ff9a94', 'stroke-width': 1.6, opacity: '.85' }));
  // 尾部反光条
  svg.appendChild(el('rect', { x: 50, y: 254, width: 34, height: 5, rx: 2.5, fill: '#e22718', opacity: '.5' }));

  // 装饰条
  if (o.stripe === 'm') {
    svg.appendChild(el('rect', { x: gx - 52, y: gy + 2, width: 8, height: 30, fill: '#0066b1', opacity: '.95' }));
    svg.appendChild(el('rect', { x: gx - 44, y: gy + 2, width: 8, height: 30, fill: '#1c69d4', opacity: '.95' }));
    svg.appendChild(el('rect', { x: gx - 36, y: gy + 2, width: 8, height: 30, fill: '#e22718', opacity: '.95' }));
  } else if (o.stripe === 'i') {
    svg.appendChild(el('path', { d: 'M130 244 C310 222 510 214 700 228 C780 234 850 242 890 250', stroke: accent, 'stroke-width': 2.2, fill: 'none', opacity: '.85' }));
    svg.appendChild(el('circle', { cx: 106, cy: 246, r: 3.5, fill: accent }));
  }

  // 后视镜（车头在右，后视镜在 A 柱前）
  const mirrorX = bodyType === 'suv' ? 384 : 372;
  const mirrorY = bodyType === 'suv' ? 96 : 112;
  svg.appendChild(
    el('path', {
      d: `M${mirrorX} ${mirrorY} C${mirrorX - 14} ${mirrorY - 10} ${mirrorX - 32} ${mirrorY - 8} ${mirrorX - 38} ${mirrorY + 2} L${mirrorX - 30} ${mirrorY + 12} L${mirrorX + 2} ${mirrorY + 8} Z`,
      fill: shade(color, -0.12),
      stroke: 'rgba(0,0,0,.3)',
      'stroke-width': .8,
    })
  );

  // 车顶反光
  svg.appendChild(el('path', { d: 'M72 184 C270 162 490 152 700 170', fill: 'none', stroke: 'rgba(255,255,255,.06)', 'stroke-width': 8 }));

  return svg;
}

export const renderCarMini = renderCar;
