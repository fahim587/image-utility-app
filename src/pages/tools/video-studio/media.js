import { MAX_DUR, MAX_SIZE_DESKTOP, MAX_SIZE_MOBILE } from "./constants.js";
import { uid, isMobileDevice } from "./utils.js";

// Some computers leave the file type empty (for example for .mov), so the extension is used too.
const BY_EXTENSION = { mp4: "video", m4v: "video", mov: "video", webm: "video", mkv: "video", ogv: "video",
  mp3: "audio", wav: "audio", m4a: "audio", aac: "audio", ogg: "audio", oga: "audio", flac: "audio",
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", avif: "image" };
export function kindOf(file) {
  const fromType = /^(video|image|audio)\//.exec(file.type || "");
  if (fromType) return fromType[1];
  return BY_EXTENSION[(file.name || "").split(".").pop().toLowerCase()] || null;
}

export function validateFile(file) {
  const max = isMobileDevice() ? MAX_SIZE_MOBILE : MAX_SIZE_DESKTOP;
  if (!file || typeof file.size !== "number" || file.size <= 0) {
    return { ok: false, error: "Invalid or empty file." };
  }
  if (file.size > max) {
    return {
      ok: false,
      error: `File too large (${(file.size / 1048576).toFixed(1)} MB). Max ${Math.round(
        max / 1048576
      )} MB.`,
    };
  }
  if (!kindOf(file)) {
    return {
      ok: false,
      error: "Unsupported file type. Use MP4, MOV, WebM, JPG, PNG, MP3, WAV or M4A.",
    };
  }
  return { ok: true };
}

function loadImage(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Image load failed"));
    img.src = url;
  });
}

function getDuration(url, kind) {
  return new Promise((res, rej) => {
    const el = document.createElement(kind);
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      res(el.duration || 0);
      el.removeAttribute("src");
      el.load?.();
    };
    el.onerror = () => rej(new Error("Media metadata failed"));
    el.src = url;
  });
}

function getVideoMeta(url) {
  return new Promise((res, rej) => {
    const v = document.createElement("video");
    v.preload = "auto";
    v.muted = true;
    v.playsInline = true;
    v.crossOrigin = "anonymous";
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      try {
        const c = document.createElement("canvas");
        const w = Math.min(v.videoWidth || 320, 320);
        const h =
          ((v.videoHeight || 180) / Math.max(v.videoWidth, 1)) * w || 180;
        c.width = w;
        c.height = h;
        if (v.videoWidth) c.getContext("2d").drawImage(v, 0, 0, w, h);
        res({
          duration: Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 5,
          width: v.videoWidth || 1280,
          height: v.videoHeight || 720,
          thumbnail: v.videoWidth ? c.toDataURL("image/jpeg", 0.65) : undefined,
        });
      } catch {
        res({
          duration: Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 5,
          width: v.videoWidth || 1280,
          height: v.videoHeight || 720,
        });
      }
      v.pause();
      v.removeAttribute("src");
      v.load?.();
    };

    v.onloadeddata = () => {
      if (v.readyState >= 2) {
        try {
          v.currentTime = Math.min(0.25, (v.duration || 1) * 0.05);
        } catch {
          finish();
        }
      }
    };
    v.onseeked = finish;
    v.onerror = () => rej(new Error("Video load failed — try MP4 (H.264)"));
    setTimeout(() => {
      if (!done) finish();
    }, 4000);
    v.src = url;
  });
}

export async function loadAsset(file) {
  const url = URL.createObjectURL(file);
  const kind = kindOf(file);
  const type = kind === "video"
    ? "video"
    : kind === "audio"
      ? "audio"
      : "image";
  try {
    if (type === "image") {
      const img = await loadImage(url);
      return {
        id: uid(),
        name: file.name,
        type: "image",
        url,
        duration: 5,
        width: img.naturalWidth,
        height: img.naturalHeight,
        size: file.size,
        thumbnail: url,
        el: img,
      };
    }
    if (type === "audio") {
      const duration = await getDuration(url, "audio");
      if (duration > MAX_DUR) {
        URL.revokeObjectURL(url);
        throw new Error(
          `Audio longer than ${MAX_DUR / 60} min is not supported.`
        );
      }
      return {
        id: uid(),
        name: file.name,
        type: "audio",
        url,
        duration: duration > 0 ? duration : 5,
        size: file.size,
      };
    }
    const meta = await getVideoMeta(url);
    if (meta.duration > MAX_DUR) {
      URL.revokeObjectURL(url);
      throw new Error(
        `Video longer than ${MAX_DUR / 60} min is not supported.`
      );
    }
    return {
      id: uid(),
      name: file.name,
      type: "video",
      url,
      duration: meta.duration,
      width: meta.width,
      height: meta.height,
      size: file.size,
      thumbnail: meta.thumbnail,
    };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

// Chrome's MediaRecorder writes WebM without a duration. This adds one to the file header.
export async function addWebmDuration(blob, seconds) {
  try {
    const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
    let at = -1;
    for (let i = 0; i < head.length - 4 && at < 0; i++)
      if (head[i] === 0x15 && head[i + 1] === 0x49 && head[i + 2] === 0xa9 && head[i + 3] === 0x66) at = i;
    if (at < 0) return blob;
    const first = head[at + 4];
    let len = 1;
    while (len <= 4 && !(first & (0x80 >> (len - 1)))) len++;
    if (len > 4) return blob;
    let size = first & (0xff >> len);
    for (let k = 1; k < len; k++) size = size * 256 + head[at + 4 + k];
    const start = at + 4 + len;
    const content = head.slice(start, start + size);
    if (content.length < size) return blob;
    const duration = new Uint8Array(11);
    duration.set([0x44, 0x89, 0x88]);
    new DataView(duration.buffer).setFloat64(3, seconds * 1000); // the file counts in milliseconds
    const total = size + 11;
    const sizeBytes = total < 127 ? [0x80 | total] : [0x40 | (total >> 8), total & 255];
    return new Blob([head.slice(0, at + 4), new Uint8Array(sizeBytes), content, duration, blob.slice(start + size)], { type: blob.type });
  } catch {
    return blob;
  }
}
