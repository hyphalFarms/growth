/**
 * Suggest one exterior outline on a high-contrast, plain background.
 * Tap coordinates index pixels. Output vertices use image-edge coordinates:
 * the pixel at (x,y) occupies [x,x+1] by [y,y+1]. No subject recognition.
 */
function suggestOutline(rgba, width, height, x, y) {
  const n = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 ||
      height < 1 || !rgba || rgba.length !== n * 4) {
    throw new Error('Choose a valid image first.');
  }
  x = Math.floor(x);
  y = Math.floor(y);
  if (!(x >= 0 && x < width && y >= 0 && y < height)) {
    throw new Error('Tap inside the photo.');
  }
  const seed = y * width + x;
  if (rgba[4 * seed + 3] < 128) throw new Error('Tap inside a solid object.');

  // Otsu's split maximizes the between-class brightness variance.
  const gray = new Uint8Array(n);
  const hist = new Uint32Array(256);
  let sum = 0, count = 0;
  for (let i = 0; i < n; i++) {
    const k = 4 * i;
    if (rgba[k + 3] < 128) continue;
    gray[i] = Math.round(0.2126 * rgba[k] + 0.7152 * rgba[k + 1] + 0.0722 * rgba[k + 2]);
    hist[gray[i]]++;
    sum += gray[i];
    count++;
  }
  let low = 0, lowSum = 0, best = 0, threshold = 0, contrast = 0;
  for (let t = 0; t < 255; t++) {
    low += hist[t];
    lowSum += t * hist[t];
    if (!low || low === count) continue;
    const gap = (sum - lowSum) / (count - low) - lowSum / low;
    const score = low * (count - low) * gap * gap;
    if (score > best) {
      best = score;
      threshold = t;
      contrast = gap;
    }
  }
  if (contrast < 20) throw new Error('Too little contrast. Place the points manually.');

  // Only keep pixels connected to the tap through shared sides.
  const dark = gray[seed] <= threshold;
  const inside = new Uint8Array(n);
  const queue = new Int32Array(n);
  let size = 0;
  function visit(i) {
    if (!inside[i] && rgba[4 * i + 3] >= 128 && (gray[i] <= threshold) === dark) {
      inside[i] = 1;
      queue[size++] = i;
    }
  }
  visit(seed);
  let first = seed;
  for (let head = 0; head < size; head++) {
    const i = queue[head], col = i % width;
    if (!col || col === width - 1 || i < width || i >= n - width) {
      throw new Error('Selection reaches the frame. Tap inside an isolated object or draw manually.');
    }
    first = Math.min(first, i);
    visit(i - 1);
    visit(i + 1);
    visit(i - width);
    visit(i + width);
  }
  if (size < 12) throw new Error('Selection too small. Pick a larger region or draw manually.');

  // Each exposed pixel side contributes a clockwise edge. Starting at
  // the topmost pixel keeps the walk on the outside, skipping holes.
  const stride = width + 1;
  const edges = new Uint8Array(stride * (height + 1));
  for (let k = 0; k < size; k++) {
    const i = queue[k], v = i + Math.floor(i / width);
    if (!inside[i - width]) edges[v] |= 1;               // east
    if (!inside[i + 1]) edges[v + 1] |= 2;               // south
    if (!inside[i + width]) edges[v + stride + 1] |= 4;  // west
    if (!inside[i - 1]) edges[v + stride] |= 8;          // north
  }
  const contour = [], step = [1, stride, -1, -stride];
  const start = first + Math.floor(first / width);
  let v = start, dir = 0;
  const complex = 'Edge too complex for a simple outline. Place points manually.';
  do {
    contour.push({ x: v % stride, y: Math.floor(v / stride) });
    if (contour.length > 4 * size || !edges[v]) throw new Error(complex);
    // Follow the exterior at diagonal contacts.
    dir = (dir + 3) % 4;
    while (!(edges[v] & (1 << dir))) dir = (dir + 1) % 4;
    edges[v] = 0;
    v += step[dir];
  } while (v !== start);

  // Closed, best-first Douglas-Peucker. Stop as soon as all remaining
  // deviations are small or 22 drag handles have been placed.
  const length = contour.length;
  const sq = a => a * a;
  function worst(a, b) {
    const p = contour[a], q = contour[b % length];
    const dx = q.x - p.x, dy = q.y - p.y, d = dx * dx + dy * dy;
    let err = 0, index = a;
    for (let i = a + 1; i < b; i++) {
      const ox = contour[i].x - p.x, oy = contour[i].y - p.y;
      const t = d ? Math.min(1, Math.max(0, (dx * ox + dy * oy) / d)) : 0;
      const e = sq(ox - t * dx) + sq(oy - t * dy);
      if (e > err) { err = e; index = i; }
    }
    return { a, b, err, index };
  }
  const pieces = [worst(0, length)];
  const tol2 = Math.max(0.99, pieces[0].err * 0.00005);
  while (pieces.length < 22) {
    let k = 0;
    for (let j = 1; j < pieces.length; j++) if (pieces[j].err > pieces[k].err) k = j;
    const { a, b, err, index } = pieces[k];
    if (err <= tol2) break;
    pieces.splice(k, 1, worst(a, index), worst(index, b));
  }
  const points = pieces.map(s => contour[s.a]);
  const m = points.length;
  if (m < 3) throw new Error(complex);
  const turn = (a,b,c) => (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x);
  let twiceArea = 0;
  for (let i = 0; i < m; i++) {
    const a = points[i], b = points[(i+1) % m];
    twiceArea += a.x * b.y - b.x * a.y;
    for (let j = i + 2; j < m; j++) {
      if (!i && j === m - 1) continue;
      const c = points[j], d = points[(j+1) % m];
      if (Math.max(a.x,b.x) < Math.min(c.x,d.x) || Math.max(c.x,d.x) < Math.min(a.x,b.x) ||
          Math.max(a.y,b.y) < Math.min(c.y,d.y) || Math.max(c.y,d.y) < Math.min(a.y,b.y)) continue;
      if (turn(a,b,c) * turn(a,b,d) <= 0 && turn(c,d,a) * turn(c,d,b) <= 0) {
        throw new Error(complex);
      }
    }
  }
  if (twiceArea <= 0) throw new Error(complex);
  let warning = '';
  if (Math.abs(twiceArea / 2 - size) > 0.05 * size || pieces.some(s => s.err > 4 * tol2)) {
    warning = 'Outer edge only. Check gaps, holes and simplified corners.';
  } else if (contrast < 50) {
    warning = 'Low contrast. Check the suggested edge closely.';
  }
  return { points, warning };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { suggestOutline };
