import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, rgb, degrees, PDFName, PDFString, StandardFonts, pushGraphicsState, popGraphicsState, setCharacterSpacing, concatTransformationMatrix } from 'pdf-lib';
import {
  Type, Link2, CheckSquare, Image as ImageIcon, PenTool, Eraser,
  Highlighter, Shapes, Undo2, Redo2, Trash2, ZoomIn, ZoomOut,
  RotateCcw, RotateCw, PlusCircle, Upload, ChevronRight, ChevronUp,
  Bold, Italic, Check, X, Square, Circle, ArrowRight, Minus, Copy,
  Search, Underline, Strikethrough, LayoutGrid, Moon, Sun, FilePlus2,
  Stamp, Share2, Eye, EyeOff, Sparkles, Camera, Palette, ChevronDown,
  History, SlidersHorizontal, Globe, FileSignature, Move, ExternalLink,
  AlignLeft, AlignCenter, AlignRight
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

const ENGLISH_FONTS = [
  'Times New Roman', 'Arial', 'Helvetica', 'Georgia', 'Verdana', 'Tahoma',
  'Trebuchet MS', 'Courier New', 'Calibri', 'Cambria', 'Garamond', 'Palatino',
  'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Inter',
  'Noto Sans Bengali', 'Hind Siliguri'
];

const SYMBOL_GROUPS = {
  Common: ['✓', '✔', '✘', '✗', '➢', '➤', '▪', '◆', '★', '☆', '•', '©', '®', '™', '→', '←', '—', '–', '☑', '☐', '☒', '♥', '♦', '♠', '♣'],
  Arrows: ['→', '←', '↑', '↓', '↔', '↕', '⇒', '⇐', '⇑', '⇓', '⇔', '➔', '➜', '➡', '⬅', '⬆', '⬇', '↗', '↘', '↙', '↖', '↩', '↪', '⟶', '⟵'],
  Math: ['±', '×', '÷', '≈', '≠', '≤', '≥', '∞', '√', '∛', '∑', '∏', '∫', '∂', '∆', '∇', '∈', '∉', '∩', '∪', '⊂', '⊃', '∴', '∵', '∠', '°', '′', '″', '%', '‰', '≡', '∝', '⊥'],
  Greek: ['α', 'β', 'γ', 'δ', 'ε', 'θ', 'λ', 'μ', 'π', 'ρ', 'σ', 'τ', 'φ', 'ω', 'Γ', 'Δ', 'Θ', 'Λ', 'Π', 'Σ', 'Φ', 'Ψ', 'Ω'],
  Currency: ['৳', '$', '€', '£', '¥', '₹', '¢', '₩', '₽', '₺', '₫', '฿', '₦', '₱'],
  Powers: ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', 'ⁿ', '⁺', '⁻', '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', '₊', '₋'],
  Fractions: ['½', '⅓', '⅔', '¼', '¾', '⅕', '⅖', '⅗', '⅘', '⅙', '⅚', '⅛', '⅜', '⅝', '⅞'],
  Shapes: ['■', '□', '▪', '▫', '▲', '△', '▼', '▽', '◆', '◇', '●', '○', '◉', '◎', '★', '☆', '♪', '♫', '☎', '✉', '✂', '✈', '☀', '☁', '☂'],
  Punctuation: ['“', '”', '‘', '’', '«', '»', '…', '‹', '›', '¡', '¿', '§', '¶', '†', '‡', '·', '‣', '※', '№', '℃', '℉', '€'],
  Letters: ['à', 'á', 'â', 'ä', 'ç', 'è', 'é', 'ê', 'ë', 'ì', 'í', 'î', 'ï', 'ñ', 'ò', 'ó', 'ô', 'ö', 'ù', 'ú', 'û', 'ü', 'ß', 'æ', 'ø', 'å'],
};

const SIGNATURE_FONTS = [
  'Great Vibes', 'Alex Brush', 'Dancing Script', 'Pacifico', 'Allura',
  'Sacramento', 'Caveat', 'Kaushan Script', 'Satisfy', 'Yellowtail',
  'Marck Script', 'Pinyon Script', 'Parisienne', 'Tangerine'
];

const COLOR_PALETTE = [
  '#000000', '#334155', '#64748b', '#dc2626', '#ea580c', '#eab308',
  '#16a34a', '#0d9488', '#0284c7', '#2563eb', '#7c3aed', '#db2777', '#ffffff'
];

const SYMBOL_CHARS_REGEX = /[✓➢▪◆★•©®™→←—☑☐]/;

const isSymbolOnlyText = (str = '') => {
  const trimmed = str.trim();
  if (!trimmed) return false;
  return SYMBOL_CHARS_REGEX.test(trimmed) && !/[a-zA-Z0-9\u0980-\u09FF]/.test(trimmed);
};

const preserveExactSymbol = (str = '', fontName = '') => {
  if (!str) return '';
  const lowerFont = fontName.toLowerCase();
  const isWingdings = lowerFont.includes('wingding') || lowerFont.includes('symbol');

  let out = str
    .replace(/\uF0D8/g, '➢')
    .replace(/\uF0FC/g, '✓')
    .replace(/\uF0FE/g, '☑')
    .replace(/\uF0A8/g, '☐')
    .replace(/[\uF0A7\uF06E]/g, '▪')
    .replace(/\uF075/g, '◆')
    .replace(/\uF0AB/g, '★')
    .replace(/\uF0B7/g, '•');

  if (isWingdings) {
    out = out
      .replace(/^Ø(\s*)/g, '➢$1')
      .replace(/^ü(\s*)/g, '✓$1')
      .replace(/^§(\s*)/g, '▪$1');
  }
  return out;
};

const detectMatchedFont = (rawFontName = '') => {
  // pdf.js tags almost every font with the generic word "sans-serif"; that says nothing about the real font
  const lower = rawFontName.toLowerCase().replace(/sans-serif/g, ' ');
  const isBold =
    /\b(bold|black|heavy|demi|semibold|bd|700|800|900)\b/.test(lower) ||
    /[-_,+](b|bd|bold|black|heavy|semibold|demi)\b/.test(lower) ||
    lower.includes('bold') ||
    lower.includes('black') ||
    lower.includes('heavy') ||
    lower.includes('demi') ||
    lower.includes('semibold');
  const isItalic =
    /\b(italic|oblique|it)\b/.test(lower) ||
    /[-_,+](i|it|italic|oblique)\b/.test(lower) ||
    lower.includes('italic') ||
    lower.includes('oblique');

  let family = 'Times New Roman';
  if (lower.includes('arial') || lower.includes('helvetica')) family = 'Arial';
  else if (lower.includes('calibri')) family = 'Calibri';
  else if (lower.includes('roboto')) family = 'Roboto';
  else if (lower.includes('verdana')) family = 'Verdana';
  else if (lower.includes('tahoma')) family = 'Tahoma';
  else if (lower.includes('georgia')) family = 'Georgia';
  else if (lower.includes('cambria')) family = 'Cambria';
  else if (lower.includes('garamond')) family = 'Garamond';
  else if (lower.includes('courier') || lower.includes('mono')) family = 'Courier New';
  else if (lower.includes('bengali') || lower.includes('kalpurush') || lower.includes('solaiman'))
    family = 'Noto Sans Bengali';
  else if (lower.includes('sans')) family = 'Arial';

  return { family, isBold: Boolean(isBold), isItalic: Boolean(isItalic) };
};

const rgbToHex = (r, g, b) => {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

const sampleTextColorFromCanvas = (ctx, x, y, w, h, renderScale, bgHex = '#ffffff') => {
  try {
    const insetX = Math.min(1.5, w * 0.12);
    const insetY = Math.min(1.5, h * 0.12);
    const sx = Math.max(0, Math.floor((x + insetX) * renderScale));
    const sy = Math.max(0, Math.floor((y + insetY) * renderScale));
    const sw = Math.max(1, Math.min(ctx.canvas.width - sx, Math.ceil((w - insetX * 2) * renderScale)));
    const sh = Math.max(1, Math.min(ctx.canvas.height - sy, Math.ceil((h - insetY * 2) * renderScale)));
    const data = ctx.getImageData(sx, sy, sw, sh).data;

    const cleanBg = (bgHex || '#ffffff').replace('#', '');
    const bgInt = parseInt(cleanBg, 16);
    const bgR = Number.isNaN(bgInt) ? 255 : (bgInt >> 16) & 255;
    const bgG = Number.isNaN(bgInt) ? 255 : (bgInt >> 8) & 255;
    const bgB = Number.isNaN(bgInt) ? 255 : bgInt & 255;
    const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
    const isDarkBg = bgLum < 135;

    let bestR = isDarkBg ? 255 : 0;
    let bestG = isDarkBg ? 255 : 0;
    let bestB = isDarkBg ? 255 : 0;
    let bestContrast = 0;

    for (let i = 0; i < data.length; i += 8) {
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 128) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const contrast = Math.abs(lum - bgLum);
      if (contrast > 35 && contrast > bestContrast) {
        bestContrast = contrast;
        bestR = r;
        bestG = g;
        bestB = b;
      }
    }
    return rgbToHex(bestR, bestG, bestB);
  } catch {
    return '#000000';
  }
};

const sampleStrictBackgroundColor = (ctx, x, y, w, h, renderScale) => {
  if (!ctx) return '#ffffff';
  try {
    const insetX = Math.min(2, Math.max(0.5, w * 0.08));
    const insetY = Math.min(2, Math.max(0.5, h * 0.1));
    const safeW = Math.max(2, w - insetX * 2);
    const safeH = Math.max(2, h - insetY * 2);
    const sx = Math.max(0, Math.floor((x + insetX) * renderScale));
    const sy = Math.max(0, Math.floor((y + insetY) * renderScale));
    const sw = Math.max(2, Math.min(ctx.canvas.width - sx, Math.ceil(safeW * renderScale)));
    const sh = Math.max(2, Math.min(ctx.canvas.height - sy, Math.ceil(safeH * renderScale)));
    const data = ctx.getImageData(sx, sy, sw, sh).data;

    const buckets = new Map();
    const sums = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const qr = Math.round(data[i] / 8) * 8;
      const qg = Math.round(data[i + 1] / 8) * 8;
      const qb = Math.round(data[i + 2] / 8) * 8;
      const key = `${qr},${qg},${qb}`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
      const t = sums.get(key) || [0, 0, 0];
      t[0] += data[i];
      t[1] += data[i + 1];
      t[2] += data[i + 2];
      sums.set(key, t);
    }

    let bestKey = '255,255,255';
    let maxCount = 0;
    for (const [key, count] of buckets.entries()) {
      if (count > maxCount) {
        maxCount = count;
        bestKey = key;
      }
    }
    const [r, g, b] = maxCount ? sums.get(bestKey).map((v) => v / maxCount) : [255, 255, 255];
    return rgbToHex(r, g, b);
  } catch {
    return '#ffffff';
  }
};

// Trim each side of the mask until it reaches the text's own background,
// so it never sticks out of a coloured shape or paints over its border
const fitMaskToBackground = (ctx, rect, bgHex, scale) => {
  const x0 = Math.max(0, Math.floor(rect.x * scale));
  const y0 = Math.max(0, Math.floor(rect.y * scale));
  const w = Math.min(ctx.canvas.width - x0, Math.ceil(rect.width * scale));
  const h = Math.min(ctx.canvas.height - y0, Math.ceil(rect.height * scale));
  if (w < 3 || h < 3) return rect;
  const data = ctx.getImageData(x0, y0, w, h).data;
  const bg = [1, 3, 5].map((i) => parseInt(bgHex.slice(i, i + 2), 16));
  const isBg = (x, y) => bg.every((v, c) => Math.abs(data[(y * w + x) * 4 + c] - v) <= 10);
  let left = 0, right = w - 1, top = 0, bottom = h - 1;
  const rowOk = (y) => {
    let n = 0;
    for (let x = left; x <= right; x++) if (isBg(x, y)) n++;
    return n / (right - left + 1) > 0.15;
  };
  const colOk = (x) => {
    let n = 0;
    for (let y = top; y <= bottom; y++) if (isBg(x, y)) n++;
    return n / (bottom - top + 1) > 0.15;
  };
  while (top < h / 2 && !rowOk(top)) top++;
  while (bottom > h / 2 && !rowOk(bottom)) bottom--;
  const isRule = (y) => {
    let n = 0;
    for (let x = left; x <= right; x++) if (!isBg(x, y)) n++;
    return n / (right - left + 1) > 0.85;
  };
  const mid = Math.floor(h / 2);
  for (let y = mid; y >= top; y--) if (isRule(y)) { top = y + 1; break; }
  for (let y = mid; y <= bottom; y++) if (isRule(y)) { bottom = y - 1; break; }
  while (left < w / 4 && !colOk(left)) left++;
  while (right > (w * 3) / 4 && !colOk(right)) right--;
  return {
    x: (x0 + left) / scale,
    y: (y0 + top) / scale,
    width: (right - left + 1) / scale,
    height: (bottom - top + 1) / scale,
  };
};

const fitText = (el) => {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${el.isItalic ? 'italic ' : ''}${el.isBold ? 'bold ' : ''}100px "${el.fontFamily}"`;
  const m = ctx.measureText(el.text || '');
  const a = (m.fontBoundingBoxAscent || 89) / 100;
  const d = (m.fontBoundingBoxDescent || 22) / 100;
  const extra = el.origWidth - (m.width * el.fontSize) / 100;
  return {
    dy: (0.88 - ((1.05 - a - d) / 2 + a)) * el.fontSize,
    caret: extra / (el.text?.length || 1),
    spacing: Math.abs(extra) < el.origWidth * 0.05 ? 0 : Math.max(-0.03, Math.min(0.06, extra / (el.text?.length || 1) / el.fontSize)) * el.fontSize,
  };
};

// A line that was only clicked must stay exactly as in the original PDF
const LOOK_KEYS = ['text', 'x', 'y', 'fontSize', 'fontFamily', 'isBold', 'isItalic', 'color', 'textAlign', 'underline', 'spacing', 'lineGap', 'linkUrl', 'bgColor', 'rotation', 'isDeletedOriginal'];
const isUntouched = (el) => {
  if (!el.orig) return false;
  const norm = (v) => (typeof v === 'string' ? v.replace(/[\s\u00a0]+/g, ' ').trim() : v || '');
  return LOOK_KEYS.every((k) => norm(el[k]) === norm(el.orig[k]));
};

// Erase only the glyph pixels; borders, shapes, stripes and rules stay as they are
const analyseTextArea = (ctx, t, k) => {
  if (!t.mask || !/^[-_.=\u2013\u2014\s]+$/.test(t.text)) t.mask = getStrictMaskRect({ ...t, mask: undefined });
  const x0 = Math.max(0, Math.floor(t.mask.x * k));
  const y0 = Math.max(0, Math.floor(t.mask.y * k));
  const W = Math.max(2, Math.min(ctx.canvas.width - x0, Math.ceil(t.mask.width * k)));
  const H = Math.max(2, Math.min(ctx.canvas.height - y0, Math.ceil(t.mask.height * k)));
  const img = ctx.getImageData(x0, y0, W, H);
  const src = img.data.slice();
  const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const bg = rgbOf(t.sampledBg);
  const v = rgbOf(t.color).map((c, i) => c - bg[i]);
  const len = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 || 1;
  const ink = new Uint8Array(W * H);
  const weak = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const d = [0, 1, 2].map((c) => src[i * 4 + c] - bg[c]);
    const along = (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / len;
    const off = Math.hypot(...d.map((x, c) => x - along * v[c]));
    if (along > 0.4 && off < 55) ink[i] = 1;
    if (along > 0.22 && off < 55) weak[i] = 1;
  }
  const vset = new Set();
  for (let x = 0; x < W; x++) {
    let run = 0, best = 0;
    for (let y = 0; y < H; y++) {
      run = ink[y * W + x] ? run + 1 : 0;
      best = Math.max(best, run);
    }
    if (best >= H * 0.97) [x - 1, x, x + 1].forEach((c) => c >= 0 && c < W && vset.add(c));
  }
  vset.forEach((x) => { for (let y = 0; y < H; y++) { ink[y * W + x] = 0; weak[y * W + x] = 0; } });
  const rules = [];
  const limit = Math.min(W * 0.9, t.fontSize * k * 2.5);
  for (let y = 0; y < H && !/^[-_.=\u2013\u2014\s]+$/.test(t.text); y++) {
    let run = 0, best = 0;
    for (let x = 0; x < W; x++) {
      const d = [0, 1, 2].reduce((n, c) => n + Math.abs(src[(y * W + x) * 4 + c] - bg[c]), 0);
      run = d > 60 ? run + 1 : 0;
      best = Math.max(best, run);
    }
    if (best > limit) [y - 1, y, y + 1].forEach((r) => r >= 0 && r < H && !rules.includes(r) && rules.push(r));
  }
  rules.sort((a, b) => a - b);
  rules.forEach((y) => ink.fill(0, y * W, (y + 1) * W));
  const seen = new Uint8Array(W * H);
  const size = t.fontSize * k;
  const base = t.baselineY * k - y0;
  const dashes = /^[-_.=\u2013\u2014\s]+$/.test(t.text);
  for (let start = 0; start < W * H && !dashes; start++) {
    if (!ink[start] || seen[start]) continue;
    const blob = [start];
    seen[start] = 1;
    let left = W, right = 0, top = H, bottom = 0;
    for (let n = 0; n < blob.length; n++) {
      const i = blob[n], x = i % W, y = (i - x) / W;
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      [x > 0 && i - 1, x < W - 1 && i + 1, y > 0 && i - W, y < H - 1 && i + W].forEach((j) => {
        if (j !== false && ink[j] && !seen[j]) {
          seen[j] = 1;
          blob.push(j);
        }
      });
    }
    const mid = (top + bottom) / 2;
    const letter = mid > base - size && mid < base + size * 0.3 && bottom - top < size * 1.4 && right - left < size * 3;
    if (!letter || (bottom === H - 1 && mid > base + size * 0.08) || (top === 0 && mid < base - size * 0.85)) blob.forEach((i) => (ink[i] = 0));
  }
  for (let pass = 0; pass < 4; pass++) {
    const prev = ink.slice();
    for (let i = 0; i < W * H; i++) {
      if (ink[i] || !weak[i]) continue;
      const x = i % W;
      if (prev[i - 1] && x > 0 || prev[i + 1] && x < W - 1 || prev[i - W] || prev[i + W]) ink[i] = 1;
    }
  }
  const wide = ink.slice();
  for (let pass = 0; pass < (k > 2.6 ? 2 : 1); pass++) {
    const prev = wide.slice();
    for (let i = 0; i < W * H; i++) {
      if (!prev[i]) continue;
      [i - 1, i + 1, i - W, i + W].forEach((j) => {
        if (j >= 0 && j < W * H && !rules.includes(Math.floor(j / W)) && !vset.has(j % W)) wide[j] = 1;
      });
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!wide[y * W + x]) continue;
      let from = -1;
      for (let d = 1; d < W && from < 0; d++) {
        if (x - d >= 0 && !wide[y * W + x - d]) from = x - d;
        else if (x + d < W && !wide[y * W + x + d]) from = x + d;
      }
      const near = (dx, dy) => {
        for (let a = x + dx, b = y + dy; a >= 0 && a < W && b >= 0 && b < H; a += dx, b += dy) {
          if (!wide[b * W + a]) return [0, 1, 2].map((c) => src[(b * W + a) * 4 + c]);
        }
        return null;
      };
      const gap = (q, r) => Math.abs(q[0] - r[0]) + Math.abs(q[1] - r[1]) + Math.abs(q[2] - r[2]);
      const l = near(-1, 0), r = near(1, 0);
      const options = [l, r, near(0, -1), near(0, 1), bg].filter(Boolean);
      const fill = l && r && gap(l, r) < 30 ? l : options.sort((q, z) => gap(q, bg) - gap(z, bg))[0];
      for (let c = 0; c < 3; c++) img.data[(y * W + x) * 4 + c] = fill[c];
    }
  }
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  out.getContext('2d').putImageData(img, 0, 0);
  t.patch = out.toDataURL('image/png');
  t.mask = { x: x0 / k, y: y0 / k, width: W / k, height: H / k };
  // a rule below the baseline becomes its own editable line
  const fg = rgbOf(t.color);
  const same = (d, i) => Math.abs(d[i] - fg[0]) + Math.abs(d[i + 1] - fg[1]) + Math.abs(d[i + 2] - fg[2]) < 150;
  const under = rules.filter((y) => {
    if ((y0 + y) / k <= t.baselineY) return false;
    let n = 0;
    for (let x = 0; x < W; x++) if (same(src, (y * W + x) * 4)) n++;
    return n > W * 0.6;
  });
  if (under.length && t.width > t.fontSize * 2) {
    const row = y0 + under[Math.floor(under.length / 2)];
    const dark = (px) => same(ctx.getImageData(px, row, 1, 1).data, 0);
    const min = Math.max(0, Math.round((t.x - t.fontSize) * k));
    const max = Math.min(ctx.canvas.width - 1, Math.round((t.x + t.width + t.fontSize) * k));
    let from = Math.round((t.x + t.width / 2) * k), to = from;
    while (from > min && dark(from - 1)) from--;
    while (to < max && dark(to + 1)) to++;
    if ((to - from) / k <= t.width * 1.2) t.line = { x: from / k, width: (to - from + 1) / k, y: (y0 + under[0]) / k, height: under.length / k, color: t.color };
  }
};

const getStrictMaskRect = (el) => {
  if (el.mask) return el.mask;
  const fs = el.fontSize || 12;
  const w = Math.max(4, el.origWidth ?? el.width ?? 12);
  const h = Math.max(4, el.origHeight ?? el.height ?? fs * 1.16);
  const side = Math.max(0.8, fs * 0.08);
  return {
    x: (el.origX ?? el.x) - side - (el.isItalic ? fs * 0.1 : 0),
    y: (el.origY ?? el.y) - fs * 0.06,
    width: w + side * 2 + (el.isItalic ? fs * 0.3 : 0),
    height: Math.max(h - fs * 1.16, 0) + fs * 1.18,
  };
};

const groupTextItemsIntoLines = (items, pageHeight, pageNum, ctx = null, renderScale = 1, styles = {}) => {
  const raw = items
    .filter((it) => it.str && it.str.length > 0)
    .map((it) => {
      const tx = it.transform;
      const rawFontSize = Math.hypot(tx[0], tx[1]);
      const fontSize = rawFontSize > 0 ? Number(rawFontSize.toFixed(1)) : 12;
      const x = tx[4];
      const baselineY = pageHeight - tx[5];
      const y = baselineY - fontSize * 0.88;
      const height = fontSize * 1.16;
      const measuredW = it.width > 0 ? it.width : it.str.length * (fontSize * 0.52);
      const styleFontFamily = styles?.[it.fontName]?.fontFamily || '';
      const combinedFontName = `${it.fontName || ''} ${styleFontFamily}`.trim();
      return {
        str: preserveExactSymbol(it.str, combinedFontName),
        x,
        y,
        baselineY,
        width: measuredW,
        height,
        fontSize,
        fontName: combinedFontName,
      };
    })
    .filter((it) => it.str.trim().length > 0)
    .sort((a, b) => (Math.abs(a.y - b.y) < 2.5 ? a.x - b.x : a.y - b.y));

  const merged = [];
  for (const item of raw) {
    const matched = detectMatchedFont(item.fontName);
    const hasSymbol = SYMBOL_CHARS_REGEX.test(item.str);
    const itemW = Math.max(item.width, hasSymbol ? item.fontSize * 1.15 : item.fontSize * 0.45);
    const itemH = Math.max(item.height || 0, item.fontSize * 1.16);
    const itemIsBold = Boolean(matched.isBold);

    const prev = merged[merged.length - 1];
    const gap = prev ? item.x - prev.rightEdge : 999;

    const prevIsStandaloneColon = prev ? prev.text.trim() === ':' : false;
    const prevEndsWithColon = prev ? /:\s*$/.test(prev.text) : false;
    const currStartsWithColon = /^:/.test(item.str.trim());
    const isColonSplit =
      prevIsStandaloneColon ||
      (prevEndsWithColon && gap > 1.2) ||
      (currStartsWithColon && gap > 2.5);

    const prevEndsWithHyphen = prev ? /[-–—]\s*$/.test(prev.text) : false;
    const currStartsWithHyphen = /^[-–—]/.test(item.str);
    const prevEndsWithPunctuation = prev ? /[;,.!?)\]]\s*$/.test(prev.text) : false;
    const isHyphenOrPunctJoin = prevEndsWithHyphen || currStartsWithHyphen || prevEndsWithPunctuation;
    const isTabOrColumnGap =
      isColonSplit || gap > Math.max(10, item.fontSize * 1.6) || (!isHyphenOrPunctJoin && gap > Math.max(10, item.fontSize * 1.1));
    const itemIsSymbolOnly = isSymbolOnlyText(item.str);
    const prevIsSymbolOnly = prev ? isSymbolOnlyText(prev.text) : false;

    if (
      prev &&
      !isTabOrColumnGap &&
      !itemIsSymbolOnly &&
      !prevIsSymbolOnly &&
      Math.abs(prev.baselineY - item.baselineY) < 3.0 &&
      Math.abs(prev.fontSize - item.fontSize) < 2.2 &&
      Boolean(prev.isBold) === itemIsBold &&
      Boolean(prev.isItalic) === Boolean(matched.isItalic)
    ) {
      const spaceThreshold = prevEndsWithPunctuation ? 0.5 : Math.max(1.5, item.fontSize * 0.14);
      const alreadyHasBoundarySpace = prev.text.endsWith(' ') || item.str.startsWith(' ');
      let separator = '';
      if (!alreadyHasBoundarySpace && (gap > spaceThreshold || prevEndsWithPunctuation)) {
        const normalSpaceW = Math.max(2.4, item.fontSize * 0.25);
        const spaceCount = Math.min(6, Math.max(1, Math.round(gap / normalSpaceW)));
        separator = ' '.repeat(spaceCount);
      }

      if (item.str.trim().length > prev.text.trim().length) {
        prev.fontSize = item.fontSize;
        prev.y = item.y;
      }
      prev.text += separator + item.str;
      prev.rightEdge = Math.max(prev.rightEdge, item.x + item.width);
      prev.width = Math.max(prev.width, prev.rightEdge - prev.x);
      prev.origWidth = prev.width;
      prev.height = Math.max(prev.height, itemH);
      prev.origHeight = prev.height;
      prev.isBold = Boolean(prev.isBold);
      if (ctx) {
        prev.sampledBg = sampleStrictBackgroundColor(
          ctx,
          prev.x,
          prev.y,
          prev.width,
          prev.height,
          renderScale
        );
        prev.color = sampleTextColorFromCanvas(
          ctx,
          prev.x,
          prev.y,
          prev.width,
          prev.height,
          renderScale,
          prev.sampledBg
        );
      }
    } else {
      const detectedBg = sampleStrictBackgroundColor(ctx, item.x, item.y, itemW, itemH, renderScale);
      const detectedColor = ctx
        ? sampleTextColorFromCanvas(ctx, item.x, item.y, itemW, itemH, renderScale, detectedBg)
        : '#000000';

      merged.push({
        id: `auto_${pageNum}_${merged.length}`,
        text: item.str,
        x: item.x,
        y: item.y,
        baselineY: item.baselineY,
        width: itemW,
        origWidth: itemW,
        rightEdge: item.x + itemW,
        height: itemH,
        origHeight: itemH,
        fontSize: item.fontSize,
        fontFamily: matched.family,
        pdfFont: item.fontName.split(' ')[0],
        isBold: itemIsBold,
        isItalic: Boolean(matched.isItalic),
        color: detectedColor,
        sampledBg: detectedBg,
        bgColor: 'transparent',
      });
    }
  }
  return merged;
};

const extractExistingImages = async (page, pageHeight, pageNum) => {
  const opList = await page.getOperatorList();
  const images = [];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];

  const multiply = (m1, m2) => [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];

  for (let i = 0; i < opList.fnArray.length; i++) {
    const fn = opList.fnArray[i];
    const args = opList.argsArray[i];
    if (fn === pdfjsLib.OPS.save) stack.push([...ctm]);
    else if (fn === pdfjsLib.OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === pdfjsLib.OPS.transform) ctm = multiply(ctm, args);
    else if (
      fn === pdfjsLib.OPS.paintImageXObject ||
      fn === pdfjsLib.OPS.paintInlineImageXObject
    ) {
      const w = Math.hypot(ctm[0], ctm[1]);
      const h = Math.hypot(ctm[2], ctm[3]);
      if (w > 24 && h > 24) {
        images.push({
          id: `ex_img_${pageNum}_${images.length}`,
          x: ctm[4],
          y: pageHeight - ctm[5] - h,
          width: w,
          height: h,
        });
      }
    }
  }
  return images;
};

const hexToRgb = (hex) => {
  if (!hex || hex === 'transparent') return undefined;
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  if (Number.isNaN(bigint)) return undefined;
  return rgb(
    ((bigint >> 16) & 255) / 255,
    ((bigint >> 8) & 255) / 255,
    (bigint & 255) / 255
  );
};

const renderCustomFontTextToPng = (el) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const scale = 4;
  const fontFallback = `${el.pdfFont ? `"${el.pdfFont}", ` : ''}"${el.fontFamily}", "Noto Sans Bengali", "Segoe UI Symbol", "Apple Color Emoji", sans-serif`;
  const fontStr = `${el.isItalic ? 'italic ' : ''}${el.isBold ? 'bold ' : ''}${
    el.fontSize * scale
  }px ${fontFallback}`;

  ctx.font = fontStr;
  const lines = (el.text || '').split('\n');
  const lineWidths = lines.map((l) => ctx.measureText(l).width);
  const maxWidth = Math.max(...lineWidths, 8);
  const lineHeight = el.fontSize * scale * (el.lineGap || 1.05);

  canvas.width = Math.ceil(maxWidth + 8);
  canvas.height = Math.ceil(lines.length * lineHeight + 6);

  ctx.font = fontStr;
  ctx.fillStyle = el.linkUrl ? '#0284c7' : el.color || '#000000';
  ctx.textBaseline = 'top';

  const align = el.textAlign || 'left';
  const usableWidth = canvas.width - 2;

  lines.forEach((line, idx) => {
    const topY = idx * lineHeight + 1;
    const lineW = lineWidths[idx] || ctx.measureText(line).width;
    let drawX = 1;
    if (align === 'center') {
      drawX = Math.max(1, (usableWidth - lineW) / 2);
    } else if (align === 'right') {
      drawX = Math.max(1, usableWidth - lineW);
    }
    ctx.fillText(line, drawX, topY);
    if (el.linkUrl || el.underline) {
      ctx.fillRect(drawX, topY + el.fontSize * scale * 0.96, lineW, el.fontSize * scale * 0.065);
    }
  });

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width / scale,
    height: canvas.height / scale,
  };
};

// Rotate around the centre (like CSS), not pdf-lib's bottom-left corner
const centeredRotation = (x, y, w, h, rotation = 0) => {
  const t = (-rotation * Math.PI) / 180;
  return {
    x: x + w / 2 - (w / 2) * Math.cos(t) + (h / 2) * Math.sin(t),
    y: y + h / 2 - (w / 2) * Math.sin(t) - (h / 2) * Math.cos(t),
    width: w,
    height: h,
    rotate: degrees(-rotation),
  };
};

// Keep aspect ratio, matching the on-screen object-contain preview
const drawContained = (page, img, el, pdfY) => {
  const k = Math.min(el.width / img.width, el.height / img.height);
  const w = img.width * k;
  const h = img.height * k;
  page.drawImage(
    img,
    centeredRotation(el.x + (el.width - w) / 2, pdfY + (el.height - h) / 2, w, h, el.rotation || 0)
  );
};

const VECTOR_FONTS = {
  'Times New Roman': ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'],
  Arial: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'],
  Helvetica: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'],
  'Courier New': ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'],
};

// Real, selectable PDF text. Returns null when the PNG fallback is needed (Bangla, symbols, etc.)
const drawVectorText = async (doc, page, el, pageHeight, cache) => {
  const names = VECTOR_FONTS[el.fontFamily];
  if (!names || el.rotation) return null;
  const name = names[(el.isBold ? 1 : 0) + (el.isItalic ? 2 : 0)];
  if (!cache.has(name)) cache.set(name, await doc.embedFont(StandardFonts[name]));
  const font = cache.get(name);
  const size = el.fontSize;
  const lines = (el.text || '').replace(/\u00a0/g, ' ').replace(/\t/g, '    ').split('\n');
  let widths;
  try {
    widths = lines.map((l) => {
      font.encodeText(l);
      return font.widthOfTextAtSize(l, size) + (el.spacing || 0) * l.length;
    });
  } catch {
    return null;
  }
  const boxW = Math.max(...widths, el.width || 0);
  const color = hexToRgb(el.linkUrl ? '#0284c7' : el.color || '#000000');
  lines.forEach((line, i) => {
    const shift = el.textAlign === 'center' ? 0.5 : el.textAlign === 'right' ? 1 : 0;
    const x = el.x + (boxW - widths[i]) * shift;
    const y = pageHeight - el.y - size * 0.88 - i * size * (el.lineGap || 1.05);
    page.pushOperators(pushGraphicsState(), setCharacterSpacing(el.spacing || 0));
    page.drawText(line, { x, y, size, font, color });
    page.pushOperators(popGraphicsState());
    if (el.linkUrl || el.underline) {
      page.drawLine({ start: { x, y: y - 1.5 }, end: { x: x + widths[i], y: y - 1.5 }, thickness: Math.max(0.7, size * 0.06), color });
    }
  });
  const height = lines.length * size * 1.05;
  return { y: pageHeight - el.y - height, width: boxW, height };
};

const removeWhiteBg = (dataUrl) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 218 && d[i + 1] > 218 && d[i + 2] > 218) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);
      let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] < 20) continue;
        const x = ((i - 3) / 4) % c.width;
        const y = Math.floor((i - 3) / 4 / c.width);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      if (x1 <= x0 || y1 <= y0) return resolve(c.toDataURL('image/png'));
      const cut = document.createElement('canvas');
      cut.width = x1 - x0 + 1;
      cut.height = y1 - y0 + 1;
      cut.getContext('2d').drawImage(c, -x0, -y0);
      resolve(cut.toDataURL('image/png'));
    };
    img.src = dataUrl;
  });

const createStampPng = ({
  subject = 'Approved',
  author = 'Alex Appleseed',
  dateTime = '4:25 PM, Dec 8, 2026',
  color = '#16a34a',
}) => {
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = color;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subject.toUpperCase(), canvas.width / 2, 52);

  ctx.font = '600 18px Arial, sans-serif';
  ctx.fillText(`By ${author} at ${dateTime}`, canvas.width / 2, 104);

  return canvas.toDataURL('image/png');
};

const formatNowTime = () => {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, '0')}:${now
    .getMinutes()
    .toString()
    .padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
};

const getResponsiveScale = (baseWidth, isLargeDoc = false) => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  if (vw < 480) {
    return (vw - 16) / baseWidth;
  }
  if (vw < 768) {
    return (vw - 28) / baseWidth;
  }
  if (vw < 1024) {
    return Math.max(0.82, Math.min(1.3, (vw - 56) / baseWidth));
  }
  return Math.min(isLargeDoc ? 1.8 : 2.2, (vw - 80) / baseWidth);
};

const FAQ = [
  ['Is this PDF editor free?', 'Yes. You can edit, fill and sign PDF files for free.'],
  ['Is my PDF uploaded to a server?', 'No. Your file is processed inside your browser.'],
  ['Can I edit PDFs on a phone?', 'Yes. It works in mobile, tablet and desktop browsers.'],
];

// Auto-save: kept only in this browser (IndexedDB)
const draftStore = (mode, action) =>
  new Promise((resolve, reject) => {
    const open = indexedDB.open('googiz-pdf-editor', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('draft');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('draft', mode);
      const request = action(tx.objectStore('draft'));
      tx.oncomplete = () => {
        open.result.close();
        resolve(request.result);
      };
      tx.onerror = () => reject(tx.error);
    };
  });

export default function PdfEditor() {
  useEffect(() => {
    document.title = 'Free Online PDF Editor – Edit, Fill & Sign PDF | Googiz';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = 'Edit PDF text, add images, fill forms and sign PDF files free in your browser. Your file is not uploaded.';
  }, []);
  useEffect(() => {
    const id = 'sejda-clone-google-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      const families = [
        'Roboto:ital,wght@0,400;0,700;1,400',
        'Open+Sans:ital,wght@0,400;0,700;1,400',
        'Lato:ital,wght@0,400;0,700;1,400',
        'Montserrat:ital,wght@0,400;0,700;1,400',
        'Poppins:ital,wght@0,400;0,700;1,400',
        'Noto+Sans+Bengali:wght@400;700',
        'Hind+Siliguri:wght@400;700',
        ...SIGNATURE_FONTS.map((f) => f.replace(/ /g, '+')),
      ].join('&family=');
      link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
      document.head.appendChild(link);
    }
  }, []);

  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains('dark')
  );
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDarkMode(document.documentElement.classList.contains('dark'))
    );
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const [pdfBytes, setPdfBytes] = useState(null);
  const [fileName, setFileName] = useState('document.pdf');
  const [pages, setPages] = useState([]);
  const pagesRef = useRef([]);
  pagesRef.current = pages;

  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const handleViewportResize = () => {
      const currentWidth = window.innerWidth;
      if (Math.abs(currentWidth - lastWidth) < 20) return;
      lastWidth = currentWidth;
      setPages((prev) => {
        if (!prev.length) return prev;
        const isLargeDoc = prev.length > 15;
        return prev.map((p) => ({
          ...p,
          scale: getResponsiveScale(p.width, isLargeDoc),
        }));
      });
    };
    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', handleViewportResize);
    return () => {
      window.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('orientationchange', handleViewportResize);
    };
  }, []);

  const [sharedAccessType, setSharedAccessType] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('share');
  });

  // Tools & Modes
  const [activeTool, setActiveTool] = useState('text');
  const [deleteExistingImgMode, setDeleteExistingImgMode] = useState(false);
  const [formType, setFormType] = useState('text');
  const [formEditMode, setFormEditMode] = useState(true);
  const [showTabOrder, setShowTabOrder] = useState(false);
  const [fieldPropsEl, setFieldPropsEl] = useState(null);

  const [annotateType, setAnnotateType] = useState('highlight');
  const [hideAllAnnotations, setHideAllAnnotations] = useState(false);

  const [shapeType, setShapeType] = useState('rect');
  const [activeColor, setActiveColor] = useState('#000000');
  const [showSymbolsInTextBar, setShowSymbolsInTextBar] = useState(false);
  const [symbolGroup, setSymbolGroup] = useState('Common');

  // Elements, Action Log & History
  const [elements, setElements] = useState([]);
  const elementsRef = useRef([]);
  elementsRef.current = elements;

  const [actionLogs, setActionLogs] = useState([]);
  const [showUndoList, setShowUndoList] = useState(false);
  const [deletedExistingImgIds, setDeletedExistingImgIds] = useState([]);
  const [history, setHistory] = useState([[]]);
  const historyRef = useRef([[]]);
  historyRef.current = history;

  const [historyStep, setHistoryStep] = useState(0);
  const historyStepRef = useRef(0);
  historyStepRef.current = historyStep;

  const [selectedId, setSelectedId] = useState(null);
  const [editingTextId, setEditingTextId] = useState(null);
  const editableRefs = useRef({});
  const savedCaretRangeRef = useRef({});
  const savedSelectionRangeObjRef = useRef({});

  // Link Properties Modal State
  const [linkModalEl, setLinkModalEl] = useState(null);
  const [linkKind, setLinkKind] = useState('url');
  const [linkValue, setLinkValue] = useState('https://example.com');

  // Stamp Modal State
  const [showStampModal, setShowStampModal] = useState(false);
  const [editingStampId, setEditingStampId] = useState(null);
  const [stampSubject, setStampSubject] = useState('Approved');
  const [stampAuthor, setStampAuthor] = useState('Alex Appleseed');
  const [stampDateTime, setStampDateTime] = useState('4:25 PM, Dec 8, 2026');
  const [stampColor, setStampColor] = useState('#16a34a');

  // Modals & Drawers
  const [showFindModal, setShowFindModal] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [includeLinks, setIncludeLinks] = useState(true);
  const [highlightedMatches, setHighlightedMatches] = useState([]);

  // Signature Modal + Camera
  const [showSignModal, setShowSignModal] = useState(false);
  const [signTab, setSignTab] = useState('type');
  const [typedSign, setTypedSign] = useState('Md. Fahim Uddin');
  const [selectedSignFont, setSelectedSignFont] = useState(SIGNATURE_FONTS[0]);
  const [signColor, setSignColor] = useState('#0f172a');
  const signCanvasRef = useRef(null);
  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [isSigning, setIsSigning] = useState(false);

  const [showAnnotationsDrawer, setShowAnnotationsDrawer] = useState(false);
  const [showPageGrid, setShowPageGrid] = useState(false);
  const [shareModalMode, setShareModalMode] = useState(null);
  const [shareToast, setShareToast] = useState('');
  const [insertMenuIdx, setInsertMenuIdx] = useState(null);
  const [mergeAfterIdx, setMergeAfterIdx] = useState(null);

  const [drawingEl, setDrawingEl] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [openMenu, setOpenMenu] = useState(null);

  const scrollContainerRef = useRef(null);
  const pageRefs = useRef({});
  const fileInputRef = useRef(null);
  const mergePdfInputRef = useRef(null);
  const imgInputRef = useRef(null);
  const signImgInputRef = useRef(null);
  const [pendingImgPos, setPendingImgPos] = useState(null);
  const [replaceExImgTarget, setReplaceExImgTarget] = useState(null);

  const getCurrentScrolledPageId = useCallback(() => {
    const currentPages = pagesRef.current;
    if (!currentPages.length) return null;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const focusY = vh * 0.35;

    let bestPageId = currentPages[0].id;
    let bestDist = Infinity;

    for (const p of currentPages) {
      const node = pageRefs.current[p.id];
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      if (rect.top <= focusY && rect.bottom >= focusY) {
        return p.id;
      }
      const dist = Math.abs(rect.top - focusY);
      if (dist < bestDist) {
        bestDist = dist;
        bestPageId = p.id;
      }
    }
    return bestPageId;
  }, []);

  const saveCaretSelection = useCallback((elId) => {
    const node = editableRefs.current[elId];
    const sel = window.getSelection();
    if (!node || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (node.contains(range.startContainer)) {
      savedSelectionRangeObjRef.current[elId] = range.cloneRange();
      const preRange = document.createRange();
      preRange.selectNodeContents(node);
      preRange.setEnd(range.startContainer, range.startOffset);
      savedCaretRangeRef.current[elId] = preRange.toString().length;
    }
  }, []);

  const insertSymbolAtCaret = useCallback((el, sym) => {
    const node = editableRefs.current[el.id];
    const currentText = node ? node.innerText : el.text || '';
    const storedRange = savedSelectionRangeObjRef.current[el.id];

    if (node && storedRange && node.contains(storedRange.startContainer)) {
      const range = storedRange.cloneRange();
      range.deleteContents();
      const symTextNode = document.createTextNode(sym);
      range.insertNode(symTextNode);
      range.setStartAfter(symTextNode);
      range.collapse(true);

      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      savedSelectionRangeObjRef.current[el.id] = range.cloneRange();

      const updatedText = node.innerText;
      const preRange = document.createRange();
      preRange.selectNodeContents(node);
      preRange.setEnd(range.startContainer, range.startOffset);
      savedCaretRangeRef.current[el.id] = preRange.toString().length;

      elementsRef.current = elementsRef.current.map((item) =>
        item.id === el.id
          ? { ...item, text: updatedText, isDeletedOriginal: false, isBold: Boolean(item.isBold) }
          : item
      );
      setElements(elementsRef.current);
    } else {
      const offset =
        typeof savedCaretRangeRef.current[el.id] === 'number'
          ? Math.min(savedCaretRangeRef.current[el.id], currentText.length)
          : currentText.length;
      const nextStr = `${currentText.slice(0, offset)}${sym}${currentText.slice(offset)}`;
      const nextOffset = offset + sym.length;
      savedCaretRangeRef.current[el.id] = nextOffset;

      elementsRef.current = elementsRef.current.map((item) =>
        item.id === el.id
          ? { ...item, text: nextStr, isDeletedOriginal: false, isBold: Boolean(item.isBold) }
          : item
      );
      setElements(elementsRef.current);

      if (node) {
        node.innerText = nextStr;
        node.focus();
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        let remaining = nextOffset;
        let targetTextNode = null;
        let targetOffset = 0;
        let currentNode = walker.nextNode();
        while (currentNode) {
          const len = currentNode.textContent?.length || 0;
          if (remaining <= len) {
            targetTextNode = currentNode;
            targetOffset = remaining;
            break;
          }
          remaining -= len;
          currentNode = walker.nextNode();
        }
        if (targetTextNode) {
          const range = document.createRange();
          range.setStart(targetTextNode, targetOffset);
          range.collapse(true);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          savedSelectionRangeObjRef.current[el.id] = range.cloneRange();
        }
      }
    }

    const sliced = historyRef.current.slice(0, historyStepRef.current + 1);
    const updatedHistory = [...sliced, elementsRef.current];
    historyRef.current = updatedHistory;
    historyStepRef.current = updatedHistory.length - 1;
    setHistory(updatedHistory);
    setHistoryStep(updatedHistory.length - 1);
  }, []);

  const addActionLog = useCallback(
    (label, pageNum = 1, targetElementId = null, targetExistingImgId = null, targetPageId = null) => {
      setActionLogs((prev) => [
        {
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label,
          time: formatNowTime(),
          page: `Page ${pageNum}`,
          targetElementId,
          targetExistingImgId,
          targetPageId,
        },
        ...prev,
      ]);
    },
    []
  );

  const commitElements = useCallback(
    (updater, logInfo = null, recordHistory = true) => {
      const current = elementsRef.current;
      const rawNext = typeof updater === 'function' ? updater(current) : updater;
      const next = rawNext.map((item) =>
        item.type === 'text' ? { ...item, isBold: Boolean(item.isBold) } : item
      );
      elementsRef.current = next;
      setElements(next);

      const snapshot = historyRef.current[historyStepRef.current] || [];
      const unchanged =
        snapshot.length === next.length &&
        next.every((item, i) => {
          const old = snapshot[i];
          const keys = Object.keys({ ...item, ...old });
          return keys.every((k) => item[k] === old[k]);
        });

      if (recordHistory && !unchanged) {
        const sliced = historyRef.current.slice(0, historyStepRef.current + 1);
        const updatedHistory = [...sliced, next];
        historyRef.current = updatedHistory;
        historyStepRef.current = updatedHistory.length - 1;
        setHistory(updatedHistory);
        setHistoryStep(updatedHistory.length - 1);
      }

      if (logInfo) {
        addActionLog(logInfo.label, logInfo.pageNum || 1, logInfo.elementId || null);
      }
    },
    [addActionLog]
  );

  const syncEditableNodeText = useCallback((id, nextText) => {
    const node = editableRefs.current[id];
    if (node && document.activeElement !== node && node.innerText !== nextText) {
      node.innerText = nextText;
    }
  }, []);

  const updateElement = useCallback(
    (id, patch, recordHistory = true, syncDom = false) => {
      const hasExplicitBold = Object.prototype.hasOwnProperty.call(patch, 'isBold');
      commitElements(
        (prev) =>
          prev.map((el) => {
            if (el.id !== id) return el;
            const nextBold =
              el.type === 'text'
                ? hasExplicitBold
                  ? Boolean(patch.isBold)
                  : Boolean(el.isBold)
                : el.isBold;
            return {
              ...el,
              ...patch,
              ...(el.type === 'text' ? { isBold: nextBold } : {}),
            };
          }),
        null,
        recordHistory
      );
      if (syncDom && typeof patch.text === 'string') {
        syncEditableNodeText(id, patch.text);
      }
    },
    [commitElements, syncEditableNodeText]
  );

  // Updated deleteElement: permanently masks & clears existing PDF text instead of restoring it
  const deleteElement = useCallback(
    (id) => {
      const target = elementsRef.current.find((item) => item.id === id);
      if (target) {
        const pIdx = pages.findIndex((p) => p.id === target.pageId);
        const pageNum = pIdx >= 0 ? pIdx + 1 : 1;

        if (target.type === 'text' && target.isReplacement) {
          addActionLog('Cleared original text', pageNum, id);
          commitElements(
            (prev) =>
              prev.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      text: '',
                      isDeletedOriginal: true,
                      maskColor: item.maskColor || item.bgColor || '#ffffff',
                    }
                  : item
              ),
            null,
            true
          );
          if (editableRefs.current[id]) {
            editableRefs.current[id].innerText = '';
          }
          if (linkModalEl?.id === id) setLinkModalEl(null);
          if (fieldPropsEl?.id === id) setFieldPropsEl(null);
          setSelectedId((curr) => (curr === id ? null : curr));
          setEditingTextId((curr) => (curr === id ? null : curr));
          return;
        }

        addActionLog(`Removed ${target.type}`, pageNum);
      }

      commitElements((prev) => prev.filter((item) => item.id !== id), null, true);
      if (linkModalEl?.id === id) setLinkModalEl(null);
      if (fieldPropsEl?.id === id) setFieldPropsEl(null);
      setSelectedId((curr) => (curr === id ? null : curr));
      setEditingTextId((curr) => (curr === id ? null : curr));
    },
    [pages, addActionLog, commitElements, linkModalEl, fieldPropsEl]
  );

  const handleUndo = useCallback(() => {
    const step = historyStepRef.current;
    if (step > 0) {
      const prevStep = step - 1;
      const restored = historyRef.current[prevStep] || [];
      historyStepRef.current = prevStep;
      elementsRef.current = restored;
      setHistoryStep(prevStep);
      setElements(restored);
      setSelectedId(null);
      setEditingTextId(null);
      setTimeout(() => {
        restored.forEach((el) => {
          if (el.type === 'text') syncEditableNodeText(el.id, el.text || '');
        });
      }, 0);
    }
  }, [syncEditableNodeText]);

  const handleRedo = useCallback(() => {
    const step = historyStepRef.current;
    if (step < historyRef.current.length - 1) {
      const nextStep = step + 1;
      const restored = historyRef.current[nextStep] || [];
      historyStepRef.current = nextStep;
      elementsRef.current = restored;
      setHistoryStep(nextStep);
      setElements(restored);
      setSelectedId(null);
      setEditingTextId(null);
      setTimeout(() => {
        restored.forEach((el) => {
          if (el.type === 'text') syncEditableNodeText(el.id, el.text || '');
        });
      }, 0);
    }
  }, [syncEditableNodeText]);

  const deleteSpecificLog = (logItem) => {
    if (logItem.targetElementId) {
      commitElements(
        (prev) => prev.filter((el) => el.id !== logItem.targetElementId),
        null,
        true
      );
    }
    if (logItem.targetExistingImgId) {
      setDeletedExistingImgIds((prev) => prev.filter((id) => id !== logItem.targetExistingImgId));
    }
    setActionLogs((prev) => prev.filter((l) => l.id !== logItem.id));
  };

  const deleteAllHistoryLogs = () => {
    setActionLogs([]);
    elementsRef.current = [];
    setElements([]);
    setDeletedExistingImgIds([]);
    historyRef.current = [[]];
    historyStepRef.current = 0;
    setHistory([[]]);
    setHistoryStep(0);
    setSelectedId(null);
    setEditingTextId(null);
  };

  const scrollToTopSmooth = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (message) => {
    setShareToast(message);
    setTimeout(() => setShareToast(''), 5000);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      cameraStreamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      notify('Camera unavailable. Allow camera access in the browser, or use Upload instead.');
      setSignTab('type');
    }
  };

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!showSignModal || signTab !== 'camera') {
      stopCamera();
    } else {
      startCamera();
    }
  }, [showSignModal, signTab, stopCamera]);

  const captureFromCamera = async () => {
    if (!videoRef.current) return;
    const c = document.createElement('canvas');
    c.width = videoRef.current.videoWidth || 360;
    c.height = videoRef.current.videoHeight || 160;
    const ctx = c.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, c.width, c.height);
    const transparentPng = await removeWhiteBg(c.toDataURL('image/png'));
    stopCamera();
    const activePageId = pendingImgPos?.pageId || getCurrentScrolledPageId() || pagesRef.current[0]?.id;
    insertImageDataUrl(transparentPng, { ...pendingImgPos, pageId: activePageId }, 'Signature');
    setShowSignModal(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName;
      const isEditable = document.activeElement?.isContentEditable;
      if (isEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !editingTextId) {
        e.preventDefault();
        deleteElement(selectedId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, selectedId, editingTextId, deleteElement]);

  useEffect(() => {
    if (!drawingEl && !dragState) return;

    const onWindowMove = (clientX, clientY) => {
      if (drawingEl) {
        const page = pages.find((p) => p.id === drawingEl.pageId);
        const node = pageRefs.current[drawingEl.pageId];
        if (!page || !node) return;
        const rect = node.getBoundingClientRect();
        const x = (clientX - rect.left) / page.scale;
        const y = (clientY - rect.top) / page.scale;

        if (drawingEl.type === 'annotate' && drawingEl.annotateType === 'pen') {
          setDrawingEl((prev) => (prev ? { ...prev, points: [...prev.points, { x, y }] } : null));
        } else {
          setDrawingEl((prev) =>
            prev ? { ...prev, width: x - prev.x, height: y - prev.y } : null
          );
        }
      } else if (dragState) {
        if (dragState.mode === 'rotate') {
          const angleRad = Math.atan2(clientY - dragState.centerY, clientX - dragState.centerX);
          let angleDeg = Math.round((angleRad * 180) / Math.PI) + 90;
          const near = Math.round(angleDeg / 45) * 45;
          if (Math.abs(angleDeg - near) <= 4) angleDeg = near;
          updateElement(dragState.id, { rotation: (angleDeg + 360) % 360 }, false);
          return;
        }
        const dx = (clientX - dragState.startX) / dragState.scale;
        const dy = (clientY - dragState.startY) / dragState.scale;
        commitElements(
          (prev) =>
            prev.map((el) => {
              if (el.id !== dragState.id) return el;
              if (dragState.mode === 'move') {
                const nx = dragState.origX + dx;
                const ny = dragState.origY + dy;
                const points = el.points?.map((p) => ({ x: p.x + nx - el.x, y: p.y + ny - el.y }));
                return { ...el, x: nx, y: ny, ...(points ? { points } : {}) };
              }
              const dir = dragState.dir || 'se';
              if (el.shapeType === 'line' || el.shapeType === 'arrow') {
                const flat = (v) => (Math.abs(v) < 4 ? 0 : v);
                return dir === 'nw'
                  ? { ...el, x: dragState.origX + dx, y: dragState.origY + dy, width: dragState.origW - dx, height: flat(dragState.origH - dy) }
                  : { ...el, width: dragState.origW + dx, height: flat(dragState.origH + dy) };
              }
              const min = 2;
              let { origX: x, origY: y, origW: width, origH: height } = dragState;
              if (dir.includes('e')) width = Math.max(min, width + dx);
              if (dir.includes('s')) height = Math.max(min, height + dy);
              if (dir.includes('w')) {
                width = Math.max(min, width - dx);
                x += dragState.origW - width;
              }
              if (dir.includes('n')) {
                height = Math.max(min, height - dy);
                y += dragState.origH - height;
              }
              return { ...el, x, y, width, height };
            }),
          null,
          false
        );
      }
    };

    const onWindowMouseMove = (e) => onWindowMove(e.clientX, e.clientY);
    const onWindowTouchMove = (e) => {
      if (e.touches?.[0]) {
        onWindowMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onWindowEnd = () => {
      if (drawingEl) {
        const pIdx = pages.findIndex((p) => p.id === drawingEl.pageId);
        const pageNum = pIdx >= 0 ? pIdx + 1 : 1;

        if (drawingEl.type === 'annotate' && drawingEl.annotateType === 'pen') {
          if (drawingEl.points?.length > 1) {
            const xs = drawingEl.points.map((p) => p.x);
            const ys = drawingEl.points.map((p) => p.y);
            const penEl = {
              ...drawingEl,
              x: Math.min(...xs),
              y: Math.min(...ys),
              width: Math.max(16, Math.max(...xs) - Math.min(...xs)),
              height: Math.max(16, Math.max(...ys) - Math.min(...ys)),
            };
            commitElements((prev) => [...prev, penEl], {
              label: 'Freehand Draw',
              pageNum,
              elementId: penEl.id,
            });
            setSelectedId(penEl.id);
          }
        } else {
          const isDir =
            drawingEl.type === 'shape' &&
            (drawingEl.shapeType === 'line' || drawingEl.shapeType === 'arrow');
          const isCircle = drawingEl.type === 'shape' && drawingEl.shapeType === 'circle';
          const minSize = 3;
          const rawW = Math.max(minSize, Math.abs(drawingEl.width));
          const rawH =
            drawingEl.annotateType === 'underline' || drawingEl.annotateType === 'strike'
              ? 16
              : Math.max(minSize, Math.abs(drawingEl.height));
          const circleSize = Math.max(rawW, rawH);

          const normalized = {
            ...drawingEl,
            x: isDir
              ? drawingEl.x
              : drawingEl.width < 0
              ? drawingEl.x + drawingEl.width
              : drawingEl.x,
            y: isDir
              ? drawingEl.y
              : drawingEl.height < 0
              ? drawingEl.y + drawingEl.height
              : drawingEl.y,
            width: isDir ? drawingEl.width : isCircle ? circleSize : rawW,
            height: isDir ? drawingEl.height : isCircle ? circleSize : rawH,
          };

          const labelText =
            normalized.type === 'link'
              ? normalized.url
              : normalized.type === 'whiteout'
              ? 'Whiteout'
              : normalized.type === 'shape'
              ? `Shape (${normalized.shapeType})`
              : normalized.type === 'annotate'
              ? `Annotate (${normalized.annotateType})`
              : normalized.type;

          commitElements((prev) => [...prev, normalized], {
            label: labelText,
            pageNum,
            elementId: normalized.id,
          });
          setSelectedId(normalized.id);
          if (normalized.type === 'link') {
            setLinkModalEl(normalized);
            setLinkKind(normalized.linkKind || 'url');
            setLinkValue(normalized.url || 'https://example.com');
          }
        }
        setDrawingEl(null);
      }

      if (dragState) {
        commitElements((prev) => [...prev], null, true);
        setDragState(null);
      }
    };

    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowEnd);
    window.addEventListener('touchmove', onWindowTouchMove, { passive: true });
    window.addEventListener('touchend', onWindowEnd);
    return () => {
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowEnd);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowEnd);
    };
  }, [drawingEl, dragState, pages, commitElements, updateElement]);

  const parsePdfPages = async (uint8Bytes) => {
    const loadingTask = pdfjsLib.getDocument({
      data: uint8Bytes.slice(),
      cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/standard_fonts/`,
    });
    const pdf = await loadingTask.promise;
    const loadedPages = [];
    const isLargeDoc = pdf.numPages > 15;
    const dpr = window.devicePixelRatio || 1;
    const renderScale = pdf.numPages > 60 ? 1.8 : pdf.numPages > 15 ? Math.min(3, Math.max(2.2, 1.4 * dpr)) : Math.min(4, Math.max(2.5, 1.8 * dpr));
    const jpegQuality = isLargeDoc ? 0.9 : 0.97;

    for (let i = 1; i <= pdf.numPages; i++) {
      setLoadingProgress(`Rendering page ${i} of ${pdf.numPages}...`);
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: renderScale });
      const baseViewport = page.getViewport({ scale: 1 });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);

      const textContent = await page.getTextContent();
      const fontStyles = { ...(textContent.styles || {}) };
      for (const key of Object.keys(fontStyles)) {
        if (!page.commonObjs.has(key)) continue;
        const font = page.commonObjs.get(key);
        const flags = `${font?.bold || font?.black ? ' bold' : ''}${font?.italic ? ' italic' : ''}`;
        fontStyles[key] = {
          ...fontStyles[key],
          fontFamily: `${font?.name || ''}${flags} ${fontStyles[key].fontFamily || ''}`,
        };
      }
      const textItems = groupTextItemsIntoLines(
        textContent.items,
        baseViewport.height,
        i,
        ctx,
        renderScale,
        fontStyles
      );
      textItems.forEach((t) => {
        if (/[\p{L}\p{N}]/u.test(t.text)) return;
        const m = document.createElement('canvas').getContext('2d');
        m.font = `${t.fontSize * 10}px "${t.fontFamily}", "Segoe UI Symbol", sans-serif`;
        const g = m.measureText(t.text.trim());
        if (t.text.trim().length <= 2) {
          // match the symbol's printed width so it does not shrink
          const px = ctx.getImageData(Math.max(0, t.x * renderScale), Math.max(0, t.y * renderScale), Math.ceil(t.width * renderScale), Math.ceil(t.height * renderScale));
          const bg = parseInt(t.sampledBg.slice(1, 3), 16);
          let lo = px.width, hi = -1;
          for (let i = 0; i < px.data.length; i += 4) {
            if (Math.abs(px.data[i] - bg) > 60) {
              const x = (i / 4) % px.width;
              lo = Math.min(lo, x);
              hi = Math.max(hi, x);
            }
          }
          const ink = (g.actualBoundingBoxLeft + g.actualBoundingBoxRight) / 10;
          if (hi > lo && ink > 0) t.editSize = t.fontSize * Math.max(0.9, Math.min(1.8, (hi - lo + 1) / renderScale / ink));
        }
      });
      textItems.forEach((t) => {
        t.mask = fitMaskToBackground(ctx, getStrictMaskRect(t), t.sampledBg, renderScale);
        if (/^[-_.\u2013\u2014=\s]+$/.test(t.text)) {
          const low = /^[_.\s]+$/.test(t.text);
          t.mask = { x: t.x, width: t.width, y: t.baselineY - t.fontSize * (low ? 0.15 : 0.4), height: t.fontSize * (low ? 0.35 : 0.22) };
        }
      });
      const ops = await page.getOperatorList();
      const hiddenText = ops.fnArray.some((fn, n) => fn === pdfjsLib.OPS.setTextRenderingMode && ops.argsArray[n][0] === 3);
      textItems.forEach((t) => {
        t.hidden = hiddenText;
        try {
          analyseTextArea(ctx, t, renderScale);
        } catch (err) {
          console.warn('Could not analyse a text line', err);
        }
      });
      const existingImages = await extractExistingImages(page, baseViewport.height, i);

      canvas.width = 0;
      canvas.height = 0;

      loadedPages.push({
        id: `page_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        sourceBytes: uint8Bytes,
        originalIndex: i - 1,
        isBlank: false,
        width: baseViewport.width,
        height: baseViewport.height,
        rotation: 0,
        scale: getResponsiveScale(baseViewport.width, isLargeDoc),
        dataUrl,
        textItems,
        hiddenText,
        existingImages,
      });

      if (i % 2 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    return loadedPages;
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      alert('অনুগ্রহ করে একটি বৈধ PDF ফাইল নির্বাচন করুন।');
      return;
    }

    setIsLoading(true);
    setLoadingProgress('Reading PDF file...');
    setFileName(file.name);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      setPdfBytes(uint8);

      const loadedPages = await parsePdfPages(uint8);
      setPages(loadedPages);
      elementsRef.current = [];
      setElements([]);
      setActionLogs([]);
      setDeletedExistingImgIds([]);
      historyRef.current = [[]];
      historyStepRef.current = 0;
      setHistory([[]]);
      setHistoryStep(0);
    } catch (err) {
      console.error(err);
      alert('বড় বা জটিল PDF লোড করতে সমস্যা হয়েছে।');
    } finally {
      setIsLoading(false);
      setLoadingProgress('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleMergeExternalPdf = async (e) => {
    const file = e.target.files?.[0];
    if (!file || mergeAfterIdx === null) return;
    setIsLoading(true);
    setLoadingProgress('Merging PDF pages...');
    try {
      const buffer = await file.arrayBuffer();
      const newPages = await parsePdfPages(new Uint8Array(buffer));
      setPages((prev) => {
        const updated = [...prev];
        updated.splice(mergeAfterIdx + 1, 0, ...newPages);
        return updated;
      });
      addActionLog(`Merged PDF (${newPages.length} pages)`, mergeAfterIdx + 2);
    } finally {
      setIsLoading(false);
      setLoadingProgress('');
      setMergeAfterIdx(null);
      e.target.value = '';
    }
  };

  const getPageNumberById = (pageId) => {
    const idx = pagesRef.current.findIndex((p) => p.id === pageId);
    return idx >= 0 ? idx + 1 : 1;
  };

  const jumpToPage = useCallback(
    (targetPageNum) => {
      const pIdx = Math.max(0, Math.min(pages.length - 1, Number(targetPageNum) - 1));
      const targetPage = pages[pIdx];
      if (targetPage && pageRefs.current[targetPage.id]) {
        pageRefs.current[targetPage.id].scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [pages]
  );

  const handleFindMatches = () => {
    if (!findText) return setHighlightedMatches([]);
    const matches = [];
    pages.forEach((p) => {
      p.textItems.forEach((item) => {
        const hay = matchCase ? item.text : item.text.toLowerCase();
        const needle = matchCase ? findText : findText.toLowerCase();
        if (hay.includes(needle)) matches.push({ pageId: p.id, item });
      });
    });
    setHighlightedMatches(matches);
  };

  const handleReplaceSingle = () => {
    if (!findText) return;
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      for (const item of p.textItems) {
        const hay = matchCase ? item.text : item.text.toLowerCase();
        const needle = matchCase ? findText : findText.toLowerCase();
        if (hay.includes(needle) && !elementsRef.current.some((el) => el.sourceId === item.id)) {
          const regex = new RegExp(
            findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            matchCase ? '' : 'i'
          );
          const updatedStr = item.text.replace(regex, () => replaceText);
          const newId = `el_${Date.now()}`;
          commitElements(
            (prev) => [
              ...prev,
              {
                id: newId,
                sourceId: item.id,
                pageId: p.id,
                type: 'text',
                isReplacement: true,
                isDeletedOriginal: false,
                origX: item.x,
                origY: item.y,
                origWidth: item.origWidth || item.width,
                origHeight: item.origHeight || item.height,
                x: item.x,
                y: item.y,
                width: item.width,
                height: item.height,
                text: updatedStr,
                fontFamily: item.fontFamily,
                isBold: Boolean(item.isBold),
                isItalic: Boolean(item.isItalic),
                textAlign: 'left',
                color: item.color || '#000000',
                maskColor: item.sampledBg || '#ffffff',
      mask: item.mask,
      ...fitText(item),
      underline: Boolean(item.underline),
      patch: item.patch,
      fontSize: item.editSize || item.fontSize,
      ...(!VECTOR_FONTS[item.fontFamily] && /[\p{L}\p{N}]/u.test(item.text) ? { pdfFont: item.pdfFont, spacing: 0 } : {}),
                bgColor: 'transparent',
                linkUrl: includeLinks && updatedStr.startsWith('http') ? updatedStr : '',
              },
            ],
            { label: updatedStr, pageNum: i + 1, elementId: newId }
          );
          return;
        }
      }
    }
  };

  const handleFindAndReplaceAll = () => {
    if (!findText) return;
    const newEdits = [];
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const testRegex = new RegExp(escaped, matchCase ? '' : 'i');
    const replaceRegex = new RegExp(escaped, matchCase ? 'g' : 'gi');

    pages.forEach((p, idx) => {
      p.textItems.forEach((item) => {
        if (testRegex.test(item.text)) {
          const updatedStr = item.text.replace(replaceRegex, () => replaceText);
          const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          newEdits.push({
            id,
            sourceId: item.id,
            pageId: p.id,
            type: 'text',
            isReplacement: true,
            isDeletedOriginal: false,
            origX: item.x,
            origY: item.y,
            origWidth: item.origWidth || item.width,
            origHeight: item.origHeight || item.height,
            x: item.x,
            y: item.y,
            width: item.width,
            height: item.height,
            text: updatedStr,
            fontFamily: item.fontFamily,
            isBold: Boolean(item.isBold),
            isItalic: Boolean(item.isItalic),
            textAlign: 'left',
            color: item.color || '#000000',
            maskColor: item.sampledBg || '#ffffff',
      mask: item.mask,
      ...fitText(item),
      underline: Boolean(item.underline),
      patch: item.patch,
      fontSize: item.editSize || item.fontSize,
      ...(!VECTOR_FONTS[item.fontFamily] && /[\p{L}\p{N}]/u.test(item.text) ? { pdfFont: item.pdfFont, spacing: 0 } : {}),
            bgColor: 'transparent',
            linkUrl: includeLinks && updatedStr.startsWith('http') ? updatedStr : '',
            _pageNum: idx + 1,
          });
        }
      });
    });

    if (newEdits.length > 0) {
      commitElements((prev) => {
        const filtered = prev.filter((el) => !newEdits.some((ne) => ne.sourceId === el.sourceId));
        return [...filtered, ...newEdits.map(({ _pageNum, ...rest }) => rest)];
      });
      newEdits.forEach((ne) => addActionLog(ne.text, ne._pageNum, ne.id));
    }
    setHighlightedMatches([]);
    setShowFindModal(false);
  };

  const handleDetectFormFields = () => {
    const detected = [];
    pages.forEach((p, idx) => {
      p.textItems.forEach((item) => {
        if (item.text.includes('___') || item.text.includes('....') || item.text.endsWith(':')) {
          const id = `form_auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          detected.push({
            id,
            pageId: p.id,
            type: 'form',
            formType: 'text',
            x: item.x + item.width + 6,
            y: item.y,
            width: 150,
            height: item.height + 4,
            value: '',
            borderColor: '#0284c7',
            bgColor: '#f0f9ff',
            textColor: '#0f172a',
            required: false,
            fieldName: `field_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            _pageNum: idx + 1,
          });
        }
      });
    });
    if (detected.length > 0) {
      commitElements((prev) => [...prev, ...detected.map(({ _pageNum, ...rest }) => rest)]);
      detected.forEach((d) => addActionLog(`Detected field (${d.formType})`, d._pageNum, d.id));
    } else {
      notify('এই ডকুমেন্টে নতুন কোনো ফাঁকা ফর্ম ফিল্ড পাওয়া যায়নি।');
    }
  };

  const handleSaveStamp = () => {
    const targetPage = getCurrentScrolledPageId() || pagesRef.current[0]?.id;
    if (!targetPage) return;
    const pngSrc = createStampPng({
      subject: stampSubject || 'Approved',
      author: stampAuthor || 'Alex Appleseed',
      dateTime: stampDateTime || '4:25 PM, Dec 8, 2026',
      color: stampColor,
    });

    if (editingStampId) {
      const existingStamp = elementsRef.current.find((el) => el.id === editingStampId);
      const stampPageId = existingStamp?.pageId || targetPage;
      commitElements(
        (prev) =>
          prev.map((el) =>
            el.id === editingStampId
              ? {
                  ...el,
                  pageId: stampPageId,
                  src: pngSrc,
                  label: stampSubject,
                  color: stampColor,
                  stampMeta: {
                    subject: stampSubject,
                    author: stampAuthor,
                    dateTime: stampDateTime,
                    color: stampColor,
                  },
                }
              : el
          ),
        {
          label: `Stamp: ${stampSubject}`,
          pageNum: getPageNumberById(stampPageId),
          elementId: editingStampId,
        }
      );
      setSelectedId(editingStampId);
    } else {
      const id = `el_${Date.now()}`;
      const newEl = {
        id,
        pageId: targetPage,
        type: 'stamp',
        x: 110,
        y: 120,
        width: 195,
        height: 56,
        rotation: 0,
        src: pngSrc,
        label: stampSubject,
        color: stampColor,
        stampMeta: {
          subject: stampSubject,
          author: stampAuthor,
          dateTime: stampDateTime,
          color: stampColor,
        },
      };
      commitElements((prev) => [...prev, newEl], {
        label: `Stamp: ${stampSubject}`,
        pageNum: getPageNumberById(targetPage),
        elementId: id,
      });
      setSelectedId(id);
    }
    setShowStampModal(false);
    setEditingStampId(null);
  };

  const openEditStamp = (el) => {
    const meta = el.stampMeta || {
      subject: el.label || 'Approved',
      author: 'Alex Appleseed',
      dateTime: '4:25 PM, Dec 8, 2026',
      color: el.color || '#16a34a',
    };
    setEditingStampId(el.id);
    setStampSubject(meta.subject);
    setStampAuthor(meta.author);
    setStampDateTime(meta.dateTime);
    setStampColor(meta.color);
    setShowStampModal(true);
  };

  const deletePage = (pageId) => {
    const pageNum = getPageNumberById(pageId);
    if (pages.length <= 1) return notify('কমপক্ষে একটি পেজ থাকতে হবে।');
    setPages((prev) => prev.filter((p) => p.id !== pageId));
    addActionLog(`Deleted page ${pageNum}`, pageNum);
  };

  const rotatePage = (pageId, delta) => {
    setPages((prev) =>
      prev.map((p) => (p.id === pageId ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p))
    );
  };

  const zoomPage = (pageId, delta) => {
    setPages((prev) =>
      prev.map((p) =>
        p.id === pageId ? { ...p, scale: Math.min(3, Math.max(0.4, +(p.scale + delta).toFixed(2))) } : p
      )
    );
  };

  const insertBlankPage = (afterIndex) => {
    const ref = pages[0] || { width: 595, height: 842, scale: getResponsiveScale(595) };
    const newPage = {
      id: `blank_${Date.now()}`,
      sourceBytes: null,
      originalIndex: null,
      isBlank: true,
      width: ref.width,
      height: ref.height,
      rotation: 0,
      scale: ref.scale,
      dataUrl: null,
      textItems: [],
      existingImages: [],
    };
    const updated = [...pages];
    updated.splice(afterIndex + 1, 0, newPage);
    setPages(updated);
    setInsertMenuIdx(null);
    addActionLog('Inserted blank page', afterIndex + 2);
  };

  const handleEditExistingText = (pageId, item) => {
    if (activeTool !== 'text') return;
    const complex = /[\u0900-\u0DFF]/.test(item.text) && !item.id.startsWith('ocr_');
    if (complex) notify('Bangla text from a PDF cannot be edited letter by letter. Type the full new line: the old line is replaced as soon as you start typing.');
    const existing = elementsRef.current.find((el) => el.sourceId === item.id);
    if (existing) {
      setSelectedId(existing.id);
      setEditingTextId(existing.id);
      setTimeout(() => {
        editableRefs.current[existing.id]?.focus();
      }, 0);
      return;
    }

    const id = `el_${Date.now()}`;
    const newEl = {
      id,
      sourceId: item.id,
      pageId,
      type: 'text',
      isReplacement: true,
      isDeletedOriginal: false,
      origX: item.x,
      origY: item.y,
      origWidth: item.origWidth || item.width,
      origHeight: item.origHeight || item.height,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      text: item.text,
      fontFamily: item.fontFamily,
      isBold: Boolean(item.isBold),
      isItalic: Boolean(item.isItalic),
      textAlign: 'left',
      rotation: 0,
      color: item.color || '#000000',
      maskColor: item.sampledBg || '#ffffff',
      mask: item.mask,
      ...fitText(item),
      underline: Boolean(item.underline),
      patch: item.patch,
      fontSize: item.editSize || item.fontSize,
      ...(!VECTOR_FONTS[item.fontFamily] && /[\p{L}\p{N}]/u.test(item.text) ? { pdfFont: item.pdfFont, spacing: 0 } : {}),
      bgColor: 'transparent',
      linkUrl: '',
    };
    const fit = fitText(newEl);
    newEl.dy = fit.dy;
    newEl.caretSpacing = item.hidden ? 0 : Math.max(-3, Math.min(3, fit.caret));
    newEl.spacing = item.hidden || item.id.startsWith('ocr_') ? 0 : fit.spacing;
    if (complex) {
      newEl.text = '';
      newEl.isDeletedOriginal = true;
      newEl.fontFamily = 'Noto Sans Bengali';
      newEl.pdfFont = undefined;
      newEl.spacing = 0;
      newEl.caretSpacing = 0;
      newEl.dy = 0;
    }
    newEl.orig = { ...newEl };
    commitElements((prev) => [...prev, newEl], {
      label: item.text,
      pageNum: getPageNumberById(pageId),
      elementId: id,
    });
    setSelectedId(id);
    setEditingTextId(id);
    setTimeout(() => {
      const node = editableRefs.current[id];
      if (node) {
        node.innerText = newEl.text;
        node.focus();
      }
    }, 0);
  };

  const lastTouchRef = useRef(0);
  const handlePageMouseDown = (e, page) => {
    if (e.target.dataset.overlay !== 'true') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / page.scale;
    const y = (e.clientY - rect.top) / page.scale;
    setOpenMenu(null);
    setShowUndoList(false);
    setInsertMenuIdx(null);
    setSelectedId(null);
    setEditingTextId(null);
    setShowSymbolsInTextBar(false);

    if (activeTool === 'text') {
      const id = `el_${Date.now()}`;
      const newEl = {
        id,
        pageId: page.id,
        type: 'text',
        isReplacement: false,
        isDeletedOriginal: false,
        x,
        y,
        width: 140,
        height: 16,
        text: 'Type your text',
        fontSize: 13,
        fontFamily: 'Times New Roman',
        isBold: false,
        isItalic: false,
        textAlign: 'left',
        rotation: 0,
        color: activeColor,
        bgColor: 'transparent',
        linkUrl: '',
      };
      commitElements((prev) => [...prev, newEl], {
        label: 'Type your text',
        pageNum: getPageNumberById(page.id),
        elementId: id,
      });
      setSelectedId(id);
      setEditingTextId(id);
      setTimeout(() => {
        const node = editableRefs.current[id];
        if (node) {
          node.innerText = 'Type your text';
          node.focus();
        }
      }, 0);
    } else if (activeTool === 'form') {
      if (formType === 'signbox') {
        const boxId = `el_${Date.now()}`;
        commitElements((prev) => [...prev, { id: boxId, pageId: page.id, type: 'signbox', x, y, width: 170, height: 55 }]);
        setSelectedId(boxId);
        return;
      }
      const id = `el_${Date.now()}`;
      const isBox = formType === 'text' || formType === 'multiline' || formType === 'dropdown';
      const newEl = {
        id,
        pageId: page.id,
        type: 'form',
        formType,
        x,
        y,
        width: isBox ? 165 : 22,
        height: formType === 'multiline' ? 56 : isBox ? 24 : 22,
        value: formType === 'dropdown' ? 'Option 1' : isBox ? '' : true,
        options: ['Option 1', 'Option 2', 'Option 3'],
        borderColor: '#0284c7',
        bgColor: '#f0f9ff',
        textColor: '#0f172a',
        required: false,
        fieldName: `field_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      };
      commitElements((prev) => [...prev, newEl], {
        label: `Form: ${formType}`,
        pageNum: getPageNumberById(page.id),
        elementId: id,
      });
      setSelectedId(id);
    } else if (activeTool === 'image') {
      setPendingImgPos({ pageId: page.id, x, y });
      imgInputRef.current?.click();
    } else if (activeTool === 'sign') {
      setPendingImgPos({ pageId: page.id, x, y });
      setShowSignModal(true);
    } else if (['whiteout', 'link', 'shape', 'annotate'].includes(activeTool)) {
      setDrawingEl({
        id: `el_${Date.now()}`,
        pageId: page.id,
        type: activeTool,
        x,
        y,
        width: 1,
        height: 1,
        color:
          activeTool === 'whiteout'
            ? '#ffffff'
            : activeTool === 'annotate' && annotateType === 'highlight'
            ? '#fde047'
            : activeColor,
        borderColor: activeTool === 'whiteout' ? '#94a3b8' : activeColor,
        borderWidth: activeTool === 'whiteout' ? 0 : 2,
        fillColor: activeTool === 'whiteout' ? '#ffffff' : 'transparent',
        strokeWidth: 2,
        shapeType,
        annotateType,
        linkKind: 'url',
        url: activeTool === 'link' ? 'https://example.com' : '',
        href: activeTool === 'link' ? 'https://example.com' : '',
        points: activeTool === 'annotate' && annotateType === 'pen' ? [{ x, y }] : [],
      });
    }
  };

  const [savedSigns, setSavedSigns] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('googiz-signatures')) || [];
    } catch {
      return [];
    }
  });
  const storeSigns = (list) => {
    setSavedSigns(list);
    try {
      localStorage.setItem('googiz-signatures', JSON.stringify(list));
    } catch {
      /* storage full or blocked */
    }
  };

  const [placing, setPlacing] = useState(null);
  const ghostRef = useRef(null);
  const [signPen, setSignPen] = useState(7);
  const [ocrFont, setOcrFont] = useState('Times New Roman');
  const signStrokes = useRef([]);
  const redrawSign = useCallback(() => {
    const canvas = signCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = signColor;
    ctx.fillStyle = signColor;
    ctx.lineWidth = signPen;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const pts of signStrokes.current) {
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, signPen / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    }
  }, [signPen, signColor]);
  useEffect(() => {
    if (showSignModal && signTab === 'draw') redrawSign();
  }, [signPen, signColor, signTab, showSignModal, redrawSign]);
  const insertRef = useRef(null);
  useEffect(() => {
    if (!placing) return undefined;
    const move = (e) => {
      if (ghostRef.current) ghostRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    };
    const done = () => {
      setPlacing(null);
      setTimeout(() => setActiveTool('text'), 400);
    };
    const down = (e) => {
      const page = pagesRef.current.find((p) => pageRefs.current[p.id]?.contains(e.target));
      if (!page) return;
      e.preventDefault();
      e.stopPropagation();
      const r = pageRefs.current[page.id].getBoundingClientRect();
      const img = ghostRef.current;
      const ratio = img?.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.33;
      insertRef.current(placing, { width: 120, height: 120 * ratio, pageId: page.id, x: (e.clientX - r.left) / page.scale, y: (e.clientY - r.top) / page.scale }, 'Signature');
      done();
    };
    const key = (e) => e.key === 'Escape' && done();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key);
    };
  }, [placing]);

  const insertImageDataUrl = (src, pos = pendingImgPos, logLabel = 'Image') => {
    if (logLabel === 'Signature' && pos?.x == null) {
      setPlacing(src);
      setActiveTool('');
      setPendingImgPos(null);
      return;
    }
    const targetPage = pos?.pageId || getCurrentScrolledPageId() || pagesRef.current[0]?.id;
    const id = `el_${Date.now()}`;
    const newEl = {
      id,
      pageId: targetPage,
      type: logLabel === 'Signature' ? 'signature' : 'image',
      x: pos?.x || 90,
      y: pos?.y || 120,
      width: pos?.width || (logLabel === 'Signature' ? 165 : 145),
      height: pos?.height || (logLabel === 'Signature' ? 55 : 90),
      rotation: 0,
      src,
    };
    commitElements((prev) => [...prev.filter((p) => p.id !== pos?.boxId), newEl], {
      label: logLabel,
      pageNum: getPageNumberById(targetPage),
      elementId: id,
    });
    setSelectedId(id);
    setPendingImgPos(null);
  };

  insertRef.current = insertImageDataUrl;

  const repeatElementOnAllPages = (el) => {
    const newCopies = [];
    pages.forEach((p, idx) => {
      if (p.id !== el.pageId) {
        const copyId = `el_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
        newCopies.push({ ...el, id: copyId, pageId: p.id });
        addActionLog(
          el.type === 'signature' ? 'Signature (All pages)' : 'Repeated item',
          idx + 1,
          copyId
        );
      }
    });
    if (newCopies.length > 0) {
      commitElements((prev) => [...prev, ...newCopies]);
    }
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (replaceExImgTarget) {
        setDeletedExistingImgIds((prev) => [...prev, replaceExImgTarget.id]);
        insertImageDataUrl(reader.result, replaceExImgTarget, 'Replaced Image');
        setReplaceExImgTarget(null);
      } else {
        const activePageId =
          pendingImgPos?.pageId || getCurrentScrolledPageId() || pagesRef.current[0]?.id;
        insertImageDataUrl(reader.result, { ...pendingImgPos, pageId: activePageId }, 'Image');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSignUploadFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const cleanSign = await removeWhiteBg(reader.result);
      const activePageId =
        pendingImgPos?.pageId || getCurrentScrolledPageId() || pagesRef.current[0]?.id;
      insertImageDataUrl(cleanSign, { ...pendingImgPos, pageId: activePageId }, 'Signature');
      setShowSignModal(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const signPoint = (e) => {
    const canvas = signCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  };

  const startSignDraw = (e) => {
    if (!signCanvasRef.current) return;
    signStrokes.current.push([signPoint(e)]);
    setIsSigning(true);
    redrawSign();
  };

  const moveSignDraw = (e) => {
    if (!isSigning || !signCanvasRef.current) return;
    const stroke = signStrokes.current[signStrokes.current.length - 1];
    if (!stroke) return;
    stroke.push(signPoint(e));
    redrawSign();
  };

  const insertSignature = async () => {
    let rawDataUrl = '';
    if (signTab === 'draw' && signCanvasRef.current) {
      rawDataUrl = signCanvasRef.current.toDataURL('image/png');
    } else {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 1320;
      tempCanvas.height = 375;
      const ctx = tempCanvas.getContext('2d');
      ctx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
      ctx.font = `138px "${selectedSignFont}", cursive`;
      ctx.fillStyle = signColor;
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = signColor;
      ctx.lineWidth = signPen / 2;
      ctx.strokeText(typedSign || 'Signature', 54, 186);
      ctx.fillText(typedSign || 'Signature', 54, 186);
      rawDataUrl = tempCanvas.toDataURL('image/png');
    }
    const cleanPng = await removeWhiteBg(rawDataUrl);
    const activePageId =
      pendingImgPos?.pageId || getCurrentScrolledPageId() || pagesRef.current[0]?.id;
    storeSigns([cleanPng, ...savedSigns.filter((v) => v !== cleanPng)].slice(0, 3));
    insertImageDataUrl(cleanPng, { ...pendingImgPos, pageId: activePageId }, 'Signature');
    setShowSignModal(false);
  };

  const duplicateElement = (el) => {
    const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const copy = {
      ...el,
      id,
      sourceId: null,
      orig: undefined,
      isReplacement: false,
      isDeletedOriginal: false,
      bgColor: 'transparent',
      isBold: el.type === 'text' ? Boolean(el.isBold) : el.isBold,
      isItalic: el.type === 'text' ? Boolean(el.isItalic) : el.isItalic,
      textAlign: el.type === 'text' ? el.textAlign || 'left' : el.textAlign,
      fieldName: el.fieldName ? `${el.fieldName}_copy_${Math.floor(Math.random() * 100)}` : undefined,
      x: el.x + 14,
      y: el.y + 14,
    };
    setEditingTextId(null);
    commitElements((prev) => [...prev, copy], {
      label: `Duplicate ${el.type}`,
      pageNum: getPageNumberById(el.pageId),
      elementId: id,
    });
    setSelectedId(id);
  };

  const handleLinkKindChange = (kind) => {
    setLinkKind(kind);
    if (kind === 'url') setLinkValue('https://example.com');
    else if (kind === 'email') setLinkValue('you@example.com');
    else if (kind === 'phone') setLinkValue('+1234567890');
    else if (kind === 'page') setLinkValue('2');
  };

  const saveLinkProperties = () => {
    if (!linkModalEl) return;
    const trimmed = linkValue.trim();
    if (!trimmed) {
      updateElement(linkModalEl.id, { linkUrl: '', url: '', href: '' });
      setLinkModalEl(null);
      return;
    }
    const formattedHref =
      linkKind === 'email'
        ? `mailto:${trimmed.replace(/^mailto:/i, '')}`
        : linkKind === 'phone'
        ? `tel:${trimmed.replace(/^tel:/i, '')}`
        : linkKind === 'page'
        ? `#page=${trimmed}`
        : /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;

    if (linkModalEl.type === 'text') {
      updateElement(linkModalEl.id, {
        linkKind,
        linkUrl: trimmed,
        url: trimmed,
        href: formattedHref,
      });
    } else {
      updateElement(linkModalEl.id, {
        linkKind,
        url: trimmed,
        href: formattedHref,
      });
    }
    addActionLog(trimmed, getPageNumberById(linkModalEl.pageId), linkModalEl.id);
    if (linkKind === 'page') {
      jumpToPage(trimmed);
    }
    setLinkModalEl(null);
  };

  const openLinkDestination = (el) => {
    const kind = el.linkKind || 'url';
    const target = (el.url || el.linkUrl || el.href || '').trim();
    if (!target) return;
    if (kind === 'page') {
      const pageMatch = target.match(/\d+/);
      if (pageMatch) jumpToPage(Number(pageMatch[0]));
      return;
    }
    const href =
      kind === 'email'
        ? `mailto:${target.replace(/^mailto:/i, '')}`
        : kind === 'phone'
        ? `tel:${target.replace(/^tel:/i, '')}`
        : /^https?:\/\//i.test(target)
        ? target
        : `https://${target}`;
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  const handleApplyChanges = async () => {
    if (!pdfBytes) return;
    setIsExporting(true);
    setLoadingProgress('Exporting final PDF...');

    try {
      try {
        await document.fonts.load('16px "Noto Sans Bengali"', 'অ');
      } catch {
        /* font not available; falls back */
      }
      const outDoc = await PDFDocument.create();
      const loadedSrcDocs = new Map();
      const form = outDoc.getForm();
      const fontCache = new Map();
      const pageLinks = [];
      const usedNames = new Set();

      // maps editor coordinates to the page's real space (handles /Rotate and crop boxes)
      let mapRect = (x, y, w, h) => ({ x, y, width: w, height: h });
      const attachUriLink = (pdfPage, x, y, w, h, href) => {
        ({ x, y, width: w, height: h } = mapRect(x, y, w, h));
        const internal = /^#page=(\d+)/.exec(href);
        if (internal) {
          pageLinks.push({ pdfPage, rect: [x, y, x + w, y + h], target: Number(internal[1]) - 1 });
          return;
        }
        const linkAnnot = outDoc.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [x, y, x + w, y + h],
          Border: [0, 0, 0],
          A: { Type: 'Action', S: 'URI', URI: PDFString.of(href) },
        });
        const linkRef = outDoc.context.register(linkAnnot);
        const existingAnnots = pdfPage.node.lookup(PDFName.of('Annots'));
        if (existingAnnots) existingAnnots.push(linkRef);
        else pdfPage.node.set(PDFName.of('Annots'), outDoc.context.obj([linkRef]));
      };

      for (const pageState of pages) {
        let pdfPage;
        if (pageState.isBlank) {
          pdfPage = outDoc.addPage([pageState.width, pageState.height]);
        } else {
          const bytesKey = pageState.sourceBytes || pdfBytes;
          let srcDoc = loadedSrcDocs.get(bytesKey);
          if (!srcDoc) {
            srcDoc = await PDFDocument.load(bytesKey, { ignoreEncryption: true });
            loadedSrcDocs.set(bytesKey, srcDoc);
          }
          const [copied] = await outDoc.copyPages(srcDoc, [pageState.originalIndex]);
          pdfPage = outDoc.addPage(copied);
        }

        const box = pdfPage.getCropBox();
        const turn = pdfPage.getRotation().angle % 360;
        const matrix = { 0: [1, 0, 0, 1, box.x, box.y], 90: [0, 1, -1, 0, box.x + box.width, box.y], 180: [-1, 0, 0, -1, box.x + box.width, box.y + box.height], 270: [0, -1, 1, 0, box.x, box.y + box.height] }[turn] || [1, 0, 0, 1, 0, 0];
        const viewHeight = turn % 180 ? box.width : box.height;
        mapRect = (x, y, w, h) => {
          const pts = [[x, y], [x + w, y + h]].map(([X, Y]) => [matrix[0] * X + matrix[2] * Y + matrix[4], matrix[1] * X + matrix[3] * Y + matrix[5]]);
          return { x: Math.min(pts[0][0], pts[1][0]), y: Math.min(pts[0][1], pts[1][1]), width: Math.abs(pts[1][0] - pts[0][0]), height: Math.abs(pts[1][1] - pts[0][1]) };
        };
        pdfPage.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix));
        if (pageState.rotation) {
          const currentRot = pdfPage.getRotation().angle;
          pdfPage.setRotation(degrees((currentRot + pageState.rotation) % 360));
        }

        const pageHeight = viewHeight;

        for (const exImg of pageState.existingImages || []) {
          if (deletedExistingImgIds.includes(exImg.id)) {
            pdfPage.drawRectangle({
              x: exImg.x - 1,
              y: pageHeight - exImg.y - exImg.height - 1,
              width: exImg.width + 2,
              height: exImg.height + 2,
              color: rgb(1, 1, 1),
            });
          }
        }

        const pageEls = elementsRef.current.filter((el) => el.pageId === pageState.id);

        let turned = false;
        for (const el of pageEls) {
          if (el.type !== 'text' || !el.isReplacement || isUntouched(el)) continue;
          if (hideAllAnnotations && el.type === 'annotate') continue;
          {

              const maskRect = getStrictMaskRect(el);
              const maskPdfY = pageHeight - maskRect.y - maskRect.height;
              const effectiveMaskHex =
                el.bgColor && el.bgColor !== 'transparent'
                  ? el.bgColor
                  : el.maskColor || '#ffffff';
              pdfPage.drawRectangle({
                x: maskRect.x,
                y: maskPdfY,
                width: maskRect.width,
                height: maskRect.height,
                color: hexToRgb(effectiveMaskHex),
                opacity: el.patch ? 0 : 1,
              });
              if (el.patch) {
                const patch = await outDoc.embedPng(el.patch);
                pdfPage.drawImage(patch, { x: maskRect.x, y: maskPdfY, width: maskRect.width, height: maskRect.height });
              }
                      }
        }
        for (const source of [...pageEls].sort((a, b) => Boolean(b.isReplacement) - Boolean(a.isReplacement))) {
          if (turned) pdfPage.pushOperators(popGraphicsState());
          turned = Boolean(source.rotation) && !['form', 'link'].includes(source.type);
          const el = turned ? { ...source, rotation: 0 } : source;
          if (turned) {
            const a = (-source.rotation * Math.PI) / 180;
            const c = Math.cos(a), n = Math.sin(a);
            const cx = el.x + el.width / 2, cy = pageHeight - el.y - el.height / 2;
            pdfPage.pushOperators(pushGraphicsState(), concatTransformationMatrix(c, n, -n, c, cx - c * cx + n * cy, cy - n * cx - c * cy));
          }
          if ((hideAllAnnotations && el.type === 'annotate') || isUntouched(el)) continue;
          const pdfY = pageHeight - el.y - el.height;

          if (el.type === 'whiteout') {
            pdfPage.drawRectangle({
              x: el.x,
              y: pdfY,
              width: el.width,
              height: el.height,
              color: hexToRgb(el.fillColor || '#ffffff'),
              borderColor:
                el.borderColor && el.borderColor !== 'transparent'
                  ? hexToRgb(el.borderColor)
                  : undefined,
              borderWidth:
                el.borderColor && el.borderColor !== 'transparent' ? el.borderWidth ?? 1 : 0,
            });
          } else if (el.type === 'text') {
            if ((el.text || '').trim().length > 0 && el.text.trim() !== 'Type your text') {
              let box = await drawVectorText(outDoc, pdfPage, el, pageHeight, fontCache);
              if (!box) {
                const rendered = renderCustomFontTextToPng(el);
                const pngBytes = await fetch(rendered.dataUrl).then((r) => r.arrayBuffer());
                const pngImg = await outDoc.embedPng(pngBytes);
                const y = pageHeight - el.y - rendered.height + 1;
                pdfPage.drawImage(
                  pngImg,
                  centeredRotation(el.x, y, rendered.width, rendered.height, el.rotation || 0)
                );
                box = { y, width: rendered.width, height: rendered.height };
              }

              if (el.href || el.linkUrl) {
                attachUriLink(
                  pdfPage,
                  el.x,
                  box.y,
                  box.width,
                  box.height,
                  el.href || el.linkUrl
                );
              }
            }
          } else if (el.type === 'stamp' && el.src) {
            const pngBytes = await fetch(el.src).then((r) => r.arrayBuffer());
            const pngImg = await outDoc.embedPng(pngBytes);
            drawContained(pdfPage, pngImg, el, pdfY);
          } else if (el.type === 'link' && (el.href || el.url)) {
            attachUriLink(pdfPage, el.x, pdfY, el.width, el.height, el.href || el.url);
          } else if ((el.type === 'image' || el.type === 'signature') && el.src) {
            const imgBytes = await fetch(el.src).then((r) => r.arrayBuffer());
            const img = el.src.includes('image/png')
              ? await outDoc.embedPng(imgBytes)
              : await outDoc.embedJpg(imgBytes);
            drawContained(pdfPage, img, el, pdfY);
          } else if (el.type === 'shape') {
            const borderC = hexToRgb(el.borderColor || el.color || '#2563eb');
            const fillC =
              el.fillColor && el.fillColor !== 'transparent' ? hexToRgb(el.fillColor) : undefined;
            const bw = el.strokeWidth || 2;
            const halfBw = bw / 2;
            if (el.shapeType === 'rect') {
              const safeW = Math.max(2, el.width - bw);
              const safeH = Math.max(2, el.height - bw);
              pdfPage.drawRectangle({
                x: el.x + halfBw,
                y: pdfY + halfBw,
                width: safeW,
                height: safeH,
                borderColor: borderC,
                borderWidth: bw,
                color: fillC,
              });
            } else if (el.shapeType === 'circle' || el.shapeType === 'ellipse') {
              const safeRx = Math.max(1, el.width / 2 - halfBw);
              const safeRy = Math.max(1, el.height / 2 - halfBw);
              pdfPage.drawEllipse({
                x: el.x + el.width / 2,
                y: pdfY + el.height / 2,
                xScale: safeRx,
                yScale: safeRy,
                borderColor: borderC,
                borderWidth: bw,
                color: fillC,
              });
            } else if (el.shapeType === 'line' || el.shapeType === 'arrow') {
              const startX = el.x;
              const startY = pageHeight - el.y;
              const endX = el.x + el.width;
              const endY = pageHeight - (el.y + el.height);
              pdfPage.drawLine({
                start: { x: startX, y: startY },
                end: { x: endX, y: endY },
                thickness: bw,
                color: borderC,
              });
              if (el.shapeType === 'arrow') {
                const angle = Math.atan2(endY - startY, endX - startX);
                const headLen = 10;
                pdfPage.drawLine({
                  start: { x: endX, y: endY },
                  end: {
                    x: endX - headLen * Math.cos(angle - Math.PI / 6),
                    y: endY - headLen * Math.sin(angle - Math.PI / 6),
                  },
                  thickness: bw,
                  color: borderC,
                });
                pdfPage.drawLine({
                  start: { x: endX, y: endY },
                  end: {
                    x: endX - headLen * Math.cos(angle + Math.PI / 6),
                    y: endY - headLen * Math.sin(angle + Math.PI / 6),
                  },
                  thickness: bw,
                  color: borderC,
                });
              }
            }
          } else if (el.type === 'annotate') {
            const c = hexToRgb(el.color || '#ef4444');
            const lw = el.strokeWidth || 2;
            if (el.annotateType === 'highlight') {
              pdfPage.drawRectangle({
                x: el.x,
                y: pdfY,
                width: el.width,
                height: el.height,
                color: hexToRgb(el.color || '#fde047'),
                opacity: 0.4,
              });
            } else if (el.annotateType === 'underline') {
              pdfPage.drawLine({
                start: { x: el.x, y: pdfY + 2 },
                end: { x: el.x + el.width, y: pdfY + 2 },
                thickness: lw,
                color: c,
              });
            } else if (el.annotateType === 'strike') {
              pdfPage.drawLine({
                start: { x: el.x, y: pdfY + el.height / 2 },
                end: { x: el.x + el.width, y: pdfY + el.height / 2 },
                thickness: lw,
                color: c,
              });
            } else if (el.annotateType === 'pen' && el.points?.length > 1) {
              for (let i = 1; i < el.points.length; i++) {
                pdfPage.drawLine({
                  start: { x: el.points[i - 1].x, y: pageHeight - el.points[i - 1].y },
                  end: { x: el.points[i].x, y: pageHeight - el.points[i].y },
                  thickness: lw,
                  color: c,
                });
              }
            }
          } else if (el.type === 'form') {
            const baseName = (el.fieldName || `field_${el.id}`).replace(/\./g, '_');
            let safeFieldName = baseName;
            for (let n = 2; usedNames.has(safeFieldName); n++) safeFieldName = `${baseName}_${n}`;
            usedNames.add(safeFieldName);
            const box = {
              ...mapRect(el.x, pdfY, el.width, el.height),
              borderColor: hexToRgb(el.borderColor || '#0284c7'),
              backgroundColor: hexToRgb(el.bgColor || '#f0f9ff'),
              textColor: hexToRgb(el.textColor || '#0f172a'),
            };
            if (el.formType === 'text' || el.formType === 'multiline') {
              const tf = form.createTextField(safeFieldName);
              if (el.formType === 'multiline') tf.enableMultiline();
              tf.setText(el.value || '');
              tf.addToPage(pdfPage, box);
              tf.setFontSize(11);
              if (el.required) tf.enableRequired();
            } else if (el.formType === 'checkbox') {
              const cb = form.createCheckBox(safeFieldName);
              if (el.value) cb.check();
              cb.addToPage(pdfPage, box);
              if (el.required) cb.enableRequired();
            } else if (el.formType === 'radio') {
              const rg = form.createRadioGroup(safeFieldName);
              rg.addOptionToPage('option1', pdfPage, box);
              if (el.required) rg.enableRequired();
              if (el.value) rg.select('option1');
            } else if (el.formType === 'dropdown') {
              const dd = form.createDropdown(safeFieldName);
              const options = el.options?.length ? el.options : ['Option 1'];
              dd.addOptions(options);
              dd.select(options.includes(el.value) ? el.value : options[0]);
              dd.addToPage(pdfPage, box);
              if (el.required) dd.enableRequired();
            }
          }
        }
        if (turned) pdfPage.pushOperators(popGraphicsState());
        pdfPage.pushOperators(popGraphicsState());
      }

      // internal page links need every page to exist first
      for (const { pdfPage, rect, target } of pageLinks) {
        const dest = outDoc.getPages()[target];
        if (!dest) continue;
        const ref = outDoc.context.register(
          outDoc.context.obj({
            Type: 'Annot',
            Subtype: 'Link',
            Rect: rect,
            Border: [0, 0, 0],
            Dest: [dest.ref, PDFName.of('Fit')],
          })
        );
        pdfPage.node.addAnnot(ref);
      }

      const finalBytes = await outDoc.save();
      const blob = new Blob([finalBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `edited_${fileName}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error(err);
      alert('PDF সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setIsExporting(false);
      setLoadingProgress('');
    }
  };

  const [draft, setDraft] = useState(null);
  useEffect(() => {
    if (!pdfBytes) draftStore('readonly', (st) => st.get('last')).then((d) => setDraft(d || null)).catch(() => {});
  }, [pdfBytes]);

  useEffect(() => {
    if (!pdfBytes || !pages.length || isLoading) return undefined;
    const timer = setTimeout(() => {
      draftStore('readwrite', (st) => st.put({ pdfBytes, fileName, pages, elements, deletedExistingImgIds }, 'last')).catch(console.warn);
    }, 1500);
    return () => clearTimeout(timer);
  }, [pdfBytes, fileName, pages, elements, deletedExistingImgIds, isLoading]);

  const restoreDraft = () => {
    setFileName(draft.fileName);
    setPages(draft.pages.map((p) => ({ ...p, scale: getResponsiveScale(p.width) })));
    elementsRef.current = draft.elements;
    setElements(draft.elements);
    setDeletedExistingImgIds(draft.deletedExistingImgIds);
    historyRef.current = [draft.elements];
    historyStepRef.current = 0;
    setHistory([draft.elements]);
    setHistoryStep(0);
    setPdfBytes(draft.pdfBytes);
  };

  // OCR for scanned pages (Bangla + English)
  const runOcr = async (page) => {
    setLoadingProgress('Reading text (OCR)...');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng+ben');
      const { data } = await worker.recognize(page.dataUrl, {}, { blocks: true });
      const lines = data.lines || (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((q) => q.lines));
      await worker.terminate();
      const img = new Image();
      img.src = page.dataUrl;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const k = img.width / page.width;
      const parts = lines.flatMap((line) => {
        if (!line.words?.length) return [line];
        const groups = [];
        line.words.forEach((word) => {
          const last = groups[groups.length - 1];
          if (last && word.bbox.x0 - last[last.length - 1].bbox.x1 < (line.bbox.y1 - line.bbox.y0) * 0.8) last.push(word);
          else groups.push([word]);
        });
        return groups.map((g) => ({
          text: g.map((q) => q.text).join(' '),
          confidence: g.reduce((n, q) => n + q.confidence, 0) / g.length,
          baseline: line.baseline,
          bbox: { x0: g[0].bbox.x0, x1: g[g.length - 1].bbox.x1, y0: Math.min(...g.map((q) => q.bbox.y0)), y1: Math.max(...g.map((q) => q.bbox.y1)) },
        }));
      });
      const textItems = parts
        .filter((l) => l.text.trim() && l.confidence > 65)
        .map((l, i) => {
          const x = l.bbox.x0 / k;
          const top = l.bbox.y0 / k;
          const width = (l.bbox.x1 - l.bbox.x0) / k;
          const boxH = (l.bbox.y1 - l.bbox.y0) / k;
          const baselineY = l.baseline.y0 / k;
          ctx.font = '100px "Times New Roman"';
          const fontSize = Number(Math.min(boxH * 1.05, (width * 100) / ctx.measureText(l.text.trim()).width).toFixed(1));
          const sampledBg = sampleStrictBackgroundColor(ctx, x, top, width, boxH, k);
          const item = {
            id: `ocr_${page.id}_${i}`,
            text: l.text.trim(),
            x,
            y: baselineY - fontSize * 0.88,
            baselineY,
            width,
            origWidth: width,
            height: fontSize * 1.16,
            origHeight: fontSize * 1.16,
            fontSize,
            fontFamily: /[\u0980-\u09FF]/.test(l.text) ? 'Noto Sans Bengali' : ocrFont,
            isBold: false,
            isItalic: false,
            color: sampleTextColorFromCanvas(ctx, x, top, width, boxH, k, sampledBg),
            sampledBg,
            mask: { x: x - 1, y: top - 1, width: width + 2, height: boxH + 2 },
          };
          analyseTextArea(ctx, item, k);
          return item;
        });
      setPages((prev) => prev.map((p) => (p.id === page.id ? { ...p, textItems } : p)));
      setActiveTool('text');
      if (!textItems.length) notify('এই পেজে কোনো লেখা পড়া যায়নি।');
    } catch (err) {
      console.error(err);
      notify(`OCR চালানো যায়নি: ${err?.message || err}`);
    } finally {
      setLoadingProgress('');
    }
  };

  const exportRef = useRef(null);
  exportRef.current = isExporting ? null : handleApplyChanges;
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        document.activeElement?.blur();
        setTimeout(() => exportRef.current?.(), 0);
      } else if (key === 'z' && e.shiftKey && !document.activeElement?.isContentEditable) {
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        handleRedo();
      }
    };
    const onLeave = (e) => {
      if (!elementsRef.current.length) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [handleRedo]);

  if (!pdfBytes) {
    return (
      <div
        className={`min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 transition-colors ${
          darkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        {sharedAccessType && (
          <div className="mb-4 px-4 py-2 rounded-full bg-sky-500/15 border border-sky-400 text-sky-600 text-xs font-semibold text-center">
            {sharedAccessType === 'fill-sign'
              ? 'Fill & Sign Mode Active — Upload PDF to fill fields & sign'
              : 'Public Share Mode Active — Upload PDF to view & collaborate'}
          </div>
        )}
        <button
          type="button"
          onClick={toggleDarkMode}
          title="Toggle Dark / Light Mode"
          className={`fixed bottom-5 left-4 z-50 p-3 rounded-full border shadow-lg ${
            darkMode
              ? 'bg-slate-800 border-slate-700 text-amber-400'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        <div className="max-w-xl w-full text-center">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">Online PDF Editor</h1>
          <p className={`mb-6 text-sm sm:text-base ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            Edit PDF files for free. Fill & sign PDF — 100% browser-based on googiz.com
          </p>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            title="Click or drag & drop a PDF file to upload"
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-12 shadow-sm transition cursor-pointer ${
              darkMode
                ? 'border-sky-500/60 bg-slate-800 hover:border-sky-400'
                : 'border-sky-400 bg-white hover:border-sky-600'
            }`}
          >
            <Upload className="w-10 h-10 sm:w-11 sm:h-11 text-sky-500 mx-auto mb-4" />
            <button
              type="button"
              title="Upload PDF file"
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-6 sm:px-8 py-3 rounded-lg shadow transition text-sm sm:text-base"
            >
              {isLoading ? loadingProgress || 'Loading PDF...' : 'Upload PDF file'}
            </button>
            <p className="text-xs text-slate-400 mt-4">
              Or drag and drop your PDF file here. Mobile, Tablet & Desktop ready.
            </p>
          </div>
          {draft && (
            <div className="mt-4 flex flex-wrap justify-center items-center gap-3 text-sm">
              <button type="button" onClick={restoreDraft} className="px-4 py-2 rounded-lg bg-sky-600 text-white font-semibold">
                Resume last edit: {draft.fileName}
              </button>
              <button type="button" onClick={() => draftStore('readwrite', (st) => st.delete('last')).then(() => setDraft(null))} className="text-red-500 underline">
                Delete saved copy
              </button>
            </div>
          )}
          <section className="mt-8 text-left text-sm space-y-3">
            <h2 className="font-semibold text-base">How to edit a PDF online</h2>
            <ol className="list-decimal pl-5 opacity-80">
              <li>Upload your PDF file.</li>
              <li>Click any text to change it, or add images and signatures.</li>
              <li>Press Apply changes to download the new PDF.</li>
            </ol>
            {FAQ.map(([q, a]) => (
              <div key={q}>
                <h2 className="font-semibold">{q}</h2>
                <p className="opacity-75">{a}</p>
              </div>
            ))}
            <script type="application/ld+json">
              {JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: FAQ.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
              })}
            </script>
          </section>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col overflow-x-clip transition-colors ${
        darkMode ? 'bg-slate-900 text-slate-100' : 'bg-[#e9edf2] text-slate-800'
      }`}
    >
      <input
        ref={imgInputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={handleImageFileChange}
      />
      <input
        ref={signImgInputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={handleSignUploadFile}
      />
      <input
        ref={mergePdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleMergeExternalPdf}
      />

      {/* Sticky Top Editor Toolbar */}
      <div
        className={`sticky top-0 sm:top-14 md:top-16 z-[130] py-2 px-1.5 sm:px-4 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 border-b shadow-sm ${
          darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-[#e9edf2]/95 border-slate-300/80'
        }`}
      >
        <div className="hidden xl:flex items-center gap-2 text-xs font-semibold truncate max-w-[165px]">
          <span className="truncate" title={fileName}>
            {fileName}
          </span>
          {loadingProgress && <span className="text-sky-500 animate-pulse">{loadingProgress}</span>}
        </div>

        <div
          className={`mx-auto flex items-center flex-wrap justify-center rounded-lg shadow-md px-1 sm:px-1.5 py-1 sm:py-1.5 gap-0.5 sm:divide-x border transition-colors max-w-full ${
            darkMode
              ? 'bg-slate-800 border-slate-700 sm:divide-slate-700 text-slate-200'
              : 'bg-white border-sky-300 sm:divide-slate-200 text-slate-700'
          }`}
        >
          {/* 1. Text + Find & Replace */}
          <div className="relative flex items-center pr-0.5 sm:pr-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('text');
                setDeleteExistingImgMode(false);
              }}
              title="Text Tool — Add or edit text on PDF"
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded text-xs sm:text-[13px] font-medium ${
                activeTool === 'text'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <Type className="w-4 h-4" />
              <span>Text</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'text' ? null : 'text')}
              title="Text & Find/Replace Menu"
              className={`px-1 sm:px-1.5 py-1.5 rounded text-xs sm:text-[13px] ${
                darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
              }`}
            >
              ▾
            </button>
            {openMenu === 'text' && (
              <div
                className={`absolute left-0 top-full mt-2 w-56 sm:w-60 border rounded-lg shadow-2xl py-1.5 z-[999] text-[13px] ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('text');
                    setOpenMenu(null);
                  }}
                  title="Add or edit text"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Type className="w-4 h-4 text-sky-500" /> Add / Edit Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFindModal(true);
                    setOpenMenu(null);
                  }}
                  title="Find and replace text"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Search className="w-4 h-4 text-emerald-500" /> Find & Replace
                </button>
              </div>
            )}
          </div>

          {/* 2. Links */}
          <div className="px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('link');
                setDeleteExistingImgMode(false);
              }}
              title="Link Tool — External URL, Email, Phone or Internal Page"
              className={`p-1.5 sm:p-2 rounded ${
                activeTool === 'link'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <Link2 className="w-4 h-4" />
            </button>
          </div>

          {/* 3. Add text and symbols */}
          <div className="relative px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('form');
                setOpenMenu(openMenu === 'form' ? null : 'form');
              }}
              title="Add text and symbols — Form fields, Detect fields, Edit mode, Tab order & Share"
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded text-xs sm:text-[13px] font-medium ${
                activeTool === 'form'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span className="hidden lg:inline">Add text and symbols</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'form' && (
              <div
                className={`absolute left-0 top-full mt-2 w-64 sm:w-72 border rounded-lg shadow-2xl py-2 z-[999] text-[13px] ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <div className="px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-500">
                  Add new form fields
                </div>
                {[
                  { id: 'text', label: 'Text' },
                  { id: 'multiline', label: 'Text multiline' },
                  { id: 'dropdown', label: 'Drop-down list' },
                  { id: 'radio', label: 'Radio button' },
                  { id: 'checkbox', label: 'Checkbox' },
                  { id: 'signbox', label: 'Signature box' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFormType(f.id);
                      setActiveTool('form');
                      setOpenMenu(null);
                    }}
                    title={`Add ${f.label}`}
                    className={`w-full text-left px-4 py-2 flex items-center justify-between ${
                      formType === f.id
                        ? 'bg-sky-500/15 text-sky-500 font-semibold'
                        : darkMode
                        ? 'hover:bg-slate-700'
                        : 'hover:bg-slate-100'
                    }`}
                  >
                    <span>{f.label}</span>
                    {formType === f.id && <span className="font-bold">✓</span>}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    handleDetectFormFields();
                    setOpenMenu(null);
                  }}
                  title="Detect form fields"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 text-sky-500 font-medium ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-4 h-4" /> Detect fields
                </button>

                <div className="border-t my-1.5 border-slate-200/20" />
                <div className="px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-500">
                  Change existing form fields
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormEditMode(!formEditMode);
                    setOpenMenu(null);
                  }}
                  title="Form Edit mode"
                  className={`w-full text-left px-4 py-2 flex items-center justify-between ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <span>Form Edit mode</span>
                  <span className="font-bold text-emerald-500">{formEditMode ? '✓' : ''}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTabOrder(!showTabOrder);
                    setOpenMenu(null);
                  }}
                  title="Change tab order"
                  className={`w-full text-left px-4 py-2 flex items-center justify-between ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <span>Change tab order</span>
                  <span className="font-bold text-emerald-500">{showTabOrder ? '✓' : ''}</span>
                </button>

                <div className="border-t my-1.5 border-slate-200/20" />
                <button
                  type="button"
                  onClick={() => {
                    setShareModalMode('public');
                    setOpenMenu(null);
                  }}
                  title="Share publicly with others"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Globe className="w-4 h-4 text-emerald-500" /> Share publicly with others
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareModalMode('fill-sign');
                    setOpenMenu(null);
                  }}
                  title="Publish for others to fill & sign"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <FileSignature className="w-4 h-4 text-sky-500" /> Publish for others to fill & sign
                </button>
              </div>
            )}
          </div>

          {/* 4. Images */}
          <div className="relative px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('image');
                setOpenMenu(openMenu === 'image' ? null : 'image');
              }}
              title="Images Tool — New image or Delete existing photo"
              className={`flex items-center gap-1 p-1.5 sm:p-2 rounded text-[13px] ${
                activeTool === 'image' || deleteExistingImgMode
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>▾</span>
            </button>
            {openMenu === 'image' && (
              <div
                className={`absolute left-0 top-full mt-2 w-56 sm:w-60 border rounded-lg shadow-2xl py-1.5 z-[999] text-[13px] ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setDeleteExistingImgMode(false);
                    setReplaceExImgTarget(null);
                    setPendingImgPos({ pageId: getCurrentScrolledPageId() });
                    imgInputRef.current?.click();
                    setOpenMenu(null);
                  }}
                  title="Upload new image"
                  className={`w-full text-left px-3.5 py-2 font-semibold text-sky-500 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" /> New image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteExistingImgMode(!deleteExistingImgMode);
                    setOpenMenu(null);
                  }}
                  title="Delete existing photo"
                  className={`w-full text-left px-3.5 py-2 font-medium flex items-center gap-2.5 ${
                    deleteExistingImgMode ? 'bg-red-500/15 text-red-500' : 'text-red-500'
                  } ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <Trash2 className="w-4 h-4" />{' '}
                  {deleteExistingImgMode ? '✓ Delete photo mode (Active)' : 'Delete existing photo'}
                </button>
              </div>
            )}
          </div>

          {/* 5. Sign */}
          <div className="relative px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('sign');
                setPendingImgPos((prev) => prev || { pageId: getCurrentScrolledPageId() });
                setShowSignModal(true);
              }}
              title="Sign — Draw, Type, Camera or Upload Signature"
              className={`flex items-center gap-1 p-1.5 sm:p-2 rounded text-[13px] ${
                activeTool === 'sign'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <PenTool className="w-4 h-4" />
              <span>▾</span>
            </button>
          </div>

          {/* 6. New Stamp */}
          <div className="relative px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingStampId(null);
                setStampSubject('Approved');
                setStampAuthor('Alex Appleseed');
                setStampDateTime('4:25 PM, Dec 8, 2026');
                setStampColor('#16a34a');
                setShowStampModal(true);
              }}
              title="New stamp"
              className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded text-xs sm:text-[13px] font-medium ${
                darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
              }`}
            >
              <Stamp className="w-4 h-4" />
              <span className="hidden md:inline">New stamp</span>
            </button>
          </div>

          {/* 7. Whiteout */}
          <div className="px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('whiteout');
                setDeleteExistingImgMode(false);
              }}
              title="Whiteout Tool"
              className={`p-1.5 sm:p-2 rounded ${
                activeTool === 'whiteout'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          {/* 8. Annotate */}
          <div className="relative px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('annotate');
                setOpenMenu(openMenu === 'annotate' ? null : 'annotate');
              }}
              title="Annotate — Highlight, Underline, Strike out, Text & Freehand Draw"
              className={`flex items-center gap-1 p-1.5 sm:p-2 rounded text-[13px] ${
                activeTool === 'annotate'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <Highlighter className="w-4 h-4" />
              <span>▾</span>
            </button>
            {openMenu === 'annotate' && (
              <div
                className={`absolute right-0 sm:left-0 sm:right-auto top-full mt-2 w-56 border rounded-lg shadow-2xl py-1.5 z-[999] text-[13px] ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowAnnotationsDrawer(!showAnnotationsDrawer);
                    setOpenMenu(null);
                  }}
                  title="Show annotations"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 font-medium text-sky-500 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Eye className="w-4 h-4" /> Show annotations
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHideAllAnnotations(!hideAllAnnotations);
                    setOpenMenu(null);
                  }}
                  title="Hide all annotations"
                  className={`w-full text-left px-3.5 py-2 flex items-center justify-between ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4" /> Hide all annotations
                  </span>
                  <span>{hideAllAnnotations ? '✓' : ''}</span>
                </button>
                <div className="border-t my-1 border-slate-200/20" />
                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('text');
                    setOpenMenu(null);
                  }}
                  title="Text"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Type className="w-4 h-4" /> Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('annotate');
                    setAnnotateType('strike');
                    setOpenMenu(null);
                  }}
                  title="Strike out"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Strikethrough className="w-4 h-4" /> Strike out
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('annotate');
                    setAnnotateType('highlight');
                    setOpenMenu(null);
                  }}
                  title="Highlight"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Highlighter className="w-4 h-4" /> Highlight
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('annotate');
                    setAnnotateType('underline');
                    setOpenMenu(null);
                  }}
                  title="Underline"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Underline className="w-4 h-4" /> Underline
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTool('annotate');
                    setAnnotateType('pen');
                    setOpenMenu(null);
                  }}
                  title="Freehand Draw"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <PenTool className="w-4 h-4" /> Freehand Draw
                </button>
              </div>
            )}
          </div>

          {/* 9. Shapes */}
          <div className="relative px-0.5 sm:px-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTool('shape');
                setOpenMenu(openMenu === 'shape' ? null : 'shape');
              }}
              title="Shapes — Rectangle, Ellipse, Circle, Line & Arrow"
              className={`flex items-center gap-1 p-1.5 sm:p-2 rounded text-[13px] ${
                activeTool === 'shape'
                  ? darkMode
                    ? 'bg-sky-900/70 text-sky-300'
                    : 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <Shapes className="w-4 h-4" />
              <span>▾</span>
            </button>
            {openMenu === 'shape' && (
              <div
                className={`absolute right-0 sm:left-0 sm:right-auto top-full mt-2 w-44 border rounded-lg shadow-2xl py-1.5 z-[999] text-[13px] ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShapeType('rect');
                    setActiveTool('shape');
                    setOpenMenu(null);
                  }}
                  title="Rectangle"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    shapeType === 'rect' ? 'text-sky-500 font-semibold' : ''
                  } ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <Square className="w-4 h-4" /> Rectangle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShapeType('ellipse');
                    setActiveTool('shape');
                    setOpenMenu(null);
                  }}
                  title="Ellipse"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    shapeType === 'ellipse' ? 'text-sky-500 font-semibold' : ''
                  } ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <Circle className="w-4 h-4" /> Ellipse
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShapeType('circle');
                    setActiveTool('shape');
                    setOpenMenu(null);
                  }}
                  title="Circle"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    shapeType === 'circle' ? 'text-sky-500 font-semibold' : ''
                  } ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <Circle className="w-4 h-4 stroke-[2.5]" /> Circle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShapeType('line');
                    setActiveTool('shape');
                    setOpenMenu(null);
                  }}
                  title="Line"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    shapeType === 'line' ? 'text-sky-500 font-semibold' : ''
                  } ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <Minus className="w-4 h-4" /> Line
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShapeType('arrow');
                    setActiveTool('shape');
                    setOpenMenu(null);
                  }}
                  title="Arrow"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2 ${
                    shapeType === 'arrow' ? 'text-sky-500 font-semibold' : ''
                  } ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <ArrowRight className="w-4 h-4" /> Arrow
                </button>
              </div>
            )}
          </div>

          {/* 10. Color Palette + Undo Changes History + Undo + Redo */}
          <div className="relative flex items-center pl-0.5 sm:pl-1.5 gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'palette' ? null : 'palette')}
              title="Color Palette"
              className="flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded border border-slate-300 hover:border-sky-400 cursor-pointer"
            >
              <Palette className="w-4 h-4" style={{ color: activeColor }} />
              <span
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-slate-400"
                style={{ backgroundColor: activeColor }}
              />
            </button>
            {openMenu === 'palette' && (
              <div
                className={`absolute right-0 top-full mt-2 p-3 border rounded-lg shadow-2xl z-[999] w-56 ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <div className="text-xs font-semibold mb-2">Select Color</div>
                <div className="grid grid-cols-6 gap-1.5 mb-2">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setActiveColor(c);
                        if (selectedId) updateElement(selectedId, { color: c, borderColor: c });
                        setOpenMenu(null);
                      }}
                      title={c}
                      style={{ backgroundColor: c }}
                      className="w-5 h-5 rounded border border-slate-300"
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/20">
                  <span>Custom color:</span>
                  <input
                    type="color"
                    value={activeColor}
                    onChange={(e) => setActiveColor(e.target.value)}
                    className="w-6 h-6 cursor-pointer border-0 bg-transparent"
                  />
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowUndoList(!showUndoList)}
              title="Undo Changes History"
              className={`p-1.5 sm:p-2 rounded ${
                showUndoList
                  ? 'bg-sky-100 text-sky-700'
                  : darkMode
                  ? 'hover:bg-slate-700'
                  : 'hover:bg-slate-100'
              }`}
            >
              <History className="w-4 h-4" />
            </button>

            <div className="relative flex items-center">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyStep === 0}
                title="Undo (Ctrl+Z)"
                className={`p-1.5 sm:p-2 rounded disabled:opacity-30 ${
                  darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                }`}
              >
                <Undo2 className="w-4 h-4" />
              </button>
              {showUndoList && (
                <div
                  className={`fixed sm:absolute right-2 sm:right-0 top-24 sm:top-full mt-2 w-[92vw] sm:w-80 max-h-80 overflow-y-auto border rounded-lg shadow-2xl p-2.5 z-[999] text-[13px] ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between px-2 py-2 border-b border-slate-200/30 font-semibold">
                    <span>Undo changes history</span>
                    <div className="flex items-center gap-2">
                      {actionLogs.length > 0 && (
                        <button
                          type="button"
                          onClick={deleteAllHistoryLogs}
                          title="Delete all changes"
                          className="px-2 py-0.5 text-xs bg-red-500 text-white hover:bg-red-600 rounded font-medium"
                        >
                          Delete all
                        </button>
                      )}
                      <button type="button" onClick={() => setShowUndoList(false)} title="Close">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {actionLogs.length === 0 ? (
                    <div className="py-4 text-center opacity-60">No changes recorded yet.</div>
                  ) : (
                    <div className="divide-y divide-slate-200/20 mt-1">
                      {actionLogs.map((log) => (
                        <div
                          key={log.id}
                          className={`flex items-center justify-between gap-2 px-2 py-2 rounded ${
                            darkMode ? 'hover:bg-slate-700/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <span className="truncate font-medium flex-1" title={log.label}>
                            {log.label}
                          </span>
                          <span className="text-xs opacity-70 whitespace-nowrap">{log.time}</span>
                          <span className="text-xs opacity-70 whitespace-nowrap">{log.page}</span>
                          <button
                            type="button"
                            onClick={() => deleteSpecificLog(log)}
                            title="Delete this change"
                            className="p-1 rounded text-red-500 hover:bg-red-500/15"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRedo}
              disabled={historyStep >= history.length - 1}
              title="Redo (Ctrl+Y)"
              className={`p-1.5 sm:p-2 rounded disabled:opacity-30 ${
                darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
              }`}
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Side Controls: Share & Page Overview */}
        <div className="flex items-center gap-1 sm:gap-1.5 ml-auto sm:ml-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'share' ? null : 'share')}
              title="Share — Share publicly or Publish for others to fill & sign"
              className={`border rounded-md shadow-sm p-1.5 sm:p-2 transition-colors ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-sky-300 text-slate-600 hover:bg-sky-50'
              }`}
            >
              <Share2 className="w-4 h-4" />
            </button>
            {openMenu === 'share' && (
              <div
                className={`absolute right-0 top-full mt-2 w-60 sm:w-64 border rounded-lg shadow-2xl py-1.5 z-[999] text-[13px] ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShareModalMode('public');
                    setOpenMenu(null);
                  }}
                  title="Share publicly with others"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <Globe className="w-4 h-4 text-emerald-500" /> Share publicly with others
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareModalMode('fill-sign');
                    setOpenMenu(null);
                  }}
                  title="Publish for others to fill & sign"
                  className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 ${
                    darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                  }`}
                >
                  <FileSignature className="w-4 h-4 text-sky-500" /> Publish for others to fill & sign
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPageGrid(true)}
            title="Page Overview Grid"
            className={`border rounded-md shadow-sm p-1.5 sm:p-2 transition-colors ${
              darkMode
                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                : 'bg-white border-sky-300 text-slate-600 hover:bg-sky-50'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {placing && (
        <img ref={ghostRef} src={placing} alt="" className="fixed left-0 top-0 z-[1000] pointer-events-none opacity-70" style={{ width: 120 * (pages[0]?.scale || 1), transform: 'translate(45vw, 45vh)' }} />
      )}
      {placing && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[999] bg-slate-900 text-white text-sm px-4 py-2 rounded-full whitespace-nowrap">Click on the page to place your signature</div>
      )}

      {shareToast && (
        <div className="fixed top-20 right-4 max-w-xs z-[1001] bg-slate-900 text-white text-xs font-medium px-4 py-2 rounded-lg shadow-lg">
          {shareToast}
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-auto py-4 sm:py-5 px-2 sm:px-4 pb-28 flex flex-col items-center gap-5 sm:gap-6"
        >
          {pages.map((page, idx) => (
            <div key={page.id} style={{ contentVisibility: 'auto', containIntrinsicSize: `auto ${Math.round(page.height * page.scale + 70)}px` }} className="flex flex-col items-center w-full max-w-full">
              <div className="flex items-center flex-wrap justify-center gap-1.5 sm:gap-2 mb-2 text-xs">
                <span
                  className={`font-semibold italic mr-1 ${
                    darkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Page {idx + 1}
                </span>
                <div
                  className={`flex items-center border rounded shadow-sm divide-x ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 divide-slate-700 text-slate-200'
                      : 'bg-white border-slate-200 divide-slate-200 text-slate-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => deletePage(page.id)}
                    title="Delete Page"
                    className="p-1.5 sm:p-2 hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomPage(page.id, 0.15)}
                    title="Zoom In"
                    className={`p-1.5 sm:p-2 ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomPage(page.id, -0.15)}
                    title="Zoom Out"
                    className={`p-1.5 sm:p-2 ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(page.id, -90)}
                    title="Rotate Page Left (90°)"
                    className={`p-1.5 sm:p-2 flex items-center gap-0.5 ${
                      darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(page.id, 90)}
                    title="Rotate Page Right (90°)"
                    className={`p-1.5 sm:p-2 flex items-center gap-0.5 ${
                      darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                    }`}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {page.dataUrl && (
                  <select value={ocrFont} onChange={(e) => setOcrFont(e.target.value)} title="Font used for text read by OCR" className="border border-slate-200 bg-white text-slate-600 px-1.5 py-1.5 rounded shadow-sm text-xs">
                    <option value="Times New Roman">OCR: Serif</option>
                    <option value="Arial">OCR: Sans-serif</option>
                  </select>
                )}
                {page.dataUrl && (
                  <button type="button" onClick={() => runOcr(page)} disabled={Boolean(loadingProgress)} title="Read text from a scanned page" className="border border-slate-200 bg-white text-slate-600 px-2.5 py-1.5 rounded shadow-sm disabled:opacity-50">
                    {loadingProgress.includes('OCR') ? 'Reading...' : 'OCR'}
                  </button>
                )}
                <button type="button" onClick={() => { setMergeAfterIdx(idx); mergePdfInputRef.current?.click(); }} title="Merge a PDF after this page" className="flex items-center gap-1 border border-slate-200 bg-white text-slate-600 px-2.5 py-1.5 rounded shadow-sm">
                  <FilePlus2 className="w-3.5 h-3.5 text-sky-500" /> Merge
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setInsertMenuIdx(insertMenuIdx === idx ? null : idx)}
                    title="Insert Blank Page or Merge PDF Here"
                    className={`flex items-center gap-1 border px-2 sm:px-2.5 py-1.5 rounded shadow-sm ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 hover:border-sky-400 text-slate-200'
                        : 'bg-white border-slate-200 hover:border-sky-400 text-slate-600'
                    }`}
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-sky-500" />
                    <span>Insert page here</span>
                  </button>
                  {insertMenuIdx === idx && (
                    <div
                      className={`absolute left-0 top-full mt-1 w-44 border rounded-lg shadow-lg py-1 z-40 text-xs ${
                        darkMode
                          ? 'bg-slate-800 border-slate-700 text-slate-200'
                          : 'bg-white text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => insertBlankPage(idx - 1)}
                        title="Insert Blank Page"
                        className={`w-full text-left px-3 py-2 flex items-center gap-2 ${
                          darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                        }`}
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-emerald-500" /> Blank Page
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMergeAfterIdx(idx - 1);
                          setInsertMenuIdx(null);
                          mergePdfInputRef.current?.click();
                        }}
                        title="Merge External PDF File"
                        className={`w-full text-left px-3 py-2 flex items-center gap-2 ${
                          darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                        }`}
                      >
                        <FilePlus2 className="w-3.5 h-3.5 text-sky-500" /> Merge PDF File
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {page.hiddenText && (
                <p className="mb-2 max-w-xl text-center text-xs rounded-md border border-amber-300 bg-amber-50 text-amber-900 px-3 py-1.5">
                  This page is a scanned picture. Its built-in text may be wrong, so check each line after clicking. For formulas, use Whiteout and add new text.
                </p>
              )}
              <div className="w-full max-w-full overflow-x-auto pb-2 flex justify-start sm:justify-center px-1">
                <div
                  ref={(el) => {
                    pageRefs.current[page.id] = el;
                  }}
                  data-overlay="true"
                  onMouseDown={(e) => {
                    // ignore the emulated mouse event that follows a touch
                    if (Date.now() - lastTouchRef.current > 800) handlePageMouseDown(e, page);
                  }}
                  onTouchEnd={() => {
                    lastTouchRef.current = Date.now();
                  }}
                  onTouchStart={(e) => {
                    lastTouchRef.current = Date.now();
                    if (e.touches?.[0]) {
                      handlePageMouseDown(
                        {
                          target: e.target,
                          currentTarget: e.currentTarget,
                          clientX: e.touches[0].clientX,
                          clientY: e.touches[0].clientY,
                        },
                        page
                      );
                    }
                  }}
                  style={{
                    width: page.width * page.scale,
                    height: page.height * page.scale,
                    transform: `rotate(${page.rotation}deg)`,
                    touchAction: ['whiteout', 'shape', 'annotate', 'link'].includes(activeTool) ? 'none' : 'auto',
                  }}
                  className="relative bg-white text-slate-900 shadow-lg border border-slate-300 cursor-text shrink-0 mx-auto"
                >
                  {page.dataUrl && (
                    <img
                      src={page.dataUrl}
                      alt={`Page ${idx + 1}`}
                      className="w-full h-full pointer-events-none select-none"
                    />
                  )}

                  {dragState && (
                    <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[150] bg-sky-600 text-white text-xs font-semibold px-4 py-1.5 rounded-full shadow-lg pointer-events-none whitespace-nowrap">
                      {dragState.mode === 'rotate'
                        ? 'Drag pointer around center to rotate'
                        : 'Drag & drop to position on page'}
                    </div>
                  )}

                  {/* Existing PDF Photos */}
                  {(page.existingImages || []).filter((im) => im.width * im.height < page.width * page.height * 0.6).map((exImg) => {
                    const isDel = deletedExistingImgIds.includes(exImg.id);
                    if (isDel) {
                      return (
                        <div
                          key={exImg.id}
                          style={{
                            left: exImg.x * page.scale,
                            top: exImg.y * page.scale,
                            width: exImg.width * page.scale,
                            height: exImg.height * page.scale,
                          }}
                          className="absolute bg-white"
                        />
                      );
                    }
                    return (
                      <div
                        key={exImg.id}
                        tabIndex={0}
                        title={
                          deleteExistingImgMode
                            ? 'Click to delete this photo'
                            : 'Photo — Hover or tap to delete or replace'
                        }
                        onMouseDown={(e) => {
                          if (deleteExistingImgMode) {
                            e.stopPropagation();
                            setDeletedExistingImgIds((prev) => [...prev, exImg.id]);
                            addActionLog('Deleted existing photo', idx + 1, null, exImg.id);
                          }
                        }}
                        style={{
                          left: exImg.x * page.scale,
                          top: exImg.y * page.scale,
                          width: exImg.width * page.scale,
                          height: exImg.height * page.scale,
                          zIndex: deleteExistingImgMode ? 45 : 15,
                          pointerEvents: ['whiteout', 'shape', 'annotate', 'link'].includes(activeTool) ? 'none' : 'auto',
                        }}
                        className={`group absolute focus:outline-none ${
                          deleteExistingImgMode
                            ? 'outline outline-2 outline-dashed outline-red-500 bg-red-500/15 cursor-pointer'
                            : 'hover:outline hover:outline-2 hover:outline-sky-500 focus:outline focus:outline-2 focus:outline-sky-500'
                        }`}
                      >
                        <div
                          onMouseDown={(e) => e.stopPropagation()}
                          className="hidden group-hover:flex group-focus-within:flex items-center gap-1.5 absolute -top-9 right-0 bg-slate-900 text-white text-xs px-2.5 py-1 rounded shadow-xl z-[80] whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReplaceExImgTarget({ ...exImg, pageId: page.id });
                              imgInputRef.current?.click();
                            }}
                            title="Replace photo"
                            className="hover:text-sky-300 pr-2 border-r border-slate-600 cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletedExistingImgIds((prev) => [...prev, exImg.id]);
                              addActionLog('Deleted existing photo', idx + 1, null, exImg.id);
                            }}
                            title="Delete photo"
                            className="flex items-center gap-1 text-red-400 hover:text-red-300 pl-1 font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete photo
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {highlightedMatches
                    .filter((m) => m.pageId === page.id)
                    .map((m, i) => (
                      <div
                        key={i}
                        style={{
                          left: m.item.x * page.scale,
                          top: m.item.y * page.scale,
                          width: m.item.width * page.scale,
                          height: m.item.height * page.scale,
                        }}
                        className="absolute bg-amber-300/50 border border-amber-500 pointer-events-none"
                      />
                    ))}

                  {activeTool === 'text' &&
                    page.textItems.map((item) => {
                      if (elements.some((el) => el.sourceId === item.id)) return null;
                      return (
                        <div
                          key={item.id}
                          title={`Click to edit: ${item.text}`}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleEditExistingText(page.id, item);
                          }}
                          style={{
                            left: item.x * page.scale,
                            top: item.y * page.scale,
                            width: item.width * page.scale,
                            height: item.height * page.scale,
                            zIndex: 30,
                          }}
                          className="absolute hover:bg-sky-200/20 cursor-text"
                        />
                      );
                    })}

                  {activeTool === 'text' &&
                    page.textItems
                      .filter((item) => item.line && !elements.some((el) => el.lineOf === item.id))
                      .map((item) => (
                        <div
                          key={`line_${item.id}`}
                          title="Click to edit this line"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            const l = item.line;
                            const id = `el_${Date.now()}`;
                            commitElements((prev) => [
                              ...prev,
                              { id: `${id}_w`, lineOf: item.id, pageId: page.id, type: 'whiteout', x: l.x, y: l.y - 0.15, width: l.width, height: l.height + 0.3, fillColor: item.sampledBg, borderColor: '#94a3b8', borderWidth: 0 },
                              { id, lineOf: item.id, pageId: page.id, type: 'shape', shapeType: 'line', x: l.x, y: l.y + l.height / 2, width: l.width, height: 0, color: l.color, borderColor: l.color, strokeWidth: Math.max(0.6, l.height) },
                            ]);
                            setSelectedId(id);
                          }}
                          style={{ left: item.line.x * page.scale, top: item.line.y * page.scale - 3, width: item.line.width * page.scale, height: item.line.height * page.scale + 6, zIndex: 48 }}
                          className="absolute hover:bg-sky-400/40 cursor-pointer"
                        />
                      ))}

                  {/* Strictly clamped erase mask matching exact text bounds */}
                  {elements
                    .filter((el) => el.pageId === page.id && el.type === 'text' && el.isReplacement && !isUntouched(el))
                    .map((el) => {
                      const maskRect = getStrictMaskRect(el);
                      const maskColor =
                        el.bgColor && el.bgColor !== 'transparent'
                          ? el.bgColor
                          : el.maskColor || '#ffffff';
                                            return (
                        <div
                          key={`mask_${el.id}`}
                          style={{
                            left: maskRect.x * page.scale,
                            top: maskRect.y * page.scale,
                            width: maskRect.width * page.scale,
                            height: maskRect.height * page.scale,
                            backgroundColor: maskColor,
                            backgroundImage: el.patch ? `url(${el.patch})` : undefined,
                            backgroundSize: '100% 100%',
                            zIndex: 35,
                          }}
                          className="absolute pointer-events-none"
                        />
                      );
                    })}

                  {/* Live Drawing Preview */}
                  {drawingEl &&
                    drawingEl.pageId === page.id &&
                    (drawingEl.type === 'annotate' && drawingEl.annotateType === 'pen' ? (
                      <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <polyline
                          fill="none"
                          stroke={drawingEl.color}
                          strokeWidth={drawingEl.strokeWidth || 2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={drawingEl.points
                            .map((p) => `${p.x * page.scale},${p.y * page.scale}`)
                            .join(' ')}
                        />
                      </svg>
                    ) : (
                      <div
                        style={{
                          left:
                            (drawingEl.width < 0
                              ? drawingEl.x + drawingEl.width
                              : drawingEl.x) * page.scale,
                          top:
                            (drawingEl.height < 0
                              ? drawingEl.y + drawingEl.height
                              : drawingEl.y) * page.scale,
                          width: Math.abs(drawingEl.width) * page.scale,
                          height: Math.abs(drawingEl.height) * page.scale,
                          backgroundColor:
                            drawingEl.type === 'whiteout'
                              ? '#ffffff'
                              : drawingEl.type === 'link'
                              ? 'rgba(2, 132, 199, 0.14)'
                              : drawingEl.annotateType === 'highlight'
                              ? 'rgba(253, 224, 71, 0.45)'
                              : 'transparent',
                          border: '1.5px dashed #0284c7',
                          borderRadius:
                            drawingEl.shapeType === 'circle' || drawingEl.shapeType === 'ellipse'
                              ? '9999px'
                              : '0px',
                        }}
                        className="absolute pointer-events-none"
                      />
                    ))}

                  {/* Placed Elements */}
                  {elements
                    .filter((el) => el.pageId === page.id)
                    .filter((el) => !(hideAllAnnotations && el.type === 'annotate'))
                    .map((el, elIndex) => {
                      const isSel = selectedId === el.id;
                      const isEditingThisText = editingTextId === el.id;
                      const isDir =
                        el.type === 'shape' &&
                        (el.shapeType === 'line' || el.shapeType === 'arrow');
                      const boxLeft = isDir ? Math.min(el.x, el.x + el.width) : el.x;
                      const boxTop = isDir ? Math.min(el.y, el.y + el.height) : el.y;
                      const boxW = Math.max(2, Math.abs(el.width));
                      const boxH = Math.max(2, Math.abs(el.height));
                      const isNearRightEdge = boxLeft * page.scale > page.width * page.scale * 0.55;

                      return (
                        <div
                          key={el.id}
                          title={`${el.type}${el.shapeType ? ` (${el.shapeType})` : ''}${
                            el.annotateType ? ` (${el.annotateType})` : ''
                          }`}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setSelectedId(el.id);
                            if (
                              el.type !== 'text' &&
                              !isEditingThisText &&
                              (el.type !== 'form' || formEditMode)
                            ) {
                              setDragState({
                                id: el.id,
                                mode: 'move',
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: el.x,
                                origY: el.y,
                                scale: page.scale,
                              });
                            }
                          }}
                          onTouchStart={(e) => {
                            if (!e.touches?.[0]) return;
                            e.stopPropagation();
                            setSelectedId(el.id);
                            if (
                              el.type !== 'text' &&
                              !isEditingThisText &&
                              (el.type !== 'form' || formEditMode)
                            ) {
                              setDragState({
                                id: el.id,
                                mode: 'move',
                                startX: e.touches[0].clientX,
                                startY: e.touches[0].clientY,
                                origX: el.x,
                                origY: el.y,
                                scale: page.scale,
                              });
                            }
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            if (el.type === 'text') {
                              setEditingTextId(el.id);
                              editableRefs.current[el.id]?.focus();
                            } else if (el.type === 'stamp') openEditStamp(el);
                            else if (el.type === 'link') {
                              setLinkModalEl(el);
                              setLinkKind(el.linkKind || 'url');
                              setLinkValue(el.url || '');
                            } else if (el.type === 'form') {
                              setFieldPropsEl(el);
                            }
                          }}
                          style={{
                            left: boxLeft * page.scale,
                            top: boxTop * page.scale,
                            width: el.type === 'text' ? 'max-content' : boxW * page.scale,
                            height: el.type === 'text' ? 'max-content' : boxH * page.scale,
                            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                            transformOrigin: 'center center',
                            zIndex: isEditingThisText
                              ? 125
                              : isSel
                              ? 120
                              : el.type === 'text'
                              ? el.isReplacement ? 40 : 50
                              : 45,
                            touchAction: isSel ? 'none' : undefined,
                            pointerEvents: el.lineOf && el.type === 'whiteout' ? 'none' : undefined,
                          }}
                          className="group absolute"
                        >
                          {showTabOrder && el.type === 'form' && (
                            <span
                              title="Form Tab Order"
                              className="absolute -top-4 -left-2 bg-sky-600 text-white text-[10px] px-1.5 rounded-full font-bold z-50"
                            >
                              #{elIndex + 1}
                            </span>
                          )}

                          {/* Floating Text Toolbar */}
                          {isSel && el.type === 'text' && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              onTouchStart={(e) => e.stopPropagation()}
                              style={{
                                top: boxTop * page.scale < 56 ? 'calc(100% + 6px)' : 'auto',
                                bottom: boxTop * page.scale < 56 ? 'auto' : 'calc(100% + 24px)',
                                left: isNearRightEdge ? 'auto' : 0,
                                right: isNearRightEdge ? 0 : 'auto',
                              }}
                              className="absolute z-[140] flex items-center flex-wrap sm:flex-nowrap w-max max-w-[90vw] sm:max-w-none bg-white border border-sky-300 rounded-lg shadow-xl px-1.5 sm:px-2 py-1 gap-1 text-xs text-slate-700"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateElement(el.id, { isBold: !Boolean(el.isBold), pdfFont: undefined }, true);
                                }}
                                title="Bold"
                                className={`p-1.5 sm:p-1 rounded transition touch-manipulation ${
                                  el.isBold
                                    ? 'bg-sky-600 text-white'
                                    : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <Bold className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateElement(el.id, { isItalic: !Boolean(el.isItalic), pdfFont: undefined }, true);
                                }}
                                title="Italic"
                                className={`p-1.5 sm:p-1 rounded transition touch-manipulation ${
                                  el.isItalic
                                    ? 'bg-sky-600 text-white'
                                    : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <Italic className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateElement(el.id, { underline: !el.underline }, true);
                                }}
                                title="Underline"
                                className={`p-1.5 sm:p-1 rounded ${el.underline ? 'bg-sky-600 text-white' : 'hover:bg-slate-100'}`}
                              >
                                <Underline className="w-3.5 h-3.5" />
                              </button>
                              <input type="number" min="1" step="0.5" title="Font Size" key={`size_${el.id}_${el.fontSize}`} defaultValue={Number(el.fontSize.toFixed(1))}
                                onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); }}
                                onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v !== Number(el.fontSize.toFixed(1))) updateElement(el.id, { fontSize: v, spacing: 0 }, true); }}
                                className="w-14 text-xs border border-slate-200 rounded px-1 py-0.5" />
                              <select value="" title="Letter and line spacing" onChange={(e) => {
                                const [kind, v] = e.target.value.split(':');
                                updateElement(el.id, kind === 'letter' ? { spacing: Number(v) } : { lineGap: Number(v) }, true);
                              }} className="w-[68px] text-xs bg-transparent border border-slate-200 rounded">
                                <option value="" disabled>Spacing</option>
                                <optgroup label="Letter spacing">
                                  {[-1, -0.5, 0, 0.5, 1, 2, 3].map((v) => <option key={v} value={`letter:${v}`}>Letters {v > 0 ? '+' : ''}{v}</option>)}
                                </optgroup>
                                <optgroup label="Line spacing">
                                  {[0.9, 1.05, 1.2, 1.5, 2].map((v) => <option key={v} value={`line:${v}`}>Lines ×{v}</option>)}
                                </optgroup>
                              </select>
                              <select value="" title="Choose size" onChange={(e) => updateElement(el.id, { fontSize: Number(e.target.value), spacing: 0 }, true)} className="w-5 text-xs bg-transparent">
                                <option value="" disabled>Size</option>
                                {[6, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72].map((v) => <option key={v} value={v}>{v}</option>)}
                              </select>
                              <select
                                value={el.fontFamily}
                                onChange={(e) =>
                                  updateElement(el.id, { fontFamily: e.target.value, pdfFont: undefined }, true)
                                }
                                title="Font Family"
                                className="text-xs bg-transparent hover:bg-slate-100 rounded px-1 py-1 sm:py-0.5 outline-none max-w-[92px] sm:max-w-[120px]"
                              >
                                {ENGLISH_FONTS.map((f) => (
                                  <option key={f} value={f} style={{ fontFamily: f }}>
                                    {f}
                                  </option>
                                ))}
                              </select>

                              <div className="flex items-center border-x border-slate-200 px-1 gap-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const w = (editableRefs.current[el.id]?.offsetWidth || 0) / page.scale;
                                    updateElement(el.id, { textAlign: 'left', x: 36 }, true);
                                  }}
                                  title="Align Left"
                                  className={`p-1.5 sm:p-1 rounded transition touch-manipulation ${
                                    (el.textAlign || 'left') === 'left'
                                      ? 'bg-sky-100 text-sky-700'
                                      : 'hover:bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  <AlignLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const w = (editableRefs.current[el.id]?.offsetWidth || 0) / page.scale;
                                    updateElement(el.id, { textAlign: 'center', x: (page.width - w) / 2 }, true);
                                  }}
                                  title="Align Center"
                                  className={`p-1.5 sm:p-1 rounded transition touch-manipulation ${
                                    el.textAlign === 'center'
                                      ? 'bg-sky-100 text-sky-700'
                                      : 'hover:bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  <AlignCenter className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const w = (editableRefs.current[el.id]?.offsetWidth || 0) / page.scale;
                                    updateElement(el.id, { textAlign: 'right', x: page.width - w - 36 }, true);
                                  }}
                                  title="Align Right"
                                  className={`p-1.5 sm:p-1 rounded transition touch-manipulation ${
                                    el.textAlign === 'right'
                                      ? 'bg-sky-100 text-sky-700'
                                      : 'hover:bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  <AlignRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <input
                                type="color"
                                value={el.color}
                                onChange={(e) =>
                                  updateElement(el.id, { color: e.target.value }, true)
                                }
                                className="w-5 h-5 sm:w-4 sm:h-4 cursor-pointer border-0 bg-transparent"
                                title="Color"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkModalEl(el);
                                  setLinkKind(el.linkKind || 'url');
                                  setLinkValue(el.linkUrl || 'https://example.com');
                                }}
                                title="Create Link"
                                className={`p-1.5 sm:p-1 rounded touch-manipulation ${
                                  el.linkUrl ? 'bg-sky-100 text-sky-700' : 'hover:bg-slate-100'
                                }`}
                              >
                                <Link2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  setEditingTextId(null);
                                  setSelectedId(el.id);
                                  setDragState({
                                    id: el.id,
                                    mode: 'move',
                                    startX: e.clientX,
                                    startY: e.clientY,
                                    origX: el.x,
                                    origY: el.y,
                                    scale: page.scale,
                                  });
                                }}
                                onTouchStart={(e) => {
                                  if (!e.touches?.[0]) return;
                                  e.stopPropagation();
                                  setEditingTextId(null);
                                  setSelectedId(el.id);
                                  setDragState({
                                    id: el.id,
                                    mode: 'move',
                                    startX: e.touches[0].clientX,
                                    startY: e.touches[0].clientY,
                                    origX: el.x,
                                    origY: el.y,
                                    scale: page.scale,
                                  });
                                }}
                                style={{ touchAction: 'none' }}
                                title="Move (Drag handle)"
                                className="p-1.5 sm:p-1 rounded text-sky-600 hover:bg-sky-50 cursor-move"
                              >
                                <Move className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateElement(el)}
                                title="Duplicate"
                                className="p-1.5 sm:p-1 rounded hover:bg-slate-100 touch-manipulation"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title="Delete"
                                className="p-1.5 sm:p-1 rounded hover:bg-red-50 text-red-500 touch-manipulation"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                              <div className="relative">
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    saveCaretSelection(el.id);
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    saveCaretSelection(el.id);
                                    setShowSymbolsInTextBar(!showSymbolsInTextBar);
                                  }}
                                  title="Symbols"
                                  className="px-2 sm:px-1.5 py-1 sm:py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold text-xs whitespace-nowrap touch-manipulation"
                                >
                                  Symbols ▾
                                </button>
                                {showSymbolsInTextBar && (
                                  <div
                                    onMouseDown={(e) => e.stopPropagation()}
                                    className="absolute right-0 top-full mt-1.5 bg-white border border-slate-300 rounded-lg shadow-2xl p-2 grid grid-cols-6 gap-1 z-[150] w-64 max-h-56 overflow-y-auto"
                                  >
                                    <div className="col-span-6 flex flex-wrap gap-1 pb-1.5 mb-0.5 border-b border-slate-200">
                                      {Object.keys(SYMBOL_GROUPS).map((g) => (
                                        <button key={g} type="button" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); setSymbolGroup(g); }}
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${symbolGroup === g ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{g}</button>
                                      ))}
                                    </div>
                                    {SYMBOL_GROUPS[symbolGroup].map((sym) => (
                                      <button
                                        key={sym}
                                        type="button"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          insertSymbolAtCaret(el, `${sym}\uFE0E`);
                                          setShowSymbolsInTextBar(false);
                                        }}
                                        className="w-9 h-9 rounded border border-slate-200 hover:bg-sky-100 flex items-center justify-center text-lg"
                                      >
                                        {sym}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Shape & Direction Tool Action Bar */}
                          {isSel && el.type === 'shape' && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute -top-14 left-0 z-40 flex items-center flex-wrap sm:flex-nowrap max-w-[85vw] sm:max-w-none bg-white border border-sky-300 rounded-md shadow-xl px-2 py-1 gap-2 text-xs text-slate-700"
                            >
                              <label className="flex items-center gap-1" title="Background Color Palette">
                                <Palette className="w-3.5 h-3.5 text-sky-600" />
                                <span>BG</span>
                                <input
                                  type="color"
                                  value={
                                    el.fillColor && el.fillColor !== 'transparent'
                                      ? el.fillColor
                                      : '#ffffff'
                                  }
                                  onChange={(e) =>
                                    updateElement(el.id, { fillColor: e.target.value })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => updateElement(el.id, { fillColor: 'transparent' })}
                                title="Transparent Background"
                                className="px-1.5 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-[10px]"
                              >
                                No BG
                              </button>
                              <label className="flex items-center gap-1" title="Border Width">
                                <span>Border</span>
                                <select
                                  value={el.strokeWidth || 2}
                                  onChange={(e) =>
                                    updateElement(el.id, { strokeWidth: Number(e.target.value) })
                                  }
                                  className="border border-slate-200 rounded px-1 py-0.5 bg-white outline-none"
                                >
                                  {[1, 2, 3, 4, 6, 8].map((w) => (
                                    <option key={w} value={w}>
                                      {w}px
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="flex items-center gap-1" title="Border Color">
                                <span>Color</span>
                                <input
                                  type="color"
                                  value={el.borderColor || el.color || '#000000'}
                                  onChange={(e) =>
                                    updateElement(el.id, {
                                      borderColor: e.target.value,
                                      color: e.target.value,
                                    })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => duplicateElement(el)}
                                title="Duplicate Shape"
                                className="p-1 rounded hover:bg-slate-100"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title="Delete Shape"
                                className="p-1 rounded hover:bg-red-50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {/* Annotate Toolbar */}
                          {isSel && el.type === 'annotate' && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute -top-14 left-0 z-40 flex items-center bg-white border border-sky-300 rounded-md shadow-xl px-2 py-1 gap-2 text-xs text-slate-700 whitespace-nowrap"
                            >
                              <label className="flex items-center gap-1" title="Line Width">
                                <span>Line</span>
                                <select
                                  value={el.strokeWidth || 2}
                                  onChange={(e) =>
                                    updateElement(el.id, { strokeWidth: Number(e.target.value) })
                                  }
                                  className="border border-slate-200 rounded px-1 py-0.5 bg-white outline-none"
                                >
                                  {[1, 2, 3, 4, 6].map((w) => (
                                    <option key={w} value={w}>
                                      {w}px
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="flex items-center gap-1" title="Line Color">
                                <span>Color</span>
                                <input
                                  type="color"
                                  value={el.color || '#fde047'}
                                  onChange={(e) =>
                                    updateElement(el.id, { color: e.target.value })
                                  }
                                  className="w-4 h-4 border-0 bg-transparent cursor-pointer"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setHideAllAnnotations(true)}
                                title="Hide All Annotations"
                                className="px-1.5 py-0.5 rounded hover:bg-slate-100 text-sky-600 font-medium"
                              >
                                Hide All
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title="Delete Annotation"
                                className="p-1 rounded hover:bg-red-50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {/* Form Field Controls */}
                          {isSel && el.type === 'form' && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute -top-14 left-0 z-40 flex items-center bg-white border border-sky-300 rounded-md shadow-xl px-2 py-1 gap-1.5 text-xs text-slate-700 whitespace-nowrap"
                            >
                              <label className="flex items-center gap-0.5" title="Border Color">
                                <span>Bdr</span>
                                <input
                                  type="color"
                                  value={el.borderColor || '#0284c7'}
                                  onChange={(e) =>
                                    updateElement(el.id, { borderColor: e.target.value })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <label className="flex items-center gap-0.5" title="Background Color">
                                <span>BG</span>
                                <input
                                  type="color"
                                  value={el.bgColor || '#f0f9ff'}
                                  onChange={(e) =>
                                    updateElement(el.id, { bgColor: e.target.value })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <label className="flex items-center gap-0.5" title="Text Color">
                                <span>Txt</span>
                                <input
                                  type="color"
                                  value={el.textColor || '#0f172a'}
                                  onChange={(e) =>
                                    updateElement(el.id, { textColor: e.target.value })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setFieldPropsEl(el)}
                                title="Field Properties"
                                className="p-1 rounded hover:bg-slate-100 text-sky-600"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateElement(el)}
                                title="Duplicate Field"
                                className="p-1 rounded hover:bg-slate-100"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title="Delete Field"
                                className="p-1 rounded hover:bg-red-50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {/* Whiteout Action Bar */}
                          {isSel && el.type === 'whiteout' && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute -top-14 left-0 z-40 flex items-center bg-white border border-sky-300 rounded-md shadow-xl px-2 py-1 gap-2 text-xs text-slate-700 whitespace-nowrap"
                            >
                              <label className="flex items-center gap-1" title="Background Color">
                                <span>BG</span>
                                <input
                                  type="color"
                                  value={el.fillColor || '#ffffff'}
                                  onChange={(e) =>
                                    updateElement(el.id, { fillColor: e.target.value })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <label className="flex items-center gap-1" title="Border Width">
                                <span>Border</span>
                                <select
                                  value={el.borderWidth ?? 1.5}
                                  onChange={(e) =>
                                    updateElement(el.id, { borderWidth: Number(e.target.value) })
                                  }
                                  className="border border-slate-200 rounded px-1 py-0.5 bg-white outline-none"
                                >
                                  {[0, 1, 2, 3, 4].map((w) => (
                                    <option key={w} value={w}>
                                      {w}px
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="flex items-center gap-1" title="Border Color">
                                <span>Bdr</span>
                                <input
                                  type="color"
                                  value={el.borderColor || '#94a3b8'}
                                  onChange={(e) =>
                                    updateElement(el.id, { borderColor: e.target.value })
                                  }
                                  className="w-4 h-4 cursor-pointer border-0 bg-transparent"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => duplicateElement(el)}
                                title="Duplicate Whiteout"
                                className="p-1 rounded hover:bg-slate-100"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title="Delete Whiteout"
                                className="p-1 rounded hover:bg-red-50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {isSel && el.type === 'link' && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute -top-13 left-0 z-40 flex items-center bg-white border border-sky-300 rounded-md shadow-xl px-2 py-1 gap-1.5 text-xs text-slate-800 whitespace-nowrap"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkModalEl(el);
                                  setLinkKind(el.linkKind || 'url');
                                  setLinkValue(el.url || 'https://example.com');
                                }}
                                title="Link Properties"
                                className="font-semibold text-sky-600 hover:underline px-1"
                              >
                                Link properties
                              </button>
                              {(el.url || el.href) && (
                                <button
                                  type="button"
                                  onClick={() => openLinkDestination(el)}
                                  title="Open link target"
                                  className="p-1 rounded hover:bg-sky-50 text-sky-700 flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" /> Open
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title="Delete Link"
                                className="p-1 rounded hover:bg-red-50 text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {isSel && ['signature', 'stamp', 'image'].includes(el.type) && (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              className="absolute -top-13 left-0 z-[100] flex items-center bg-white border border-sky-300 rounded-md shadow-xl px-2 py-1 gap-1.5 text-xs text-slate-700 whitespace-nowrap"
                            >
                              {el.type === 'signature' && (
                                <button type="button" onClick={() => { setPendingImgPos({ pageId: page.id, x: el.x, y: el.y, width: el.width, height: el.height, boxId: el.id }); setShowSignModal(true); }} className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-semibold">
                                  Edit
                                </button>
                              )}
                              {el.type === 'stamp' && (
                                <button
                                  type="button"
                                  onClick={() => openEditStamp(el)}
                                  title="Edit Stamp"
                                  className="px-2 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold"
                                >
                                  Edit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  updateElement(el.id, {
                                    rotation: ((el.rotation || 0) - 15 + 360) % 360,
                                  })
                                }
                                title="Rotate Left (-15°)"
                                className="p-1 rounded hover:bg-slate-100"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateElement(el.id, {
                                    rotation: ((el.rotation || 0) + 15) % 360,
                                  })
                                }
                                title="Rotate Right (+15°)"
                                className="p-1 rounded hover:bg-slate-100"
                              >
                                <RotateCw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => repeatElementOnAllPages(el)}
                                title="Repeat on All Pages"
                                className="px-2 py-0.5 rounded hover:bg-slate-100 font-medium text-sky-600"
                              >
                                Repeat all pages
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteElement(el.id)}
                                title={`Delete ${el.type}`}
                                className="px-2 py-0.5 rounded hover:bg-red-50 text-red-500 flex items-center gap-1 font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            </div>
                          )}

                          {el.type === 'text' && (
                            <div
                              ref={(node) => {
                                editableRefs.current[el.id] = node;
                                if (node && !node.dataset.initialized) {
                                  node.innerText = el.text || '';
                                  node.dataset.initialized = '1';
                                }
                              }}
                              contentEditable
                              suppressContentEditableWarning
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                setSelectedId(el.id);
                                setEditingTextId(el.id);
                              }}
                              onTouchStart={(e) => {
                                e.stopPropagation();
                                setSelectedId(el.id);
                                setEditingTextId(el.id);
                              }}
                              onMouseUp={() => saveCaretSelection(el.id)}
                              onKeyUp={() => saveCaretSelection(el.id)}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                              }}
                              onFocus={() => {
                                setEditingTextId(el.id);
                                saveCaretSelection(el.id);
                              }}
                              onInput={(e) => {
                                const nextVal = e.currentTarget.innerText;
                                saveCaretSelection(el.id);
                                updateElement(
                                  el.id,
                                  {
                                    text: nextVal,
                                    isDeletedOriginal: el.isReplacement
                                      ? nextVal.trim().length === 0
                                      : false,
                                  },
                                  false,
                                  false
                                );
                              }}
                              onBlur={(e) => {
                                const nextVal = e.currentTarget.innerText;
                                saveCaretSelection(el.id);
                                updateElement(
                                  el.id,
                                  {
                                    text: nextVal,
                                    isDeletedOriginal: el.isReplacement
                                      ? nextVal.trim().length === 0
                                      : false,
                                  },
                                  true,
                                  false
                                );
                                setEditingTextId(null);
                              }}
                              style={{
                                fontFamily: `${el.pdfFont ? `"${el.pdfFont}", ` : ''}"${el.fontFamily}", "Noto Sans Bengali", "Segoe UI Symbol", sans-serif`,
                                fontSize: `${el.fontSize * page.scale}px`,
                                fontWeight: el.isBold && !el.pdfFont ? 700 : 400,
                                fontStyle: el.isItalic && !el.pdfFont ? 'italic' : 'normal',
                                textAlign: el.textAlign || 'left',
                                color: isUntouched(el) ? 'transparent' : el.linkUrl ? '#0284c7' : el.color,
                                caretColor: el.color,
                                textDecoration: el.linkUrl || el.underline ? 'underline' : 'none',
                                lineHeight: el.lineGap || 1.05,
                                position: 'relative',
                                top: (el.dy || 0) * page.scale,
                                letterSpacing: (isUntouched(el) ? el.caretSpacing ?? el.spacing ?? 0 : el.spacing || 0) * page.scale,
                                verticalAlign: 'top',
                                minWidth: `${Math.max(18, (el.width || 18) * page.scale)}px`,
                                minHeight: `${Math.max(
                                  14,
                                  (el.height || el.fontSize * 1.16) * page.scale
                                )}px`,
                                padding: 0,
                                margin: 0,
                                border: 'none',
                                backgroundColor: 'transparent',
                                outline: isSel ? '1px dashed #0284c7' : 'none',
                              }}
                              className="whitespace-pre select-text cursor-text"
                            />
                          )}

                          {(el.type === 'stamp' || el.type === 'signature' || el.type === 'image') &&
                            el.src && (
                              <img
                                src={el.src}
                                alt={el.type}
                                className="w-full h-full object-contain pointer-events-none select-none"
                              />
                            )}

                          {el.type === 'signbox' && (
                            <div className="w-full h-full border-2 border-dashed border-sky-500 bg-sky-50/70 flex items-center justify-center">
                              <button type="button" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} onClick={() => { setPendingImgPos({ pageId: page.id, x: el.x, y: el.y, width: el.width, height: el.height, boxId: el.id }); setShowSignModal(true); }} className="px-3 py-1 rounded bg-sky-600 text-white text-xs font-semibold">
                                Sign here
                              </button>
                            </div>
                          )}
                          {el.type === 'whiteout' && (
                            <div
                              style={{
                                backgroundColor: el.fillColor || '#ffffff',
                                borderColor: el.borderColor || '#94a3b8',
                                borderWidth: `${el.borderWidth ?? 1.5}px`,
                                borderStyle: (el.borderWidth ?? 1.5) > 0 ? 'solid' : 'none',
                                boxSizing: 'border-box',
                              }}
                              className="w-full h-full"
                            />
                          )}

                          {el.type === 'link' && (
                            <div
                              onClick={(e) => {
                                if (activeTool !== 'link') {
                                  e.stopPropagation();
                                  openLinkDestination(el);
                                }
                              }}
                              className="w-full h-full bg-sky-500/15 border border-sky-500 flex items-center justify-center text-[11px] font-medium text-sky-900 px-1 truncate cursor-pointer"
                            >
                              {el.url || 'Link'}
                            </div>
                          )}

                          {el.type === 'form' &&
                            (el.formType === 'multiline' ? (
                              <textarea
                                placeholder="Multiline field..."
                                value={el.value}
                                onMouseDown={(e) => e.stopPropagation()}
                                onChange={(e) => updateElement(el.id, { value: e.target.value })}
                                style={{
                                  borderColor: el.borderColor || '#0284c7',
                                  backgroundColor: el.bgColor || '#f0f9ff',
                                  color: el.textColor || '#0f172a',
                                  fontSize: 11 * page.scale,
                                  lineHeight: 1.2,
                                }}
                                className="w-full h-full border p-1 outline-none resize-none"
                              />
                            ) : el.formType === 'text' ? (
                              <input
                                type="text"
                                placeholder="Text field..."
                                value={el.value}
                                onMouseDown={(e) => e.stopPropagation()}
                                onChange={(e) => updateElement(el.id, { value: e.target.value })}
                                style={{
                                  borderColor: el.borderColor || '#0284c7',
                                  backgroundColor: el.bgColor || '#f0f9ff',
                                  color: el.textColor || '#0f172a',
                                }}
                                className="w-full h-full border px-1 text-xs outline-none"
                              />
                            ) : el.formType === 'dropdown' ? (
                              <select
                                value={el.value}
                                onMouseDown={(e) => e.stopPropagation()}
                                onChange={(e) => updateElement(el.id, { value: e.target.value })}
                                style={{
                                  borderColor: el.borderColor || '#0284c7',
                                  backgroundColor: el.bgColor || '#f0f9ff',
                                  color: el.textColor || '#0f172a',
                                }}
                                className="w-full h-full border px-1 text-xs outline-none"
                              >
                                {(el.options || ['Option 1', 'Option 2', 'Option 3']).map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={el.formType}
                                checked={!!el.value}
                                onMouseDown={(e) => e.stopPropagation()}
                                onChange={(e) => updateElement(el.id, { value: e.target.checked })}
                                style={{ accentColor: el.borderColor || '#0284c7', outline: `1px solid ${el.borderColor || '#0284c7'}` }}
                                className="w-full h-full cursor-pointer"
                              />
                            ))}

                          {el.type === 'shape' &&
                            (el.shapeType === 'line' || el.shapeType === 'arrow' ? (
                              <svg className="w-full h-full overflow-visible pointer-events-none">
                                <defs>
                                  <marker
                                    id={`arrow_${el.id}`}
                                    markerWidth="8"
                                    markerHeight="8"
                                    refX="6"
                                    refY="3"
                                    orient="auto"
                                  >
                                    <path
                                      d="M0,0 L0,6 L7,3 z"
                                      fill={el.borderColor || el.color}
                                    />
                                  </marker>
                                </defs>
                                <line
                                  x1={(el.x - boxLeft) * page.scale}
                                  y1={(el.y - boxTop) * page.scale}
                                  x2={(el.x + el.width - boxLeft) * page.scale}
                                  y2={(el.y + el.height - boxTop) * page.scale}
                                  stroke={el.borderColor || el.color}
                                  strokeWidth={el.strokeWidth || 2}
                                  markerEnd={
                                    el.shapeType === 'arrow' ? `url(#arrow_${el.id})` : undefined
                                  }
                                />
                              </svg>
                            ) : (
                              <div
                                style={{
                                  borderColor: el.borderColor || el.color,
                                  backgroundColor: el.fillColor || 'transparent',
                                  borderWidth: `${el.strokeWidth || 2}px`,
                                  boxSizing: 'border-box',
                                  borderRadius:
                                    el.shapeType === 'circle' || el.shapeType === 'ellipse'
                                      ? '9999px'
                                      : '0px',
                                }}
                                className="w-full h-full border"
                              />
                            ))}

                          {el.type === 'annotate' && el.annotateType === 'highlight' && (
                            <div
                              style={{ backgroundColor: el.color || '#fde047', opacity: 0.45 }}
                              className="w-full h-full"
                            />
                          )}
                          {el.type === 'annotate' && el.annotateType === 'underline' && (
                            <div
                              style={{
                                borderBottomColor: el.color,
                                borderBottomWidth: `${el.strokeWidth || 2}px`,
                              }}
                              className="w-full h-full border-b"
                            />
                          )}
                          {el.type === 'annotate' && el.annotateType === 'strike' && (
                            <div
                              style={{
                                borderTopColor: el.color,
                                borderTopWidth: `${el.strokeWidth || 2}px`,
                              }}
                              className="w-full h-1/2 mt-1.5 border-t"
                            />
                          )}
                          {el.type === 'annotate' &&
                            el.annotateType === 'pen' &&
                            el.points?.length > 1 && (
                              <svg className="w-full h-full overflow-visible pointer-events-none">
                                <polyline
                                  fill="none"
                                  stroke={el.color}
                                  strokeWidth={el.strokeWidth || 2}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  points={el.points
                                    .map(
                                      (p) =>
                                        `${(p.x - el.x) * page.scale},${(p.y - el.y) * page.scale}`
                                    )
                                    .join(' ')}
                                />
                              </svg>
                            )}

                          {isSel &&
                            [
                              ...(el.type === 'text' || el.annotateType === 'pen' ? ['move'] : ['move', ...(isDir ? ['nw', 'se'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'])]),
                              ...(['form', 'link', 'signbox'].includes(el.type) || el.annotateType === 'pen' ? [] : ['rotate']),
                            ].map((h) => {
                              const start = (e) => {
                                e.stopPropagation();
                                const pt = e.touches?.[0] || e;
                                const r = e.currentTarget.parentElement.getBoundingClientRect();
                                setEditingTextId(null);
                                setDragState({
                                  id: el.id,
                                  mode: h === 'move' || h === 'rotate' ? h : 'resize',
                                  dir: h,
                                  startX: pt.clientX,
                                  startY: pt.clientY,
                                  centerX: r.left + r.width / 2,
                                  centerY: r.top + r.height / 2,
                                  origX: el.x,
                                  origY: el.y,
                                  origW: el.width,
                                  origH: el.height,
                                  scale: page.scale,
                                });
                              };
                              const big = h === 'move' || h === 'rotate';
                              const touch = window.matchMedia('(pointer: coarse)').matches;
                              const pos = big
                                ? h === 'move'
                                  ? { left: -26, top: '50%', marginTop: -11 }
                                  : { left: '50%', marginLeft: -11, bottom: -32 }
                                : {
                                    left: h.includes('w') ? 0 : h.includes('e') ? '100%' : '50%',
                                    top: h.includes('n') ? 0 : h.includes('s') ? '100%' : '50%',
                                    transform: 'translate(-50%, -50%)',
                                  };
                              return (
                                <div
                                  key={h}
                                  onMouseDown={start}
                                  onTouchStart={start}
                                  title={big ? h : 'resize'}
                                  style={{
                                    ...pos,
                                    position: 'absolute',
                                    width: big ? (touch ? 30 : 22) : touch ? 16 : 10,
                                    height: big ? (touch ? 30 : 22) : touch ? 16 : 10,
                                    touchAction: 'none',
                                    cursor: h === 'move' ? 'move' : h === 'rotate' ? 'grab' : `${h}-resize`,
                                  }}
                                  className="z-[110] rounded-full bg-white border-2 border-sky-600 text-sky-600 shadow flex items-center justify-center"
                                >
                                  {h === 'move' && <Move className="w-3 h-3" />}
                                  {h === 'rotate' && <RotateCw className="w-3 h-3" />}
                                </div>
                              );
                            })}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap justify-center gap-2 text-sm">
            <button type="button" onClick={() => insertBlankPage(pages.length - 1)} className="flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-sky-400 bg-white text-sky-700">
              <PlusCircle className="w-4 h-4" /> Insert page here
            </button>
            <button type="button" onClick={() => { setMergeAfterIdx(pages.length - 1); mergePdfInputRef.current?.click(); }} className="flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-sky-400 bg-white text-sky-700">
              <FilePlus2 className="w-4 h-4" /> Merge PDF here
            </button>
          </div>
        </div>

        {showAnnotationsDrawer && (
          <div
            className={`fixed sm:static inset-y-0 right-0 z-[150] sm:z-auto w-72 sm:w-64 border-l p-4 overflow-y-auto shadow-2xl sm:shadow-none ${
              darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex justify-between items-center border-b pb-2 mb-3">
              <span className="font-semibold text-xs uppercase">
                Annotations ({elements.length})
              </span>
              <button type="button" onClick={() => setShowAnnotationsDrawer(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {elements.length === 0 ? (
              <p className="text-xs opacity-60">No edits or annotations yet.</p>
            ) : (
              <div className="space-y-2">
                {elements.map((el) => (
                  <div
                    key={el.id}
                    onClick={() => setSelectedId(el.id)}
                    className={`p-2 rounded border text-xs flex justify-between items-center cursor-pointer ${
                      darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50'
                    }`}
                  >
                    <span className="truncate max-w-[140px] capitalize">
                      {el.type}: {el.text || el.label || el.url || el.formType || ''}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteElement(el.id);
                      }}
                      className="text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Left Theme Toggle */}
      <button
        type="button"
        onClick={toggleDarkMode}
        title="Toggle Light / Dark Theme"
        className={`fixed bottom-20 left-3 sm:left-5 z-50 p-2.5 sm:p-3 rounded-full border shadow-lg transition-colors ${
          darkMode
            ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
        }`}
      >
        {darkMode ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
      </button>

      {/* Bottom-Right Scroll to Top Button */}
      <button
        type="button"
        onClick={scrollToTopSmooth}
        title="Scroll back to top"
        className="fixed bottom-20 right-3 sm:right-5 z-50 p-2.5 sm:p-3 rounded-full bg-sky-600 hover:bg-sky-700 text-white shadow-lg transition cursor-pointer"
      >
        <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>

      {/* Bottom Apply Changes Bar */}
      <div
        className={`fixed bottom-0 inset-x-0 z-40 backdrop-blur border-t py-2.5 sm:py-3 flex justify-center shadow-lg transition-colors ${
          darkMode ? 'bg-slate-800/90 border-slate-700' : 'bg-amber-50/90 border-amber-200/80'
        }`}
      >
        <button
          type="button"
          onClick={handleApplyChanges}
          disabled={isExporting}
          title="Save and download edited PDF"
          className="flex items-center gap-2 bg-[#22c58b] hover:bg-[#1eb07b] text-white font-semibold text-sm sm:text-base px-6 sm:px-8 py-2 sm:py-2.5 rounded-md shadow-md transition cursor-pointer"
        >
          <span>{isExporting ? 'Processing PDF...' : 'Apply changes'}</span>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Link Properties Modal */}
      {linkModalEl && (
        <div className="fixed inset-0 z-[999] bg-black/45 flex items-center justify-center p-4">
          <div
            className={`rounded-xl max-w-md w-full p-5 shadow-2xl ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-2.5 mb-4">
              <h3 className="font-semibold text-base">Link properties</h3>
              <button type="button" onClick={() => setLinkModalEl(null)} title="Close">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2 text-xs mb-4">
              {[
                { kind: 'url', label: 'Link to external URL' },
                { kind: 'email', label: 'Link to email address' },
                { kind: 'phone', label: 'Link to phone number' },
                { kind: 'page', label: 'Link to internal page' },
              ].map((item) => (
                <label key={item.kind} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="linkKind"
                    checked={linkKind === item.kind}
                    onChange={() => handleLinkKindChange(item.kind)}
                    className="accent-sky-600"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <input
              type="text"
              value={linkValue}
              onChange={(e) => setLinkValue(e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 text-sm mb-4 outline-none ${
                darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
              }`}
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => deleteElement(linkModalEl.id)}
                className="px-3 py-1.5 text-xs bg-red-500/15 text-red-500 hover:bg-red-500/25 rounded-md font-medium"
              >
                Delete link
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLinkModalEl(null)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={saveLinkProperties}
                  className="px-4 py-1.5 text-xs bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-md"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form Field Properties Modal */}
      {fieldPropsEl && (
        <div className="fixed inset-0 z-[999] bg-black/50 flex items-center justify-center p-4">
          <div
            className={`rounded-xl max-w-md w-full p-5 shadow-2xl ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-2.5 mb-4">
              <h3 className="font-semibold text-base">Field properties</h3>
              <button type="button" onClick={() => setFieldPropsEl(null)} title="Close">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs mb-4">
              <div>
                <label className="block font-medium mb-1">Field Name</label>
                <input
                  type="text"
                  value={fieldPropsEl.fieldName || ''}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setFieldPropsEl({ ...fieldPropsEl, fieldName: nextVal });
                    updateElement(fieldPropsEl.id, { fieldName: nextVal });
                  }}
                  className={`w-full border rounded-lg px-3 py-1.5 text-sm outline-none ${
                    darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              {fieldPropsEl.formType === 'dropdown' && (
                <div>
                  <label className="block font-medium mb-1">Options (comma separated)</label>
                  <input
                    type="text"
                    value={(fieldPropsEl.options || []).join(', ')}
                    onChange={(e) => {
                      const opts = e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      setFieldPropsEl({ ...fieldPropsEl, options: opts });
                      updateElement(fieldPropsEl.id, { options: opts });
                    }}
                    className={`w-full border rounded-lg px-3 py-1.5 text-sm outline-none ${
                      darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!fieldPropsEl.required}
                  onChange={(e) => {
                    setFieldPropsEl({ ...fieldPropsEl, required: e.target.checked });
                    updateElement(fieldPropsEl.id, { required: e.target.checked });
                  }}
                  className="accent-sky-600"
                />
                <span>Required field</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => deleteElement(fieldPropsEl.id)}
                className="px-3 py-1.5 text-xs bg-red-500/15 text-red-500 rounded-md font-medium"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setFieldPropsEl(null)}
                className="px-4 py-1.5 text-xs bg-emerald-500 text-white font-semibold rounded-md"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share / Publish Modal */}
      {shareModalMode && (
        <div className="fixed inset-0 z-[999] bg-black/50 flex items-center justify-center p-4">
          <div
            className={`rounded-xl max-w-md w-full p-5 shadow-2xl ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-2.5 mb-4">
              <h3 className="font-semibold text-base">
                {shareModalMode === 'public'
                  ? 'Share publicly with others'
                  : 'Publish for others to fill & sign'}
              </h3>
              <button type="button" onClick={() => setShareModalMode(null)} title="Close">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <p className="text-xs opacity-80 mb-3">
              {shareModalMode === 'public'
                ? 'Anyone with this link opens the public document view on googiz.com.'
                : 'Anyone with this link opens the fill & sign view to complete form fields and signatures.'}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}${window.location.pathname}?share=${shareModalMode}&doc=${encodeURIComponent(
                  fileName
                )}`}
                className={`flex-1 border rounded-lg px-3 py-2 text-xs outline-none ${
                  darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  const shareUrl = `${window.location.origin}${window.location.pathname}?share=${shareModalMode}&doc=${encodeURIComponent(
                    fileName
                  )}`;
                  window.history.replaceState({}, '', shareUrl);
                  setSharedAccessType(shareModalMode);
                  navigator.clipboard?.writeText(shareUrl);
                  setShareToast(
                    shareModalMode === 'public'
                      ? 'Public link activated & copied!'
                      : 'Fill & Sign link activated & copied!'
                  );
                  setShareModalMode(null);
                  setTimeout(() => setShareToast(''), 3000);
                }}
                className="px-4 py-2 text-xs bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg whitespace-nowrap"
              >
                Copy & Open Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Stamp Modal */}
      {showStampModal && (
        <div className="fixed inset-0 z-[999] bg-black/50 flex items-center justify-center p-4">
          <div
            className={`rounded-xl max-w-md w-full p-5 shadow-2xl ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-2.5 mb-4">
              <h3 className="font-semibold text-base">Create stamp</h3>
              <button
                type="button"
                onClick={() => {
                  setShowStampModal(false);
                  setEditingStampId(null);
                }}
                title="Close"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs mb-4">
              <div>
                <label className="block font-medium mb-1">Subject</label>
                <input
                  type="text"
                  value={stampSubject}
                  onChange={(e) => setStampSubject(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-1.5 text-sm outline-none ${
                    darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Author</label>
                <input
                  type="text"
                  value={stampAuthor}
                  onChange={(e) => setStampAuthor(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-1.5 text-sm outline-none ${
                    darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Date and time</label>
                <input
                  type="text"
                  value={stampDateTime}
                  onChange={(e) => setStampDateTime(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-1.5 text-sm outline-none ${
                    darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Color</label>
                <div className="flex items-center gap-2">
                  {['#16a34a', '#dc2626', '#2563eb', '#ea580c', '#7c3aed', '#000000'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setStampColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-5 h-5 rounded-full border ${
                        stampColor === c ? 'ring-2 ring-sky-400' : 'border-slate-300'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={stampColor}
                    onChange={(e) => setStampColor(e.target.value)}
                    className="w-6 h-6 cursor-pointer border-0 bg-transparent"
                  />
                </div>
              </div>
              <div className="p-3 rounded-lg border border-dashed border-slate-400 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:10px_10px] flex justify-center">
                <img
                  src={createStampPng({
                    subject: stampSubject,
                    author: stampAuthor,
                    dateTime: stampDateTime,
                    color: stampColor,
                  })}
                  alt="Stamp preview"
                  className="h-20 object-contain"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowStampModal(false);
                  setEditingStampId(null);
                }}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveStamp}
                className="px-4 py-1.5 text-xs bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-md"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Find & Replace Modal */}
      {showFindModal && (
        <div className="fixed inset-0 z-[999] bg-black/40 flex items-center justify-center p-4">
          <div
            className={`rounded-xl max-w-md w-full p-5 shadow-2xl ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-2 mb-4">
              <h3 className="font-semibold">Find & Replace</h3>
              <button
                type="button"
                onClick={() => {
                  setHighlightedMatches([]);
                  setShowFindModal(false);
                }}
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                placeholder="Find"
                value={findText}
                onChange={(e) => setFindText(e.target.value)}
                className={`border rounded-lg px-3 py-2 text-sm outline-none ${
                  darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white'
                }`}
              />
              <input
                type="text"
                placeholder="Replace"
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                className={`border rounded-lg px-3 py-2 text-sm outline-none ${
                  darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white'
                }`}
              />
            </div>
            <div className="flex items-center gap-4 text-xs mb-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={matchCase}
                  onChange={(e) => setMatchCase(e.target.checked)}
                  className="accent-sky-600"
                />{' '}
                Match case
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLinks}
                  onChange={(e) => setIncludeLinks(e.target.checked)}
                  className="accent-sky-600"
                />{' '}
                Include links
              </label>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleFindMatches}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-md hover:bg-slate-100 text-slate-700 flex items-center gap-1"
              >
                <Search className="w-3.5 h-3.5" /> Find
              </button>
              <button
                type="button"
                onClick={handleReplaceSingle}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-md hover:bg-slate-100 text-slate-700"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={handleFindAndReplaceAll}
                className="px-4 py-1.5 text-xs bg-[#22c58b] hover:bg-[#1eb07b] text-white font-semibold rounded-md"
              >
                Replace all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature Modal */}
      {showSignModal && (
        <div className="fixed inset-0 z-[999] bg-black/50 flex items-center justify-center p-4">
          <div
            className={`rounded-xl max-w-xl w-full p-4 sm:p-5 shadow-2xl max-h-[92vh] overflow-y-auto ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-3 mb-4">
              <h3 className="font-semibold text-sm sm:text-base">Create Signature (Transparent PNG)</h3>
              <button type="button" onClick={() => setShowSignModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {savedSigns.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
                {savedSigns.map((src) => (
                  <button key={src} type="button" title="Use saved signature" onClick={() => { insertImageDataUrl(src, { ...pendingImgPos }, 'Signature'); setShowSignModal(false); }} className="bg-white border border-sky-300 rounded-md p-1">
                    <img src={src} alt="Saved signature" className="h-9 max-w-[120px] object-contain" />
                  </button>
                ))}
                <button type="button" onClick={() => storeSigns([])} className="text-red-500 underline">Clear saved</button>
              </div>
            )}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mb-3 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => setSignTab('type')}
                className={`py-1.5 rounded font-medium ${
                  signTab === 'type'
                    ? 'bg-sky-600 text-white'
                    : darkMode
                    ? 'bg-slate-700'
                    : 'bg-slate-100'
                }`}
              >
                Type
              </button>
              <button
                type="button"
                onClick={() => setSignTab('draw')}
                className={`py-1.5 rounded font-medium ${
                  signTab === 'draw'
                    ? 'bg-sky-600 text-white'
                    : darkMode
                    ? 'bg-slate-700'
                    : 'bg-slate-100'
                }`}
              >
                Draw
              </button>
              <button
                type="button"
                onClick={() => setSignTab('camera')}
                className={`py-1.5 rounded font-medium flex items-center justify-center gap-1 ${
                  signTab === 'camera'
                    ? 'bg-sky-600 text-white'
                    : darkMode
                    ? 'bg-slate-700'
                    : 'bg-slate-100'
                }`}
              >
                <Camera className="w-4 h-4" /> Camera
              </button>
              <button
                type="button"
                onClick={() => signImgInputRef.current?.click()}
                className={`py-1.5 rounded font-medium ${
                  darkMode ? 'bg-slate-700 hover:bg-slate-600' : 'bg-slate-100 hover:bg-slate-200'
                }`}
              >
                Upload
              </button>
            </div>

            <div className="flex items-center gap-1.5 mb-3 text-xs flex-wrap">
              <label className="flex items-center gap-1 w-full">Thickness
                <input type="range" min="2" max="20" value={signPen} onChange={(e) => setSignPen(Number(e.target.value))} />
              </label>
              <span>Ink Color:</span>
              {COLOR_PALETTE.slice(0, 11).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSignColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-5 h-5 rounded-full border-2 ${
                    signColor === c ? 'border-amber-400 scale-110' : 'border-white'
                  }`}
                />
              ))}
              <input
                type="color"
                value={signColor}
                onChange={(e) => setSignColor(e.target.value)}
                className="w-6 h-6 border-0 bg-transparent cursor-pointer"
                title="Custom color"
              />
            </div>

            {signTab === 'camera' ? (
              <div className="flex flex-col items-center gap-3">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full max-h-52 rounded-lg bg-black object-cover"
                />
                {cameraActive && (
                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="px-4 py-2 text-xs bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg"
                  >
                    Capture & Remove Background
                  </button>
                )}
              </div>
            ) : signTab === 'draw' ? (
              <div>
                <canvas
                  ref={signCanvasRef}
                  width={1440}
                  height={420}
                  onMouseDown={startSignDraw}
                  onMouseMove={moveSignDraw}
                  onMouseUp={() => setIsSigning(false)}
                  onMouseLeave={() => setIsSigning(false)}
                  onTouchStart={(e) => {
                    if (e.touches?.[0]) {
                      startSignDraw({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
                    }
                  }}
                  onTouchMove={(e) => {
                    if (e.touches?.[0]) {
                      moveSignDraw({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
                    }
                  }}
                  onTouchEnd={() => setIsSigning(false)}
                  style={{ touchAction: 'none' }}
                  className="border border-slate-300 rounded-lg bg-white w-full cursor-crosshair"
                />
                <button
                  type="button"
                  onClick={() =>
                    { signStrokes.current = []; redrawSign(); }
                  }
                  className="text-xs opacity-75 hover:opacity-100 mt-2"
                >
                  Clear canvas
                </button>
              </div>
            ) : (
              <div>
                <input
                  type="text"
                  value={typedSign}
                  onChange={(e) => setTypedSign(e.target.value)}
                  placeholder="Type your signature..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-base bg-white text-slate-900 mb-3 outline-none"
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-1">
                  {SIGNATURE_FONTS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => setSelectedSignFont(font)}
                      style={{ fontFamily: `"${font}", cursive`, color: signColor, WebkitTextStroke: `${signPen / 6}px ${signColor}` }}
                      className={`p-3 rounded-lg border text-lg sm:text-xl bg-white text-center truncate transition ${
                        selectedSignFont === font
                          ? 'border-sky-500 ring-2 ring-sky-400'
                          : 'border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      {typedSign || 'Signature'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setShowSignModal(false)}
                className="px-4 py-2 text-sm opacity-75 rounded-lg"
              >
                Cancel
              </button>
              {signTab !== 'camera' && (
                <button
                  type="button"
                  onClick={insertSignature}
                  className="px-5 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg flex items-center gap-1"
                >
                  <Check className="w-4 h-4" /> Save & Insert
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Page Overview Grid Modal */}
      {showPageGrid && (
        <div className="fixed inset-0 z-[999] bg-black/60 flex items-center justify-center p-4 sm:p-6">
          <div
            className={`rounded-xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl max-h-[85vh] overflow-y-auto ${
              darkMode ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center border-b border-slate-200/20 pb-3 mb-4">
              <h3 className="font-semibold">All Pages ({pages.length})</h3>
              <button type="button" onClick={() => setShowPageGrid(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {pages.map((p, i) => (
                <div
                  key={p.id}
                  className={`border rounded-lg p-2 flex flex-col items-center ${
                    darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50'
                  }`}
                >
                  {p.dataUrl ? (
                    <img
                      src={p.dataUrl}
                      alt={`P${i + 1}`}
                      className="h-32 sm:h-36 object-contain bg-white border mb-2"
                    />
                  ) : (
                    <div className="h-32 sm:h-36 w-full bg-white text-slate-400 border mb-2 flex items-center justify-center text-xs">
                      Blank Page
                    </div>
                  )}
                  <div className="flex items-center justify-between w-full text-xs px-1">
                    <span>Page {i + 1}</span>
                    <button
                      type="button"
                      onClick={() => deletePage(p.id)}
                      className="text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}