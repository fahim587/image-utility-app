
export async function findSpeech(url, clip) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Offline) throw new Error("This browser cannot read audio");
  const rate = 8000;
  const audio = await new Offline(1, 1, rate).decodeAudioData(await (await fetch(url)).arrayBuffer());
  const data = audio.getChannelData(0);
  const from = clip.trimIn || 0;
  const to = from + clip.duration * (clip.speed || 1);
  const step = Math.round(rate * 0.02); // 20 ms windows
  const loud = [];
  let peak = 0;
  for (let t = from; t < Math.min(to, audio.duration); t += 0.02) {
    let sum = 0;
    const base = Math.floor(t * rate);
    for (let i = 0; i < step; i++) sum += (data[base + i] || 0) ** 2;
    const level = Math.sqrt(sum / step);
    loud.push([t, level]);
    peak = Math.max(peak, level);
  }
  if (peak < 0.005) throw new Error("No sound found in this clip");
  const limit = Math.max(0.004, peak * 0.06);
  const keep = [];
  let open = null, last = null;
  for (const [t, level] of loud) {
    if (level >= limit) {
      if (open === null) open = t;
      last = t;
    } else if (open !== null && t - last > 0.5) {
      keep.push([open, last + 0.02]);
      open = null;
    }
  }
  if (open !== null) keep.push([open, last + 0.02]);
  const pad = 0.12;
  return keep.map(([a, b]) => [Math.max(from, a - pad), Math.min(to, b + pad)])
    .reduce((out, r) => {
      const prev = out[out.length - 1];
      if (prev && r[0] <= prev[1]) prev[1] = Math.max(prev[1], r[1]);
      else out.push([...r]);
      return out;
    }, []);
}

export const SUBTITLE_API = `${import.meta.env?.VITE_API_URL || ""}/api/ai/transcribe`;

export async function clipSpeech(url, clip, from, length) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const source = await new Offline(1, 1, 16000).decodeAudioData(await (await fetch(url)).arrayBuffer());
  const speed = clip.speed || 1;
  const out = new Offline(1, Math.ceil(length * 16000), 16000);
  const node = out.createBufferSource();
  node.buffer = source;
  node.playbackRate.value = speed;
  node.connect(out.destination);
  node.start(0, (clip.trimIn || 0) + from * speed);
  return wavFile(await out.startRendering(), "speech.wav");
}

export async function toWav(blob) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
  ctx.close();
  return wavFile(audio, `voiceover-${Date.now()}.wav`);
}

function wavFile(audio, fileName) {
  const count = Math.min(2, audio.numberOfChannels);
  const channels = Array.from({ length: count }, (_, i) => audio.getChannelData(i));
  const bytes = audio.length * count * 2;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + bytes, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, count, true);
  view.setUint32(24, audio.sampleRate, true); view.setUint32(28, audio.sampleRate * count * 2, true);
  view.setUint16(32, count * 2, true); view.setUint16(34, 16, true); text(36, "data");
  view.setUint32(40, bytes, true);
  for (let i = 0; i < audio.length; i++)
    channels.forEach((ch, c) => view.setInt16(44 + (i * count + c) * 2, Math.max(-1, Math.min(1, ch[i])) * 32767, true));
  return new File([view], fileName, { type: "audio/wav" });
}
