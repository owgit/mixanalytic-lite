"use strict";

// Real-valued input, radix-2 FFT. Reuse the buffers across frames.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let size = 2; size <= n; size *= 2) {
    const c = Math.cos((2 * Math.PI) / size),
      s = -Math.sin((2 * Math.PI) / size);
    for (let i = 0; i < n; i += size) {
      let x = 1,
        y = 0;
      for (let j = i; j < i + size / 2; j++) {
        const k = j + size / 2,
          a = x * re[k] - y * im[k],
          b = x * im[k] + y * re[k];
        re[k] = re[j] - a;
        im[k] = im[j] - b;
        re[j] += a;
        im[j] += b;
        [x, y] = [x * c - y * s, y * c + x * s];
      }
    }
  }
}

function analyze(l, r, rate) {
  const n = 4096,
    bins = 96,
    top = Math.min(20000, rate / 2);
  const mid = new Float64Array(bins),
    side = new Float64Array(bins);
  let ll = 0,
    rr = 0,
    lr = 0,
    peak = 0;
  for (let i = 0; i < l.length; i++) {
    ll += l[i] * l[i];
    rr += r[i] * r[i];
    lr += l[i] * r[i];
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  }
  const re = new Float64Array(n),
    im = new Float64Array(n);
  const window = Float64Array.from(
    re,
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n),
  );
  const map = Int16Array.from({ length: n / 2 + 1 }, (_, i) => {
    const hz = (i * rate) / n;
    return hz < 20 || hz > top
      ? -1
      : Math.min(
          bins - 1,
          Math.floor((bins * Math.log(hz / 20)) / Math.log(top / 20)),
        );
  });
  const frames = Math.min(
    160,
    1 + Math.ceil(Math.max(0, l.length - n) / (n / 2)),
  );
  for (let frame = 0; frame < frames; frame++) {
    const start = Math.floor(
      (frame * Math.max(0, l.length - n)) / Math.max(1, frames - 1),
    );
    for (const power of [mid, side]) {
      const sign = power === mid ? 1 : -1;
      im.fill(0);
      for (let i = 0; i < n; i++)
        re[i] =
          ((l[start + i] || 0) + sign * (r[start + i] || 0)) * 0.5 * window[i];
      fft(re, im);
      for (let i = 1; i < map.length; i++)
        if (map[i] >= 0) power[map[i]] += (re[i] ** 2 + im[i] ** 2) / frames;
    }
  }
  const rms = Math.sqrt((ll + rr) / (2 * l.length));
  return {
    mid,
    side,
    top,
    peak,
    rms,
    crest: rms ? 20 * Math.log10(peak / rms) : null,
    correlation:
      ll && rr ? Math.max(-1, Math.min(1, lr / Math.sqrt(ll * rr))) : null,
  };
}
if (typeof module !== "undefined") module.exports = { analyze };
