const assert = require("node:assert/strict");
const { analyze } = require("./analysis.js");
const tone = Float32Array.from(
  { length: 48000 },
  (_, i) => 0.5 * Math.sin((i * Math.PI) / 24),
);
const inv = tone.map((x) => -x),
  silence = new Float32Array(tone.length);
const mono = analyze(tone, tone, 48000);
assert.equal(mono.peak, 0.5);
assert.ok(Math.abs(mono.rms - Math.SQRT1_2 / 2) < 1e-6);
assert.ok(Math.abs(mono.crest - 3.0103) < 1e-4);
assert.equal(mono.correlation, 1);
assert.equal(Math.max(...mono.side), 0);
const bin = mono.mid.indexOf(Math.max(...mono.mid));
assert.ok(Math.abs(20 * 1000 ** ((bin + 0.5) / 96) - 1000) < 40);
const flipped = analyze(tone, inv, 48000);
assert.equal(flipped.correlation, -1);
assert.equal(Math.max(...flipped.mid), 0);
assert.deepEqual(flipped.side, mono.mid);
assert.equal(analyze(tone, silence, 48000).correlation, null);
assert.equal(analyze(silence, silence, 48000).crest, null);
assert.equal(analyze([1], [1], 32000).top, 16000);
console.log(
  "Passed: tone, spectrum, phase inversion, silence, one-sided and short inputs.",
);
