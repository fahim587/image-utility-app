import { PW, PH, RATIO_MAP } from "./constants.js";
import { uid, safeNum } from "./utils.js";

export const newTransform = () => ({
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 1,
  flipH: false,
  flipV: false,
});

export const newColor = () => ({ brightness: 0, contrast: 0, saturation: 0 });

export const newCrop = () => ({ x: 0, y: 0, w: 1, h: 1 });

function applyEasing(t, mode = "easeInOut") {
  const p = Math.max(0, Math.min(1, t));
  if (mode === "linear") return p;
  if (mode === "easeIn") return p * p;
  if (mode === "easeOut") return 1 - (1 - p) * (1 - p);
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
}

function sampleKeyframes(list, relTime, fallback, easing = "easeInOut") {
  if (!Array.isArray(list) || list.length === 0) return fallback;
  const sorted = [...list].sort((a, b) => a.time - b.time);
  if (relTime <= sorted[0].time) return sorted[0].value;
  if (relTime >= sorted[sorted.length - 1].time)
    return sorted[sorted.length - 1].value;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (relTime >= a.time && relTime <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      return (
        a.value +
        (b.value - a.value) * applyEasing((relTime - a.time) / span, a.ease || easing)
      );
    }
  }
  return fallback;
}

export function syncKeys(clip, values, time) {
  const rel = Math.round(Math.min(clip.duration, Math.max(0, time - clip.start)) * 100) / 100;
  const keyframes = { ...clip.keyframes };
  for (const [prop, value] of Object.entries(values)) {
    const list = keyframes[prop];
    if (!list?.length || typeof value !== "number") continue;
    const old = list.find((k) => Math.abs(k.time - rel) < 0.05);
    keyframes[prop] = [...list.filter((k) => k !== old), { ease: "easeInOut", ...old, time: old?.time ?? rel, value }]
      .sort((a, b) => a.time - b.time);
  }
  return { ...clip, keyframes };
}

export const isTrackOff = (track, all) =>
  !!track && (track.hidden || (!track.solo && all.some((x) => x.solo)));

export function evaluateAnim(clip, timelineTime) {
  const rel = Math.max(0, timelineTime - clip.start);
  const kf = clip.keyframes || {};
  const ease = clip.easing || "easeInOut";

  let fadeFactor = 1;
  const fadeIn = safeNum(clip.fadeIn, 0);
  const fadeOut = safeNum(clip.fadeOut, 0);
  if (fadeIn > 0 && rel < fadeIn) {
    fadeFactor = Math.min(fadeFactor, rel / fadeIn);
  }
  const rem = clip.duration - rel;
  if (fadeOut > 0 && rem < fadeOut) {
    fadeFactor = Math.min(fadeFactor, Math.max(0, rem / fadeOut));
  }

  const baseOpacity = sampleKeyframes(
    kf.opacity,
    rel,
    clip.transform?.opacity ?? 1,
    ease
  );

  return {
    x: sampleKeyframes(kf.x, rel, clip.transform?.x ?? 0, ease),
    y: sampleKeyframes(kf.y, rel, clip.transform?.y ?? 0, ease),
    scale: sampleKeyframes(kf.scale, rel, clip.transform?.scale ?? 1, ease),
    rotation: sampleKeyframes(
      kf.rotation,
      rel,
      clip.transform?.rotation ?? 0,
      ease
    ),
    opacity: Math.max(0, Math.min(1, baseOpacity * fadeFactor)),
    volume: sampleKeyframes(kf.volume, rel, clip.volume ?? 1, ease) * Math.max(0, fadeFactor),
  };
}

export function clipFromAsset(asset, trackId, start) {
  const type =
    asset.type === "audio"
      ? "audio"
      : asset.type === "image"
        ? "image"
        : "video";
  const actualDur =
    type === "image" ? 5 : Math.max(0.3, asset.duration || 5);
  return {
    id: uid(),
    assetId: asset.id,
    type,
    trackId,
    start: Math.max(0, start),
    duration: actualDur,
    sourceDuration: actualDur,
    trimIn: 0,
    fadeIn: 0,
    fadeOut: 0,
    transform: newTransform(),
    color: newColor(),
    crop: newCrop(),
    keyframes: { x: [], y: [], scale: [], rotation: [], opacity: [], volume: [] },
    easing: "easeInOut",
    speed: 1,
    muted: false,
    volume: 1,
  };
}

export function textClip(trackId, start, content = "Googiz Studio") {
  return {
    id: uid(),
    assetId: null,
    type: "text",
    trackId,
    start: Math.max(0, start),
    duration: 5,
    sourceDuration: 5,
    trimIn: 0,
    fadeIn: 0.2,
    fadeOut: 0.2,
    transform: { ...newTransform(), y: -90 },
    color: newColor(),
    crop: newCrop(),
    keyframes: { x: [], y: [], scale: [], rotation: [], opacity: [], volume: [] },
    easing: "easeInOut",
    speed: 1,
    muted: true,
    volume: 0,
    text: {
      content,
      fontSize: 48,
      color: "#ffffff",
      bgColor: "rgba(9, 9, 11, 0.72)",
      hasBg: true,
      align: "center",
      bold: true,
    },
  };
}

export function getClipOverlayStyle(clip, ratio, canvasEl) {
  if (!clip || !canvasEl) return null;
  const [baseW, baseH] = RATIO_MAP[ratio] || [PW, PH];
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;

  const scaleX = rect.width / baseW;
  const scaleY = rect.height / baseH;
  const tf = clip.transform || newTransform();
  const clipScale = safeNum(tf.scale, 1);

  let boxW = baseW * 0.65;
  let boxH = baseH * 0.65;

  if (clip.type === "text" && clip.text) {
    const lines = String(clip.text.content || "Text").split("\n");
    const longest = Math.max(1, ...lines.map((l) => l.length));
    const fs = safeNum(clip.text.fontSize, 48);
    boxW = Math.min(baseW * 0.92, Math.max(110, longest * fs * 0.56));
    boxH = Math.max(fs * 1.4, lines.length * fs * 1.3 + 12);
  }

  const centerX = (baseW / 2 + safeNum(tf.x, 0)) * scaleX;
  const centerY = (baseH / 2 + safeNum(tf.y, 0)) * scaleY;
  const widthPx = Math.max(36, boxW * clipScale * scaleX);
  const heightPx = Math.max(28, boxH * clipScale * scaleY);

  return {
    width: `${widthPx}px`,
    height: `${heightPx}px`,
    left: `${centerX - widthPx / 2}px`,
    top: `${centerY - heightPx / 2}px`,
    transform: `rotate(${safeNum(tf.rotation, 0)}deg)`,
  };
}
