import { MASK_DEFAULT, WEB_FONTS } from "./constants.js";

let keyCanvas = null;

function drawKeyed(ctx, src, sx, sy, sw, sh, dx, dy, dw, dh, key) {
  keyCanvas = keyCanvas || document.createElement("canvas");
  const w = Math.max(2, Math.min(960, Math.round(dw)));
  const h = Math.max(2, Math.round((dh * w) / dw));
  if (keyCanvas.width !== w || keyCanvas.height !== h) {
    keyCanvas.width = w;
    keyCanvas.height = h;
  }
  const kctx = keyCanvas.getContext("2d", { willReadFrequently: true });
  kctx.clearRect(0, 0, w, h);
  kctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  const frame = kctx.getImageData(0, 0, w, h);
  const px = frame.data;
  const rgb = [1, 3, 5].map((i) => parseInt((key.color || "#00ff00").slice(i, i + 2), 16));
  const chroma = (r, g, b) => [-0.169 * r - 0.331 * g + 0.5 * b, 0.5 * r - 0.419 * g - 0.081 * b];
  const [kb, kr] = chroma(...rgb);
  const main = rgb.indexOf(Math.max(...rgb));
  const sim = key.similarity, soft = Math.max(0.001, key.smooth), spill = key.spill;
  for (let i = 0; i < px.length; i += 4) {
    const [cb, cr] = chroma(px[i], px[i + 1], px[i + 2]);
    const d = Math.hypot(cb - kb, cr - kr) / 180;
    let a = (d - sim) / soft;
    a = a <= 0 ? 0 : a >= 1 ? 1 : a * a * (3 - 2 * a);
    if (a < 1) px[i + 3] = px[i + 3] * a;
    if (a > 0 && spill > 0) {
      const others = [0, 1, 2].filter((c) => c !== main);
      const cap = (px[i + others[0]] + px[i + others[1]]) / 2;
      if (px[i + main] > cap) px[i + main] = px[i + main] - (px[i + main] - cap) * spill;
    }
  }
  kctx.putImageData(frame, 0, 0);
  ctx.drawImage(keyCanvas, dx, dy, dw, dh);
}

let maskCanvas = null;

export function paintClip(ctx, src, sx, sy, sw, sh, dx, dy, dw, dh, clip) {
  const key = clip.chroma?.on ? clip.chroma : null;
  const mask = clip.mask && clip.mask.shape !== "none" ? { ...MASK_DEFAULT, ...clip.mask } : null;
  const paint = (c, x, y, w, h) =>
    key ? drawKeyed(c, src, sx, sy, sw, sh, x, y, w, h, key) : c.drawImage(src, sx, sy, sw, sh, x, y, w, h);
  if (!mask) return paint(ctx, dx, dy, dw, dh);
  maskCanvas = maskCanvas || document.createElement("canvas");
  const w = Math.max(2, Math.min(960, Math.round(dw)));
  const h = Math.max(2, Math.round((dh * w) / dw));
  if (maskCanvas.width !== w || maskCanvas.height !== h) {
    maskCanvas.width = w;
    maskCanvas.height = h;
  }
  const m = maskCanvas.getContext("2d");
  m.globalCompositeOperation = "source-over";
  m.filter = "none";
  m.clearRect(0, 0, w, h);
  paint(m, 0, 0, w, h);
  m.globalCompositeOperation = "destination-in";
  const blur = mask.feather * w;
  m.filter = blur > 0.5 ? `blur(${blur}px)` : "none";
  m.fillStyle = "#fff";
  m.beginPath();
  const cx = w / 2 + mask.x * w, cy = h / 2 + mask.y * h, mw = mask.w * w, mh = mask.h * h;
  if (mask.shape === "circle") m.ellipse(cx, cy, mw / 2, mh / 2, 0, 0, Math.PI * 2);
  else m.rect(cx - mw / 2, cy - mh / 2, mw, mh);
  m.fill();
  m.filter = "none";
  m.globalCompositeOperation = "source-over";
  ctx.drawImage(maskCanvas, dx, dy, dw, dh);
}

const requestedFonts = new Set();

let fontLoaded = () => {};
export const setFontLoadedHandler = (fn) => { fontLoaded = fn; };

export function loadFont(family) {
  if (!WEB_FONTS.includes(family) || requestedFonts.has(family)) return;
  requestedFonts.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@400;700&display=swap`;
  link.onload = () => document.fonts.load(`700 24px "${family}"`, "অআকখ Abc").then(() => fontLoaded()).catch(() => {});
  document.head.appendChild(link);
}
