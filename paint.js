export function sample(mask) {
  let c = mask.getContext("2d");
  c.save();
  c.scale(mask.width / 500, mask.height / 333);
  c.beginPath();
  for (let [x, y] of [
    [0, 0],
    [500, 0],
    [500, 240],
    [450, 239],
    [449, 167],
    [445, 164],
    [402, 160],
    [398, 133],
    [392, 130],
    [310, 131],
    [257, 125],
    [250, 132],
    [245, 127],
    [160, 133],
    [106, 130],
    [101, 134],
    [99, 159],
    [56, 162],
    [55, 232],
    [0, 231],
  ])
    c.lineTo(x, y);
  c.fill();
  c.clearRect(8, 182, 12, 17);
  c.restore();
}
export function paint(photo, mask, s) {
  const out = document.createElement("canvas"),
    w = (out.width = mask.width),
    h = (out.height = mask.height),
    c = out.getContext("2d");
  c.drawImage(photo, 0, 0, w, h);
  const pixels = c.getImageData(0, 0, w, h),
    d = pixels.data,
    m = mask.getContext("2d").getImageData(0, 0, w, h).data;
  let total = 0,
    count = 0;
  for (let i = 0; i < d.length; i += 4)
    if (m[i + 3]) {
      total += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      count++;
    }
  const avg = total / (count || 1),
    rgb = (v) =>
      v
        .slice(1)
        .match(/../g)
        .map((x) => parseInt(x, 16)),
    a = rgb(s.colour),
    b = rgb(s.secondary),
    k = (s.size * w) / 1000;
  for (let i = 0; i < d.length; i += 4) {
    if (!m[i + 3]) continue;
    let x = (i / 4) % w,
      y = Math.floor(i / 4 / w),
      second =
        s.mode === 1
          ? y > h * 0.55
          : s.mode === 2
            ? Math.floor(x / k) % 2
            : s.mode === 3
              ? (Math.floor(x / k) + Math.floor(y / k)) % 2
              : s.mode === 4 &&
                ((x % k) - k / 2) ** 2 + ((y % k) - k / 2) ** 2 < k * k * 0.042;
    let shade = second ? b : a,
      alpha = ((m[i + 3] / 255) * s.opacity) / 100,
      delta = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] - avg;
    for (let j = 0; j < 3; j++)
      d[i + j] =
        d[i + j] * (1 - alpha) +
        alpha *
          Math.max(
            0,
            Math.min(255, shade[j] + delta * (0.42 + shade[j] / 360)),
          );
  }
  c.putImageData(pixels, 0, 0);
  return out;
}
export function canvas(w, h) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export function image(src) {
  return new Promise((resolve, reject) => {
    let i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(Error("Cannot open this image"));
    i.src = src;
  });
}
