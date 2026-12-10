/**
 * 利用「车轮一定接触地面」这一几何约束定位车轮。
 *
 * 车轮是唯一贴着地面的圆形结构：圆心高度 = 地面线 − 半径。
 * 因此不必做三维霍夫搜索，只需沿横向扫描 cx、在半径窄带内取值，
 * 再用「圆周上的梯度强度」评分即可。这样能排除车灯、车身折线等伪圆。
 *
 * 地面线取车身下轮廓的高分位，忽略少量阴影像素。
 */

function grayscale({ width, height, data }) {
  const g = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    g[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return g;
}

function gradient(gray, width, height) {
  const mag = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      const gx =
        -gray[p - width - 1] - 2 * gray[p - 1] - gray[p + width - 1] +
        gray[p - width + 1] + 2 * gray[p + 1] + gray[p + width + 1];
      const gy =
        -gray[p - width - 1] - 2 * gray[p - width] - gray[p - width + 1] +
        gray[p + width - 1] + 2 * gray[p + width] + gray[p + width + 1];
      mag[p] = Math.hypot(gx, gy) / 4;
    }
  }
  return mag;
}

/**
 * @param {{width:number,height:number,data:Uint8Array}} img
 * @param {{bg:number[], rPrior?:number|null}} opts
 */
export function detectWheelsByGround(img, { bg, rPrior = null }) {
  const { width, height, data } = img;
  const gray = grayscale(img);
  const mag = gradient(gray, width, height);

  const isBg = (x, y) => {
    const i = (y * width + x) * 4;
    return Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 26;
  };

  // 每列最低的非背景像素
  const bottom = new Int16Array(width).fill(-1);
  for (let x = 0; x < width; x++) {
    for (let y = height - 1; y >= 0; y--) {
      if (!isBg(x, y)) {
        bottom[x] = y;
        break;
      }
    }
  }

  // 地面线：取下轮廓的高分位，避免个别阴影像素把线拉低
  const vals = [...bottom].filter((v) => v > 0).sort((a, b) => a - b);
  if (vals.length < 20) return null;
  const groundY = vals[Math.floor(vals.length * 0.97)];

  const rMin = rPrior
    ? Math.max(Math.round(width * 0.045), Math.round(rPrior * 0.86))
    : Math.round(width * 0.05);
  const rMax = rPrior
    ? Math.min(Math.round(width * 0.1), Math.round(rPrior * 1.14))
    : Math.round(width * 0.095);

  // 圆弧采样：跳过正下方（贴地处与阴影）
  const SAMPLES = 48;
  const cosA = new Float32Array(SAMPLES);
  const sinA = new Float32Array(SAMPLES);
  let count = 0;
  for (let i = 0; i < 96 && count < SAMPLES; i++) {
    const a = (i / 96) * Math.PI * 2;
    const s = Math.sin(a);
    if (s > 0.6) continue; // 跳过下方约 1/4 弧段
    cosA[count] = Math.cos(a);
    sinA[count] = s;
    count++;
  }

  const scoreAt = (cx, cy, r) => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < count; i++) {
      for (let t = -1; t <= 1; t++) {
        const x = Math.round(cx + cosA[i] * (r + t));
        const y = Math.round(cy + sinA[i] * (r + t));
        if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) continue;
        sum += mag[y * width + x];
        n++;
      }
    }
    const edge = n ? sum / n : 0;

    // 轮胎内部应该明显比外侧暗：保险杠、车灯之类的伪圆不满足
    let inside = 0;
    let insideN = 0;
    let outside = 0;
    let outsideN = 0;
    for (let i = 0; i < count; i += 2) {
      const ix = Math.round(cx + cosA[i] * r * 0.72);
      const iy = Math.round(cy + sinA[i] * r * 0.72);
      if (ix > 0 && iy > 0 && ix < width && iy < height) {
        inside += gray[iy * width + ix];
        insideN++;
      }
      const ox = Math.round(cx + cosA[i] * r * 1.28);
      const oy = Math.round(cy + sinA[i] * r * 1.28);
      if (ox > 0 && oy > 0 && ox < width && oy < height) {
        outside += gray[oy * width + ox];
        outsideN++;
      }
    }

    const contrast = insideN && outsideN ? outside / outsideN - inside / insideN : 0;
    const insideMean = insideN ? inside / insideN : 255;

    // 轮胎内部是均匀的深色；保险杠、车身转折处内部会混入较亮的背景
    const darkness = Math.max(0, 115 - insideMean) * 0.8;
    return edge + Math.max(0, contrast) * 0.7 + darkness;
  };

  const search = (from, to) => {
    let best = { score: -1, cx: -1, cy: -1, r: -1 };
    for (let cx = from; cx < to; cx += 2) {
      for (let r = rMin; r <= rMax; r += 2) {
        // 允许地面线有几像素误差
        for (let d = -6; d <= 6; d += 3) {
          const cy = groundY - r + d;
          if (cy < height * 0.45 || cy > height * 0.95) continue;
          const s = scoreAt(cx, cy, r);
          if (s > best.score) best = { score: s, cx, cy, r };
        }
      }
    }
    return best;
  };

  const l = search(Math.round(width * 0.08), Math.round(width * 0.46));
  const r = search(Math.round(width * 0.54), Math.round(width * 0.92));
  if (l.cx < 0 || r.cx < 0) return null;

  if (Math.abs(l.r - r.r) > Math.max(l.r, r.r) * 0.16) return null;
  if (Math.abs(l.cy - r.cy) > height * 0.06) return null;

  const avgR = (l.r + r.r) / 2;
  const avgY = (l.cy + r.cy) / 2;
  return [
    { cx: l.cx, cy: avgY, r: avgR, score: l.score },
    { cx: r.cx, cy: avgY, r: avgR, score: r.score },
  ];
}
