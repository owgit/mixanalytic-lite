"use strict";
const $ = (id) => document.getElementById(id);
const wave = $("wave"),
  chart = $("chart"),
  range = $("range"),
  slider = $("start");
let audio,
  source,
  buffer,
  summary,
  begin,
  end,
  origin,
  request = 0;

function demo() {
  const rate = 44100,
    b = new AudioBuffer({
      length: rate * 16,
      sampleRate: rate,
      numberOfChannels: 2,
    });
  const l = b.getChannelData(0),
    r = b.getChannelData(1);
  let seed = 381;
  const sin = (t) => Math.sin(2 * Math.PI * t);
  for (let i = 0; i < l.length; i++) {
    const t = i / rate,
      beat = t % 0.5,
      tick = t % 0.25;
    const root = [55, 43.654, 65.406, 49][Math.floor(t / 2) % 4];
    const f = root * [4, 6, 9, 12, 8, 6, 9, 15][Math.floor(t * 4) % 8];
    const env = Math.min(1, tick * 180) * Math.exp(-tick * 13);
    const kick =
      0.46 *
      sin(48 * beat + 2.6 * (1 - Math.exp(-beat * 38))) *
      Math.exp(-beat * 17);
    const bass = 0.19 * sin(root * beat) * Math.sin(Math.PI * beat * 2);
    seed = (1664525 * seed + 1013904223) >>> 0;
    const hat =
      (seed / 2147483648 - 1) *
      Math.exp(-tick * 65) *
      (beat >= 0.25 ? 0.12 : 0.03);
    const center =
      kick * (t >= 8 && t < 10 ? 0.12 : 1) +
      bass +
      hat +
      0.12 * env * (sin(f * tick) + 0.4 * sin(2 * f * tick));
    const spread = (t < 4 ? 0.02 : t < 8 ? 0.09 : t < 12 ? 0.245 : 0.06) * env;
    const fade = Math.min(1, (16 - t) * 1.5);
    l[i] = fade * (center + spread * sin(1.5 * f * tick));
    r[i] = fade * (center + spread * sin(2.5 * f * tick));
  }
  return b;
}

function canvas(el) {
  const w = el.clientWidth,
    h = el.clientHeight,
    d = devicePixelRatio;
  el.width = w * d;
  el.height = h * d;
  const ctx = el.getContext("2d");
  ctx.scale(d, d);
  return { ctx, w, h };
}
const mint = "#40caff",
  purple = "#ba8cff";
let peaks;
function waveform() {
  const { ctx, w, h } = canvas(wave);
  const a = buffer.getChannelData(0),
    b = buffer.getChannelData(buffer.numberOfChannels - 1);
  const step = Math.ceil(a.length / (w / 3));
  if (!peaks || peaks.step !== step) {
    peaks = { step, values: [] };
    for (let i = 0; i < a.length; i += step) {
      let max = 0;
      for (let j = i; j < Math.min(i + step, a.length); j++)
        max = Math.max(max, Math.abs(a[j]), Math.abs(b[j]));
      peaks.values.push(max);
    }
  }
  peaks.values.forEach((max, index) => {
    const i = index * step;
    ctx.fillStyle =
      i >= begin && i < end
        ? "hsl(" + (192 + (75 * i) / a.length) + " 93% 68%)"
        : "#485365";
    const size = Math.max(1, Math.min(1, max) * h);
    ctx.fillRect((i / step) * 3, (h - size) / 2, 2, size);
  });
  if (source) {
    ctx.fillStyle = "white";
    ctx.fillRect(
      ((begin + (audio.currentTime - origin) * buffer.sampleRate) * w) /
        a.length,
      0,
      2,
      h,
    );
  }
}
function db(x) {
  return x ? (20 * Math.log10(x)).toFixed(1) : "−∞";
}
function level(a, i) {
  return a[i] ? 10 * Math.log10(a[i] / summary.max) : -Infinity;
}
function spectrum() {
  const { ctx, w, h } = canvas(chart),
    m = summary,
    width = w - 38,
    height = h - 44;
  ctx.font = "12px system-ui";
  for (let j = 0; j <= 4; j++) {
    const y = 18 + (j * height) / 4;
    ctx.fillStyle = "#323946";
    ctx.fillRect(32, y, width, 1);
    ctx.fillStyle = "#a3afbf";
    ctx.fillText(String(-15 * j), 0, y + 4);
  }
  const step = width / m.mid.length;
  for (let i = 0; i < m.mid.length; i++) {
    for (const a of [m.mid, m.side]) {
      const size = height * Math.max(0, 1 + level(a, i) / 60);
      ctx.fillStyle = a === m.mid ? mint : purple;
      ctx.fillRect(
        32 + i * step + (a === m.mid ? 0 : step * 0.46),
        18 + height - size,
        step * 0.42,
        size,
      );
    }
  }
  ctx.fillStyle = "#a3afbf";
  for (const f of w < 500
    ? [20, 100, 1000, 10000]
    : [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
    if (f > m.top) continue;
    ctx.textAlign = f === m.top ? "right" : f === 20 ? "left" : "center";
    ctx.fillText(
      f >= 1000 ? f / 1000 + "k" : f + "",
      32 + (width * Math.log(f / 20)) / Math.log(m.top / 20),
      h - 6,
    );
  }
}
function inspect(i) {
  const hz = 20 * (summary.top / 20) ** ((i + 0.5) / summary.mid.length);
  const value = (a) => (a[i] ? level(a, i).toFixed(1) : "−∞");
  $("inspect").textContent =
    Math.round(hz) +
    " Hz · Mid " +
    value(summary.mid) +
    " / Side " +
    value(summary.side) +
    " dB";
}
let band = 48;
chart.onkeydown = (e) => {
  if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
  e.preventDefault();
  band = Math.min(95, Math.max(0, band + (e.key === "ArrowRight" ? 1 : -1)));
  inspect(band);
};
chart.onfocus = () => inspect(band);
chart.onpointermove = (e) =>
  inspect(
    Math.min(
      95,
      Math.max(
        0,
        Math.floor(((e.offsetX - 32) * 96) / (chart.clientWidth - 38)),
      ),
    ),
  );
function refresh() {
  stop();
  begin = Math.round(Number(slider.value) * buffer.sampleRate);
  end =
    range.value === "0"
      ? buffer.length
      : Math.min(buffer.length, begin + 4 * buffer.sampleRate);
  const samples = (i) => buffer.getChannelData(i).subarray(begin, end);
  summary = analyze(
    samples(0),
    samples(buffer.numberOfChannels - 1),
    buffer.sampleRate,
  );
  summary.max = Math.max(...summary.mid, ...summary.side);
  const { peak, rms, crest, correlation } = summary;
  document.querySelector(".metrics").innerHTML = [
    ["Sample peak", db(peak), "dBFS"],
    ["RMS", db(rms), "dBFS"],
    ["Crest factor", crest === null ? "—" : crest.toFixed(1), "dB"],
    [
      "L/R correlation",
      correlation === null
        ? "—"
        : (correlation >= 0 ? "+" : "") + correlation.toFixed(2),
      "",
    ],
  ]
    .map(
      ([label, value, unit]) =>
        "<article><p>" +
        label +
        "</p><b>" +
        value +
        " <em>" +
        unit +
        "</em></b></article>",
    )
    .join("");
  $("time").textContent =
    (begin / buffer.sampleRate).toFixed(1) +
    " – " +
    (end / buffer.sampleRate).toFixed(1) +
    " s";
  $("inspect").textContent = summary.max
    ? "Move over the bars to inspect a band"
    : "No energy in the displayed bands";
  waveform();
  spectrum();
}
function load(b, name) {
  if (b.numberOfChannels > 2) throw Error("Choose a mono or stereo file.");
  peaks = null;
  buffer = b;
  $("name").textContent = name;
  $("details").textContent =
    (b.numberOfChannels === 1 ? "Mono" : "Stereo") +
    " · " +
    b.sampleRate / 1000 +
    " kHz · " +
    b.duration.toFixed(1) +
    " s";
  range.value = "0";
  range.disabled = b.duration <= 4;
  slider.value = "0";
  slider.max = Math.max(0, b.duration - 4);
  slider.disabled = true;
  $("status").textContent = "";
  refresh();
}
function stop() {
  if (source) {
    source.onended = null;
    source.stop();
    source = null;
    waveform();
  }
  $("play").textContent = "▶";
  $("play").title = "Play";
  $("play").setAttribute("aria-label", "Play");
}
$("play").onclick = async () => {
  if (source) return stop();
  audio ??= new AudioContext();
  await audio.resume();
  if (source) return;
  source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.onended = stop;
  origin = audio.currentTime;
  source.start(0, begin / buffer.sampleRate, (end - begin) / buffer.sampleRate);
  $("play").textContent = "■";
  $("play").title = "Stop";
  $("play").setAttribute("aria-label", "Stop");
  const current = source;
  function tick() {
    if (source === current) {
      waveform();
      requestAnimationFrame(tick);
    }
  }
  tick();
};
$("openFile").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const id = ++request;
  e.target.value = "";
  stop();
  $("status").textContent = "Decoding audio…";
  try {
    if (file.size > 100 * 1024 * 1024)
      throw Error("Choose a file up to 100 MiB.");
    audio ??= new AudioContext();
    const decoded = await audio.decodeAudioData(await file.arrayBuffer());
    if (id === request) load(decoded, file.name);
  } catch (error) {
    if (id === request)
      $("status").textContent =
        error.name === "Error"
          ? error.message
          : "Could not decode this file. Try a WAV file.";
  }
};
$("demo").onclick = () => {
  request++;
  load(demo(), "Afterglow · Demo");
};
range.onchange = () => {
  slider.disabled = range.value === "0";
  slider.value = "0";
  refresh();
};
slider.oninput = refresh;
window.onresize = () => {
  waveform();
  spectrum();
};
$("demo").click();
