<div align="center">

# Mixanalytic Lite

**Hear the stereo image open up. See which frequencies move.**

[Download Lite ↓](https://github.com/owgit/mixanalytic-lite/archive/refs/heads/main.zip) &nbsp; · &nbsp; [Read the signal code](analysis.js) &nbsp; · &nbsp; [Visit Mixanalytic ↗](https://mixanalytic.com/)

[![Mixanalytic Lite showing the waveform of Afterglow, four level and stereo meters, and a blue mid and violet side spectrum](images/lite.png)](https://github.com/owgit/mixanalytic-lite/archive/refs/heads/main.zip)

*Local audio processing &nbsp; · &nbsp; Web Audio API &nbsp; · &nbsp; Canvas &nbsp; · &nbsp; Zero dependencies*

</div>

## A listening experiment in 16 seconds

Unzip the [download](https://github.com/owgit/mixanalytic-lite/archive/refs/heads/main.zip) and open **index.html** in a browser. Start at a comfortable headphone volume. Lite synthesizes *Afterglow* on your device, so you can try it without a recording, an account or a network connection.

1. Choose **4 seconds** under **Analysis range** and press **Play**. Listen for the short, bright notes above the bass.
2. Move the slider to **8.0 s** and play again. Those notes now spread out to the left and right.
3. Look at the violet **Side** bars. The channels have grown more different even though the average level barely changed.

| Passage | RMS | L/R correlation | What to listen for |
| :--- | ---: | ---: | :--- |
| 0–4 s | −17.7 dBFS | +1.00 | A tight, centered melody |
| 8–12 s | −17.5 dBFS | +0.76 | Wider harmonics as the kick drops back |

The readings are rounded. The same 4-second window works on your own mix. Try a verse and a chorus, then check whether the chorus gets louder, wider, or both.

## Bring your own mix

Choose **Open audio** and select a mono or stereo file. WAV is a good starting point. Other formats depend on your browser. Lite decodes the whole file in memory and accepts files up to 100 MiB. Short excerpts work best on phones.

Hover over a frequency band or focus the spectrum and use the arrow keys to inspect it. Both colors share a scale. The strongest band in each selection sets the 0 dB reference, so compare absolute levels with the meters.

| Meter | What it measures |
| :--- | :--- |
| **Sample peak** | Highest absolute decoded sample across either channel. Inter-sample peaks can be higher. |
| **RMS** | Average signal power across both channels, expressed as an amplitude in dBFS. For perceived loudness, use a LUFS meter. |
| **Crest factor** | Peak minus RMS in dB. A short drum hit can push this up while leaving the average level nearly unchanged. |
| **L/R correlation** | Similarity of the two channels from −1 to +1. Negative readings are a reason to listen in mono. A silent channel gives no reading. |

<details>
<summary><strong>Inside the analyzer</strong> &nbsp;·&nbsp; DSP, trade-offs and tests</summary>

[analysis.js](analysis.js) works directly on PCM samples. [ui.js](ui.js) handles decoding, playback, drawing and the demo synthesizer.

- The meters use every sample in the selection. Correlation is the normalized dot product of the left and right channels. Mono input feeds both channels.
- The spectrum splits the signal into mid (L + R) / 2 and side (L − R) / 2. A 4,096-sample Hann window precedes a radix-2 FFT. Lite averages power across up to 160 evenly spaced frames and groups the bins into 96 logarithmic bands from 20 Hz to 20 kHz or Nyquist, whichever is lower.
- This keeps the FFT workload bounded on longer songs. Brief transients can fall between frames, and some narrow bass bands contain no FFT bin. The spectrum is a guide to balance.
- The browser can resample imported audio. The displayed rate is the decoded sample rate.

Run the checks with Node.js. The browser app itself needs no installation.

```sh
node test.js
```

The checks cover a known 1 kHz sine wave, peak and RMS levels, crest factor, frequency placement, reversed polarity, silent channels and short clips.

</details>

## From a mix check to Mixanalytic

I built [Mixanalytic](https://mixanalytic.com/) to help musicians decide what to change after listening to a mix. The idea behind Lite is to connect a number on screen to a moment you can actually hear.

Lite isolates one part of that workflow. Move the selection and the audio, meters and spectrum all follow the same passage. The full web app adds mix reports, revision comparisons and [mastering](https://mixanalytic.com/mastering).

[![Mixanalytic web app with its free mix check and full analysis demo](images/mixanalytic.png)](https://mixanalytic.com/)

Built by [Uygar Duzgun](https://github.com/owgit) &nbsp; · &nbsp; [Mixanalytic](https://mixanalytic.com/) &nbsp; · &nbsp; [Mixing guides](https://mixanalytic.com/guides)
