import { evaluateAnim } from "./clips.js";

export function createMediaEngine() {
  const clipVideos = new Map();
  const clipAudios = new Map();
  const images = new Map();
  const audioNodes = new Map();
  let audioCtx = null;
  let audioDest = null;
  let lastSeekAt = 0;

  function ensureAudioGraph(mediaEl, key) {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
      audioDest = audioCtx.createMediaStreamDestination();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!audioNodes.has(key)) {
      try {
        const src = audioCtx.createMediaElementSource(mediaEl);
        const level = audioCtx.createGain();
        src.connect(level);
        level.connect(audioCtx.destination);
        if (audioDest) level.connect(audioDest);
        src.level = level;
        audioNodes.set(key, src);
      } catch {}
    }
  }

  function setLevel(el, key, volume, muted) {
    const level = audioNodes.get(key)?.level;
    const value = muted ? 0 : Math.max(0, Math.min(2, volume));
    if (level) level.gain.value = value;
    el.volume = level ? 1 : Math.min(1, value);
  }

  function resumeAudio() {
    if (audioCtx && audioCtx.state === "suspended") {
      return audioCtx.resume().catch(() => {});
    }
    return Promise.resolve();
  }

  function getAudioCaptureStream() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx && AC) {
      audioCtx = new AC();
      audioDest = audioCtx.createMediaStreamDestination();
    }
    if (!audioCtx) return null;
    closeCapture();
    audioDest = audioCtx.createMediaStreamDestination();
    audioNodes.forEach((source) => source.level?.connect(audioDest));
    return audioDest.stream;
  }

  function closeCapture() {
    audioDest?.stream.getTracks().forEach((track) => track.stop());
    audioNodes.forEach((source) => { try { source.level?.disconnect(audioDest); } catch {} });
    audioDest = null;
  }

  function getClipVideo(clip, asset) {
    let v = clipVideos.get(clip.id);
    if (!v) {
      v = document.createElement("video");
      v.preload = "auto";
      v.playsInline = true;
      v.crossOrigin = "anonymous";
      v.addEventListener("seeked", () => api.onFrame?.());
      v.addEventListener("loadeddata", () => api.onFrame?.());
      v.src = asset.url; v.load(); clipVideos.set(clip.id, v);
    } else if (v.src !== asset.url) {
      v.src = asset.url;
      v.load();
    }
    return v;
  }

  function getClipAudio(clip, asset) {
    let a = clipAudios.get(clip.id);
    if (!a) {
      a = document.createElement("audio");
      a.preload = "auto";
      a.crossOrigin = "anonymous";
      a.src = asset.url;
      a.load();
      clipAudios.set(clip.id, a);
    } else if (a.src !== asset.url) {
      a.src = asset.url;
      a.load();
    }
    return a;
  }

  function getImage(asset) {
    let img = images.get(asset.id);
    if (!img) {
      img = asset.el || new Image();
      if (!asset.el) {
        img.crossOrigin = "anonymous";
        img.src = asset.url;
      }
      images.set(asset.id, img);
    }
    return img;
  }

  function removeClipMedia(clipId) {
    [`cv_${clipId}`, `ca_${clipId}`].forEach((k) => {
      try { audioNodes.get(k)?.disconnect(); } catch {}
      audioNodes.delete(k);
    });
    const v = clipVideos.get(clipId);
    if (v) {
      v.pause();
      v.removeAttribute("src");
      v.load?.();
      clipVideos.delete(clipId);
    }
    const a = clipAudios.get(clipId);
    if (a) {
      a.pause();
      a.removeAttribute("src");
      a.load?.();
      clipAudios.delete(clipId);
    }
  }

  function pauseAll() {
    clipVideos.forEach((v) => {
      try {
        v.pause();
      } catch {}
    });
    clipAudios.forEach((a) => {
      try {
        a.pause();
      } catch {}
    });
  }

  // Prevents black flashes during playback by letting video decode naturally unless drift is large
  function sync(timelineTime, clips, assets, playing) {
    const activeClipIds = new Set();

    for (const clip of clips) {
      if (timelineTime < clip.start || timelineTime >= clip.start + clip.duration)
        continue;
      if (!clip.assetId) continue;
      const asset = assets.find((a) => a.id === clip.assetId);
      if (!asset) continue;

      activeClipIds.add(clip.id);
      const localT =
        (timelineTime - clip.start) * (clip.speed || 1) + (clip.trimIn || 0);
      const anim = evaluateAnim(clip, timelineTime);

      if (asset.type === "video") {
        const v = getClipVideo(clip, asset);
        ensureAudioGraph(v, `cv_${clip.id}`);
        v.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
        v.muted = !!clip.muted;
        setLevel(v, `cv_${clip.id}`, anim.volume * (clip.duck ?? 1), clip.muted);

        if (playing) {
          if (Math.abs(v.currentTime - localT) > 0.95) {
            try {
              v.currentTime = Math.max(0, localT);
            } catch {}
          }
          if (v.paused) {
            v.play().catch(() => {
              v.muted = true;
              v.play().catch(() => {});
            });
          }
        } else {
          if (!v.paused) v.pause();
          const now = performance.now();
          if (now - lastSeekAt > 35 || Math.abs(v.currentTime - localT) > 0.05) {
            lastSeekAt = now;
            try {
              v.currentTime = Math.max(
                0,
                Math.min(localT, (asset.duration || 1) - 0.05)
              );
            } catch {}
          }
        }
      } else if (asset.type === "audio") {
        const a = getClipAudio(clip, asset);
        ensureAudioGraph(a, `ca_${clip.id}`);
        a.playbackRate = Math.max(0.25, Math.min(4, clip.speed || 1));
        a.muted = !!clip.muted;
        setLevel(a, `ca_${clip.id}`, anim.volume * (clip.duck ?? 1), clip.muted);
        if (playing) {
          if (Math.abs(a.currentTime - localT) > 0.85) {
            try {
              a.currentTime = Math.max(0, localT);
            } catch {}
          }
          if (a.paused) a.play().catch(() => {});
        } else {
          if (!a.paused) a.pause();
          try {
            a.currentTime = Math.max(0, localT);
          } catch {}
        }
      }
    }

    clipVideos.forEach((v, id) => {
      if (!activeClipIds.has(id)) {
        try {
          if (!v.paused) v.pause();
        } catch {}
      }
    });
    clipAudios.forEach((a, id) => {
      if (!activeClipIds.has(id)) {
        try {
          if (!a.paused) a.pause();
        } catch {}
      }
    });
  }

  function dispose() {
    pauseAll();
    clipVideos.forEach((v) => {
      v.removeAttribute("src");
      v.load?.();
    });
    clipAudios.forEach((a) => {
      a.removeAttribute("src");
      a.load?.();
    });
    clipVideos.clear();
    clipAudios.clear();
    images.clear();
    audioNodes.clear();
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      audioDest = null;
    }
  }

  const api = { getClipVideo,
    getClipAudio,
    getImage,
    removeClipMedia,
    getAudioCaptureStream,
    closeCapture,
    resumeAudio,
    sync,
    pauseAll, dispose, };
  return api;
}
