/**
 * 从侧视车体图中定位两个车轮（用于把独立生成的轮毂合成到车体上）。
 *
 * 为什么不用「最长连续暗段」：亮色轮辐会把轮胎的暗段切断，
 * 峰值会偏移到轮子边缘。改用「每列暗像素的数量」——轮子所在列暗像素最多，
 * 车底那条暗带在每一列都很少，两者区分度明显。
 *
 * 流程：
 *   1) 取图像下半部分（车身以上不参与）；
 *   2) 逐列统计暗像素数量并平滑；
 *   3) 在左右两半分别找最强峰值作为轮心横坐标；
 *   4) 用峰值附近「暗像素数 > 峰值 45%」的列宽估算轮径；
 *   5) 在该区间内求暗像素的平均纵坐标作为轮心高度。
 */

/** 求连通域（4 邻接）——仅在需要判断大块时使用 */
function components(mask, width, height) {
  const seen = new Uint8Array(width * height);
  const out = [];
  const stack = [];

  for (let start = 0; start < width * height; start++) {
    if (!mask[start] || seen[start]) continue;
    seen[start] = 1;
    stack.length = 0;
    stack.push(start);

    let area = 0;
    let minX = width, maxX = -1, minY = height, maxY = -1;

    while (stack.length) {
      const p = stack.pop();
      const x = p % width;
      const y = (p / width) | 0;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0 && mask[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (x < width - 1 && mask[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (y > 0 && mask[p - width] && !seen[p - width]) { seen[p - width] = 1; stack.push(p - width); }
      if (y < height - 1 && mask[p + width] && !seen[p + width]) { seen[p + width] = 1; stack.push(p + width); }
    }

    out.push({ area, minX, maxX, minY, maxY });
  }
  return out;
}

const smooth = (arr, radius = 2) => {
  const out = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    let sum = 0;
    let n = 0;
    for (let k = -radius; k <= radius; k++) {
      const j = i + k;
      if (j < 0 || j >= arr.length) continue;
      sum += arr[j];
      n++;
    }
    out[i] = sum / n;
  }
  return out;
};

/** 列投影法：每列暗像素数 */
function detectByColumns(mask, width, height) {
  const counts = new Float32Array(width);
  const sumY = new Float32Array(width);
  const yStart = Math.floor(height * 0.42);

  for (let x = 0; x < width; x++) {
    let n = 0;
    let sy = 0;
    for (let y = yStart; y < height; y++) {
      if (mask[y * width + x]) {
        n++;
        sy += y;
      }
    }
    counts[x] = n;
    sumY[x] = n ? sy / n : 0;
  }

  const c = smooth(counts, 2);
  const minCount = height * 0.16;

  const peakIn = (from, to) => {
    let bestX = -1;
    let bestV = 0;
    for (let x = from; x < to; x++) {
      if (c[x] < minCount) continue;
      if (c[x] > bestV) {
        bestV = c[x];
        bestX = x;
      }
    }
    return { x: bestX, v: bestV };
  };

  const left = peakIn(Math.floor(width * 0.06), Math.floor(width * 0.48));
  const right = peakIn(Math.floor(width * 0.52), Math.floor(width * 0.95));
  if (left.x < 0 || right.x < 0) return null;

  /**
   * 峰值附近连续超过阈值 45% 的列宽 → 轮径。
   * 深色车身整片都是暗的，列宽会被拉满，因此限制搜索窗口与半径上限，
   * 超限则返回 null，由调用方回退到别的测量方式。
   */
  const measure = (peakX, peakV) => {
    const th = peakV * 0.45;
    const limit = Math.round(width * 0.15);
    let l = peakX;
    let r = peakX;
    while (l > peakX - limit && l > 0 && c[l - 1] >= th) l--;
    while (r < peakX + limit && r < width - 1 && c[r + 1] >= th) r++;
    const span = r - l + 1;
    const rEst = span / 2;
    // 侧视图里轮径大致占图宽的 5.5%–11.5%；超出即认为测错（深色车身常见）
    if (rEst > width * 0.115 || rEst < width * 0.055) return null;

    // 轮心高度：取该区间内暗像素纵坐标的均值
    let sum = 0;
    let n = 0;
    for (let x = l; x <= r; x++) {
      if (!counts[x]) continue;
      sum += sumY[x] * counts[x];
      n += counts[x];
    }
    const cy = n ? sum / n : height * 0.72;
    if (cy < height * 0.5 || cy > height * 0.95) return null;
    return { cx: peakX, cy, r: rEst };
  };

  const l = measure(left.x, left.v);
  const r = measure(right.x, right.v);
  if (!l || !r) return null;

  if (Math.abs(l.cy - r.cy) > height * 0.18) return null;
  if (l.r < height * 0.1 || r.r < height * 0.1) return null;
  if (Math.abs(l.r - r.r) > Math.max(l.r, r.r) * 0.45) return null;

  return [
    { cx: l.cx, cy: l.cy, r: l.r * 1.02 },
    { cx: r.cx, cy: r.cy, r: r.r * 1.02 },
  ];
}

/** 连通域法（兜底）：找两个面积相近、近似方形的暗块 */
function detectByComponents(mask, width, height) {
  const total = width * height;
  const comps = components(mask, width, height).filter((c) => {
    const w = c.maxX - c.minX + 1;
    const h = c.maxY - c.minY + 1;
    const aspect = w / h;
    const cy = (c.minY + c.maxY) / 2;
    const areaRatio = c.area / total;
    return (
      areaRatio > 0.004 && areaRatio < 0.09 &&
      aspect > 0.6 && aspect < 1.7 &&
      cy > height * 0.42 && h > height * 0.1
    );
  });
  if (comps.length < 2) return null;

  comps.sort((a, b) => b.area - a.area);
  const picked = comps.slice(0, 6);
  const toWheel = (c) => ({
    cx: (c.minX + c.maxX) / 2,
    cy: (c.minY + c.maxY) / 2,
    r: Math.max(c.maxX - c.minX + 1, c.maxY - c.minY + 1) / 2,
  });

  const left = picked.filter((c) => (c.minX + c.maxX) / 2 < width / 2);
  const right = picked.filter((c) => (c.minX + c.maxX) / 2 >= width / 2);
  if (!left.length || !right.length) return null;

  const l = toWheel(left[0]);
  const r = toWheel(right[0]);
  if (Math.abs(l.cy - r.cy) > height * 0.12) return null;
  if (Math.abs(l.r - r.r) > Math.max(l.r, r.r) * 0.35) return null;
  if (l.cy < height * 0.45 || r.cy < height * 0.45) return null;

  return [
    { cx: l.cx, cy: l.cy, r: l.r * 1.04 },
    { cx: r.cx, cy: r.cy, r: r.r * 1.04 },
  ];
}

/**
 * 用「轮胎暗环」做最终定位。
 *
 * 轮胎外缘是一圈连续的深色环，是整张图里最明确的几何信号：
 * 在粗定位的圆心附近小范围搜索 (cx, cy, r)，
 * 取「圆周采样点平均最暗」的那组，即可得到准确圆心与半径。
 * 这一步对深色车漆同样有效，因为比较的是环与环外的相对明暗。
 */
function refineWithRing(lum, width, height, guess, rPrior = null) {
  const angles = 72;
  const cos = new Float32Array(angles);
  const sin = new Float32Array(angles);
  for (let i = 0; i < angles; i++) {
    const a = (i / angles) * Math.PI * 2;
    cos[i] = Math.cos(a);
    sin[i] = Math.sin(a);
  }

  /**
   * 评分用「环内外对比度」而不是「环上够不够暗」：
   * 黑色轮辋与轮胎一样暗，只看暗会把半径定到轮辋上；
   * 只有轮胎外缘才满足「环内明显比环外暗」。
   */
  const scoreAt = (cx, cy, r) => {
    let sum = 0;
    let good = 0;
    let n = 0;
    for (let i = 0; i < angles; i++) {
      // 跳过轮胎正下方：那里紧贴地面阴影，环外参照不可靠
      if (sin[i] > 0.7) continue;

      let inside = 255;
      for (let t = -2; t <= 2; t++) {
        const x = Math.round(cx + cos[i] * (r + t));
        const y = Math.round(cy + sin[i] * (r + t));
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const v = lum[y * width + x];
        if (v < inside) inside = v;
      }

      // 环外取 r+5..r+8 的中位数亮度作为参照
      const outer = [];
      for (let t = 5; t <= 8; t++) {
        const x = Math.round(cx + cos[i] * (r + t));
        const y = Math.round(cy + sin[i] * (r + t));
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        outer.push(lum[y * width + x]);
      }
      if (inside === 255 || !outer.length) continue;

      outer.sort((a, b) => a - b);
      const ref = outer[outer.length >> 1];
      const contrast = ref - inside;
      if (contrast > 0) {
        sum += Math.min(contrast, 90);
        good++;
      }
      n++;
    }
    if (!n) return 0;
    // 既要求平均对比度高，也要求大部分方向都成立（排除车灯之类的局部暗区）
    return (sum / n) * (good / n);
  };

  const rMin = Math.round(width * 0.048);
  const rMax = Math.round(width * 0.105);

  // 有先验时（同车型已知半径）只允许小幅微调，避免锁到轮拱
  const lo = rPrior
    ? Math.round(rPrior * 0.9)
    : Math.max(rMin, Math.round(guess.r * 0.78));
  const hi = rPrior
    ? Math.round(rPrior * 1.1)
    : Math.min(rMax, Math.round(guess.r * 1.22));

  let best = { cx: guess.cx, cy: guess.cy, r: guess.r, score: -1 };
  for (let cx = Math.round(guess.cx) - 10; cx <= Math.round(guess.cx) + 10; cx += 2) {
    for (let cy = Math.round(guess.cy) - 16; cy <= Math.round(guess.cy) + 16; cy += 2) {
      for (let r = lo; r <= hi; r += 2) {
        const s = scoreAt(cx, cy, r);
        if (s > best.score) best = { cx, cy, r, score: s };
      }
    }
  }

  // 圆环不够暗时说明没找到轮胎，保留粗定位结果
  return best.score > 45 ? best : guess;
}

/**
 * 轮廓精修：用「轮胎接地点」校正圆心高度。
 *
 * 轮胎下缘的接地点就是车身下轮廓的最低处，
 * 与车漆明暗无关，可以作为纵向位置的独立参照。
 * 半径不在这一步重算（圆拟合会退化），只校正纵坐标。
 */
function refineBySilhouette(img, bg, wheel) {
  const { width, height, data } = img;
  if (!bg) return wheel;

  const isBg = (x, y) => {
    const i = (y * width + x) * 4;
    if (data[i + 3] < 40) return true;
    return Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 26;
  };

  const bottomAt = (x) => {
    if (x < 0 || x >= width) return -1;
    for (let y = height - 1; y >= 0; y--) {
      if (!isBg(x, y)) return y;
    }
    return -1;
  };

  const cx = Math.round(wheel.cx);
  const r = wheel.r;

  // 接地点取轮心左右各 0.3r 内的最低值，避开轮拱与阴影的干扰
  let y0 = -1;
  const span = Math.max(2, Math.round(r * 0.3));
  for (let dx = -span; dx <= span; dx++) {
    const b = bottomAt(cx + dx);
    if (b > y0) y0 = b;
  }
  if (y0 < height * 0.45) return wheel;

  const cy = y0 - r;
  // 只排除明显不合理的校正（接到轮拱或阴影上），不要把正确的修正挡掉
  if (cy < height * 0.5 || cy > height * 0.95) return wheel;

  return { cx: wheel.cx, cy, r };
}

/** 诊断用：分别返回每种方法的原始结果，便于定位失败原因 */
export function debugDetect(img, bg) {
  const { width, height, data } = img;
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (data[i + 3] < 40) continue;
    if (bg) {
      const d = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
      if (d < 24) continue;
    }
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum < 95) mask[p] = 1;
  }
  return {
    columns: detectByColumns(mask, width, height),
    edges: detectByEdges(img, bg),
    components: detectByComponents(mask, width, height),
  };
}

/**
 * 边缘能量法：深色车身上「暗像素数量」区分度差，但轮毂的辐条、刹车盘、
 * 轮胎轮廓会产生密集的局部梯度，车身侧面则很平滑。
 * 因此按列累加梯度强度，峰值即轮心横坐标；峰值的宽度约为轮径。
 *
 * 注意：轮拱上沿的边界同样很强，会让纵坐标偏上，
 * 所以只在亮度法与轮廓法都失败时才使用。
 */
function detectByEdges(img, bg) {
  const { width, height, data } = img;
  const lum = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  const isBg = (p) => {
    const i = p * 4;
    if (data[i + 3] < 40) return true;
    if (!bg) return false;
    return Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 26;
  };

  const yStart = Math.floor(height * 0.44);
  const yEnd = Math.floor(height * 0.97);

  const energy = new Float32Array(width);
  const energyY = new Float32Array(width); // 该列边缘的加权纵坐标

  for (let y = yStart; y < yEnd; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (isBg(p)) continue;
      const gx = Math.abs(lum[p + 1] - lum[p - 1]);
      const gy = Math.abs(lum[p + width] - lum[p - width]);
      const g = gx * 0.6 + gy * 0.4;
      if (g < 8) continue; // 噪声阈值
      energy[x] += g;
      energyY[x] += g * y;
    }
  }

  const c = smooth(energy, 3);
  const peakIn = (from, to) => {
    let bestX = -1;
    let bestV = 0;
    for (let x = from; x < to; x++) {
      if (c[x] > bestV) {
        bestV = c[x];
        bestX = x;
      }
    }
    return { x: bestX, v: bestV };
  };

  const left = peakIn(Math.floor(width * 0.06), Math.floor(width * 0.48));
  const right = peakIn(Math.floor(width * 0.52), Math.floor(width * 0.94));
  if (left.x < 0 || right.x < 0) return null;

  const measure = (peakX, peakV) => {
    const th = peakV * 0.5;
    const limit = Math.round(width * 0.17);
    let l = peakX;
    let r = peakX;
    while (l > peakX - limit && l > 0 && c[l - 1] >= th) l--;
    while (r < peakX + limit && r < width - 1 && c[r + 1] >= th) r++;

    // 这里的半径只是粗估，后续会由轮胎暗环精修，不做范围否决
    const rEst = Math.max(width * 0.045, (r - l + 1) / 2);

    let sum = 0;
    let n = 0;
    for (let x = l; x <= r; x++) {
      sum += energyY[x];
      n += energy[x];
    }
    const cy = n > 0 ? sum / n : (yStart + yEnd) / 2;

    return { cx: peakX, cy, r: rEst };
  };

  const l = measure(left.x, left.v);
  const r = measure(right.x, right.v);
  if (!l || !r) return null;
  if (Math.abs(l.cx - r.cx) < width * 0.28) return null;

  return [l, r];
}

/**
 * @param {{width:number,height:number,data:Uint8Array}} img
 * @param {{dark?:number, bg?:number[]|null}} opts
 *   bg 给定时，与该纯色接近的像素视为背景、不参与统计
 * @returns {{cx:number, cy:number, r:number}[] | null} 像素单位，顺序为左、右
 */
export function detectWheels(img, { dark = 95, bg = null, rPrior = null } = {}) {
  const { width, height, data } = img;

  const mask = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (data[i + 3] < 40) continue;
    if (bg) {
      const d = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
      if (d < 24) continue;
    }
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum < dark) mask[p] = 1;
  }

  /*
   * 三种方法各有短板：亮度法对深色车失效，边缘法的纵坐标受轮拱影响，
   * 连通域法会被车底阴影合并。因此不要求单一方法完整通过校验，
   * 而是「位置取首个可用结果，半径取三种结果的中位数」，
   * 最后统一用轮廓把圆心高度拉回轮胎接地点。
   */
  const columns = detectByColumns(mask, width, height);
  const edges = detectByEdges(img, bg);
  const comps = detectByComponents(mask, width, height);

  const base = columns || edges || comps;
  if (!base) return null;

  const radii = [columns, edges, comps]
    .filter(Boolean)
    .flatMap((ws) => ws.map((w) => w.r))
    .sort((a, b) => a - b);
  const median = radii.length ? radii[Math.floor(radii.length / 2)] : base[0].r;

  // 侧视图里轮径约占图宽 4.8%–11.5%
  const r = Math.min(Math.max(median, width * 0.048), width * 0.115);

  let wheels = base.map((w) => refineBySilhouette(img, bg, { cx: w.cx, cy: w.cy, r }));

  // 最后用轮胎暗环做一次联合精定位（同时校正圆心与半径）
  const lum = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  wheels = wheels.map((w) => refineWithRing(lum, width, height, w, rPrior));

  // 有先验时以先验半径为准（单图估半径不可靠），再用接地点重算高度
  if (rPrior) {
    wheels = wheels.map((w) => {
      const r = Math.min(Math.max(w.r, rPrior * 0.9), rPrior * 1.1);
      return refineBySilhouette(img, bg, { cx: w.cx, cy: w.cy, r });
    });
  }

  // 左右轮必须分居两侧且高度接近
  const [l, right] = wheels;
  if (Math.abs(l.cx - right.cx) < width * 0.28) return null;
  if (Math.abs(l.cy - right.cy) > height * 0.12) {
    const cy = (l.cy + right.cy) / 2;
    wheels = wheels.map((w) => ({ ...w, cy }));
  }

  return wheels;
}

/** 归一化为相对图像宽高的比例，便于在前端按任意尺寸缩放 */
export function normalizeWheels(wheels, width, height) {
  return wheels.map((w) => ({
    x: +(w.cx / width).toFixed(4),
    y: +(w.cy / height).toFixed(4),
    r: +(w.r / width).toFixed(4), // 半径按宽度归一化，保证等比缩放
  }));
}
