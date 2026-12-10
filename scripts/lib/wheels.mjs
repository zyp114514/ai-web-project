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
 * @param {{width:number,height:number,data:Uint8Array}} img
 * @param {{dark?:number, bg?:number[]|null}} opts
 *   bg 给定时，与该纯色接近的像素视为背景、不参与统计
 *   （车体图现在铺主题色底，若背景偏暗会干扰「找暗块」）
 * @returns {{cx:number, cy:number, r:number}[] | null} 像素单位，顺序为左、右
 */
export function detectWheels({ width, height, data }, { dark = 95, bg = null } = {}) {
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (data[i + 3] < 40) continue; // 透明区域不算
    if (bg) {
      const d =
        Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
      if (d < 24) continue; // 纯色背景不计入
    }
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum < dark) mask[p] = 1;
  }

  return detectByColumns(mask, width, height) || detectByComponents(mask, width, height);
}

/** 归一化为相对图像宽高的比例，便于在前端按任意尺寸缩放 */
export function normalizeWheels(wheels, width, height) {
  return wheels.map((w) => ({
    x: +(w.cx / width).toFixed(4),
    y: +(w.cy / height).toFixed(4),
    r: +(w.r / width).toFixed(4), // 半径按宽度归一化，保证等比缩放
  }));
}
