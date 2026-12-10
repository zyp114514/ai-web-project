/**
 * 直接测量轮胎包围盒：贴地的深色连通块。
 *
 * 与霍夫/接地圆不同，这里不假设形状，只利用两个事实：
 *   1) 轮胎是画面里最深的一类像素；
 *   2) 轮胎与地面接触，包围盒底边落在下轮廓的最低处。
 * 车底阴影是细长条带，用高度过滤即可排除。
 */

function components(mask, width, height) {
  const seen = new Uint8Array(width * height);
  const out = [];
  const stack = [];
  for (let start = 0; start < width * height; start++) {
    if (!mask[start] || seen[start]) continue;
    seen[start] = 1;
    stack.length = 0;
    stack.push(start);
    let area = 0, minX = width, maxX = -1, minY = height, maxY = -1;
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

export function detectWheelsByBlob(img, { bg }) {
  const { width, height, data } = img;

  const lum = new Float32Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  const bgLum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
  const threshold = bgLum - 34;

  const mask = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    if (data[p * 4 + 3] < 40) continue;
    if (lum[p] < threshold) mask[p] = 1;
  }

  // 下轮廓最低点（允许阴影）
  let groundY = 0;
  for (let x = 0; x < width; x++) {
    for (let y = height - 1; y >= 0; y--) {
      const i = (y * width + x) * 4;
      const d = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]);
      if (d >= 26) { if (y > groundY) groundY = y; break; }
    }
  }

  const comps = components(mask, width, height).filter((c) => {
    const w = c.maxX - c.minX + 1;
    const h = c.maxY - c.minY + 1;
    const aspect = w / h;
    return (
      c.area > width * height * 0.002 &&
      h > height * 0.06 && h < height * 0.45 &&
      aspect > 0.5 && aspect < 2.2 &&
      c.maxY >= groundY - 26 // 必须接近地面
    );
  });

  if (comps.length < 2) return null;

  comps.sort((a, b) => b.area - a.area);
  const left = comps.filter((c) => (c.minX + c.maxX) / 2 < width / 2)[0];
  const right = comps.filter((c) => (c.minX + c.maxX) / 2 >= width / 2)[0];
  if (!left || !right) return null;

  const toWheel = (c) => {
    const w = c.maxX - c.minX + 1;
    const h = c.maxY - c.minY + 1;
    return {
      cx: (c.minX + c.maxX) / 2,
      cy: (c.minY + c.maxY) / 2,
      r: Math.max(w, h) / 2,
      w,
      h,
    };
  };

  return [toWheel(left), toWheel(right)];
}
