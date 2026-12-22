import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
const ICON_DEFS = {
  Keyboard: { f: "M3.5 7h17A1.5 1.5 0 0 1 22 8.5v7a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 15.5v-7A1.5 1.5 0 0 1 3.5 7z", s: "M3.5 7h17A1.5 1.5 0 0 1 22 8.5v7a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 15.5v-7A1.5 1.5 0 0 1 3.5 7zM7.5 14h9", d: [[6.2, 10.4], [9.7, 10.4], [13.2, 10.4], [16.7, 10.4]] },
  Trophy: { f: "M7.5 4h9v5a4.5 4.5 0 0 1-9 0z", s: "M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 6h-3v1.2A2.8 2.8 0 0 0 7.5 10M16.5 6h3v1.2a2.8 2.8 0 0 1-3 2.8M12 13.5V17M8.5 20h7M10 17h4" },
  BookOpen: { f: "M3 6.2c3-1.3 6-1 9 1v12c-3-2-6-2.3-9-1z", s: "M3 6.2c3-1.3 6-1 9 1 3-2 6-2.3 9-1v12c-3-1.3-6-1-9 1-3-2-6-2.3-9-1zM12 7.2v12", d: [[17.5, 10.5]] },
  BarChart3: { f: "M3.5 13h3v7h-3zM9.5 8h3v12h-3zM15.5 14h3v6h-3z", s: "M5 20v-7M11 20V8M17 20v-6M2.5 20.5h19", d: [[11, 4.6]] },
  Gamepad2: { f: "M7 8h10a4.5 4.5 0 0 1 4.4 5.4l-.6 3a2.2 2.2 0 0 1-3.7 1.2L15 16.5H9l-2.1 1.1a2.2 2.2 0 0 1-3.7-1.2l-.6-3A4.5 4.5 0 0 1 7 8z", s: "M7 8h10a4.5 4.5 0 0 1 4.4 5.4l-.6 3a2.2 2.2 0 0 1-3.7 1.2L15 16.5H9l-2.1 1.1a2.2 2.2 0 0 1-3.7-1.2l-.6-3A4.5 4.5 0 0 1 7 8zM8 10.5v3M6.5 12h3", d: [[15.5, 11], [17.5, 13]] },
  Palette: { f: "M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5z", s: "M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5zM9.2 14.8a3 3 0 0 0 2.6 2.2" },
  Sparkles: { f: "M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z", s: "M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z" },
  Sprout: { f: "M12 13c0-4 2.5-6.5 7-6.5 0 4-2.5 6.5-7 6.5zM12 15.5c0-3-2-5-5.5-5 0 3 2 5 5.5 5z", s: "M12 21v-8M12 13c0-4 2.5-6.5 7-6.5 0 4-2.5 6.5-7 6.5zM12 15.5c0-3-2-5-5.5-5 0 3 2 5 5.5 5zM8 21h8" },
  Apple: { f: "M12 7.5c-2-1.5-6-.8-6.5 4C5 16 8 21 10.5 21c.8 0 1-.4 1.5-.4s.7.4 1.5.4c2.5 0 5.5-5 5-9.5-.5-4.8-4.5-5.5-6.5-4z", s: "M12 7.5c-2-1.5-6-.8-6.5 4C5 16 8 21 10.5 21c.8 0 1-.4 1.5-.4s.7.4 1.5.4c2.5 0 5.5-5 5-9.5-.5-4.8-4.5-5.5-6.5-4zM12 7.5c0-2 .8-3.3 2.5-4" },
  Sun: { f: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z", s: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" },
  Moon: { f: "M20 14.2A8 8 0 0 1 9.8 4 8 8 0 1 0 20 14.2z", s: "M20 14.2A8 8 0 0 1 9.8 4 8 8 0 1 0 20 14.2z", d: [[17, 6]] },
  Trash2: { f: "M7 7h10l-.8 12.5H7.8z", s: "M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10 11v5M14 11v5" },
  Volume2: { f: "M4 10v4h3.2L11.5 18V6L7.2 10z", s: "M4 10v4h3.2L11.5 18V6L7.2 10zM15 9.5a4 4 0 0 1 0 5M17.5 7a7.5 7.5 0 0 1 0 10" },
  VolumeX: { f: "M4 10v4h3.2L11.5 18V6L7.2 10z", s: "M4 10v4h3.2L11.5 18V6L7.2 10zM15.5 9.5l5 5M20.5 9.5l-5 5" },
  Menu: { s: "M4 7h16M4 12h10M4 17h16", d: [[19, 12]] },
  X: { s: "M6 6l12 12M18 6L6 18" },
  Play: { f: "M8 5.5v13l11-6.5z", s: "M8 5.5v13l11-6.5z" },
  Pause: { f: "M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z", s: "M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z" },
  PauseCircle: { f: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", s: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM10 9v6M14 9v6" },
  Maximize2: { s: "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" },
  GraduationCap: { f: "M2.5 9.5L12 5l9.5 4.5L12 14z", s: "M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.7v4c1.4 1.3 3.2 2 5.5 2s4.1-.7 5.5-2v-4M21.5 9.5v5" },
  Crown: { f: "M3.5 8l4.5 4 4-6.5 4 6.5 4.5-4-1.5 10h-14z", s: "M3.5 8l4.5 4 4-6.5 4 6.5 4.5-4-1.5 10h-14zM7 21h10" },
  Clock: { f: "M12 7.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", s: "M12 7.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 11v4l2.2 1.2M10 3.5h4M12 3.5v4" },
  Target: { f: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", s: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", d: [[12, 12]] },
  Zap: { f: "M13.5 3L5.5 13.5H11l-1 7.5 8-10.5h-5.5z", s: "M13.5 3L5.5 13.5H11l-1 7.5 8-10.5h-5.5z" },
  Flag: { f: "M6 5h11l-2.5 3.5L17 12H6z", s: "M6 21V4M6 5h11l-2.5 3.5L17 12H6" },
  Type: { s: "M5 6.5V5h14v1.5M12 5v14M9 19h6" },
  Flame: { f: "M12 3c1 3.5 5.5 5.5 5.5 10.2A5.5 5.5 0 0 1 12 19a5.5 5.5 0 0 1-5.5-5.8c0-2.2 1.2-3.7 2.5-5 .3 1.6 1 2.3 2 2.6C11 7.6 11.2 5.3 12 3z", s: "M12 3c1 3.5 5.5 5.5 5.5 10.2A5.5 5.5 0 0 1 12 19a5.5 5.5 0 0 1-5.5-5.8c0-2.2 1.2-3.7 2.5-5 .3 1.6 1 2.3 2 2.6C11 7.6 11.2 5.3 12 3z" },
  Heart: { f: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z", s: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" },
  Cloud: { f: "M7 18a4.2 4.2 0 0 1-.7-8.3A5.7 5.7 0 0 1 17.3 8.5 4.8 4.8 0 0 1 17.5 18z", s: "M7 18a4.2 4.2 0 0 1-.7-8.3A5.7 5.7 0 0 1 17.3 8.5 4.8 4.8 0 0 1 17.5 18z" },
  CloudRain: { f: "M7 14.5a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.7 1.3A3.6 3.6 0 0 1 17 14.5z", s: "M7 14.5a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.7 1.3A3.6 3.6 0 0 1 17 14.5zM8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" },
  CircleDot: { f: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", s: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM7.8 10.2a4.6 4.6 0 0 1 3-3" },
  Rocket: { f: "M12 3c3.5 2 5 5.5 4.5 10l-2 2.5h-5L7.5 13C7 8.5 8.5 5 12 3z", s: "M12 3c3.5 2 5 5.5 4.5 10l-2 2.5h-5L7.5 13C7 8.5 8.5 5 12 3zM9.5 15.5L7 19l3-.8M14.5 15.5L17 19l-3-.8", d: [[12, 9.5]] },
  Printer: { f: "M7 14h10v6H7z", s: "M7 9V4h10v5M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H17M7 14h10v6H7z" },
  RotateCcw: { s: "M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5" },
  Award: { f: "M12 3.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", s: "M12 3.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14.5L7.5 21l4.5-2.5 4.5 2.5-1-6.5" },
  CheckCircle2: { f: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", s: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.3 12.3l2.5 2.5 5-5.3" },
  ChevronDown: { s: "M6 9.5l6 6 6-6" },
  HelpCircle: { f: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z", s: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1 1-1.1 1.8", d: [[12, 17]] },
  ArrowUp: { s: "M12 19V5M6 11l6-6 6 6" },
  ArrowRight: { s: "M5 12h14M13 6l6 6-6 6" },
  ArrowLeft: { s: "M19 12H5M11 6l-6 6 6 6" },
  SlidersHorizontal: { s: "M4 7h9M17 7h3M4 17h3M11 17h9M13 5v4M7 15v4" },
  Download: { s: "M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15" },
  Lock: { f: "M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z", s: "M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.5 11V8a3.5 3.5 0 0 1 7 0v3", d: [[12, 15.5]] },
  Accessibility: { s: "M4 6h9M4 10h6M4 14h9M4 18h6M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" },
};
const makeIcon = (name) => {
  const o = ICON_DEFS[name];
  const Icon = ({ className = "w-5 h-5", strokeWidth = 1.75, ...rest }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {o.f && <path d={o.f} fill="currentColor" fillOpacity="0.16" stroke="none" />}
      {o.s && <path d={o.s} />}
      {(o.d || []).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.5" fill="currentColor" stroke="none" />)}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
};
const [Keyboard, Trophy, BookOpen, BarChart3, Gamepad2, Palette, Sparkles, Sprout, Apple, Sun, Moon, Trash2, Volume2, VolumeX, Menu, X, Play, Pause, PauseCircle, Maximize2, GraduationCap, Crown, Clock, Target, Zap, Flag, Type, Flame, Heart, Cloud, CloudRain, CircleDot, Rocket, Printer, RotateCcw, Award, CheckCircle2, ChevronDown, HelpCircle, ArrowUp, ArrowRight, ArrowLeft, SlidersHorizontal, Download, Lock, Accessibility] = ["Keyboard", "Trophy", "BookOpen", "BarChart3", "Gamepad2", "Palette", "Sparkles", "Sprout", "Apple", "Sun", "Moon", "Trash2", "Volume2", "VolumeX", "Menu", "X", "Play", "Pause", "PauseCircle", "Maximize2", "GraduationCap", "Crown", "Clock", "Target", "Zap", "Flag", "Type", "Flame", "Heart", "Cloud", "CloudRain", "CircleDot", "Rocket", "Printer", "RotateCcw", "Award", "CheckCircle2", "ChevronDown", "HelpCircle", "ArrowUp", "ArrowRight", "ArrowLeft", "SlidersHorizontal", "Download", "Lock", "Accessibility"].map(makeIcon);


const STORAGE_KEY = "googiztype_platform_v6";

const THEMES = {
  clean: { id: "clean", name: "Clean Light", badge: "Default", accent: "#1e88e5", preview: "linear-gradient(135deg,#ffffff,#cfe5fb)", page: "#f6f7fb", pageDark: "#0f1220", headerLight: "bg-blue-600 text-white", headerDark: "bg-slate-900 text-blue-200", accentBg: "bg-blue-500 hover:bg-blue-600 text-white", accentTextLight: "text-blue-700", accentTextDark: "text-blue-300" },
  arctic: {
    id: "arctic",
    name: "Arctic Pro",
    badge: "Clean Sky",
    headerLight: "bg-sky-700 text-white",
    headerDark: "bg-slate-900 text-sky-200 border-b border-slate-800",
    accentBg: "bg-amber-400 hover:bg-amber-500 text-slate-950",
    accentTextLight: "text-sky-700",
    accentTextDark: "text-sky-300",
  },
  emerald: {
    id: "emerald",
    name: "Emerald Flow",
    badge: "Fresh Green",
    headerLight: "bg-emerald-700 text-white",
    headerDark: "bg-slate-900 text-emerald-200 border-b border-slate-800",
    accentBg: "bg-emerald-500 hover:bg-emerald-600 text-white",
    accentTextLight: "text-emerald-700",
    accentTextDark: "text-emerald-300",
  },
  obsidian: {
    id: "obsidian",
    name: "Obsidian Gold",
    badge: "Warm Gold",
    headerLight: "bg-slate-900 text-amber-300",
    headerDark: "bg-black text-amber-300 border-b border-amber-500/30",
    accentBg: "bg-amber-400 hover:bg-amber-500 text-slate-950",
    accentTextLight: "text-amber-700",
    accentTextDark: "text-amber-300",
  },
  indigo: {
    id: "indigo",
    name: "Royal Indigo",
    badge: "Classic Blue",
    headerLight: "bg-indigo-700 text-white",
    headerDark: "bg-slate-900 text-indigo-200 border-b border-slate-800",
    accentBg: "bg-indigo-500 hover:bg-indigo-600 text-white",
    accentTextLight: "text-indigo-700",
    accentTextDark: "text-indigo-300",
  },
  paper: {
    id: "paper",
    name: "Soft Paper",
    badge: "Easy on the eyes",
    headerLight: "bg-stone-700 text-stone-50",
    headerDark: "bg-stone-900 text-stone-200 border-b border-stone-800",
    accentBg: "bg-amber-300 hover:bg-amber-400 text-stone-900",
    accentTextLight: "text-stone-700",
    accentTextDark: "text-amber-200",
  },
  sage: {
    id: "sage",
    name: "Calm Sage",
    badge: "Long sessions",
    headerLight: "bg-teal-800 text-teal-50",
    headerDark: "bg-slate-900 text-teal-200 border-b border-slate-800",
    accentBg: "bg-teal-500 hover:bg-teal-600 text-white",
    accentTextLight: "text-teal-800",
    accentTextDark: "text-teal-300",
  },
  dusk: {
    id: "dusk",
    name: "Quiet Dusk",
    badge: "Night practice",
    headerLight: "bg-violet-800 text-violet-50",
    headerDark: "bg-slate-950 text-violet-200 border-b border-slate-800",
    accentBg: "bg-violet-500 hover:bg-violet-600 text-white",
    accentTextLight: "text-violet-800",
    accentTextDark: "text-violet-300",
  },
  aurora: { id: "aurora", name: "Aurora", badge: "Premium", accent: "#0d9488", preview: "linear-gradient(135deg,#14b8a6,#8b5cf6)", page: "linear-gradient(135deg,#ecfeff 0%,#f5f3ff 100%)", pageDark: "linear-gradient(135deg,#042f2e 0%,#1e1b4b 100%)", headerLight: "bg-teal-600 text-white", headerDark: "bg-slate-900 text-teal-200", accentBg: "bg-teal-500 hover:bg-teal-600 text-white", accentTextLight: "text-teal-700", accentTextDark: "text-teal-300" },
  sunrise: { id: "sunrise", name: "Sunrise", badge: "Premium", accent: "#ea580c", preview: "linear-gradient(135deg,#fb923c,#ec4899)", page: "linear-gradient(135deg,#fff7ed 0%,#fdf2f8 100%)", pageDark: "linear-gradient(135deg,#2a1205 0%,#3b0a26 100%)", headerLight: "bg-orange-600 text-white", headerDark: "bg-slate-900 text-orange-200", accentBg: "bg-orange-500 hover:bg-orange-600 text-white", accentTextLight: "text-orange-700", accentTextDark: "text-orange-300" },
  ocean: { id: "ocean", name: "Ocean Glass", badge: "Premium", accent: "#0284c7", preview: "linear-gradient(135deg,#0ea5e9,#6366f1)", page: "linear-gradient(135deg,#f0f9ff 0%,#eef2ff 100%)", pageDark: "linear-gradient(135deg,#06243a 0%,#0f172a 100%)", headerLight: "bg-sky-600 text-white", headerDark: "bg-slate-900 text-sky-200", accentBg: "bg-sky-500 hover:bg-sky-600 text-white", accentTextLight: "text-sky-700", accentTextDark: "text-sky-300" },
  blossom: { id: "blossom", name: "Blossom", badge: "Premium", accent: "#db2777", preview: "linear-gradient(135deg,#f472b6,#a78bfa)", page: "linear-gradient(135deg,#fdf2f8 0%,#faf5ff 100%)", pageDark: "linear-gradient(135deg,#33081e 0%,#1e1038 100%)", headerLight: "bg-pink-600 text-white", headerDark: "bg-slate-900 text-pink-200", accentBg: "bg-pink-500 hover:bg-pink-600 text-white", accentTextLight: "text-pink-700", accentTextDark: "text-pink-300" },
  forest: { id: "forest", name: "Forest Mist", badge: "Premium", accent: "#15803d", preview: "linear-gradient(135deg,#22c55e,#84cc16)", page: "linear-gradient(135deg,#f0fdf4 0%,#ecfccb 100%)", pageDark: "linear-gradient(135deg,#052e16 0%,#14201a 100%)", headerLight: "bg-green-700 text-white", headerDark: "bg-slate-900 text-green-200", accentBg: "bg-green-500 hover:bg-green-600 text-white", accentTextLight: "text-green-700", accentTextDark: "text-green-300" },
  royal: { id: "royal", name: "Royal Gold", badge: "Premium", accent: "#6d28d9", preview: "linear-gradient(135deg,#7c3aed,#f59e0b)", page: "linear-gradient(135deg,#f5f3ff 0%,#fefce8 100%)", pageDark: "linear-gradient(135deg,#1a1033 0%,#2a1a05 100%)", headerLight: "bg-violet-700 text-white", headerDark: "bg-slate-900 text-violet-200", accentBg: "bg-amber-400 hover:bg-amber-500 text-slate-950", accentTextLight: "text-violet-700", accentTextDark: "text-amber-300" },
  midnight: { id: "midnight", name: "Midnight Neon", badge: "Premium", accent: "#0891b2", preview: "linear-gradient(135deg,#0f172a,#22d3ee)", page: "linear-gradient(135deg,#e0f2fe 0%,#e2e8f0 100%)", pageDark: "linear-gradient(135deg,#020617 0%,#0c1a2e 100%)", headerLight: "bg-cyan-700 text-white", headerDark: "bg-slate-950 text-cyan-200", accentBg: "bg-cyan-400 hover:bg-cyan-500 text-slate-950", accentTextLight: "text-cyan-700", accentTextDark: "text-cyan-300" },
};

const THEME_ACCENT = { arctic: "#0369a1", emerald: "#047857", obsidian: "#334155", indigo: "#4338ca", paper: "#57534e", sage: "#0f766e", dusk: "#6d28d9" };

const CURRICULUMS = [
  { label: "Adult Learner", targetWpm: 55, minAcc: 85, level: "All Levels", band: "adult" },
  { label: "Kindergarten", targetWpm: 10, minAcc: 70, level: "Foundations", band: "early" },
  { label: "1st Grade", targetWpm: 14, minAcc: 72, level: "Foundations", band: "early" },
  { label: "2nd Grade", targetWpm: 18, minAcc: 75, level: "Foundations", band: "early" },
  { label: "3rd Grade", targetWpm: 24, minAcc: 78, level: "Foundations", band: "early" },
  { label: "4th Grade", targetWpm: 28, minAcc: 80, level: "Intermediate", band: "mid" },
  { label: "5th Grade", targetWpm: 33, minAcc: 82, level: "Intermediate", band: "mid" },
  { label: "6th Grade", targetWpm: 38, minAcc: 82, level: "Intermediate", band: "mid" },
  { label: "7th Grade", targetWpm: 42, minAcc: 84, level: "Intermediate", band: "mid" },
  { label: "8th Grade", targetWpm: 46, minAcc: 85, level: "Intermediate", band: "mid" },
  { label: "9th Grade", targetWpm: 50, minAcc: 85, level: "Advanced", band: "advanced" },
  { label: "10th Grade", targetWpm: 54, minAcc: 86, level: "Advanced", band: "advanced" },
  { label: "11th Grade", targetWpm: 58, minAcc: 87, level: "Advanced", band: "advanced" },
  { label: "12th Grade", targetWpm: 62, minAcc: 88, level: "Advanced", band: "advanced" },
];

const TEST_MODES = [
  { id: "timed-15s", group: "Timed Tests", label: "0:15 Test", desc: "Quick 15-second speed check", durationSec: 15, wordCount: 35, numericOnly: false },
  { id: "timed-30s", group: "Timed Tests", label: "0:30 Test", desc: "Short 30-second rhythm test", durationSec: 30, wordCount: 55, numericOnly: false },
  { id: "timed-1", group: "Timed Tests", label: "1:00 Test", desc: "Classic 1-minute typing test", durationSec: 60, wordCount: 85, numericOnly: false },
  { id: "timed-2", group: "Timed Tests", label: "2:00 Test", desc: "Steady 2-minute focus test", durationSec: 120, wordCount: 150, numericOnly: false },
  { id: "timed-3", group: "Timed Tests", label: "3:00 Test", desc: "3-minute accuracy & pace check", durationSec: 180, wordCount: 220, numericOnly: false },
  { id: "timed-5", group: "Timed Tests", label: "5:00 Test", desc: "Full 5-minute stamina test", durationSec: 300, wordCount: 360, numericOnly: false },
  { id: "page-1", group: "Page Tests", label: "1 Page Test", desc: "One full page of smooth text", durationSec: null, wordCount: 120, numericOnly: false },
  { id: "page-2", group: "Page Tests", label: "2 Page Test", desc: "Two pages for longer stamina", durationSec: null, wordCount: 240, numericOnly: false },
  { id: "key10-1", group: "10 Key Tests", label: "1:00 10-Key", desc: "1-minute number pad practice", durationSec: 60, wordCount: 90, numericOnly: true },
  { id: "key10-3", group: "10 Key Tests", label: "3:00 10-Key", desc: "3-minute number accuracy test", durationSec: 180, wordCount: 240, numericOnly: true },
];

const TRACK_DEFINITIONS = [
  {
    course: "Learn the Keys 1",
    category: "Home Row & Basics",
    tier: "Beginner",
    objective: "Rest your fingers on F, J, D, K, S, L, A, and ; while tapping Space smoothly.",
    drills: [
      { title: "F, J, and Space", desc: "Start with your index fingers on F and J.", text: "fff jjj fff jjj ff jj jf fj f j f j fff jjj jf fj" },
      { title: "F & J Pairs", desc: "Build easy rhythm with F and J.", text: "ff jj jf fj jff fjj fjf jfj fff jjj jf fj ff jj" },
      { title: "D and K Keys", desc: "Add your middle fingers on D and K.", text: "ddd kkk df kj fd jk ddd kkk dk kd dfk jkd fdk jkf" },
      { title: "S and L Keys", desc: "Bring your ring fingers into play.", text: "sss lll as ;l sa l; sss lll sl ls ask lad fall lass" },
      { title: "A and Semicolon", desc: "Light pinky taps on A and ;.", text: "aaa ;;; a; ;a aa ;; a; ;a ask all lads flask salad" },
      { title: "Full Home Row", desc: "Move smoothly across the home row.", text: "asdf jkl; asdf jkl; fdsa ;lkj sad lad fall ask dad" },
      { title: "Home Row Words", desc: "Form simple words from home row keys.", text: "a sad lad; a flask falls; dad asks al; a fall salad" },
      { title: "Home Row Check", desc: "Practice steady home row accuracy.", text: "all lads ask dad; sad lads fall; a glad lad asks all" },
    ],
  },
  {
    course: "Top & Bottom Reaches",
    category: "Letter Reaches",
    tier: "Beginner",
    objective: "Reach up and down gently and return your fingers to home row.",
    drills: [
      { title: "U, R, and K", desc: "Reach up for U and R with index fingers.", text: "uuu rrr kkk fur ruk kru jur uff rkk fuk kur rur kuk" },
      { title: "D, E, and I", desc: "Practice vowel reaches on E and I.", text: "ddd eee iii die rid kid ire due red kid ride fire deer" },
      { title: "C, G, and N", desc: "Center reaches for everyday words.", text: "ccc ggg nnn can gig nag nice gain sign fine rice nine" },
      { title: "T, S, and L", desc: "Smooth top and home row transitions.", text: "ttt sss lll last list salt tilt tale slit tall fast" },
      { title: "O, B, and A", desc: "Build clean words with O, B, and A.", text: "ooo bbb aaa boat loan slab road bold goal board boat" },
      { title: "V, H, and M", desc: "Bottom and home row finger control.", text: "vvv hhh mmm move have home make calm sham vast math" },
      { title: "Q, W, and P", desc: "Outer edge reaches with calm hands.", text: "qqq www ppp quit wrap pump quick warm paper power" },
      { title: "Z, X, and Y", desc: "Finish all 26 letters with ease.", text: "zzz xxx yyy zero exam yarn lazy next year cozy pixel" },
    ],
  },
  {
    course: "Home + Top & Bottom Combo",
    category: "Row Coordination",
    tier: "Beginner",
    objective: "Combine all rows into natural words and short sentences.",
    drills: [
      { title: "Home + Top Words", desc: "Short words using home and top keys.", text: "fire tire wire hire kite rite took look root pool foot" },
      { title: "Home + Top Phrases", desc: "Everyday phrases with top row letters.", text: "like work tour pure quiet key type a quiet letter out" },
      { title: "Home + Bottom Words", desc: "Short words with bottom row reaches.", text: "band land sand hand man can clam slam flag glad brag" },
      { title: "Home + Bottom Phrases", desc: "Smooth phrases across home and bottom.", text: "add band; glad hand; calm man; black sand can add calm" },
      { title: "Alphabet Warm-Up 1", desc: "Use every letter of the alphabet.", text: "the quick brown fox jumps over the lazy dog near home" },
      { title: "Alphabet Warm-Up 2", desc: "Keep a steady pace across the line.", text: "pack my box with five dozen liquor jugs before night" },
      { title: "Alphabet Warm-Up 3", desc: "Focus on clean accuracy over rush.", text: "sphinx of black quartz judge my vow with steady hands" },
      { title: "Alphabet Warm-Up 4", desc: "Full keyboard flow practice.", text: "waltz bad nymph for quick jigs vex calm typing drills" },
    ],
  },
  {
    course: "Learn the Keys 2",
    category: "Capitals, Numbers & Punctuation",
    tier: "Intermediate",
    objective: "Type capital letters, numbers, and punctuation cleanly.",
    drills: [
      { title: "Shift & Capitals", desc: "Hold Shift with the opposite hand.", text: "Monday Tuesday Wednesday Friday Saturday Sunday April" },
      { title: "Names & Places", desc: "Capitalize names and cities cleanly.", text: "Alice Bob Carol David Elena Frank Dhaka Tokyo Berlin" },
      { title: "Commas & Periods", desc: "Pause naturally at commas and periods.", text: "Stay calm, type steady. Good work, every day! Keep pace." },
      { title: "Apostrophes & Quotes", desc: "Handle contractions and quotes.", text: "It's clear you're building skill; don't rush the keys." },
      { title: "Colons & Questions", desc: "Practice colons, semicolons, and ?.", text: "Ready? Set: focus first; speed follows clean accuracy." },
      { title: "Numbers 1 to 0", desc: "Top row number practice.", text: "12345 67890 10 20 30 40 50 60 70 80 90 100 2026" },
      { title: "Letters & Numbers", desc: "Switch between letters and digits.", text: "a1b2 c3d4 e5f6 g7h8 i9j0 k1l2 m3n4 o5p6 q7r8 s9t0" },
      { title: "Symbols & Signs", desc: "Type common symbols accurately.", text: "user@googiz.com #100 $50 100% [tag] {key} (fn) a_b+c=d" },
    ],
  },
  {
    course: "Common Words & Fluency",
    category: "Word Speed",
    tier: "Intermediate",
    objective: "Build smooth speed with common everyday words.",
    drills: [
      { title: "Everyday Words 1", desc: "Common short words for smooth flow.", text: "the and for are but not you all can had her was one our" },
      { title: "Everyday Words 2", desc: "Keep your eyes on the screen.", text: "out day get has him his how man new now old see two way" },
      { title: "Everyday Words 3", desc: "Steady word-to-word transitions.", text: "who boy did its time very when much come here just like" },
      { title: "Everyday Words 4", desc: "Relax your shoulders and type.", text: "long make many over such take than them well were will" },
      { title: "Everyday Words 5", desc: "Smooth common vocabulary.", text: "with work year your good know most people think into" },
      { title: "Word Pairs", desc: "Two-word rhythm practice.", text: "stay calm; type fast; keep focus; build habit; check work" },
      { title: "Short Phrases", desc: "Three-word smooth phrases.", text: "practice every day; eyes on screen; hands stay light" },
      { title: "Speed Burst", desc: "Light, even word speed.", text: "quick steady clear calm smart clean sharp focus flow" },
    ],
  },
  {
    course: "Sentences & Paragraphs",
    category: "Sentence & Stamina",
    tier: "Intermediate",
    objective: "Type full sentences and short paragraphs with even rhythm.",
    drills: [
      { title: "Daily Sentences 1", desc: "Complete sentences with periods.", text: "Practice makes every keystroke more natural over time." },
      { title: "Daily Sentences 2", desc: "Comfortable posture and steady pace.", text: "Good posture prevents strain during longer typing sessions." },
      { title: "Daily Sentences 3", desc: "Accuracy leads to natural speed.", text: "Focus on accuracy first and speed will follow naturally." },
      { title: "Daily Sentences 4", desc: "Short daily practice works best.", text: "Short daily sessions beat rare marathon practice." },
      { title: "Short Paragraph 1", desc: "Keep an even rhythm across two lines.", text: "Touch typing allows your thoughts to reach the screen smoothly. Keep fingers resting lightly on home row and breathe evenly." },
      { title: "Short Paragraph 2", desc: "Stay calm and type without looking.", text: "Clear writing starts with calm focus. When you type without looking down, you can review ideas as they take shape." },
      { title: "Short Paragraph 3", desc: "Recover smoothly from small typos.", text: "Steady repetition beats tense rushing. If a typo happens, stay composed, fix it cleanly, and keep your tempo." },
      { title: "Short Paragraph 4", desc: "Build lasting typing stamina.", text: "Consistent daily practice turns effort into reliable speed and accuracy across study, work, and creative projects." },
    ],
  },
  {
    course: "Advanced English & Pro",
    category: "Advanced & Workplace",
    tier: "Advanced",
    objective: "Practice longer words, notes, and clear everyday writing.",
    drills: [
      { title: "Clear Vocabulary 1", desc: "Smooth pace with longer words.", text: "Deliberate practice emphasizes precision, awareness, and sustainable pacing over erratic bursts." },
      { title: "Clear Vocabulary 2", desc: "Steady focus across longer lines.", text: "Resilient workflows anticipate edge cases, verify assumptions early, and stay calm under load." },
      { title: "Team Update", desc: "Type a short status note cleanly.", text: "Weekly Update: 42 lessons completed with 96% accuracy; next milestone targets 60 WPM." },
      { title: "Project Notes", desc: "Clear planning lines and punctuation.", text: "Scope defined, milestones scheduled, and local progress storage verified across desktop and mobile." },
      { title: "Skill Review", desc: "Spot tricky reaches and improve.", text: "Consistent error review reveals specific finger reaches that benefit from short targeted drills." },
      { title: "Clear Writing", desc: "Simple, direct sentences.", text: "Strong written communication removes ambiguity while keeping sentences concise and readable." },
      { title: "Progress Summary", desc: "Smooth, accurate phrasing.", text: "Quarterly review confirms steady skill growth with zero sign-up barriers for learners." },
      { title: "Fluent Finish", desc: "Calm speed with high accuracy.", text: "Articulate, accurate, and composed typing supports faster research, coding, and daily writing." },
    ],
  },
  {
    course: "Coding & Tech",
    category: "Programming",
    tier: "Advanced",
    objective: "Practice brackets, quotes, and code lines cleanly.",
    drills: [
      { title: "Variables & Arrows", desc: "Clean code syntax practice.", text: "const calcWpm = (chars, min) => Math.max(0, Math.round((chars / 5) / min));" },
      { title: "List Helpers", desc: "Parentheses and arrow functions.", text: "const passing = scores.filter((s) => s >= 85).map((s) => s * 10);" },
      { title: "Simple Conditions", desc: "Curly braces and comparisons.", text: "if (!targetText || elapsedSec <= 0) { return { wpm: 0, acc: 100 }; }" },
      { title: "Text Templates", desc: "Backticks and placeholders.", text: "const summary = `Speed: ${wpm} WPM | Accuracy: ${acc}%`;" },
      { title: "Object Fields", desc: "Braces and property names.", text: "const { netWpm, accuracy, errors } = computeTypingMetrics(state);" },
      { title: "Markup Tags", desc: "Angle brackets and quotes.", text: '<button type="button" className="px-4 py-2 rounded-xl">Start</button>' },
      { title: "State Updates", desc: "Spread syntax and objects.", text: "setState((prev) => ({ ...prev, xp: prev.xp + earnedXp }));" },
      { title: "Text Cleanup", desc: "Strings and methods.", text: "const cleanText = String(raw ?? '').replace(/\\s+/g, ' ').trim();" },
    ],
  },
  {
    course: "AI Literacy",
    category: "AI & Digital Fluency",
    tier: "Intermediate",
    objective: "Write clear prompts and check answers carefully.",
    drills: [
      { title: "Clear Instructions", desc: "State what you need clearly.", text: "Give context, define the exact output format, and state constraints before asking for help." },
      { title: "Checking Answers", desc: "Double-check facts and details.", text: "Always check facts, numbers, and code logic independently instead of trusting outputs blindly." },
      { title: "Step-by-Step Asking", desc: "Refine your prompt in small steps.", text: "Refine your request step by step when an initial draft is too broad or misses edge cases." },
      { title: "Keeping Data Safe", desc: "Never share private secrets.", text: "Never paste passwords, private keys, or sensitive personal records into online tools." },
      { title: "Learning With AI", desc: "Ask for clear explanations.", text: "Ask for step-by-step explanations and practice questions rather than copying answers." },
      { title: "Knowing Limits", desc: "Spot mistakes early.", text: "AI models predict patterns from training data and can make plausible-sounding mistakes." },
      { title: "Your Judgment First", desc: "Stay in charge of your work.", text: "Use AI to brainstorm and speed up drafts while keeping human judgment in charge." },
      { title: "Good Online Habits", desc: "Be honest and clear.", text: "Cite sources accurately, respect copyright, and communicate transparently." },
    ],
  },
  {
    course: "Cross-Curricular",
    category: "Science, Math & Civics",
    tier: "Intermediate",
    objective: "Type science, math, geography, and everyday topics.",
    drills: [
      { title: "Earth & Space", desc: "Day, night, and Earth's orbit.", text: "Earth rotates once every 24 hours while orbiting the Sun along a nearly circular path." },
      { title: "Numbers & Ratios", desc: "Simple fractions and percentages.", text: "If 3 out of 4 practice drills meet 90% accuracy, your pass rate is 75%." },
      { title: "Places & Land", desc: "Rivers, hills, and coastlines.", text: "Rivers, deltas, mountain ranges, and coastlines shape trade routes and settlements." },
      { title: "Community Care", desc: "Thoughtful everyday citizenship.", text: "Informed citizens compare primary sources, listen carefully, and vote thoughtfully." },
      { title: "Nature & Earth", desc: "Caring for the environment.", text: "Reducing waste, conserving energy, and protecting local habitats help communities thrive." },
      { title: "Looking Back", desc: "Learning from past records.", text: "Historians examine multiple records from a period to understand cause and effect." },
      { title: "Healthy Breaks", desc: "Rest your eyes and posture.", text: "Taking short eye and posture breaks every 20 to 30 minutes prevents fatigue." },
      { title: "Connecting Ideas", desc: "Link topics across subjects.", text: "Connecting ideas across science, language, and technology deepens real understanding." },
    ],
  },
  {
    course: "Creative Writing",
    category: "Narrative & Voice",
    tier: "Intermediate",
    objective: "Write smooth scenes, actions, and dialogue.",
    drills: [
      { title: "Morning Scene", desc: "Set a calm scene in words.", text: "Early morning light slanted across the wooden desk as rain tapped the window." },
      { title: "Starting Out", desc: "Describe a simple action.", text: "Maya closed her notebook, took a slow breath, and stepped onto the quiet platform." },
      { title: "Talking Characters", desc: "Practice quotation marks.", text: '"Did you finish the map?" "Almost—just one more ridge to trace."' },
      { title: "Sights & Sounds", desc: "Bring a place to life.", text: "Warm cedar scent, distant chimes, and crisp autumn air filled the courtyard." },
      { title: "Quiet Mystery", desc: "Build gentle suspense.", text: "Footsteps echoed down the corridor, paused outside the door, and faded away." },
      { title: "Sentence Rhythm", desc: "Mix short and long lines.", text: "Short sentences speed up action; longer clauses let a quiet moment breathe." },
      { title: "Polishing Lines", desc: "Keep writing crisp and clear.", text: "Trim filler words so every verb carries clear weight in the story." },
      { title: "Ending a Scene", desc: "Wrap up a moment smoothly.", text: "By dusk the puzzle clicked into place, leaving a calm sense of discovery." },
    ],
  },
  {
    course: "Digital Citizenship",
    category: "Safety & Ethics",
    tier: "Beginner",
    objective: "Build safe, kind, and smart habits online.",
    drills: [
      { title: "Strong Passwords", desc: "Use long, memorable passphrases.", text: "Use long, unique passphrases made of unrelated words rather than easy guesses." },
      { title: "Safe Links", desc: "Check before you click.", text: "Check sender addresses carefully and avoid clicking urgent links in unexpected messages." },
      { title: "Extra Protection", desc: "Turn on two-step verification.", text: "Turn on two-factor authentication wherever available to protect important accounts." },
      { title: "Sharing Wisely", desc: "Pause before posting online.", text: "Posts and shares can stay visible longer than expected, so pause before publishing." },
      { title: "Kind Replies", desc: "Keep online talks respectful.", text: "Disagree with ideas respectfully and avoid piling on or sharing private details." },
      { title: "True or False?", desc: "Check unfamiliar claims.", text: "Verify unfamiliar claims across reliable sources before sharing them with others." },
      { title: "App Updates", desc: "Keep software up to date.", text: "Install security updates promptly so browsers and devices stay protected." },
      { title: "Healthy Balance", desc: "Balance screens and real life.", text: "Balance online learning and games with offline rest, movement, and sleep." },
    ],
  },
  {
    course: "Test Prep & Mastery",
    category: "Timed Exam Readiness",
    tier: "Advanced",
    objective: "Build calm speed and high accuracy for tests.",
    drills: [
      { title: "Warm-Up", desc: "Loosen up before a test.", text: "Warm up fingers with even, unhurried strokes before starting a timed evaluation." },
      { title: "Stay Calm", desc: "Move past one slip easily.", text: "Do not let one mistyped character throw off the next five words." },
      { title: "Even Beat", desc: "Keep a steady rhythm.", text: "Aim for a steady metronome-like pace rather than sprinting and stalling." },
      { title: "Look Ahead", desc: "Read slightly ahead of cursor.", text: "Glance two or three words ahead of your cursor to smooth transitions." },
      { title: "Clean Marks", desc: "Watch commas and periods.", text: "Watch commas, periods, and capitals closely when accuracy counts most." },
      { title: "Exact Numbers", desc: "Check digits carefully.", text: "Double-check digits and decimals so numbers match the prompt exactly." },
      { title: "Strong Finish", desc: "Stay relaxed to the end.", text: "Maintain clean posture and light finger pressure all the way to the final line." },
      { title: "Final Drill", desc: "Smooth, confident typing.", text: "Accurate typing is a lifelong tool: calm hands, sharp focus, and steady progress." },
    ],
  },
];


function seededRandom(seed) {
  let x = seed;
  return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; };
}
const POOLS = {
  a: "cat dog sun map pen hat red big run sit cup bed fun jump play book tree milk fish rain star moon ball home kite frog duck cake rock sand wind".split(" "),
  b: "garden window friend family school teacher yellow purple orange simple bridge animal planet pencil basket winter summer rocket forest river market button silver camera pocket morning island".split(" "),
  c: "adventure question discover practice mountain language computer treasure kitchen weather painting library science history customer progress evening machine software journey chocolate telescope reasonable".split(" "),
  d: "analysis evidence strategy capacity resource perspective framework consequence significant community environment development communication responsibility opportunity organization technology information experience".split(" "),
};
const SENTS = {
  a: ["The cat sat on the mat.", "I can see a big red sun.", "My dog likes to run and jump.", "We play ball in the park.", "A frog sat on a log.", "Mom made a warm cake."],
  b: ["The children walked to school together.", "A small boat floated across the quiet river.", "She packed a basket for the summer picnic.", "Our teacher read a story about a brave rabbit.", "The market opens early on Saturday mornings.", "He drew a picture of the old bridge."],
  c: ["Practice every day, and your fingers will remember the path.", "The library was quiet, so we studied until the evening.", "When the weather cleared, the group continued its journey.", "A careful writer checks each sentence before sharing it.", "Good questions often lead to better discoveries.", "The software update fixed several small problems."],
  d: ["Clear communication depends on accuracy, patience, and steady practice.", "Strong evidence supports a persuasive argument, even when opinions differ.", "Technology gives every community new opportunities to learn and share information.", "A thoughtful strategy balances available resources with realistic goals.", "Responsible users protect their information and respect the work of others.", "Consistent habits, not sudden effort, create lasting improvement."],
};
const gradeBand = (g) => (g <= 2 ? "a" : g <= 5 ? "ab" : g <= 8 ? "bc" : "cd");
function buildGradeTrack(label, g, tier) {
  const rnd = seededRandom(g * 97 + 13);
  const keys = gradeBand(g).split("");
  const words = keys.flatMap((k) => POOLS[k]);
  const sents = keys.flatMap((k) => SENTS[k]);
  const take = (arr, n) => Array.from({ length: n }, () => arr[Math.floor(rnd() * arr.length)]);
  const scale = g <= 2 ? 0.6 : 1;
  const w = (n) => take(words, Math.max(5, Math.round(n * scale))).join(" ");
  const sn = (n) => take(sents, Math.max(1, Math.round(n * scale))).join(" ");
  const num = () => take(words, 6).map((x) => `${Math.floor(rnd() * 900) + 10} ${x}`).join(" ");
  const long = [...words].sort((a, b) => b.length - a.length).slice(0, 12);
  const drills = [
    ["Warm-Up Words", "Relax your hands and type each word calmly.", w(14)],
    ["Short Sentences", "Type full sentences with spaces and periods.", sn(3)],
    ["Capital Letters", "Hold Shift with the opposite hand.", w(12).replace(/\b\w/g, (c) => c.toUpperCase())],
    ["Punctuation Practice", "Type commas and periods cleanly.", take(words, 4).join(", ") + ". " + take(words, 4).join(", ") + "."],
    ["Number Row", "Reach up for the numbers and come back home.", g <= 1 ? "1 2 3 4 5 1 2 3 4 5 12 23 34 45" : num()],
    ["Accuracy Focus", "Go slowly. Accuracy first, speed later.", take(long, 8).join(" ")],
    ["Speed Builder", "Keep a steady rhythm and do not look down.", w(26)],
    ["Paragraph Flow", "Type a longer passage without stopping.", sn(4)],
    ["Mixed Review", "Words, numbers and sentences together.", `${w(8)} ${g <= 1 ? "" : num()} ${sn(1)}`.replace(/\s+/g, " ").trim()],
    ["Grade Assessment", "Show what you have learned in this grade.", sn(5)],
  ].map(([title, desc, text]) => ({ title, desc, text }));
  return { course: `${label} Typing`, category: `${label} Track`, tier, grades: [label], objective: `Typing practice made for ${label}. Keep a steady rhythm and relaxed hands.`, drills };
}
const GRADE_TRACKS = [
  ...[["Kindergarten", 0, "Beginner"], ["1st Grade", 1, "Beginner"], ["2nd Grade", 2, "Beginner"], ["3rd Grade", 3, "Beginner"], ["4th Grade", 4, "Intermediate"], ["5th Grade", 5, "Intermediate"], ["6th Grade", 6, "Intermediate"], ["7th Grade", 7, "Intermediate"], ["8th Grade", 8, "Intermediate"], ["9th Grade", 9, "Advanced"], ["10th Grade", 10, "Advanced"], ["11th Grade", 11, "Advanced"], ["12th Grade", 12, "Advanced"]].map(([l, g, t]) => buildGradeTrack(l, g, t)),
  ...["Professional Typing", "Email and Office Writing", "Numbers and Symbols"].map((name, i) => {
    const t = buildGradeTrack("Adult Learner", 10 + i, "Advanced");
    const sym = (rnd) => ["@", "#", "$", "%", "&", "*", "(", ")", "-", "+"][Math.floor(rnd() * 10)];
    const r = seededRandom(500 + i);
    if (i === 2) t.drills = t.drills.map((d) => ({ ...d, text: d.text.split(" ").map((x, k) => (k % 3 === 0 ? x + sym(r) + Math.floor(r() * 90 + 10) : x)).join(" ") }));
    return { ...t, course: name, category: "Adult Track" };
  }),
];

const LESSONS_CATALOG = [...TRACK_DEFINITIONS, ...GRADE_TRACKS].map((track, tIdx) => ({
  id: `track-${tIdx + 1}`,
  category: track.category,
  tier: track.tier,
  course: track.course,
  objective: track.objective,
  grades: track.grades,
  items: track.drills.map((d, dIdx) => {
    const words = d.text.trim().split(/\s+/);
    const reviewSlice = words.slice(0, Math.max(4, Math.min(8, words.length))).join(" ");
    const assessmentSlice = [...words].reverse().slice(0, Math.min(10, words.length)).join(" ");
    return {
      id: `t${tIdx + 1}-l${dIdx + 1}`,
      num: dIdx + 1,
      section: `${track.course} • ${track.category}`,
      title: d.title,
      desc: d.desc,
      intro: track.objective,
      drill: d.text,
      review: `Review: ${reviewSlice}`,
      assessment: `Quiz Check: ${assessmentSlice}`,
      minAccuracy: track.tier === "Beginner" ? 75 : track.tier === "Intermediate" ? 80 : 85,
    };
  }),
}));

const TOTAL_CURRICULUM_LESSONS = LESSONS_CATALOG.reduce((sum, g) => sum + g.items.length, 0);

const SAMPLE_WORDS = [
  "typing", "speed", "accuracy", "practice", "keyboard", "steady", "rhythm", "focus",
  "finger", "position", "home", "row", "smooth", "motion", "clear", "mind", "build",
  "skill", "daily", "progress", "learn", "grow", "fast", "clean", "word", "line",
  "check", "goal", "time", "score", "smart", "habit", "flow", "calm", "reach",
];

const PARAGRAPH_POOL = [
  "Consistent daily practice builds lasting muscle memory on the keyboard. Keep your wrists relaxed, rest your fingers lightly on the home row, and let accuracy guide your speed.",
  "Good digital communication depends on clear thinking and accurate writing. Steady typing rhythm helps you stay focused without looking down at the keys.",
  "Short daily drills reinforce finger pathways faster than occasional long sessions. Pause briefly if your shoulders tense up and return to a calm pace.",
  "Accurate typing reduces editing time across essays, notes, reports, and everyday messages. Watch punctuation marks and capitals carefully as speed increases.",
];

const CODE_SAMPLES = [
  "const calcWpm = (chars, errors, sec) => Math.max(0, Math.round(((chars / 5) - errors) / Math.max(sec / 60, 1 / 60)));",
  "function accuracy(correct, total) { return total === 0 ? 100 : Math.max(0, Math.min(100, Math.round((correct / total) * 100))); }",
];

const ACHIEVEMENTS_CATALOG = [
  {
    id: "first-lesson",
    name: "First Lesson",
    description: "Finish your first lesson cleanly.",
    badge: "Starter",
    reward: "+100 XP",
    check: (ctx) => ctx.completedLessonsCount >= 1,
  },
  {
    id: "ten-lessons",
    name: "10 Lessons Done",
    description: "Complete 10 lessons.",
    badge: "Bronze",
    reward: "+250 XP",
    check: (ctx) => ctx.completedLessonsCount >= 10,
  },
  {
    id: "thirty-lessons",
    name: "30 Lessons Done",
    description: "Complete 30 lessons.",
    badge: "Silver",
    reward: "+500 XP",
    check: (ctx) => ctx.completedLessonsCount >= 30,
  },
  {
    id: "fifty-lessons",
    name: "50 Lessons Done",
    description: "Complete 50 lessons.",
    badge: "Gold",
    reward: "+800 XP",
    check: (ctx) => ctx.completedLessonsCount >= 50,
  },
  {
    id: "first-test",
    name: "First Test",
    description: "Complete a typing speed test.",
    badge: "Timer",
    reward: "+150 XP",
    check: (ctx) => ctx.sessions.length >= 1,
  },
  {
    id: "speed-35",
    name: "35 WPM Speed",
    description: "Reach 35 WPM in a test.",
    badge: "Pace I",
    reward: "+200 XP",
    check: (ctx) => ctx.sessions.some((s) => s.wpm >= 35),
  },
  {
    id: "speed-60",
    name: "60 WPM Speed",
    description: "Reach 60 WPM in a test.",
    badge: "Pace II",
    reward: "+400 XP",
    check: (ctx) => ctx.sessions.some((s) => s.wpm >= 60),
  },
  {
    id: "acc-95",
    name: "95% Accuracy",
    description: "Score 95% or higher accuracy.",
    badge: "Accuracy",
    reward: "+250 XP",
    check: (ctx) => ctx.sessions.some((s) => s.acc >= 95),
  },
  {
    id: "streak-3d",
    name: "3-Day Streak",
    description: "Practice 3 days in a row.",
    badge: "Daily",
    reward: "+200 XP",
    check: (ctx) => ctx.currentDayStreak >= 3 || ctx.longestDayStreak >= 3,
  },
  {
    id: "streak-2w",
    name: "2-Week Streak",
    description: "Practice across 2 weeks in a row.",
    badge: "Weekly",
    reward: "+450 XP",
    check: (ctx) => ctx.currentWeekStreak >= 2 || ctx.longestWeekStreak >= 2,
  },
  {
    id: "arcade-5",
    name: "5 Game Rounds",
    description: "Play 5 typing game rounds.",
    badge: "Arcade",
    reward: "+200 XP",
    check: (ctx) => ctx.gamesPlayed >= 5,
  },
  {
    id: "xp-1000",
    name: "1,000 XP",
    description: "Earn 1,000 XP from practice.",
    badge: "Milestone",
    reward: "Title: Dedicated Learner",
    check: (ctx) => ctx.xp >= 1000,
  },
];

const FAQ_ITEMS = [
  {
    q: "Is GOOGIZ Typing free without signing up?",
    a: "Yes. Every lesson, test, game, and theme is free with no account needed. Your progress stays in your browser on this device.",
  },
  {
    q: "How do speed and accuracy work?",
    a: "Speed (WPM) and accuracy (%) are calculated from what you type and how clean your keystrokes are.",
  },
  {
    q: "How do I get a course certificate?",
    a: "Finish all lessons in a course with good accuracy, then click Certificate to view and print it.",
  },
];

const KEYBOARD_ROWS = [
  [
    { top: "~", bot: "`", w: "w-11", hand: "left" },
    { top: "!", bot: "1", w: "w-11", hand: "left" },
    { top: "@", bot: "2", w: "w-11", hand: "left" },
    { top: "#", bot: "3", w: "w-11", hand: "left" },
    { top: "$", bot: "4", w: "w-11", hand: "left" },
    { top: "%", bot: "5", w: "w-11", hand: "left" },
    { top: "^", bot: "6", w: "w-11", hand: "right" },
    { top: "&", bot: "7", w: "w-11", hand: "right" },
    { top: "*", bot: "8", w: "w-11", hand: "right" },
    { top: "(", bot: "9", w: "w-11", hand: "right" },
    { top: ")", bot: "0", w: "w-11", hand: "right" },
    { top: "_", bot: "-", w: "w-11", hand: "right" },
    { top: "+", bot: "=", w: "w-11", hand: "right" },
    { top: "delete", bot: "⌫", w: "w-20", hand: "right" },
  ],
  [
    { top: "tab", bot: "↹", w: "w-16", hand: "left" },
    { top: "Q", bot: "q", w: "w-11", hand: "left" },
    { top: "W", bot: "w", w: "w-11", hand: "left" },
    { top: "E", bot: "e", w: "w-11", hand: "left" },
    { top: "R", bot: "r", w: "w-11", hand: "left" },
    { top: "T", bot: "t", w: "w-11", hand: "left" },
    { top: "Y", bot: "y", w: "w-11", hand: "right" },
    { top: "U", bot: "u", w: "w-11", hand: "right" },
    { top: "I", bot: "i", w: "w-11", hand: "right" },
    { top: "O", bot: "o", w: "w-11", hand: "right" },
    { top: "P", bot: "p", w: "w-11", hand: "right" },
    { top: "{", bot: "[", w: "w-11", hand: "right" },
    { top: "}", bot: "]", w: "w-11", hand: "right" },
    { top: "|", bot: "\\", w: "w-14", hand: "right" },
  ],
  [
    { top: "caps lock", bot: "⇪", w: "w-20", hand: "left" },
    { top: "A", bot: "a", w: "w-11", hand: "left" },
    { top: "S", bot: "s", w: "w-11", hand: "left" },
    { top: "D", bot: "d", w: "w-11", hand: "left" },
    { top: "F", bot: "f", w: "w-11", hand: "left" },
    { top: "G", bot: "g", w: "w-11", hand: "left" },
    { top: "H", bot: "h", w: "w-11", hand: "right" },
    { top: "J", bot: "j", w: "w-11", hand: "right" },
    { top: "K", bot: "k", w: "w-11", hand: "right" },
    { top: "L", bot: "l", w: "w-11", hand: "right" },
    { top: ":", bot: ";", w: "w-11", hand: "right" },
    { top: "\"", bot: "'", w: "w-11", hand: "right" },
    { top: "enter", bot: "⏎", w: "w-20", hand: "right" },
  ],
  [
    { top: "shift", bot: "⇧", w: "w-24", hand: "left" },
    { top: "Z", bot: "z", w: "w-11", hand: "left" },
    { top: "X", bot: "x", w: "w-11", hand: "left" },
    { top: "C", bot: "c", w: "w-11", hand: "left" },
    { top: "V", bot: "v", w: "w-11", hand: "left" },
    { top: "B", bot: "b", w: "w-11", hand: "left" },
    { top: "N", bot: "n", w: "w-11", hand: "right" },
    { top: "M", bot: "m", w: "w-11", hand: "right" },
    { top: "<", bot: ",", w: "w-11", hand: "right" },
    { top: ">", bot: ".", w: "w-11", hand: "right" },
    { top: "?", bot: "/", w: "w-11", hand: "right" },
    { top: "⇧", bot: "shift", w: "w-24", hand: "right" },
  ],
  [
    { top: "ctrl", bot: "", w: "w-14", hand: "left" },
    { top: "alt", bot: "", w: "w-14", hand: "left" },
    { top: "cmd", bot: "", w: "w-16", hand: "left" },
    { top: "SPACE", bot: "", w: "flex-1", hand: "both" },
    { top: "cmd", bot: "", w: "w-16", hand: "right" },
    { top: "alt", bot: "", w: "w-14", hand: "right" },
    { top: "ctrl", bot: "", w: "w-14", hand: "right" },
  ],
];

const FINGER_MAP = {
  "1": { hand: "left", finger: "pinky", label: "Left Pinky → 1", keyX: 88, keyY: 24 },
  q: { hand: "left", finger: "pinky", label: "Left Pinky → Q", keyX: 112, keyY: 58 },
  a: { hand: "left", finger: "pinky", label: "Left Pinky → A", keyX: 122, keyY: 92 },
  z: { hand: "left", finger: "pinky", label: "Left Pinky → Z", keyX: 138, keyY: 126 },
  "2": { hand: "left", finger: "ring", label: "Left Ring → 2", keyX: 134, keyY: 24 },
  w: { hand: "left", finger: "ring", label: "Left Ring → W", keyX: 158, keyY: 58 },
  s: { hand: "left", finger: "ring", label: "Left Ring → S", keyX: 168, keyY: 92 },
  x: { hand: "left", finger: "ring", label: "Left Ring → X", keyX: 184, keyY: 126 },
  "3": { hand: "left", finger: "middle", label: "Left Middle → 3", keyX: 180, keyY: 24 },
  e: { hand: "left", finger: "middle", label: "Left Middle → E", keyX: 204, keyY: 58 },
  d: { hand: "left", finger: "middle", label: "Left Middle → D", keyX: 214, keyY: 92 },
  c: { hand: "left", finger: "middle", label: "Left Middle → C", keyX: 230, keyY: 126 },
  "4": { hand: "left", finger: "index", label: "Left Index → 4", keyX: 226, keyY: 24 },
  "5": { hand: "left", finger: "index", label: "Left Index → 5", keyX: 272, keyY: 24 },
  r: { hand: "left", finger: "index", label: "Left Index → R", keyX: 250, keyY: 58 },
  t: { hand: "left", finger: "index", label: "Left Index → T", keyX: 296, keyY: 58 },
  f: { hand: "left", finger: "index", label: "Left Index → F", keyX: 260, keyY: 92 },
  g: { hand: "left", finger: "index", label: "Left Index → G", keyX: 306, keyY: 92 },
  v: { hand: "left", finger: "index", label: "Left Index → V", keyX: 276, keyY: 126 },
  b: { hand: "left", finger: "index", label: "Left Index → B", keyX: 322, keyY: 126 },
  " ": { hand: "right", finger: "thumb", label: "Thumb → Spacebar", keyX: 350, keyY: 160 },
  "6": { hand: "right", finger: "index", label: "Right Index → 6", keyX: 318, keyY: 24 },
  "7": { hand: "right", finger: "index", label: "Right Index → 7", keyX: 364, keyY: 24 },
  y: { hand: "right", finger: "index", label: "Right Index → Y", keyX: 342, keyY: 58 },
  u: { hand: "right", finger: "index", label: "Right Index → U", keyX: 388, keyY: 58 },
  h: { hand: "right", finger: "index", label: "Right Index → H", keyX: 352, keyY: 92 },
  j: { hand: "right", finger: "index", label: "Right Index → J", keyX: 398, keyY: 92 },
  n: { hand: "right", finger: "index", label: "Right Index → N", keyX: 368, keyY: 126 },
  m: { hand: "right", finger: "index", label: "Right Index → M", keyX: 414, keyY: 126 },
  "8": { hand: "right", finger: "middle", label: "Right Middle → 8", keyX: 410, keyY: 24 },
  i: { hand: "right", finger: "middle", label: "Right Middle → I", keyX: 434, keyY: 58 },
  k: { hand: "right", finger: "middle", label: "Right Middle → K", keyX: 444, keyY: 92 },
  ",": { hand: "right", finger: "middle", label: "Right Middle → Comma", keyX: 460, keyY: 126 },
  "9": { hand: "right", finger: "ring", label: "Right Ring → 9", keyX: 456, keyY: 24 },
  o: { hand: "right", finger: "ring", label: "Right Ring → O", keyX: 480, keyY: 58 },
  l: { hand: "right", finger: "ring", label: "Right Ring → L", keyX: 490, keyY: 92 },
  ".": { hand: "right", finger: "ring", label: "Right Ring → Period", keyX: 506, keyY: 126 },
  "0": { hand: "right", finger: "pinky", label: "Right Pinky → 0", keyX: 502, keyY: 24 },
  p: { hand: "right", finger: "pinky", label: "Right Pinky → P", keyX: 526, keyY: 58 },
  ";": { hand: "right", finger: "pinky", label: "Right Pinky → Semicolon", keyX: 536, keyY: 92 },
  "'": { hand: "right", finger: "pinky", label: "Right Pinky → Quote", keyX: 582, keyY: 92 },
  "/": { hand: "right", finger: "pinky", label: "Right Pinky → Slash", keyX: 552, keyY: 126 },
};

const DEFAULT_STATE = {
  darkMode: false,
  highContrast: false,
  dyslexiaFont: false,
  handFocus: "both",
  curriculum: "8th Grade",
  themeId: "clean",
  petName: "Sprout",
  showHandsGuide: true,
  stopOnError: false,
  soundEnabled: true,
  physicalKeyboard: false,
  kbMode: "auto",
  kbDetected: false,
  soundProfile: "mechanical",
  xp: 0,
  dailyGoalSec: 900,
  todaySec: 0,
  totalSec: 0,
  totalChars: 0,
  gamesPlayed: 0,
  gameBestScores: {
    sprint: 0,
    race: 0,
    challenge: 0,
    rain: 0,
    hunter: 0,
    bubble: 0,
  },
  currentDayStreak: 0,
  longestDayStreak: 0,
  currentWeekStreak: 0,
  longestWeekStreak: 0,
  lastActiveDate: "",
  activeWeeks: [],
  problemKeys: {},
  lessonProgress: {},
  sessions: [],
};

function getLocalDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getLocalWeekKey(dateObj = new Date()) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayNum = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getCalendarDayDiff(prevDateKey, currDateKey) {
  if (!prevDateKey || !currDateKey) return null;
  const [py, pm, pd] = prevDateKey.split("-").map(Number);
  const [cy, cm, cd] = currDateKey.split("-").map(Number);
  const a = new Date(py, pm - 1, pd).getTime();
  const b = new Date(cy, cm - 1, cd).getTime();
  return Math.round((b - a) / 86400000);
}

function computeWeekStreakFromList(weeksArr) {
  if (!Array.isArray(weeksArr) || weeksArr.length === 0) return { current: 0, longest: 0 };
  const sorted = Array.from(new Set(weeksArr)).sort();
  const toWeekIndex = (wkStr) => {
    const [yr, wkPart] = wkStr.split("-W");
    return Number(yr) * 53 + Number(wkPart);
  };
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (toWeekIndex(sorted[i]) - toWeekIndex(sorted[i - 1]) === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }
  const currWeekIdx = toWeekIndex(getLocalWeekKey());
  const lastWeekIdx = toWeekIndex(sorted[sorted.length - 1]);
  const current = currWeekIdx - lastWeekIdx <= 1 ? run : 0;
  return { current, longest };
}

function normalizeTextValue(val) {
  if (Array.isArray(val)) return val.map((v) => String(v ?? "")).join(" ");
  if (val === null || val === undefined) return "";
  return String(val).replace(/\r\n?/g, " ").replace(/\s+/g, " ");
}

function adaptTextToCurriculum(rawText, curriculumObj) {
  const clean = normalizeTextValue(rawText).trim();
  if (!clean) return "";
  const words = clean.split(/\s+/);
  if (curriculumObj.band === "early") {
    return words.slice(0, Math.min(8, words.length)).join(" ");
  }
  if (curriculumObj.band === "mid") {
    return words.slice(0, Math.min(14, words.length)).join(" ");
  }
  return clean;
}

const PUNCT_LINES = [
  "Well, it was late; however, nobody wanted to leave.",
  '"Are you ready?" she asked. "Yes," he said, "let\'s begin!"',
  "Bring three things: a pencil, a notebook, and a bottle of water.",
  "It's a long road (about 12 miles), but the view is worth it.",
  "First, stir the mixture; second, let it cool; finally, serve it.",
  "Wait... did you hear that? No, it was only the wind!",
  "The team's goal, to finish early, was reached at 4:30 p.m.",
  "Dr. Lee's talk, 'Small Habits,' starts at 9:15 on Friday.",
];

function generatePromptText(wordCount, numericOnly = false, contentStyle = "paragraphs", customText = "", curriculumObj = CURRICULUMS[0]) {
  if (contentStyle === "custom" && customText.trim()) {
    return normalizeTextValue(customText).trim();
  }
  if (numericOnly) {
    const blocks = [];
    for (let i = 0; i < wordCount; i++) {
      const len = curriculumObj.band === "early" ? 2 : (i % 4) + 2;
      let num = "";
      for (let j = 0; j < len; j++) num += Math.floor(Math.random() * 10);
      blocks.push(num);
    }
    return blocks.join(" ");
  }
  if (contentStyle === "numbers") {
    return Array.from({ length: Math.max(20, wordCount) }, () => String(Math.floor(Math.random() * 10 ** (3 + Math.floor(Math.random() * 4))))).join(" ");
  }
  if (contentStyle === "punctuation") {
    const lines = PUNCT_LINES.slice().sort(() => Math.random() - 0.5);
    return Array.from({ length: Math.max(4, Math.ceil(wordCount / 10)) }, (_, i) => lines[i % lines.length]).join(" ");
  }
  if (contentStyle === "sentences") {
    const all = PARAGRAPH_POOL.join(" ").split(/(?<=[.!?])\s+/);
    return Array.from({ length: Math.max(3, Math.ceil(wordCount / 10)) }, () => all[Math.floor(Math.random() * all.length)]).join(" ");
  }
  if (contentStyle === "code") {
    const repeats = Math.max(1, Math.ceil(wordCount / 22));
    return Array.from({ length: repeats }, (_, i) => CODE_SAMPLES[i % CODE_SAMPLES.length]).join(" ");
  }
  if (contentStyle === "paragraphs") {
    const targetWords = curriculumObj.band === "early" ? Math.min(wordCount, 45) : wordCount;
    const chunks = [];
    let currentWords = 0;
    let idx = 0;
    while (currentWords < targetWords && idx < 30) {
      const p = PARAGRAPH_POOL[idx % PARAGRAPH_POOL.length];
      chunks.push(p);
      currentWords += p.split(/\s+/).length;
      idx += 1;
    }
    return chunks.join(" ");
  }
  const adjustedCount = curriculumObj.band === "early" ? Math.min(wordCount, 28) : wordCount;
  return Array.from({ length: adjustedCount }, () => SAMPLE_WORDS[Math.floor(Math.random() * SAMPLE_WORDS.length)]).join(" ");
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function computeKeystrokeMetrics({
  typed,
  targetText,
  elapsedSec,
  totalKeystrokes = 0,
  correctKeystrokes = 0,
  incorrectKeystrokes = 0,
  correctedErrors = 0,
}) {
  const safeTyped = normalizeTextValue(typed);
  const safeTarget = normalizeTextValue(targetText);
  const typedLen = safeTyped.length;
  const safeSec = Math.max(1, Number(elapsedSec) || 0);
  const minutes = safeSec / 60;

  let uncorrectedErrors = 0;
  let matchingChars = 0;
  for (let i = 0; i < typedLen; i++) {
    if (i < safeTarget.length && safeTyped[i] === safeTarget[i]) {
      matchingChars += 1;
    } else {
      uncorrectedErrors += 1;
    }
  }

  const effectiveKeystrokes = Math.max(totalKeystrokes, typedLen);
  const grossWpm = effectiveKeystrokes > 0 ? Math.max(0, Math.round(effectiveKeystrokes / 5 / minutes)) : 0;
  const netWpm =
    typedLen > 0
      ? Math.max(0, Math.round((matchingChars / 5 - uncorrectedErrors) / minutes))
      : 0;

  const totalAttemptsForAcc = Math.max(1, correctKeystrokes + incorrectKeystrokes);
  const acc =
    effectiveKeystrokes > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((totalAttemptsForAcc - incorrectKeystrokes * 0.5 - uncorrectedErrors * 0.5) / totalAttemptsForAcc) * 100)
          )
        )
      : 100;

  return {
    grossWpm,
    netWpm,
    acc,
    errors: uncorrectedErrors,
    uncorrectedErrors,
    correctedErrors,
    correctKeystrokes,
    incorrectKeystrokes,
  };
}

function evaluateRunnerCompletion(prevState, runnerObj, currentCurriculumObj, selectedCourse, forceFinish) {
  const safeTyped = normalizeTextValue(runnerObj.typed);
  const safeTarget = normalizeTextValue(runnerObj.targetText);
  const typedLen = safeTyped.length;
  const elapsedSec = Math.max(0, Number(runnerObj.elapsedSec) || 0);
  const completedAll = safeTarget.length > 0 && typedLen >= safeTarget.length;
  const completionRatio = safeTarget.length > 0 ? Math.min(1, typedLen / safeTarget.length) : 0;

  const metrics = computeKeystrokeMetrics({
    typed: safeTyped,
    targetText: safeTarget,
    elapsedSec,
    totalKeystrokes: runnerObj.totalKeystrokes || typedLen,
    correctKeystrokes: runnerObj.correctKeystrokes || 0,
    incorrectKeystrokes: runnerObj.incorrectKeystrokes || 0,
    correctedErrors: runnerObj.correctedErrors || 0,
  });

  const hasMeaningfulEffort = typedLen > 0 && (completedAll || (forceFinish && elapsedSec >= 3 && typedLen >= 6));
  if (!hasMeaningfulEffort) {
    return {
      canFinalize: false,
      nextState: prevState,
      resultSummary: null,
      notice: "Type a bit more of the text first so your progress can be saved.",
    };
  }

  const effectiveSec = Math.max(1, elapsedSec);
  const todayKey = getLocalDateKey();
  const weekKey = getLocalWeekKey();
  const isSameDay = prevState.lastActiveDate === todayKey;
  const dayDiff = getCalendarDayDiff(prevState.lastActiveDate, todayKey);

  const nextDayStreak = !prevState.lastActiveDate
    ? 1
    : isSameDay
    ? Math.max(1, prevState.currentDayStreak || 1)
    : dayDiff === 1
    ? (prevState.currentDayStreak || 0) + 1
    : 1;

  const nextWeeks = Array.from(new Set([...(prevState.activeWeeks || []), weekKey]));
  const weekStats = computeWeekStreakFromList(nextWeeks);

  const nextProblemKeys = { ...(prevState.problemKeys || {}) };
  for (let i = 0; i < typedLen; i++) {
    if (safeTyped[i] !== safeTarget[i]) {
      const badChar = safeTarget[i] || " ";
      nextProblemKeys[badChar] = (nextProblemKeys[badChar] || 0) + 1;
    }
  }

  const minAccReq = runnerObj.minAccuracy || currentCurriculumObj.minAcc || 75;
  const nextLessonProgress = { ...(prevState.lessonProgress || {}) };
  let lessonPassed = false;
  let earnedStars = 0;

  if (runnerObj.type === "lesson" && runnerObj.lessonId) {
    const existing = nextLessonProgress[runnerObj.lessonId] || {
      completed: false,
      stars: 0,
      bestWpm: 0,
      bestAcc: 0,
      timeSec: 0,
      attempts: 0,
      savedTyped: "",
    };
    lessonPassed = Boolean(completedAll && completionRatio >= 0.99 && metrics.acc >= minAccReq);
    earnedStars = !lessonPassed ? 0 : metrics.acc >= 96 ? 3 : metrics.acc >= 88 ? 2 : 1;

    nextLessonProgress[runnerObj.lessonId] = {
      completed: existing.completed || lessonPassed,
      stars: Math.max(existing.stars, earnedStars),
      bestWpm: Math.max(existing.bestWpm, metrics.netWpm),
      bestAcc: Math.max(existing.bestAcc, metrics.acc),
      timeSec: existing.timeSec + effectiveSec,
      attempts: (existing.attempts || 0) + 1,
      savedTyped: existing.completed || lessonPassed ? "" : completedAll ? "" : safeTyped,
    };
  }

  const isValidCompletion = runnerObj.type !== "lesson" || lessonPassed;
  const xpEarned = isValidCompletion
    ? Math.max(15, metrics.netWpm * 10 + Math.round(metrics.acc * 2))
    : Math.max(5, Math.round(completionRatio * 15));

  const sessionRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString(),
    modeLabel: `${runnerObj.title} (${prevState.curriculum})`,
    wpm: metrics.netWpm,
    grossWpm: metrics.grossWpm,
    acc: metrics.acc,
    errors: metrics.uncorrectedErrors,
    correctedErrors: metrics.correctedErrors,
    durationSec: effectiveSec,
    chars: typedLen,
    passed: isValidCompletion,
    completedFull: completedAll,
  };

  const nextState = {
    ...prevState,
    xp: prevState.xp + xpEarned,
    todaySec: isSameDay ? prevState.todaySec + effectiveSec : effectiveSec,
    totalSec: prevState.totalSec + effectiveSec,
    totalChars: prevState.totalChars + typedLen,
    lastActiveDate: todayKey,
    activeWeeks: nextWeeks,
    currentDayStreak: nextDayStreak,
    longestDayStreak: Math.max(prevState.longestDayStreak || 0, nextDayStreak),
    currentWeekStreak: weekStats.current,
    longestWeekStreak: Math.max(prevState.longestWeekStreak || 0, weekStats.longest),
    problemKeys: nextProblemKeys,
    lessonProgress: nextLessonProgress,
    sessions: [sessionRecord, ...(prevState.sessions || [])].slice(0, 80),
  };

  let nextLessonInfo = null;
  if (runnerObj.type === "lesson" && runnerObj.lessonId) {
    const courseName = runnerObj.courseName || selectedCourse;
    const group = LESSONS_CATALOG.find((g) => g.course === courseName) || LESSONS_CATALOG[0];
    const idx = group.items.findIndex((it) => it.id === runnerObj.lessonId);
    if (idx >= 0 && idx + 1 < group.items.length) {
      nextLessonInfo = { courseName: group.course, item: group.items[idx + 1] };
    } else {
      const groupIdx = LESSONS_CATALOG.findIndex((g) => g.course === courseName);
      if (groupIdx >= 0 && groupIdx + 1 < LESSONS_CATALOG.length && LESSONS_CATALOG[groupIdx + 1].items.length > 0) {
        nextLessonInfo = {
          courseName: LESSONS_CATALOG[groupIdx + 1].course,
          item: LESSONS_CATALOG[groupIdx + 1].items[0],
        };
      }
    }
  }

  return {
    canFinalize: true,
    nextState,
    notice: "",
    metrics,
    xpEarned,
    resultSummary: {
      platform: "GOOGIZ",
      type: runnerObj.type,
      mode: runnerObj.title,
      curriculum: prevState.curriculum,
      targetWpm: currentCurriculumObj.targetWpm,
      requiredAccuracy: minAccReq,
      passed: lessonPassed,
      completedFull: completedAll,
      stars: earnedStars,
      wpm: metrics.netWpm,
      grossWpm: metrics.grossWpm,
      acc: metrics.acc,
      errors: metrics.uncorrectedErrors,
      correctedErrors: metrics.correctedErrors,
      durationSec: effectiveSec,
      date: new Date().toLocaleDateString(),
      xpEarned,
      nextLessonInfo,
    },
  };
}

export class TypingErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error",
    };
  }

  componentDidCatch(error, info) {
    console.error("TypingTest ErrorBoundary caught:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[360px] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-rose-500/40 bg-rose-500/10 p-7 space-y-4 text-center">
            <h2 className="text-xl font-extrabold text-rose-600 dark:text-rose-300">
              Something Interrupted the Typing Screen
            </h2>
            <p className="text-sm opacity-80">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}


const pick = (a) => a[Math.floor(Math.random() * a.length)];

const FINGERS = ["`1qaz!~", "2wsx@", "3edc#", "45rfvtgb$%", "67yhnujm^&", "8ik,*<", "9ol.(>", "0p;/-='[])_+{}:\"?"];
const NAMES = ["left little", "left ring", "left middle", "left index", "right index", "right middle", "right ring", "right little"];
const COLORS = ["#e0529c", "#f08a24", "#2fa866", "#2f86e0", "#7a5af0", "#2fa866", "#f08a24", "#e0529c"];
const SHIFT = { "!": "1", "@": "2", "#": "3", $: "4", "%": "5", "^": "6", "&": "7", "*": "8", "(": "9", ")": "0", _: "-", "+": "=", "{": "[", "}": "]", ":": ";", '"': "'", "<": ",", ">": ".", "?": "/" };
const finger = (c) => FINGERS.findIndex((f) => f.includes(c.toLowerCase()));

const ROWS = [["`1234567890-=", 0], ["qwertyuiop[]\\", 60], ["asdfghjkl;'", 70], ["zxcvbnm,./", 90]];
const POS = { " ": [300, 180] };
ROWS.forEach(([keys, x], r) => [...keys].forEach((k, i) => (POS[k] = [x + i * 40 + 20, r * 40 + 20])));
// fingers 0-7 (left little to right little), 8 left thumb, 9 right thumb: [palm base, resting tip]
const HAND = [[[102, 255], POS.a], [[132, 238], POS.s], [[165, 232], POS.d], [[198, 238], POS.f], [[342, 238], POS.j], [[375, 232], POS.k], [[408, 238], POS.l], [[438, 255], POS[";"]], [[188, 285], [235, 188]], [[352, 285], [305, 188]]];

const KNUCKLE = [[98, 272], [134, 254], [170, 248], [206, 254], [374, 254], [410, 248], [446, 254], [482, 272]];
const THUMBS = [[[222, 306], [268, 196]], [[358, 306], [312, 196]]];
const HOMES = [POS.a, POS.s, POS.d, POS.f, POS.j, POS.k, POS.l, POS[";"]];
const SKIN_LINE = "#b07a60";

const KeyLayer = React.memo(function KeyLayer({ base, sf, next, pressBase, press }) {
  const key = (x, y, w, label, on, color, pressed) => (
    <g key={x + "-" + y}>
      <rect x={x + 2} y={y + 3} width={w - 4} height="35" rx="8" fill="var(--line)" />
      <rect x={x + 2} y={y + 1} width={w - 4} height="35" rx="8" fill={on ? "#ffc62e" : pressed ? "#bbf7d0" : "var(--card)"} stroke="var(--line)" />
      {color && <rect x={x + 9} y={y + 29} width={w - 18} height="3" rx="1.5" fill={color} />}
      <text x={x + w / 2} y={y + 23} textAnchor="middle" fontSize="14" fontWeight="600" fill={on ? "#17163f" : "var(--ink)"}>{label}</text>
    </g>
  );
  return (
    <g>
      {ROWS.map(([keys], r) => [...keys].map((k) => key(POS[k][0] - 20, r * 40, 40, k.toUpperCase(), k === base, COLORS[finger(k)], k === pressBase)))}
      {key(0, 120, 88, "shift", sf === 0)}
      {key(492, 120, 86, "shift", sf === 7)}
      {key(160, 160, 270, "space", next === " ", null, press === " ")}
    </g>
  );
});

function GxKeyboard({ next, fit }) {
  const base = SHIFT[next] || next.toLowerCase();
  const shift = next !== "" && next !== " " && base !== next;
  const f = next === " " ? 9 : next ? finger(base) : -1;
  const sf = shift ? (f < 4 ? 7 : 0) : -1;
  const shiftPos = sf === 7 ? [526, 140] : [44, 140];
  const goal = (i) => (i === f ? POS[base] || POS[" "] : i === sf ? shiftPos : i < 8 ? HOMES[i] : THUMBS[i - 8][1]);
  const tk = [f, sf, base].join("|");
  const [tips, setTips] = React.useState(() => Array.from({ length: 10 }, (_, i) => goal(i)));
  const cur = React.useRef(tips);
  const [press, setPress] = React.useState("");

  React.useEffect(() => {
    const from = cur.current, to = Array.from({ length: 10 }, (_, i) => goal(i)), t0 = performance.now();
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 160), e = 1 - Math.pow(1 - p, 3);
      const now = to.map((g, i) => [from[i][0] + (g[0] - from[i][0]) * e, from[i][1] + (g[1] - from[i][1]) * e]);
      cur.current = now; setTips(now);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [tk]);

  React.useEffect(() => {
    let timer;
    const down = (e) => { if (e.key.length === 1) { setPress(e.key); clearTimeout(timer); timer = setTimeout(() => setPress(""), 120); } };
    window.addEventListener("keydown", down);
    return () => { window.removeEventListener("keydown", down); clearTimeout(timer); };
  }, []);

  const sh = [0, 1].map((h) => {
    let sx = 0, sy = 0;
    [f, sf].forEach((i) => { if (i >= 0 && (i < 4 || i === 8 ? 0 : 1) === h) { const hm = i < 8 ? HOMES[i] : THUMBS[i - 8][1]; sx += (tips[i][0] - hm[0]) * 0.3; sy += (tips[i][1] - hm[1]) * 0.2; } });
    return [sx, sy];
  });
  const pressBase = SHIFT[press] || press.toLowerCase();
  const pf = press === " " ? 9 : press ? finger(pressBase) : -1;
  const drawFinger = (i) => {
    const th = i > 7, on = i === f || i === sf;
    const hh = i < 4 || i === 8 ? 0 : 1, b0 = th ? THUMBS[i - 8][0] : KNUCKLE[i], b = [b0[0] + sh[hh][0], b0[1] + sh[hh][1]];
    const t0 = tips[i], t = i === pf ? [t0[0], t0[1] + 6] : t0;
    const edge = i === 0 || i === 7;
    const wb = th ? 38 : edge ? 26 : 30, wt = th ? 28 : edge ? 18 : 22;
    const dx = t[0] - b[0], dy = t[1] - b[1], L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const bend = th ? 0 : (i < 4 ? 1 : -1) * 8, k1 = (wb + wt) / 4;
    const mx = (b[0] + t[0]) / 2 + nx * bend, my = (b[1] + t[1]) / 2 + ny * bend;
    const q = (p, k) => `${p[0] + nx * k},${p[1] + ny * k}`;
    const d = `M${q(b, wb / 2)} Q${mx + nx * k1},${my + ny * k1} ${q(t, wt / 2)} A${wt / 2},${wt / 2} 0 0 0 ${q(t, -wt / 2)} Q${mx - nx * k1},${my - ny * k1} ${q(b, -wb / 2)} Z`;
    const at = (p) => [b[0] + dx * p + nx * bend * 2 * p * (1 - p), b[1] + dy * p + ny * bend * 2 * p * (1 - p)];
    const color = th ? "#6366f1" : COLORS[i];
    const ang = (Math.atan2(uy, ux) * 180) / Math.PI + 90;
    return (
      <g key={i} opacity={on ? 1 : 0.6}>
        {on && <circle cx={t[0]} cy={t[1]} r="26" fill={color} opacity="0.22" />}
        <circle cx={b[0]} cy={b[1]} r={wb / 2} fill="url(#gxFinger)" />
        <path d={d} fill="url(#gxFinger)" stroke={SKIN_LINE} strokeOpacity="0.5" strokeWidth="1.3" strokeLinejoin="round" />
        {on && <path d={d} fill={color} fillOpacity="0.6" />}
        <line x1={b[0] + nx * wb * 0.2 + ux * 10} y1={b[1] + ny * wb * 0.2 + uy * 10} x2={t[0] + nx * wt * 0.2 - ux * 8} y2={t[1] + ny * wt * 0.2 - uy * 8} stroke="#fff" strokeOpacity="0.32" strokeWidth={wb * 0.12} strokeLinecap="round" />
        {[0.42, 0.7].map((p) => { const c = at(p); return <path key={p} d={`M${c[0] - nx * wb * 0.3},${c[1] - ny * wb * 0.3} Q${c[0] + ux * 2},${c[1] + uy * 2} ${c[0] + nx * wb * 0.3},${c[1] + ny * wb * 0.3}`} fill="none" stroke={SKIN_LINE} strokeOpacity="0.4" strokeWidth="1.1" strokeLinecap="round" />; })}
        <ellipse cx={t[0] - ux * wt * 0.38} cy={t[1] - uy * wt * 0.38} rx={wt * 0.3} ry={wt * 0.4} fill="#fff" fillOpacity="0.5" stroke={SKIN_LINE} strokeOpacity="0.3" transform={`rotate(${ang} ${t[0] - ux * wt * 0.38} ${t[1] - uy * wt * 0.38})`} />
      </g>
    );
  };
  const palm = (mirror) => {
    const m = (x) => (mirror ? 580 - x : x);
    return `M${m(84)} 268 Q${m(90)} 242 ${m(130)} 246 Q${m(170)} 236 ${m(214)} 250 Q${m(236)} 270 ${m(228)} 306 Q${m(214)} 346 ${m(150)} 350 Q${m(92)} 346 ${m(84)} 268Z`;
  };
  return (
    <svg viewBox="0 0 580 372" style={fit ? { width: "100%", height: "100%" } : { width: "100%" }} role="img" aria-label="Keyboard with finger guide">
      <defs>
        <linearGradient id="gxFinger" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f3c9ad" /><stop offset="0.45" stopColor="#fbe0cc" /><stop offset="1" stopColor="#e8b393" /></linearGradient>
        <linearGradient id="gxSkin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6d3bb" /><stop offset="1" stopColor="#e2a98a" /></linearGradient>
        <linearGradient id="gxArm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9b99d" stopOpacity="0.7" /><stop offset="1" stopColor="#e9b99d" stopOpacity="0" /></linearGradient>
      </defs>
      <KeyLayer base={base} sf={sf} next={next} pressBase={pressBase} press={press} />
      {[0, 1].map((h) => (
        <g key={h} transform={`translate(${sh[h][0]} ${sh[h][1]})`}>
          <rect x={h ? 395 - 46 : 150 - 46} y="330" width="92" height="42" fill="url(#gxArm)" />
          <path d={palm(h)} fill="url(#gxSkin)" fillOpacity="0.6" stroke={SKIN_LINE} strokeOpacity="0.4" strokeWidth="1.5" />
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => i !== f && i !== sf).map(drawFinger)}
      {[f, sf].filter((i) => i >= 0).map(drawFinger)}
    </svg>
  );
}

function Graph({ points, label }) {
  if (points.length < 2) return <p>{label}: the graph appears after 2 results.</p>;
  const max = Math.max(10, ...points);
  const xy = points.map((v, i) => [40 + (i / (points.length - 1)) * 520, 130 - (v / max) * 110]);
  return (
    <svg viewBox="0 0 580 160" style={{ width: "100%" }} role="img" aria-label={label}>
      {[0, 0.5, 1].map((g) => <g key={g}><line x1="40" x2="560" y1={130 - g * 110} y2={130 - g * 110} stroke="var(--line)" /><text x="0" y={134 - g * 110} fontSize="11" fill="var(--dim)">{Math.round(g * max)}</text></g>)}
      <polyline points={xy.join(" ")} fill="none" stroke="var(--pri)" strokeWidth="3" strokeLinejoin="round" />
      {points.length <= 30 && xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="var(--pri)"><title>{points[i]}</title></circle>)}
      <text x="40" y="154" fontSize="12" fill="var(--dim)">{label}</text>
    </svg>
  );
}

const VARS = { "--card": "#fff", "--line": "#d6d9f5", "--ink": "#17163f", "--dim": "#65678f", "--pri": "#4b35f0" };

const DARK = { "--card": "#1e293b", "--line": "#475569", "--ink": "#f1f5f9", "--dim": "#94a3b8", "--pri": "#8d7dff" };

function FingerGuide({ next = "", dark = false, bare = false }) {
  const f = next === " " ? "thumb" : next && finger(next) >= 0 ? NAMES[finger(next)] + " finger" : "";
  return (
    <div style={dark ? DARK : VARS} className={bare ? "mx-auto max-w-3xl h-full flex flex-col text-center" : `mb-4 rounded-xl border p-3 ${dark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-slate-50 text-slate-900"}`}>
      <div className="text-sm font-semibold mb-1">{f ? `Next: ${next === " " ? "space" : next}, use your ${f}${SHIFT[next] || next !== next.toLowerCase() ? " with Shift" : ""}` : "Finger guide"}</div>
      {bare ? <div className="flex-1 min-h-0"><GxKeyboard next={next} fit /></div> : <div className="max-w-2xl mx-auto"><GxKeyboard next={next} /></div>}
    </div>
  );
}

function ProgressGraph({ sessions, dark = false }) {
  const list = [...sessions].reverse();
  const days = new Set(sessions.map((s) => new Date(s.date).toDateString()));
  const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
  const best = Math.max(0, ...sessions.map((s) => s.wpm));
  return (
    <div style={dark ? DARK : VARS} className={`rounded-xl border p-5 ${dark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"}`}>
      <div className="font-bold mb-3">Current streak: {streak} day(s). Best speed: {best} WPM</div>
      <div className="grid md:grid-cols-2 gap-4">
        <Graph points={list.map((s) => s.wpm)} label="Speed, oldest to newest (WPM)" />
        <Graph points={list.map((s) => s.acc)} label="Accuracy, oldest to newest (%)" />
      </div>
    </div>
  );
}

function WeakKeys({ problemKeys, onStart }) {
  const keys = Object.entries(problemKeys).filter(([k]) => k.trim()).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
  if (!keys.length) return null;
  const start = () => {
    const drill = Array.from({ length: 24 }, () => Array.from({ length: 3 }, () => pick(keys)).join("")).join(" ");
    onStart({ id: "weak-keys", num: 0, title: "Weak key practice", drill });
  };
  return (
    <button type="button" onClick={start} className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white hover:bg-indigo-500">
      Practise your weak keys: {keys.join("  ")}
    </button>
  );
}



const SETTINGS_KEY = "googizTypingSettings";

function useTypingSettings() {
  const [settings, setSettings] = useState(() => {
    try { return { stopOnError: false, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return { stopOnError: false }; }
  });
  const update = (patch) => setSettings((prev) => {
    const next = { ...prev, ...patch };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch {}
    return next;
  });
  return [settings, update];
}

function TypingSettings({ settings, update }) {
  return (
    <label className="inline-flex items-center gap-2 text-xs font-bold">
      <input type="checkbox" checked={settings.stopOnError} onChange={(e) => update({ stopOnError: e.target.checked })} />
      <span>Stop on error (must type the right key to move on)</span>
    </label>
  );
}

const TIERS = [
  ["Typing Speed (WPM)", (s) => Math.max(0, ...s.sessions.filter((x) => x.acc >= 90).map((x) => x.wpm)), [20, 30, 40, 50, 60, 80, 100]],
  ["Typing Sessions", (s) => s.sessions.length, [1, 5, 10, 25, 50]],
  ["Minutes Typed", (s) => Math.floor(s.totalSec / 60), [10, 60, 300, 1000]],
  ["Characters Typed", (s) => s.totalChars, [500, 5000, 20000, 100000]],
  ["Game Words", (s) => s.gamesPlayed, [10, 50, 100, 500]],
  ["Daily Streak (days)", (s) => s.longestDayStreak, [2, 3, 7, 14, 30]],
  ["Lessons Completed", (s) => Object.values(s.lessonProgress).filter((l) => l.completed).length, [1, 5, 10, 20, 30]],
];

function AchievementList({ state, dark }) {
  const rows = TIERS.map(([name, get, goals]) => ({ name, value: get(state), goals }));
  const earned = rows.reduce((a, r) => a + r.goals.filter((g) => r.value >= g).length, 0);
  const total = rows.reduce((a, r) => a + r.goals.length, 0);
  return (
    <div className={`rounded-2xl border p-6 space-y-4 ${dark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"}`}>
      <h2 className="text-2xl font-extrabold">Achievements: {earned} / {total} earned</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((r) => (
          <div key={r.name} className="rounded-xl border border-slate-300/40 p-4">
            <div className="font-bold">{r.name}: {r.value}</div>
            <div className="flex flex-wrap gap-2 mt-2 text-sm">
              {r.goals.map((g) => (
                <span key={g} className={`px-2.5 py-1 rounded-lg border ${r.value >= g ? "bg-blue-500 text-white border-amber-500 font-bold" : "opacity-50"}`}>
                  {r.value >= g ? "🏅" : "🔒"} {g}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StreakCalendar({ sessions, dark }) {
  const key = (d) => d.toLocaleDateString("en-CA");
  const days = new Set(sessions.map((s) => key(new Date(s.date))));
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  return (
    <div className={`rounded-2xl border p-6 ${dark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"}`}>
      <h3 className="font-extrabold text-lg mb-3">{now.toLocaleString("en", { month: "long", year: "numeric" })}</h3>
      <div className="grid grid-cols-7 gap-1.5 max-w-sm text-center text-sm">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <div key={i} className="opacity-60 font-bold">{d}</div>)}
        {cells.map((d, i) => d === null ? <div key={i} /> : (
          <div key={i} className={`py-1.5 rounded-lg ${days.has(key(new Date(now.getFullYear(), now.getMonth(), d))) ? "bg-emerald-500 text-white font-bold" : dark ? "bg-slate-800" : "bg-slate-100"}`}>{d}</div>
        ))}
      </div>
    </div>
  );
}

const StageWord = React.memo(function StageWord({ word, start, part, active, dark, curRef, accent }) {
  return (
    <><span className="whitespace-nowrap">
      {[...word].map((c, k) => {
        const done = k < part.length, ok = done && part[k] === c, current = active && k === part.length;
        const cls = current ? "border-b-4" : !done ? "" : ok ? `rounded-md ${dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-500/10 text-emerald-600"}` : "rounded-md bg-rose-500/25 text-rose-500";
        return <span key={start + k} ref={current ? curRef : null} className={cls} style={current ? { borderColor: accent, color: accent } : undefined}>{c === " " ? "\u00a0" : c}</span>;
      })}
    </span><wbr /></>
  );
});

function StageView({ runner, setRunner, state, setState, dark, theme, inputRef, onInput, onExit, onRedo, onSpeak, onFinish, nextChar, typed, target }) {
  const curRef = React.useRef(null);
  const [line, setLine] = React.useState(0);
  const [opts, setOpts] = React.useState(false);
  React.useEffect(() => {
    const f = (e) => { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && inputRef.current && document.activeElement !== inputRef.current) inputRef.current.focus(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  const coarse = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const vvh = useVisualHeight(), vh = vvh || 800;
  const LH = vh < 700 ? 48 : 58, LINES = Math.max(3, Math.min(6, Math.floor((vh - 420) / LH)));
  React.useLayoutEffect(() => {
    if (curRef.current) setLine(Math.floor(curRef.current.offsetTop / LH));
  }, [typed.length, target]);
  const words = React.useMemo(() => { let p = 0; return (target.match(/\S+\s*|\s+/g) || []).map((w) => { const o = { w, start: p }; p += w.length; return o; }); }, [target]);
  const left = runner.durationSec ? Math.max(0, runner.durationSec - runner.elapsedSec) : runner.elapsedSec;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const pct = Math.min(100, (typed.length / Math.max(1, target.length)) * 100);
  const toggle = (k) => setState((p) => ({ ...p, [k]: !p[k] }));
  const mono = state.dyslexiaFont ? "font-sans tracking-[0.16em]" : "gz-mono tracking-[0.1em]";
  const accent = theme.accent || THEME_ACCENT[theme.id] || "#0369a1";
  const ink = state.highContrast ? (dark ? "text-white" : "text-black") : dark ? "text-slate-300" : "text-slate-600";
  const barBtn = "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-semibold hover:bg-white/15";
  const opt = (label, on, fn) => (
    <button type="button" onClick={fn} className={`w-full flex items-center justify-between gap-4 px-4 py-2.5 text-sm font-semibold text-left hover:bg-sky-500/10`}>
      <span>{label}</span><span className={on ? "text-emerald-500" : "opacity-50"}>{on ? "On" : "Off"}</span>
    </button>
  );
  return (
    <div className="h-full flex flex-col overflow-hidden" onClick={() => inputRef.current?.focus()}>
      <header className="relative text-white" style={{ background: dark ? "#0b1220" : `linear-gradient(90deg, ${accent}, ${accent}dd)` }}>
        <div className="flex items-center gap-3 px-3 py-2">
          <button type="button" onClick={onExit} aria-label="Back" className={barBtn}><ArrowLeft className="w-4 h-4" /><span className="hidden sm:inline">Back</span></button>
          <div className="flex-1 text-center font-bold truncate">{runner.title}</div>
          <span className="hidden md:inline font-mono text-sm font-bold opacity-90">{runner.wpm} WPM</span>
          <span className="hidden md:inline font-mono text-sm font-bold opacity-90">{runner.acc}% ACC</span>
          <span className="font-mono text-2xl font-extrabold tabular-nums">{clock}</span>
          <button type="button" onClick={onRedo} className={barBtn}><RotateCcw className="w-4 h-4" /><span className="hidden sm:inline">Redo</span></button>
          <button type="button" onClick={() => toggle("soundEnabled")} className={barBtn}>{state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}<span className="hidden sm:inline">Sounds</span></button>
          <button type="button" onClick={() => toggle("darkMode")} className={barBtn}>{dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}<span className="hidden sm:inline">{dark ? "Day" : "Night"}</span></button>
          <button type="button" onClick={onSpeak} className={barBtn}><Accessibility className="w-4 h-4" /><span className="hidden sm:inline">Read Aloud</span></button>
          <button type="button" onClick={() => setOpts((v) => !v)} className={barBtn}><SlidersHorizontal className="w-4 h-4" /><span className="hidden sm:inline">Options</span></button>
        </div>
        <div className="h-1 bg-black/20"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} /></div>
        {opts && (
          <div onClick={(e) => e.stopPropagation()} className={`absolute right-3 top-full mt-1 z-10 w-72 rounded-2xl border shadow-xl overflow-hidden ${dark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-800"}`}>
            {opt("Hands guide", state.showHandsGuide, () => toggle("showHandsGuide"))}
            <div className="px-4 py-2.5 text-sm font-semibold">
              <div className="mb-1.5">Keyboard input</div>
              <div className={`flex gap-1 p-1 rounded-full ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
                {[["auto", "Auto"], ["physical", "Physical"], ["screen", "On-screen"]].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setState((p) => ({ ...p, kbMode: k, physicalKeyboard: false }))} style={(state.kbMode || "auto") === k ? { background: accent, color: "#fff" } : undefined} className="flex-1 px-2 py-1 rounded-full text-xs">{l}</button>
                ))}
              </div>
              <div className="text-xs opacity-60 mt-1.5 font-normal">{(state.kbMode || "auto") === "auto" ? (state.kbDetected ? "A physical keyboard was detected." : "A connected keyboard is detected as you type.") : "Chosen by you."}</div>
            </div>
            <div className="px-4 py-2.5 text-sm font-semibold">
              <div className="mb-1.5">Key sound</div>
              <div className={`flex gap-1 p-1 rounded-full ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
                {[["mechanical", "Mechanical"], ["soft", "Soft"], ["typewriter", "Typewriter"]].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => { SFX_ON = true; SFX_PROFILE = k; setState((p) => ({ ...p, soundProfile: k, soundEnabled: true })); sfx("key"); }} style={(state.soundProfile || "mechanical") === k ? { background: accent, color: "#fff" } : undefined} className="flex-1 px-2 py-1 rounded-full text-xs">{l}</button>
                ))}
              </div>
            </div>
            {opt("Stop on error", state.stopOnError, () => toggle("stopOnError"))}
            {opt("High contrast", state.highContrast, () => toggle("highContrast"))}
            {opt("Dyslexia-friendly font", state.dyslexiaFont, () => toggle("dyslexiaFont"))}
            {opt("Paused", runner.paused, () => setRunner((p) => ({ ...p, paused: !p.paused })))}
            {!runner.finished && <button type="button" onClick={onFinish} className="w-full px-4 py-2.5 text-sm font-bold text-left text-sky-600 hover:bg-sky-500/10">Finish now</button>}
          </div>
        )}
      </header>

      <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-6 pt-9 pb-3 gap-3">
        {coarse && !isPhysical(state) && typed.length === 0 && <div className="mx-auto max-w-3xl text-xs px-4 py-2 mb-7 rounded-xl bg-blue-500/10 text-blue-600 text-center">Using a Bluetooth or USB keyboard with your phone or tablet? Start typing on it and the on-screen keys hide by themselves, or choose a mode in Options.</div>}
        <div className="relative max-w-5xl mx-auto w-full shrink-0">
          {typed.length === 0 && !runner.finished && <div className="absolute -top-8 left-6 bg-slate-700 text-white text-xs font-semibold rounded-lg px-3 py-1.5 shadow">Start typing!</div>}
          <div className={`rounded-3xl shadow-xl px-4 sm:px-6 overflow-hidden ${dark ? "bg-slate-900/95 ring-1 ring-white/10" : "bg-white/95 ring-1 ring-black/5"}`} style={{ height: LH * LINES }}>
            <div className={`relative text-[20px] sm:text-[26px] ${mono} ${ink}`} style={{ lineHeight: `${LH}px`, transform: `translateY(${-Math.max(0, line - 1) * LH}px)`, transition: "transform 160ms ease", backgroundImage: `linear-gradient(to bottom, transparent ${LH - 1}px, ${dark ? "rgba(148,163,184,.25)" : "rgba(148,163,184,.4)"} ${LH - 1}px)`, backgroundSize: `100% ${LH}px` }}>
              {words.map((o, wi) => {
                const part = typed.slice(o.start, o.start + o.w.length);
                const active = typed.length >= o.start && typed.length < o.start + o.w.length;
                return <StageWord key={wi} word={o.w} start={o.start} part={part} active={active} dark={dark} curRef={curRef} accent={accent} />;
              })}
            </div>
          </div>
        </div>

        <input ref={inputRef} inputMode={isPhysical(state) ? "none" : "text"} value={typed} onChange={onInput} onPaste={(e) => e.preventDefault()} disabled={runner.finished} autoFocus aria-label="Type the text shown" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="absolute opacity-0 w-px h-px -z-10" />

        {state.showHandsGuide && <div className="flex-1 min-h-0 w-full max-w-3xl mx-auto"><FingerGuide next={runner.finished ? "" : nextChar} dark={dark} bare /></div>}
      </div>

      {runner.paused && !runner.finished && (
        <div className={`fixed bottom-6 right-6 z-40 max-w-xs rounded-xl border-l-4 border-sky-500 shadow-xl px-4 py-3 text-sm ${dark ? "bg-slate-800 text-slate-100" : "bg-white text-slate-700"}`}>
          The timer has been paused. Resume typing to continue.
        </div>
      )}
    </div>
  );
}


let SFX_ON = true;
let sfxCtx = null;
let noiseBuf = null;
let SFX_PROFILE = "mechanical";
const KEY_PROFILES = {
  mechanical: { click: [4200, 0.55], ring: [1100, 0.28], thock: [135, 0.6], rel: 0.38 },
  soft: { click: [2400, 0.22], ring: [700, 0.16], thock: [150, 0.5], rel: 0 },
  typewriter: { click: [5600, 0.75], ring: [2200, 0.42], thock: [220, 0.45], rel: 0.5 },
};
function sfx(kind) {
  if (!SFX_ON || typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    sfxCtx = sfxCtx || new Ctx();
    if (sfxCtx.state === "suspended") sfxCtx.resume();
    const tone = (f, at, d, type = "sine", v = 0.07, f2) => {
      const o = sfxCtx.createOscillator(), gn = sfxCtx.createGain(), t = sfxCtx.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(gn); gn.connect(sfxCtx.destination); o.start(t); o.stop(t + d + 0.02);
    };
    const burst = (cut, vol, dur, band, q, at = 0) => {
      if (!noiseBuf) { noiseBuf = sfxCtx.createBuffer(1, Math.floor(sfxCtx.sampleRate * 0.15), sfxCtx.sampleRate); const dd = noiseBuf.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; }
      const src = sfxCtx.createBufferSource(), f = sfxCtx.createBiquadFilter(), gn = sfxCtx.createGain(), t = sfxCtx.currentTime + at;
      src.buffer = noiseBuf; src.playbackRate.value = 0.9 + Math.random() * 0.25;
      f.type = band ? "bandpass" : "highpass"; f.frequency.value = cut; if (q) f.Q.value = q;
      gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(gn); gn.connect(sfxCtx.destination); src.start(t); src.stop(t + dur + 0.02);
    };
    const P = KEY_PROFILES[SFX_PROFILE] || KEY_PROFILES.mechanical;
    const strike = (big, vol = 1) => {
      burst(P.click[0] * (0.9 + Math.random() * 0.2), P.click[1] * vol, big ? 0.02 : 0.013, false);
      burst(P.ring[0] * (0.9 + Math.random() * 0.2), P.ring[1] * vol, 0.055, true, 2.2);
      tone(P.thock[0] * (big ? 0.78 : 1) * (0.92 + Math.random() * 0.16), 0, 0.075, "sine", P.thock[1] * 0.3 * vol, P.thock[0] * 0.55);
      if (P.rel) burst(P.click[0] * 0.75, P.click[1] * P.rel * vol, 0.01, false, 0, big ? 0.12 : 0.09);
    };
    if (kind === "key") strike(false);
    else if (kind === "space") { strike(true); burst(P.ring[0] * 0.6, P.ring[1] * 0.8, 0.09, true, 1.4, 0.015); }
    else if (kind === "back") strike(false, 0.55);
    else if (kind === "wrong") { tone(110, 0, 0.2, "triangle", 0.09, 68); burst(520, 0.3, 0.09, true, 1.1); }
    else if (kind === "hit") tone(600, 0, 0.07, "triangle", 0.07);
    else if (kind === "kill") { tone(520, 0, 0.09, "triangle", 0.08); tone(780, 0.07, 0.12, "triangle", 0.08); }
    else if (kind === "life") tone(300, 0, 0.3, "sawtooth", 0.07, 90);
    else if (kind === "level") [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.08, 0.14, "triangle", 0.07));
    else if (kind === "over") [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.22, "square", 0.05));
  } catch {
    // audio is optional
  }
}

const ARC_WORDS = "sun map cat dog fish moon star tree book rain wind cake road ship bird frog lamp sand wave cloud river stone bread plant music light dream storm eagle tiger lemon pearl robot piano candy rocket planet garden window silver forest bridge pencil dragon thunder volcano diamond rainbow journey kingdom machine mystery".split(" ");
const SENT_POOL = PUNCT_LINES.concat(PARAGRAPH_POOL.join(" ").split(/(?<=[.!?])\s+/)).filter((x) => x.length > 25 && x.length < 130);
const ARC = {
  balloon: { name: "Balloon Pop", blurb: "Pop the rising balloons before they float away.", grad: "from-sky-500 to-cyan-400", tag: "Arcade", hint: "Type the first letter of any balloon word" },
  blaster: { name: "Space Blaster", blurb: "Blast the saucers before they reach the ground.", grad: "from-indigo-600 to-fuchsia-500", tag: "Shooter", hint: "Type the first letter of any saucer word" },
  zombie: { name: "Fort Defence", blurb: "Stop the fireballs before they reach your fort.", grad: "from-orange-500 to-rose-500", tag: "Defence", hint: "Type the first letter of any fireball word" },
  ninja: { name: "Fruit Slice", blurb: "Slice every flying fruit by typing its letter.", grad: "from-emerald-600 to-teal-500", tag: "Action", hint: "Type the letter on a fruit to slice it" },
  rain: { name: "Word Rain", blurb: "Catch the falling raindrops before they splash.", grad: "from-blue-600 to-indigo-500", tag: "Arcade", hint: "Type the first letter of any raindrop word" },
  bubble: { name: "Letter Bubble", blurb: "Pop the floating bubbles by typing their letters.", grad: "from-teal-500 to-sky-400", tag: "Relaxed", hint: "Type the letter inside a bubble" },
  hunter: { name: "Key Rush", blurb: "Hit each glowing key before its ring runs out.", grad: "from-violet-600 to-fuchsia-500", tag: "Reflex", hint: "Type the letter on a key before the ring empties" },
  sprint: { name: "Speed Sprint", blurb: "60 seconds. Type as many words as you can.", grad: "from-orange-500 to-amber-400", tag: "Timed", hint: "Type the first letter of any word", meta: "60 seconds" },
  race: { name: "Typing Race", blurb: "Race two rivals by typing the sentence.", grad: "from-rose-500 to-orange-400", tag: "Race", meta: "vs 2 rivals", hint: "Type the text exactly as shown" },
  sentence: { name: "Sentence Challenge", blurb: "Five sentences. Accuracy earns the stars.", grad: "from-emerald-500 to-lime-400", tag: "Accuracy", meta: "5 sentences", hint: "Type the sentence exactly as shown" },
};
const DIFF = { easy: { sp: 0.75, gap: 1.3, len: 0 }, normal: { sp: 1, gap: 1, len: 1 }, hard: { sp: 1.35, gap: 0.75, len: 2 } };
const PALETTE = ["#f43f5e", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
const rr = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function useVisualHeight() {
  const [h, setH] = React.useState(null);
  React.useEffect(() => {
    const vv = window.visualViewport;
    const f = () => { setH(vv ? Math.round(vv.height) : window.innerHeight); if (vv && vv.offsetTop) window.scrollTo(0, 0); };
    f();
    if (vv) { vv.addEventListener("resize", f); vv.addEventListener("scroll", f); }
    window.addEventListener("resize", f);
    return () => { if (vv) { vv.removeEventListener("resize", f); vv.removeEventListener("scroll", f); } window.removeEventListener("resize", f); };
  }, []);
  return h;
}
const isPhysical = (st) => st.kbMode === "physical" || !!st.physicalKeyboard || (st.kbMode !== "screen" && !!st.kbDetected);

function initText(g) {
  const pool = SENT_POOL.slice().sort(() => Math.random() - 0.5);
  g.idx = 0; g.errs = 0;
  if (g.mode === "race") {
    g.text = pool.slice(0, g.diff === "easy" ? 1 : g.diff === "hard" ? 3 : 2).join(" ");
    const wpm = g.diff === "easy" ? [16, 28] : g.diff === "hard" ? [42, 66] : [28, 46];
    g.bots = [0, 1].map((i) => ({ pos: 0, cps: (rr(wpm[0], wpm[1]) * 5) / 60, col: i ? "#22c55e" : "#f59e0b", name: i ? "Zoom" : "Dash" }));
  } else {
    g.sentences = pool.slice(0, 5); g.si = 0; g.text = g.sentences[0]; g.starCount = 0;
  }
}
function newGame(mode, w, h, diff) {
  const g = {
    mode, w, h, diff, dpr: 1, sc: clamp(w / 900, 0.62, 1), ents: [], parts: [], shots: [], pops: [], score: 0, level: 1, lives: 3, combo: 0, kills: 0,
    lock: null, t: 0, spawn: 0.3, shake: 0, flash: 0, banner: 0, over: false, paused: false, dirty: true, finished: false, runBoost: 0,
    good: 0, bad: 0, chars: 0, doneChars: 0, t0: 0, started: false, bannerText: "", countdown: ["sprint", "race", "sentence"].includes(mode) ? 3.2 : 0,
    timeLeft: mode === "sprint" ? 60 : undefined,
    stars: Array.from({ length: 80 }, () => [Math.random(), Math.random(), Math.random() * 1.6 + 0.3]),
    clouds: Array.from({ length: 6 }, () => [Math.random(), 0.06 + Math.random() * 0.4, 0.6 + Math.random() * 0.9]),
  };
  if (mode === "race" || mode === "sentence") initText(g);
  return g;
}
const origin = (g) => (g.mode === "zombie" ? [96, g.h * 0.64] : [g.w / 2, g.h - 30]);
function burst(g, x, y, color, k) {
  for (let i = 0; i < k; i++) g.parts.push({ x, y, vx: rr(-170, 170), vy: rr(-240, 80), life: rr(0.5, 0.9), color, r: rr(2, 5) });
}
function spawn(g) {
  const d = DIFF[g.diff], { w, h, mode } = g;
  const pool = ARC_WORDS.filter((x) => x.length <= 3 + g.level + d.len);
  const single = mode === "ninja" || mode === "bubble" || mode === "hunter";
  const word = single ? String.fromCharCode(97 + Math.floor(Math.random() * 26)) : pool[Math.floor(Math.random() * pool.length)];
  const sp = (30 + g.level * 6) * d.sp * rr(0.9, 1.15);
  const e = { word, typed: 0, sp, ph: Math.random() * 7, col: PALETTE[Math.floor(Math.random() * PALETTE.length)], rot: 0 };
  if (mode === "balloon") Object.assign(e, { x: rr(70 * g.sc, w - 70 * g.sc), y: h + 60, vx: 0, vy: -sp * 1.8 });
  else if (mode === "blaster") Object.assign(e, { x: rr(70 * g.sc, w - 70 * g.sc), y: -50, vx: 0, vy: sp * 1.3 });
  else if (mode === "zombie") Object.assign(e, { x: w + 60, y: rr(h * 0.34, h * 0.8), vx: -sp * 1.2, vy: 0 });
  else if (mode === "ninja") Object.assign(e, { x: rr(w * 0.15, w * 0.85), y: h + 40, vx: rr(-70, 70), vy: -Math.sqrt(2 * 520 * h * rr(0.55, 0.8)) });
  else if (mode === "rain") Object.assign(e, { x: rr(70 * g.sc, w - 70 * g.sc), y: -50, vx: 0, vy: sp * 1.2 });
  else if (mode === "bubble") Object.assign(e, { x: rr(60, w - 60), y: h + 50, vx: rr(-12, 12), vy: -sp * 1.1 });
  else if (mode === "hunter") { const life = Math.max(1.6, 3.4 - g.level * 0.2) / d.sp; Object.assign(e, { x: rr(70 * g.sc, w - 70 * g.sc), y: rr(110, h - 140), vx: 0, vy: 0, life, max: life }); }
  else Object.assign(e, { x: w + 60, y: h * 0.62, vx: -sp * 2.2, vy: 0 });
  g.ents.push(e);
}
function step(g, dt) {
  const { w, h, mode } = g, d = DIFF[g.diff];
  if (g.countdown > 0) {
    g.countdown -= dt; g.dirty = true;
    if (g.countdown <= 0) { g.countdown = 0; g.banner = 1; g.bannerText = "GO!"; if (!g.mute) sfx("level"); }
    else if (Math.ceil(g.countdown) !== g.cdLast) { g.cdLast = Math.ceil(g.countdown); if (!g.mute) sfx("hit"); }
    return;
  }
  g.t += dt; g.spawn -= dt; g.runBoost = Math.max(0, g.runBoost - dt);
  if (g.bots) g.bots.forEach((b) => { b.pos = Math.min(g.text.length, b.pos + b.cps * dt); });
  if (g.timeLeft !== undefined) {
    g.timeLeft -= dt;
    if (Math.ceil(g.timeLeft) !== g.lastSec) { g.lastSec = Math.ceil(g.timeLeft); g.dirty = true; }
    if (g.timeLeft <= 0) { g.timeLeft = 0; g.finished = true; }
  }
  if (g.spawn <= 0 && !g.text) { spawn(g); g.spawn = Math.max(0.55, (2.3 - g.level * 0.14) * d.gap) * ({ ninja: 0.7, bubble: 0.6, hunter: 0.5, sprint: 0.55 }[mode] || 1); }
  g.ents = g.ents.filter((e) => {
    if (mode === "ninja") { e.vy += 520 * dt; e.rot += dt * 3; }
    if (mode === "hunter") e.life -= dt;
    e.x += e.vx * dt + (mode === "balloon" || mode === "bubble" ? Math.sin(g.t * 2 + e.ph) * 0.6 : 0); e.y += e.vy * dt;
    const out = mode === "balloon" || mode === "bubble" ? e.y < -60 : mode === "blaster" || mode === "rain" ? e.y > h - 80 : mode === "zombie" ? e.x < 120 : mode === "sprint" ? e.x < 190 : mode === "hunter" ? e.life <= 0 : e.vy > 0 && e.y > h + 50;
    if (!out) return true;
    if (mode === "sprint") { g.combo = 0; g.dirty = true; if (g.lock === e) g.lock = null; return false; }
    g.lives--; g.combo = 0; g.shake = 12; g.flash = 0.35; g.dirty = true; if (!g.mute) sfx("life");
    if (g.lock === e) g.lock = null;
    burst(g, e.x, clamp(e.y, 20, h - 20), "#ef4444", 16);
    return false;
  });
  g.parts = g.parts.filter((p) => { p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot !== undefined) p.rot += dt * 4; return (p.life -= dt) > 0; });
  g.shots = g.shots.filter((s) => (s.life -= dt) > 0);
  g.pops = g.pops.filter((p) => { p.y -= 40 * dt; return (p.life -= dt) > 0; });
  g.shake = Math.max(0, g.shake - dt * 30); g.flash = Math.max(0, g.flash - dt); g.banner = Math.max(0, g.banner - dt);
}
function pressText(g, ch) {
  g.dirty = true;
  if (ch !== g.text[g.idx]) { g.errs++; g.bad++; g.combo = 0; g.shake = 5; sfx("wrong"); return; }
  g.idx++; g.good++; g.combo++; sfx("hit");
  if (!g.started) { g.started = true; g.t0 = g.t; }
  if (g.idx < g.text.length) return;
  const acc = g.text.length / (g.text.length + g.errs);
  if (g.mode === "race") {
    g.place = 1 + g.bots.filter((b) => b.pos >= g.text.length).length;
    g.podium = [{ name: "You", p: 1 }, ...g.bots.map((b) => ({ name: b.name, p: b.pos / g.text.length }))].sort((a, b) => b.p - a.p);
    g.score = Math.round(g.text.length * 10 * acc) + (4 - g.place) * 100; g.finished = true; return;
  }
  const st = acc > 0.97 ? 3 : acc > 0.9 ? 2 : 1;
  g.starCount += st; g.score += Math.round(g.text.length * 10 * acc); sfx("kill");
  g.pops.push({ x: g.w / 2, y: g.h * 0.26, text: "★".repeat(st), life: 1.2 });
  g.doneChars += g.text.length; g.si++; g.errs = 0;
  if (g.si >= g.sentences.length) { g.finished = true; return; }
  g.text = g.sentences[g.si]; g.idx = 0;
}
function press(g, ch) {
  if (g.over || g.paused || g.countdown > 0) return;
  if (g.text) { pressText(g, ch); return; }
  ch = ch.toLowerCase();
  g.dirty = true;
  if (!g.lock) {
    const c = g.ents.filter((e) => e.word[0] === ch);
    c.sort((a, b) => (g.mode === "balloon" || g.mode === "bubble" ? a.y - b.y : g.mode === "blaster" || g.mode === "ninja" || g.mode === "rain" ? b.y - a.y : g.mode === "hunter" ? a.life - b.life : a.x - b.x));
    g.lock = c[0] || null;
  }
  const e = g.lock;
  if (!e || e.word[e.typed] !== ch) { sfx("wrong"); g.bad++; g.combo = 0; g.shake = 6; g.lock = e && e.typed === 0 ? null : e; return; }
  e.typed++; g.good++;
  if (!g.started) { g.started = true; g.t0 = g.t; }
  const o = origin(g);
  if (g.mode !== "bubble" && g.mode !== "hunter" && g.mode !== "sprint") g.shots.push({ x1: g.mode === "ninja" ? rr(0, g.w) : o[0], y1: g.mode === "ninja" ? g.h : o[1], x2: e.x, y2: e.y, life: 0.16 });
  if (e.typed < e.word.length) { sfx("hit"); return; }
  sfx("kill");
  const pts = Math.round(e.word.length * 10 * (1 + Math.min(g.combo, 10) * 0.1));
  burst(g, e.x, e.y, e.col, 28);
  if (g.mode === "ninja") [-1, 1].forEach((s) => g.parts.push({ half: s, x: e.x, y: e.y, vx: s * rr(60, 140), vy: rr(-160, -40), life: 1.1, color: e.col, rot: 0, r: 30 }));
  g.ents = g.ents.filter((x) => x !== e); g.lock = null;
  if (g.mode === "sprint") g.runBoost = 0.35;
  g.chars += e.word.length + 1; g.combo++; g.kills++; g.score += pts; g.pops.push({ x: e.x, y: e.y - 20, text: `+${pts}`, life: 1 });
  if (g.kills % 8 === 0) { g.level++; g.banner = 1.6; g.bannerText = ""; sfx("level"); }
}

const pill = (ctx, x, y, w, h) => { const r = h / 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
function label(ctx, e, lock, dy, sc = 1) {
  ctx.font = `700 ${Math.round(17 * sc)}px ui-monospace, Menlo, monospace`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  const tw = ctx.measureText(e.word).width + 20 * sc, x0 = e.x - tw / 2, y = e.y + dy * sc;
  ctx.fillStyle = lock ? "#fde047" : "rgba(255,255,255,.94)"; pill(ctx, x0, y - 14 * sc, tw, 28 * sc); ctx.fill();
  ctx.fillStyle = "#16a34a"; const done = e.word.slice(0, e.typed); ctx.fillText(done, x0 + 10, y + 1);
  ctx.fillStyle = "#1e293b"; ctx.fillText(e.word.slice(e.typed), x0 + 10 + ctx.measureText(done).width, y + 1);
}
function grad(ctx, h, a, b) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function hills(ctx, g, color, base, amp, sp) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, g.h);
  for (let x = 0; x <= g.w + 20; x += 20) ctx.lineTo(x, g.h - base - Math.sin((x + g.t * sp) / 90) * amp - Math.sin((x + g.t * sp) / 37) * amp * 0.3);
  ctx.lineTo(g.w, g.h); ctx.fill();
}


const rrect = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
function drawCar(ctx, x, y, col, t, name) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -6); ctx.quadraticCurveTo(14, -10, 24, -22); ctx.lineTo(50, -22); ctx.quadraticCurveTo(62, -10, 76, -4); ctx.lineTo(76, 8); ctx.closePath(); ctx.fill(); ink(ctx);
  ctx.fillStyle = "rgba(186,230,253,.9)"; ctx.beginPath(); ctx.moveTo(28, -18); ctx.lineTo(48, -18); ctx.lineTo(58, -6); ctx.lineTo(22, -6); ctx.closePath(); ctx.fill();
  [18, 58].forEach((wx) => { ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.arc(wx, 10, 9, 0, 7); ctx.fill(); ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, 10, 5, t * 20, t * 20 + 4); ctx.stroke(); });
  ctx.font = "700 12px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(name, 38, -28);
  ctx.restore();
}
function drawTextCard(ctx, g, y) {
  const { w } = g, pad = 26, cw = Math.min(w - 40, 980), cx = (w - cw) / 2;
  const fs = clamp(Math.round(w / 40), 15, 26), lh = Math.round(fs * 1.7);
  ctx.font = `600 ${fs}px 'JetBrains Mono', ui-monospace, Menlo, monospace`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  const cwid = ctx.measureText("M").width, perLine = Math.max(10, Math.floor((cw - pad * 2) / cwid));
  const lines = []; let cur = "";
  g.text.split(" ").forEach((wd) => { if ((cur + " " + wd).trim().length > perLine) { lines.push(cur); cur = wd; } else cur = (cur + " " + wd).trim(); });
  lines.push(cur);
  ctx.shadowColor = "rgba(15,23,42,.25)"; ctx.shadowBlur = 24; ctx.fillStyle = "rgba(255,255,255,.96)"; rrect(ctx, cx, y, cw, lines.length * lh + pad * 2, 24); ctx.fill(); ctx.shadowBlur = 0;
  let gi = 0;
  lines.forEach((ln, li) => {
    for (let k = 0; k < ln.length; k++) {
      const x = cx + pad + k * cwid, by = y + pad + li * lh + fs + 4;
      ctx.fillStyle = gi < g.idx ? "#16a34a" : "#334155"; ctx.fillText(ln[k], x, by);
      if (gi === g.idx) { ctx.fillStyle = "#2563eb"; ctx.fillRect(x, by + 6, cwid, 3); }
      gi++;
    }
    gi++;
  });
}

function ink(ctx) { ctx.strokeStyle = "rgba(30,41,59,.9)"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke(); }
function face(ctx, s, worried) {
  ctx.fillStyle = "#fff";
  [-1, 1].forEach((k) => { ctx.beginPath(); ctx.ellipse(k * 7 * s, -2 * s, 5 * s, 6.5 * s, 0, 0, 7); ctx.fill(); });
  ctx.fillStyle = "#1e293b";
  [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(k * 7 * s + (worried ? s : 0), -1 * s, 2.7 * s, 0, 7); ctx.fill(); });
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2 * s; ctx.lineCap = "round"; ctx.beginPath();
  if (worried) ctx.arc(0, 12 * s, 3.6 * s, 0, 7); else ctx.arc(0, 5 * s, 7 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,105,135,.45)";
  [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(k * 13 * s, 7 * s, 3.4 * s, 0, 7); ctx.fill(); });
}

function decor(ctx, g) {
  const { w, h, t, mode } = g;
  if (mode === "balloon") {
    ctx.fillStyle = "rgba(30,64,120,.16)";
    [[0.2, 0.34], [0.62, 0.22]].forEach(([fx, fy], i) => { const x = (fx * w + t * 6) % (w + 100), y = fy * h + Math.sin(t * 0.6 + i) * 6; ctx.beginPath(); ctx.ellipse(x, y, 14, 17, 0, 0, 7); ctx.fill(); ctx.fillRect(x - 5, y + 18, 10, 6); });
  } else if (mode === "blaster") {
    const px = w * 0.14, py = h * 0.3, pg = ctx.createRadialGradient(px - 12, py - 12, 6, px, py, 46); pg.addColorStop(0, "#fda4af"); pg.addColorStop(1, "#7c3aed");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, 44, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(253,224,71,.7)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(px, py, 74, 16, -0.4, 0, 7); ctx.stroke();
    const k = (t * 0.25) % 1;
    if (k < 0.3) { const sx = w * (0.9 - k * 2), sy = h * (0.05 + k * 1.2); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 60, sy - 24); ctx.stroke(); }
  } else if (mode === "zombie") {
    const fl = 0.7 + Math.sin(t * 18) * 0.15, tg = ctx.createRadialGradient(110, h * 0.5, 4, 110, h * 0.5, 70); tg.addColorStop(0, `rgba(251,146,60,${fl})`); tg.addColorStop(1, "rgba(251,146,60,0)");
    ctx.fillStyle = tg; ctx.fillRect(40, h * 0.5 - 70, 140, 140);
  } else if (mode === "ninja") {
    g.stars.slice(0, 22).forEach(([x, y, r]) => { ctx.fillStyle = `rgba(253,224,71,${0.4 + 0.6 * Math.abs(Math.sin(t * 2 + x * 9))})`; ctx.beginPath(); ctx.arc(x * w + Math.sin(t + y * 9) * 20, y * h + Math.cos(t * 0.8 + x * 7) * 16, 2.2 * r, 0, 7); ctx.fill(); });
  } else if (mode === "rain") {
    const ph = t % 6;
    if (ph < 0.2) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - ph / 0.2)})`; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * 0.7, 0); ctx.lineTo(w * 0.67, h * 0.18); ctx.lineTo(w * 0.7, h * 0.2); ctx.lineTo(w * 0.65, h * 0.42); ctx.stroke(); }
  } else if (mode === "bubble") {
    ctx.fillStyle = "rgba(255,255,255,.2)";
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc((i * 97 + t * 14) % w, h * ((i * 0.083 + t * 0.02) % 1), 2 + (i % 3), 0, 7); ctx.fill(); }
  } else if (mode === "hunter") {
    const a = t * 1.2; ctx.save(); ctx.translate(w / 2, h / 2); ctx.fillStyle = "rgba(34,211,238,.07)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, h, a, a + 0.5); ctx.fill(); ctx.restore();
  } else if (mode === "sprint") {
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, h * 0.2); ctx.quadraticCurveTo(w / 2, h * 0.3, w, h * 0.2); ctx.stroke();
    for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (w / 16), y = h * 0.2 + Math.sin((i / 16) * Math.PI) * h * 0.075; ctx.fillStyle = PALETTE[i % PALETTE.length]; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x + Math.sin(t * 3 + i) * 2, y + 22); ctx.fill(); }
    if (g.runBoost > 0) { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const y = h * 0.64 + i * 22, x = 40 + ((i * 53) % 90); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y); ctx.stroke(); } }
  } else if (mode === "race") {
    const top = h * 0.08, rh = Math.min(62, h * 0.1) * 3 + 8, off = (t * 200) % 90;
    for (let x = -off; x < w + 90; x += 90) { ctx.fillStyle = "#15803d"; ctx.beginPath(); ctx.arc(x + 20, top + rh + 6, 16, 0, 7); ctx.arc(x + 44, top + rh + 4, 13, 0, 7); ctx.fill(); }
  } else if (mode === "sentence") {
    const star = (cx, cy, R, rot, col) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillStyle = col; for (let q = 0; q < 2; q++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-R / 2, -R / 2, R, R); } ctx.restore(); };
    star(w * 0.09, h * 0.14, 44, t * 0.25, "rgba(34,197,94,.22)"); star(w * 0.91, h * 0.82, 56, -t * 0.2, "rgba(37,99,235,.16)"); star(w * 0.88, h * 0.16, 30, t * 0.3, "rgba(245,158,11,.22)");
  }
}

function drawScene(ctx, g) {
  const { w, h, t, mode } = g;
  ctx.save();
  if (g.shake > 0) ctx.translate(rr(-1, 1) * g.shake, rr(-1, 1) * g.shake);
  if (mode === "balloon") {
    ctx.fillStyle = grad(ctx, h, "#38bdf8", "#e0f7ff"); ctx.fillRect(-20, -20, w + 40, h + 40);
    const sun = ctx.createRadialGradient(w * 0.85, h * 0.18, 4, w * 0.85, h * 0.18, 90); sun.addColorStop(0, "#fff7ae"); sun.addColorStop(1, "rgba(255,247,174,0)");
    ctx.fillStyle = sun; ctx.fillRect(w * 0.6, 0, w * 0.4, h * 0.5);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    g.clouds.forEach(([cx, cy, k]) => { const x = ((cx * (w + 300) + t * 14 * k) % (w + 300)) - 150, y = cy * h; [[0, 0, 40], [34, -14, 32], [66, 0, 36], [30, 8, 40]].forEach(([ox, oy, r]) => { ctx.beginPath(); ctx.arc(x + ox * k, y + oy * k, r * k, 0, 7); ctx.fill(); }); });
    hills(ctx, g, "#86efac", 70, 16, 6); hills(ctx, g, "#22c55e", 36, 12, 14);
  } else if (mode === "blaster") {
    ctx.fillStyle = grad(ctx, h, "#050816", "#3b1d6e"); ctx.fillRect(-20, -20, w + 40, h + 40);
    const neb = ctx.createRadialGradient(w * 0.7, h * 0.35, 10, w * 0.7, h * 0.35, w * 0.4); neb.addColorStop(0, "rgba(217,70,239,.28)"); neb.addColorStop(1, "rgba(217,70,239,0)");
    ctx.fillStyle = neb; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff"; g.stars.forEach(([x, y, r]) => { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + x * 9)); ctx.fillRect(x * w, (y * h + t * 10 * r) % h, r, r); }); ctx.globalAlpha = 1;
    ctx.fillStyle = "#1e1b4b"; ctx.fillRect(0, h - 38, w, 38);
  } else if (mode === "zombie") {
    ctx.fillStyle = grad(ctx, h, "#312e81", "#fb923c"); ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.fillStyle = "#fef3c7"; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.2, 34, 0, 7); ctx.fill();
    hills(ctx, g, "#3f2a63", 120, 24, 3); hills(ctx, g, "#1f3d1f", 54, 10, 8);
    ctx.fillStyle = "#64748b"; ctx.fillRect(0, h * 0.34, 92, h * 0.66); for (let i = 0; i < 4; i++) ctx.fillRect(i * 26, h * 0.34 - 14, 16, 16);
    ctx.fillStyle = "#475569"; ctx.fillRect(34, h * 0.56, 24, 44); ctx.fillStyle = "#ef4444"; ctx.fillRect(44, h * 0.34 - 46, 3, 32); ctx.beginPath(); ctx.moveTo(47, h * 0.34 - 46); ctx.lineTo(72, h * 0.34 - 38); ctx.lineTo(47, h * 0.34 - 30); ctx.fill();
  } else if (mode === "ninja") {
    ctx.fillStyle = grad(ctx, h, "#052e2b", "#115e59"); ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.fillStyle = "#ccfbf1"; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.2, 40, 0, 7); ctx.fill();
    for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9), sway = Math.sin(t + i) * 4; ctx.fillStyle = i % 2 ? "#14532d" : "#166534"; ctx.fillRect(x + sway, 0, 14, h); ctx.fillStyle = "#052e16"; for (let y = 60; y < h; y += 90) ctx.fillRect(x + sway - 2, y, 18, 4); }
  } else if (mode === "rain") {
    ctx.fillStyle = grad(ctx, h, "#1e293b", "#475569"); ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.fillStyle = "#334155";
    for (let i = 0; i < 6; i++) { const cx = ((i * 220 + t * 12) % (w + 300)) - 100; [[0, 0, 50], [50, -14, 42], [96, 2, 46]].forEach(([ox, oy, r]) => { ctx.beginPath(); ctx.arc(cx + ox, 30 + oy, r, 0, 7); ctx.fill(); }); }
    ctx.strokeStyle = "rgba(186,230,253,.45)"; ctx.lineWidth = 1.5;
    g.stars.forEach(([x, y, r]) => { const yy = (y * h + t * 420 * r) % h; ctx.beginPath(); ctx.moveTo(x * w, yy); ctx.lineTo(x * w - 5, yy + 16); ctx.stroke(); });
    ctx.fillStyle = "#0f172a"; ctx.fillRect(0, h - 44, w, 44); ctx.strokeStyle = "rgba(125,211,252,.5)";
    for (let i = 0; i < 6; i++) { const rp = (t * 0.8 + i / 6) % 1; ctx.beginPath(); ctx.ellipse(((i * 173) % w) + 40, h - 22, 8 + rp * 26, 3 + rp * 7, 0, 0, 7); ctx.stroke(); }
  } else if (mode === "bubble") {
    ctx.fillStyle = grad(ctx, h, "#38bdf8", "#075985"); ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.fillStyle = "rgba(255,255,255,.07)";
    for (let i = 0; i < 5; i++) { const x = (i + 0.5) * (w / 5) + Math.sin(t * 0.4 + i) * 40; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(x + 120, h); ctx.lineTo(x - 80, h); ctx.fill(); }
    ctx.fillStyle = "#fde68a"; ctx.fillRect(0, h - 26, w, 26);
    ctx.strokeStyle = "#15803d"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) { const x = 30 + i * (w / 9); ctx.beginPath(); ctx.moveTo(x, h - 20); ctx.quadraticCurveTo(x + Math.sin(t * 1.5 + i) * 14, h - 60, x + Math.sin(t + i) * 8, h - 90); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,255,255,.35)"; g.stars.slice(0, 25).forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x * w, h - ((y * h + t * 20 * r) % h), r * 2, 0, 7); ctx.fill(); });
  } else if (mode === "hunter") {
    ctx.fillStyle = grad(ctx, h, "#0b0720", "#251a52"); ctx.fillRect(-20, -20, w + 40, h + 40);
    ctx.strokeStyle = "rgba(167,139,250,.14)"; ctx.lineWidth = 1; const off = (t * 16) % 50;
    for (let x = -off; x < w; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = -off; y < h; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  } else if (mode === "sprint") {
    ctx.fillStyle = grad(ctx, h * 0.62, "#fdba74", "#fff7ed"); ctx.fillRect(-20, -20, w + 40, h);
    ctx.fillStyle = "#fff";
    g.clouds.forEach(([cx, cy, k]) => { ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(((cx * (w + 300) + t * 20 * k) % (w + 300)) - 100, cy * h * 0.7, 60 * k, 22 * k, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
    ctx.fillStyle = "#22c55e"; ctx.fillRect(0, h * 0.62, w, h * 0.06); ctx.fillStyle = "#ef4444"; ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = "rgba(255,255,255,.75)"; const so = (t * (260 + g.runBoost * 400)) % 120; for (let x = -so; x < w; x += 120) ctx.fillRect(x, h * 0.84, 60, 5);
    const rx = 160 + g.runBoost * 60, ry = h * 0.62 + 4, bob = Math.sin(t * 22) * 1.5;
    ctx.save(); ctx.translate(rx, ry + bob);
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(0, 40, 54, 7, 0, 0, 7); ctx.fill();
    const fl = 14 + Math.random() * 10 + g.runBoost * 30, fg = ctx.createLinearGradient(-50, 0, -50 - fl - 20, 0); fg.addColorStop(0, "#fde047"); fg.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-48, -8); ctx.lineTo(-48 - fl - 22, 4); ctx.lineTo(-48, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#475569"; ctx.beginPath(); ctx.moveTo(-34, 14); ctx.lineTo(-52, 34); ctx.lineTo(-20, 28); ctx.closePath(); ctx.fill(); ink(ctx);
    const bd = ctx.createLinearGradient(0, -30, 0, 30); bd.addColorStop(0, "#fdba74"); bd.addColorStop(1, "#ea580c");
    ctx.fillStyle = bd; ctx.beginPath(); ctx.moveTo(-48, -14); ctx.lineTo(24, -20); ctx.quadraticCurveTo(66, -10, 74, 6); ctx.quadraticCurveTo(66, 20, 24, 24); ctx.lineTo(-48, 20); ctx.quadraticCurveTo(-56, 4, -48, -14); ctx.closePath(); ctx.fill(); ink(ctx);
    ctx.fillStyle = "rgba(186,230,253,.95)"; ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(30, -16); ctx.quadraticCurveTo(46, -6, 48, 2); ctx.lineTo(6, 2); ctx.closePath(); ctx.fill(); ink(ctx);
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, 8); ctx.lineTo(-4, 8); ctx.stroke();
    [-22, 26].forEach((wx) => { ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(wx, 28, 9, 0, 7); ctx.fill(); ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, 28, 4.5, t * 24, t * 24 + 4); ctx.stroke(); });
    ctx.restore();
  } else if (mode === "race") {
    ctx.fillStyle = grad(ctx, h * 0.5, "#7dd3fc", "#e0f2fe"); ctx.fillRect(-20, -20, w + 40, h + 40);
    const top = h * 0.08, lh = Math.min(62, h * 0.1), rh = lh * 3 + 8;
    ctx.fillStyle = "#475569"; ctx.fillRect(0, top, w, rh);
    ctx.fillStyle = "rgba(255,255,255,.8)"; const ro = (t * 240) % 80; for (let l = 1; l < 3; l++) for (let x = -ro; x < w; x += 80) ctx.fillRect(x, top + 4 + l * lh - 2, 40, 4);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "#111827" : "#fff"; ctx.fillRect(w - 34, top + (k * rh) / 6, 14, rh / 6); }
    const prog = [g.idx / g.text.length, ...g.bots.map((b) => b.pos / g.text.length)], cols = ["#3b82f6", ...g.bots.map((b) => b.col)], names = ["You", ...g.bots.map((b) => b.name)];
    prog.forEach((p, i) => drawCar(ctx, 30 + p * (w - 180), top + 8 + i * lh + lh / 2, cols[i], t, names[i]));
    drawTextCard(ctx, g, top + rh + 36);
  } else if (mode === "sentence") {
    ctx.fillStyle = grad(ctx, h, "#ecfeff", "#dcfce7"); ctx.fillRect(-20, -20, w + 40, h + 40);
    for (let i = 0; i < g.sentences.length; i++) { ctx.fillStyle = i < g.si ? "#22c55e" : i === g.si ? "#2563eb" : "#cbd5e1"; ctx.beginPath(); ctx.arc(w / 2 + (i - 2) * 34, h * 0.16, 10, 0, 7); ctx.fill(); }
    drawTextCard(ctx, g, h * 0.28);
    ctx.font = "800 28px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f59e0b"; ctx.fillText("★".repeat(g.starCount || 0), w / 2, h * 0.9);
  }
  decor(ctx, g);
  // entities
  g.ents.forEach((e) => {
    const lock = g.lock === e;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(g.sc, g.sc);
    if (mode === "balloon") {
      const r = 27; ctx.rotate(Math.sin(t * 2 + e.ph) * 0.08);
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, r * 1.3); ctx.quadraticCurveTo(9 * Math.sin(t * 3 + e.ph), r * 2.1, 0, r * 2.8); ctx.stroke();
      ctx.fillStyle = e.col; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.2, 0, 0, 7); ctx.fill(); ink(ctx);
      ctx.beginPath(); ctx.moveTo(-6, r * 1.2); ctx.lineTo(6, r * 1.2); ctx.lineTo(0, r * 1.45); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.5, r * 0.17, r * 0.34, 0.5, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 4, r * 0.78, r * 0.22, 0, 0, Math.PI); ctx.stroke();
    } else if (mode === "blaster") {
      ctx.translate(0, Math.sin(t * 3 + e.ph) * 4);
      ctx.fillStyle = "rgba(251,191,36,.6)"; ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(0, -30 - Math.random() * 8); ctx.fill();
      ctx.fillStyle = "rgba(186,230,253,.95)"; ctx.beginPath(); ctx.ellipse(0, 0, 18, 16, 0, Math.PI, 0); ctx.fill(); ink(ctx);
      ctx.fillStyle = lock ? "#fde047" : "#67e8f9"; ctx.beginPath(); ctx.arc(0, -6, 7, 0, 7); ctx.fill();
      ctx.fillStyle = e.col; ctx.beginPath(); ctx.ellipse(0, 6, 38, 12, 0, 0, 7); ctx.fill(); ink(ctx);
      for (let k = -2; k <= 2; k++) { ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t * 6 + k))})`; ctx.beginPath(); ctx.arc(k * 13, 8, 3, 0, 7); ctx.fill(); }
    } else if (mode === "zombie") {
      const fl = 1 + Math.sin(t * 20 + e.ph) * 0.08;
      const tail = ctx.createLinearGradient(0, 0, 130, 0); tail.addColorStop(0, e.col + "cc"); tail.addColorStop(1, "rgba(251,146,60,0)");
      ctx.fillStyle = tail; ctx.beginPath(); ctx.moveTo(0, -22 * fl); ctx.quadraticCurveTo(70, -34, 130, 0); ctx.quadraticCurveTo(70, 34, 0, 22 * fl); ctx.closePath(); ctx.fill();
      for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(255,237,160,${0.5 - k * 0.1})`; ctx.beginPath(); ctx.arc(30 + k * 22 + Math.sin(t * 18 + k) * 4, Math.sin(t * 14 + k * 2) * 10, 8 - k * 1.6, 0, 7); ctx.fill(); }
      const og = ctx.createRadialGradient(-6, -6, 3, 0, 0, 30); og.addColorStop(0, "#fffbe0"); og.addColorStop(0.35, "#fbbf24"); og.addColorStop(1, e.col);
      ctx.shadowColor = e.col; ctx.shadowBlur = 24; ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, 0, 28 * fl, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ink(ctx);
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 17, 3.6, 5.1); ctx.stroke();
    } else if (mode === "ninja") {
      ctx.rotate(e.rot);
      const f = ctx.createRadialGradient(-10, -10, 4, 0, 0, 38); f.addColorStop(0, "#fff"); f.addColorStop(0.25, e.col); f.addColorStop(1, e.col);
      ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, 36, 0, 7); ctx.fill(); ink(ctx);
      ctx.fillStyle = "#16a34a"; ctx.beginPath(); ctx.ellipse(6, -38, 14, 6, -0.5, 0, 7); ctx.fill();
      ctx.rotate(-e.rot); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 27, 3.7, 5.2); ctx.stroke(); ctx.fillStyle = lock ? "#fde047" : "#fff"; ctx.font = "800 32px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.strokeStyle = "rgba(30,41,59,.7)"; ctx.lineWidth = 3; ctx.strokeText(e.word.toUpperCase(), 0, 2); ctx.fillText(e.word.toUpperCase(), 0, 2);
    } else if (mode === "rain") {
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.bezierCurveTo(30, 0, 24, 28, 0, 28); ctx.bezierCurveTo(-24, 28, -30, 0, 0, -30);
      const dg = ctx.createLinearGradient(0, -30, 0, 28); dg.addColorStop(0, "#7dd3fc"); dg.addColorStop(1, lock ? "#fde047" : "#2563eb");
      ctx.fillStyle = dg; ctx.fill(); ink(ctx);
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.ellipse(-11, 4, 4, 9, 0.3, 0, 7); ctx.fill();
    } else if (mode === "bubble") {
      const wob = 1 + Math.sin(t * 3 + e.ph) * 0.04; ctx.scale(wob, 1 / wob);
      const bg2 = ctx.createRadialGradient(-10, -12, 4, 0, 0, 38); bg2.addColorStop(0, "rgba(255,255,255,.85)"); bg2.addColorStop(0.5, "rgba(255,255,255,.15)"); bg2.addColorStop(1, e.col + "99");
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(0, 0, 38, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.ellipse(-14, -16, 8, 5, -0.6, 0, 7); ctx.fill();
      ctx.fillStyle = lock ? "#facc15" : "#fff"; ctx.strokeStyle = "rgba(15,23,42,.55)"; ctx.lineWidth = 4; ctx.font = "800 32px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeText(e.word.toUpperCase(), 0, 2); ctx.fillText(e.word.toUpperCase(), 0, 2);
    } else if (mode === "hunter") {
      const k = clamp(e.life / e.max, 0, 1), urgent = k < 0.3;
      ctx.shadowColor = urgent ? "#ef4444" : "#a78bfa"; ctx.shadowBlur = 22; ctx.fillStyle = "#f8fafc"; rrect(ctx, -34, -34, 68, 68, 16); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#e2e8f0"; rrect(ctx, -28, -28, 56, 52, 12); ctx.fill();
      ctx.fillStyle = "#1e293b"; ctx.font = "800 36px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(e.word.toUpperCase(), 0, -1);
      ctx.strokeStyle = urgent ? "#ef4444" : "#22d3ee"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    } else if (mode === "sprint") {
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(-26, 12, 52, 6); ctx.fillRect(-22, 12, 5, 30); ctx.fillRect(17, 12, 5, 30);
    }
    ctx.restore();
    if (["balloon", "blaster", "zombie", "rain", "sprint"].includes(mode)) label(ctx, e, lock, { balloon: 62, blaster: 48, zombie: -46, rain: 44, sprint: -34 }[mode], g.sc);
  });
  // player
  const o = origin(g);
  if (mode === "blaster") {
    const a = g.lock ? Math.atan2(g.lock.x - o[0], o[1] - g.lock.y) : 0;
    ctx.save(); ctx.translate(o[0], o[1]); ctx.rotate(a); ctx.shadowColor = "#67e8f9"; ctx.shadowBlur = 14; ctx.fillStyle = "#e2e8f0";
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(16, 14); ctx.lineTo(0, 8); ctx.lineTo(-16, 14); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  g.shots.forEach((s) => {
    ctx.globalAlpha = clamp(s.life / 0.16, 0, 1); ctx.lineCap = "round";
    ctx.shadowColor = mode === "blaster" ? "#22d3ee" : "#fff"; ctx.shadowBlur = 12;
    ctx.strokeStyle = mode === "blaster" ? "#67e8f9" : mode === "ninja" ? "#f8fafc" : "#fef08a"; ctx.lineWidth = mode === "ninja" ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  });
  g.parts.forEach((p) => {
    ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.color;
    if (p.half) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * p.half); ctx.beginPath(); ctx.arc(0, 0, p.r, p.half > 0 ? -Math.PI / 2 : Math.PI / 2, p.half > 0 ? Math.PI / 2 : (3 * Math.PI) / 2); ctx.fill(); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
  ctx.font = "800 24px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  g.pops.forEach((p) => { ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = "#fde047"; ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 3; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y); ctx.globalAlpha = 1; });
  if (g.banner > 0) { ctx.globalAlpha = clamp(g.banner, 0, 1); ctx.font = "900 54px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 6; const bt = g.bannerText || `Level ${g.level}`; ctx.strokeText(bt, w / 2, h * 0.3); ctx.fillText(bt, w / 2, h * 0.3); ctx.globalAlpha = 1; }
  if (g.flash > 0) { ctx.fillStyle = `rgba(239,68,68,${g.flash})`; ctx.fillRect(-20, -20, w + 40, h + 40); }
  ctx.restore();
}

const ARC_COLOR = { balloon: "#38bdf8", blaster: "#a855f7", zombie: "#f97316", ninja: "#10b981", rain: "#6366f1", bubble: "#14b8a6", hunter: "#d946ef", sprint: "#f59e0b", race: "#f43f5e", sentence: "#22c55e" };
const ARC_ICONS = { balloon: Cloud, blaster: Rocket, zombie: Flame, ninja: Apple, rain: CloudRain, bubble: CircleDot, hunter: Target, sprint: Zap, race: Flag, sentence: Type };

function makeThumb(id, W = 480, H = 270) {
  try {
    const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2;
    const ctx = c.getContext("2d"), g = newGame(id, W, H, "normal");
    ctx.scale(2, 2); g.sc = W > 800 ? 1 : 0.85;
    g.level = 2; g.mute = true; g.countdown = 0;
    if (g.text) { g.idx = Math.floor(g.text.length * 0.35); if (g.bots) g.bots.forEach((b, i) => { b.pos = g.text.length * (0.5 + i * 0.12); }); }
    for (let i = 0; i < 90; i++) { if (i % 15 === 0) g.spawn = 0; step(g, 0.05); }
    g.lock = g.ents[0] || null; if (g.lock) g.lock.typed = Math.min(1, g.lock.word.length - 1);
    g.banner = 0; g.shake = 0; g.flash = 0; g.shots = []; g.pops = [];
    drawScene(ctx, g);
    return c.toDataURL("image/jpeg", 0.92);
  } catch {
    return "";
  }
}

function gstats(g) {
  const el = g.started ? Math.max(1, g.t - g.t0) : 0, chars = g.text ? g.idx + g.doneChars : g.chars, total = g.good + g.bad;
  return { wpm: el ? Math.round(chars / 5 / (el / 60)) : 0, acc: total ? Math.round((g.good / total) * 100) : 100, el: Math.round(el) };
}

function ArcadeGames({ dark, onEnd, soundOn, onSound, accent, physical }) {
  const [mode, setMode] = React.useState("balloon");
  const [diff, setDiff] = React.useState("normal");
  const [phase, setPhase] = React.useState("menu");
  const [runId, setRunId] = React.useState(0);
  const [hud, setHud] = React.useState({ score: 0, level: 1, lives: 3, combo: 0, lock: "", typed: 0, paused: false, time: null, place: 0 });
  const [best, setBest] = React.useState(() => { try { return JSON.parse(localStorage.getItem("googizArcade2")) || {}; } catch { return {}; } });
  const bestRef = React.useRef({});
  bestRef.current = best;
  const thumbs = React.useMemo(() => (typeof document === "undefined" ? {} : Object.fromEntries(Object.keys(ARC).map((id) => [id, makeThumb(id)]))), []);
  const wrap = React.useRef(null), cv = React.useRef(null), inp = React.useRef(null), G = React.useRef(null), raf = React.useRef(0);
  const ac = accent || "#1e88e5";
  const vvh = useVisualHeight();
  const [heroIdx, setHeroIdx] = React.useState(1);
  const ids = Object.keys(ARC), heroId = ids[heroIdx % ids.length];
  const heroSrc = React.useMemo(() => (typeof document === "undefined" || phase !== "menu" ? "" : makeThumb(heroId, 1100, 440)), [heroId, phase]);
  React.useEffect(() => {
    if (phase !== "menu") return undefined;
    const tm = setInterval(() => setHeroIdx((i) => i + 1), 7000);
    return () => clearInterval(tm);
  }, [phase]);

  const leaveFullscreen = () => { try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } catch {} };
  React.useEffect(() => () => { cancelAnimationFrame(raf.current); leaveFullscreen(); }, []);

  React.useEffect(() => {
    if (phase !== "play") return undefined;
    const c = cv.current, box = wrap.current;
    const g = (G.current = newGame(mode, 800, 500, diff));
    const fit = () => { const r = box.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = r.width * dpr; c.height = r.height * dpr; g.w = r.width; g.h = r.height; g.dpr = dpr; };
    const sync = () => { const st = gstats(g); setHud({ score: g.score, level: g.level, lives: g.lives, combo: g.combo, lock: g.lock ? g.lock.word : "", typed: g.lock ? g.lock.typed : 0, paused: g.paused, time: g.timeLeft === undefined ? null : Math.ceil(g.timeLeft), place: g.place || 0, wpm: st.wpm, acc: st.acc, el: st.el, count: Math.ceil(g.countdown || 0), prog: g.text ? Math.round((g.idx / g.text.length) * 100) : 0, live: g.bots ? 1 + g.bots.filter((b2) => b2.pos > g.idx).length : 0, si: g.si || 0, stars: g.starCount || 0, newBest: !!g.newBest, podium: g.podium || null }); };
    const togglePause = (v) => { g.paused = v === undefined ? !g.paused : v; sync(); };
    const onKey = (e) => { if (e.key === "Escape") togglePause(); };
    const onHide = () => { if (document.hidden) togglePause(true); };
    fit(); g.sc = clamp(g.w / 900, 0.62, 1); sync(); if (inp.current) inp.current.focus();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { fit(); g.sc = clamp(g.w / 900, 0.62, 1); }) : null; if (ro) ro.observe(box);
    window.addEventListener("resize", fit); window.addEventListener("keydown", onKey); document.addEventListener("visibilitychange", onHide);
    g.togglePause = togglePause;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const ctx = c.getContext("2d"); ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      if (!g.paused && !g.over) step(g, dt);
      drawScene(ctx, g);
      if (g.dirty) { g.dirty = false; sync(); }
      if ((g.lives <= 0 || g.finished) && !g.over) {
        g.newBest = g.score > (bestRef.current[mode + diff] || 0); g.over = true; sync(); setPhase("over"); sfx(g.place === 1 || g.mode === "sentence" ? "level" : "over");
        setBest((b) => { const nb = { ...b, [mode + diff]: Math.max(b[mode + diff] || 0, g.score) }; try { localStorage.setItem("googizArcade2", JSON.stringify(nb)); } catch {} return nb; });
        if (onEnd) onEnd(g.score);
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf.current); if (ro) ro.disconnect(); window.removeEventListener("resize", fit); window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onHide); };
  }, [runId]);

  const launch = (id) => {
    setMode(id); setPhase("play"); setRunId((n) => n + 1);
    try { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {}); } catch {}
  };
  const exit = () => { cancelAnimationFrame(raf.current); G.current = null; setPhase("menu"); leaveFullscreen(); };
  const toggleFull = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch {} };
  const onInput = (e) => { const ch = e.target.value.slice(-1); e.target.value = ""; if (ch && G.current) press(G.current, ch); };
  const bestNow = best[mode + diff] || 0;
  const surface = dark ? "bg-slate-900 text-slate-100" : "bg-white text-slate-800";
  const chip = "px-3 py-1.5 rounded-full bg-black/35 backdrop-blur text-sm font-semibold text-white flex items-center gap-1.5";
  const timedMode = ["sprint", "race", "sentence"].includes(mode);
  const hasLives = !timedMode;
  const starsEarned = hud.acc >= 97 ? 3 : hud.acc >= 90 ? 2 : 1;
  const ordinal = (n) => ({ 1: "1st", 2: "2nd", 3: "3rd" }[n] || `${n}th`);
  const endTitle = mode === "race" ? (hud.place === 1 ? "You won!" : `You finished ${ordinal(hud.place)}`) : mode === "sprint" ? "Time's up" : mode === "sentence" ? "All sentences done" : "Game over";

  if (phase === "menu") {
    const rows = [["Arcade classics", ["balloon", "blaster", "rain", "bubble"]], ["Action and reflex", ["ninja", "hunter", "zombie"]], ["Timed and accuracy", ["sprint", "race", "sentence"], "Your speed and accuracy are tracked. Earn stars and medals."]];
    const H = ARC[heroId];
    return (
      <div className={`rounded-3xl p-4 sm:p-6 space-y-7 ${surface}`}>
        <div className="relative rounded-3xl overflow-hidden aspect-[4/3] sm:aspect-[21/9] bg-slate-900 shadow-xl">
          {heroSrc ? <img key={heroId} src={heroSrc} alt="" className="gz-fade absolute inset-0 w-full h-full object-cover" /> : <div className={`absolute inset-0 bg-gradient-to-br ${H.grad}`} />}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute left-5 bottom-5 sm:left-10 sm:bottom-10 right-5 max-w-lg text-white">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-semibold" style={{ background: ARC_COLOR[heroId] }}>{H.tag}</span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur capitalize">{diff}</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight drop-shadow-lg">{H.name}</h2>
            <p className="text-sm sm:text-base text-white/85 mt-2 hidden sm:block">{H.blurb}</p>
            <div className="flex items-center gap-3 mt-4">
              <button type="button" onClick={() => launch(heroId)} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-slate-900 font-semibold shadow-xl hover:scale-105 transition"><Play className="w-5 h-5" fill="currentColor" />Play now</button>
              <span className="text-sm font-semibold text-white/80">Best {best[heroId + diff] || 0}</span>
            </div>
          </div>
          <div className="absolute right-4 bottom-4 flex gap-1.5">
            {ids.map((id, i) => <button key={id} type="button" aria-label={`Show ${ARC[id].name}`} onClick={() => setHeroIdx(i)} className={`h-1.5 rounded-full transition-all ${i === heroIdx % ids.length ? "w-6 bg-white" : "w-1.5 bg-white/50"}`} />)}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-semibold">All games</h2><p className="text-sm opacity-60">Tap a poster to play it full screen.</p></div>
          <div className={`flex gap-1 p-1 rounded-full ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
            {Object.keys(DIFF).map((d) => <button key={d} type="button" onClick={() => setDiff(d)} style={diff === d ? { background: ac, color: "#fff" } : undefined} className="px-4 py-1.5 rounded-full text-sm font-semibold capitalize">{d}</button>)}
          </div>
        </div>
        {rows.map(([title, list, sub]) => (
          <section key={title}>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="text-xs opacity-60 mb-3 min-h-[1rem]">{sub || ""}</p>
            <DragRow>
              {list.map((id) => {
                const a = ARC[id], Icon = ARC_ICONS[id];
                return (
                  <button key={id} type="button" onClick={() => launch(id)} className="group snap-start shrink-0 w-[260px] sm:w-[320px] text-left">
                    <div className="relative aspect-video rounded-2xl overflow-hidden transition duration-300 group-hover:scale-[1.05]" style={{ boxShadow: `0 14px 34px -14px ${ARC_COLOR[id]}` }}>
                      <div className={`absolute inset-0 bg-gradient-to-br ${a.grad}`} />
                      {thumbs[id] && <img src={thumbs[id]} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover pointer-events-none" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white" style={{ background: ARC_COLOR[id] }}>{a.tag}</span>
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white bg-black/45 backdrop-blur">Best {best[id + diff] || 0}</span>
                      <div className="absolute left-3 bottom-3 right-3 flex items-end gap-2">
                        <span className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-white" style={{ background: ARC_COLOR[id] }}><Icon className="w-5 h-5" strokeWidth={1.75} /></span>
                        <div className="min-w-0"><div className="text-white font-extrabold text-lg leading-tight drop-shadow">{a.name}</div>{a.meta && <div className="text-[11px] text-white/85 font-medium">{a.meta}</div>}</div>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"><span className="w-14 h-14 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-2xl"><Play className="w-6 h-6 ml-0.5" fill="currentColor" /></span></div>
                    </div>
                    <div className="text-xs opacity-65 mt-2 px-1 leading-relaxed">{a.blurb}</div>
                  </button>
                );
              })}
            </DragRow>
          </section>
        ))}
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-[1000] bg-slate-900 text-white" style={{ height: vvh || undefined }} onClick={() => inp.current && inp.current.focus()}>
      <div ref={wrap} className="absolute inset-0">
        <canvas ref={cv} className="absolute inset-0 w-full h-full" />
        {hud.count > 0 && phase === "play" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div key={hud.count} className="gz-pop text-8xl sm:text-9xl font-extrabold text-white drop-shadow-2xl">{hud.count}</div>
            <div className="mt-3 px-4 py-1.5 rounded-full bg-black/40 text-white text-sm font-semibold">{ARC[mode].hint}</div>
          </div>
        )}
        {(hud.paused || phase === "over") && (
          <div className="absolute inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white text-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-4 text-center">
              <div><div className="text-xs font-semibold uppercase tracking-wider opacity-50">{ARC[mode].name}</div><div className="text-2xl font-semibold mt-1">{phase === "over" ? endTitle : "Paused"}</div></div>
              {phase === "over" && timedMode && <div className="flex justify-center gap-2">{[0, 1, 2].map((i) => <GStar key={i} i={i} on={i < starsEarned} />)}</div>}
              {phase === "over" && (
                <div className="grid grid-cols-2 gap-3 text-left">
                  {[["Score", hud.score], ["Accuracy", `${hud.acc}%`], ["Speed", `${hud.wpm} WPM`], ["Time", `${hud.el}s`]].map(([l, v]) => (
                    <div key={l} className="rounded-2xl bg-slate-50 px-4 py-3"><div className="text-xs opacity-60">{l}</div><div className="text-xl font-bold" style={l === "Score" ? { color: ac } : undefined}>{v}</div></div>
                  ))}
                </div>
              )}
              {phase === "over" && hud.newBest && <div className="text-sm font-semibold text-emerald-600">New best score!</div>}
              {phase === "over" && hud.podium && (
                <div className="space-y-1.5 text-left">
                  {hud.podium.map((p, i) => (
                    <div key={p.name} className="flex items-center gap-3 rounded-xl px-3 py-2 bg-slate-50">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: ["#f59e0b", "#94a3b8", "#b45309"][i] }}>{i + 1}</span>
                      <span className="font-semibold flex-1">{p.name}</span><span className="text-xs opacity-60">{Math.round(p.p * 100)}%</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2 justify-center pt-1">
                <button type="button" onClick={phase === "over" ? () => launch(mode) : () => G.current.togglePause(false)} style={{ background: ac }} className="px-6 py-2.5 rounded-full text-white font-semibold">{phase === "over" ? "Play again" : "Resume"}</button>
                <button type="button" onClick={exit} className="px-6 py-2.5 rounded-full bg-slate-100 text-slate-700 font-semibold">Menu</button>
              </div>
            </div>
          </div>
        )}
        {mode === "sprint" && hud.time !== null && hud.count === 0 && (
          <div className="absolute left-1/2 top-14 -translate-x-1/2 w-16 h-16 pointer-events-none">
            <svg viewBox="0 0 56 56" className="w-full h-full">
              <circle cx="28" cy="28" r="23" fill="rgba(0,0,0,.35)" stroke="rgba(255,255,255,.25)" strokeWidth="5" />
              <circle cx="28" cy="28" r="23" fill="none" stroke={hud.time <= 10 ? "#f87171" : "#fff"} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(hud.time / 60) * 144.5} 144.5`} transform="rotate(-90 28 28)" />
              <text x="28" y="33" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff">{hud.time}</text>
            </svg>
          </div>
        )}
      </div>
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-2 pointer-events-none">
        <button type="button" onClick={exit} className={`${chip} pointer-events-auto hover:bg-black/50`}><X className="w-4 h-4" strokeWidth={2} />Exit</button>
        <span className={`${chip} hidden sm:flex`}>{ARC[mode].name}</span>
        <span className={chip}>Score {hud.score}</span>
        {timedMode && <span className={chip}>{hud.wpm} WPM</span>}
        {timedMode && <span className={`${chip} hidden sm:flex`}>{hud.acc}% acc</span>}
        {mode === "race" && hud.count === 0 && <span className={chip} style={{ background: ac }}>{ordinal(hud.live)} place</span>}
        {mode === "sentence" && <span className={chip}>Sentence {Math.min(5, hud.si + 1)}/5</span>}
        {hasLives && <span className={`${chip} hidden sm:flex`}>Level {hud.level}</span>}
        {hasLives && <span className={chip}>{[0, 1, 2].map((i) => <Heart key={i} className={`w-4 h-4 ${i < hud.lives ? "fill-rose-500 text-rose-500" : "text-white/40"}`} />)}</span>}
        {hud.combo > 1 && <span className={chip} style={{ background: ac }}>Combo x{hud.combo}</span>}
        <div className="ml-auto flex gap-2 pointer-events-auto">
          <button type="button" aria-label="Toggle sound" onClick={onSound} className={`${chip} hover:bg-black/50`}>{soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}</button>
          <button type="button" aria-label="Full screen" onClick={toggleFull} className={`${chip} hover:bg-black/50`}><Maximize2 className="w-4 h-4" /></button>
          <button type="button" aria-label="Pause" onClick={() => G.current && G.current.togglePause()} className={`${chip} hover:bg-black/50`}>{hud.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}</button>
        </div>
      </div>
      {(mode === "race" || mode === "sentence") && <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[min(520px,86vw)] h-2 rounded-full bg-black/25 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${hud.prog}%`, background: ac }} /></div>}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 max-w-[92vw] px-6 py-3 rounded-full bg-white/95 text-slate-800 shadow-2xl font-mono text-xl sm:text-2xl tracking-[0.2em] min-w-[220px] text-center">
        {hud.lock ? <><span className="text-emerald-600">{hud.lock.slice(0, hud.typed)}</span><span>{hud.lock.slice(hud.typed)}</span></> : <span className="text-sm tracking-normal font-sans opacity-60">{ARC[mode].hint}</span>}
      </div>
      <input ref={inp} onInput={onInput} inputMode={physical ? "none" : "text"} aria-label="Type the words" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoFocus className="absolute opacity-0 w-px h-px bottom-0 left-0" />
    </div>
  );
}

function GStar({ on, i = 0, size = "w-12 h-12" }) {
  return (
    <svg viewBox="0 0 24 24" className={`${size} gz-star`} style={{ animationDelay: `${i * 0.18}s` }}>
      <path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6 6.2 20.7l1.1-6.5L2.6 9.6l6.5-.9z" fill={on ? "#fbbf24" : "#e2e8f0"} stroke={on ? "#d97706" : "#cbd5e1"} strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

function DragRow({ children }) {
  const ref = React.useRef(null);
  const st = React.useRef({ down: false, x: 0, left: 0, moved: false });
  const [edge, setEdge] = React.useState({ l: false, r: true });
  const upd = () => { const el = ref.current; if (el) setEdge({ l: el.scrollLeft > 4, r: el.scrollLeft < el.scrollWidth - el.clientWidth - 4 }); };
  React.useEffect(() => {
    upd();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(upd) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => { if (ro) ro.disconnect(); };
  }, []);
  const down = (e) => { if (e.pointerType === "mouse" && e.button === 0) st.current = { down: true, x: e.clientX, left: ref.current.scrollLeft, moved: false }; };
  const move = (e) => {
    const s2 = st.current;
    if (!s2.down) return;
    const dx = e.clientX - s2.x;
    if (!s2.moved && Math.abs(dx) > 6) { s2.moved = true; ref.current.style.scrollSnapType = "none"; ref.current.style.cursor = "grabbing"; try { ref.current.setPointerCapture(e.pointerId); } catch {} }
    if (s2.moved) ref.current.scrollLeft = s2.left - dx;
  };
  const up = () => {
    const s2 = st.current;
    if (!s2.down) return;
    s2.down = false;
    if (ref.current) { ref.current.style.cursor = ""; ref.current.style.scrollSnapType = ""; }
    setTimeout(() => { s2.moved = false; }, 0);
  };
  const by = (d) => { if (ref.current) ref.current.scrollBy({ left: d * Math.max(240, ref.current.clientWidth * 0.8), behavior: "smooth" }); };
  const arrow = "hidden sm:flex absolute top-[40%] -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 text-slate-800 shadow-xl items-center justify-center hover:scale-105 transition z-10";
  return (
    <div className="relative">
      <div ref={ref} onScroll={upd} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={(e) => { if (st.current.moved) { e.preventDefault(); e.stopPropagation(); } }} onDragStart={(e) => e.preventDefault()} className="gz-noscroll flex gap-4 overflow-x-auto pb-5 pt-1 select-none cursor-grab">
        {children}
      </div>
      {edge.l && <button type="button" aria-label="Scroll left" onClick={() => by(-1)} className={`${arrow} left-1`}><ArrowLeft className="w-5 h-5" /></button>}
      {edge.r && <button type="button" aria-label="Scroll right" onClick={() => by(1)} className={`${arrow} right-1`}><ArrowRight className="w-5 h-5" /></button>}
    </div>
  );
}

function GoalRing({ sec, goal, accent, dark, onEdit }) {
  const pct = Math.min(1, sec / Math.max(1, goal)), r = 30, C = 2 * Math.PI * r;
  return (
    <button type="button" onClick={onEdit} aria-label="Daily goal, tap to edit" className="flex items-center gap-3 text-left">
      <svg viewBox="0 0 76 76" className="w-[76px] h-[76px] shrink-0" role="img" aria-label={`${Math.floor(sec / 60)} of ${Math.round(goal / 60)} minutes`}>
        <circle cx="38" cy="38" r={r} fill="none" stroke={dark ? "#334155" : "#e2e8f0"} strokeWidth="8" />
        <circle cx="38" cy="38" r={r} fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90 38 38)" style={{ transition: "stroke-dasharray .6s ease" }} />
        {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, big = i % 3 === 0; return <line key={i} x1={38 + Math.sin(a) * 22} y1={38 - Math.cos(a) * 22} x2={38 + Math.sin(a) * (big ? 17.5 : 19.5)} y2={38 - Math.cos(a) * (big ? 17.5 : 19.5)} stroke="currentColor" strokeOpacity=".4" strokeWidth={big ? 2 : 1} />; })}
        <text x="38" y="38" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor">{Math.floor(sec / 60)}</text>
        <text x="38" y="49" textAnchor="middle" fontSize="7.5" fill="currentColor" opacity=".6">of {Math.round(goal / 60)} min</text>
      </svg>
      <div className="whitespace-nowrap"><div className="text-sm font-bold" style={{ color: accent }}>Daily goal</div><div className="text-xs opacity-60">Tap to edit</div></div>
    </button>
  );
}

function PlantArt({ stage = 1, className = "w-16 h-16" }) {
  const st = Math.max(1, Math.min(5, stage));
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={`Plant growth stage ${st} of 5`}>
      <defs><linearGradient id="gzPot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c084fc" /><stop offset="1" stopColor="#7c3aed" /></linearGradient></defs>
      <ellipse cx="32" cy="59" rx="17" ry="3" fill="rgba(0,0,0,.12)" />
      <path d="M20 47h24l-3 10a3 3 0 0 1-3 2H26a3 3 0 0 1-3-2z" fill="url(#gzPot)" />
      <rect x="18" y="43" width="28" height="6" rx="3" fill="#a855f7" />
      {st === 1 && <><path d="M32 43v-7" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" /><ellipse cx="32" cy="34" rx="3.2" ry="4.8" fill="#4ade80" /></>}
      {st === 2 && <><path d="M32 43V30" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" /><ellipse cx="25.5" cy="30" rx="7" ry="4" transform="rotate(-25 25.5 30)" fill="#4ade80" /><ellipse cx="38.5" cy="28" rx="7" ry="4" transform="rotate(25 38.5 28)" fill="#22c55e" /></>}
      {st === 3 && <><path d="M32 43V20" stroke="#15803d" strokeWidth="3.4" strokeLinecap="round" />{[[24, 32, -25], [40, 30, 25], [25, 24, -30], [39, 22, 30]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="7.5" ry="4" transform={`rotate(${r} ${x} ${y})`} fill={i % 2 ? "#22c55e" : "#4ade80"} />)}<ellipse cx="32" cy="17" rx="4" ry="6" fill="#4ade80" /></>}
      {st >= 4 && <><path d="M32 44V24" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />{[[32, 17, 13], [21, 24, 9], [43, 24, 9], [26, 12, 8], [38, 12, 8]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#22c55e" : "#4ade80"} />)}</>}
      {st === 5 && [[26, 14], [38, 12], [32, 22], [20, 26], [44, 26]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill={i % 2 ? "#f472b6" : "#fbbf24"} />)}
    </svg>
  );
}

function GradeMenu({ value, options, onChange, dark, accent }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const f = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", f); document.addEventListener("touchstart", f);
    return () => { document.removeEventListener("mousedown", f); document.removeEventListener("touchstart", f); };
  }, []);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[15px] font-medium text-left ${dark ? "text-slate-200 bg-slate-800" : "text-slate-700 bg-slate-100"}`}>
        <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.75} /><span className="flex-1 truncate">{value}</span><ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="listbox" className={`absolute left-0 right-0 top-full mt-1 z-30 max-h-72 overflow-y-auto rounded-2xl shadow-2xl p-1 ${dark ? "bg-slate-800" : "bg-white ring-1 ring-slate-200"}`}>
          {options.map((o) => (
            <button key={o} type="button" role="option" aria-selected={o === value} onClick={() => { onChange(o); setOpen(false); }} style={o === value ? { background: `${accent}1f`, color: accent } : undefined} className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium ${o === value ? "" : dark ? "hover:bg-slate-700" : "hover:bg-slate-100"}`}>{o}</button>
          ))}
        </div>
      )}
    </div>
  );
}

const GZ_CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Poppins:wght@400;500;600;700&display=swap');
.gz-root{font-family:Poppins,ui-sans-serif,system-ui,sans-serif;--gz-line:rgba(148,163,184,.3)}
.gz-root.gz-dark{--gz-line:rgba(255,255,255,.1)}
.gz-root h1,.gz-root h2,.gz-root h3,.gz-root .gz-head{font-family:Poppins,sans-serif;letter-spacing:-0.01em}
.gz-root .gz-mono{font-family:'JetBrains Mono',ui-monospace,Menlo,monospace}
.gz-root .border-slate-100,.gz-root .border-slate-200,.gz-root .border-slate-300,.gz-root .border-slate-700,.gz-root .border-slate-800,.gz-root .border-black,.gz-root .border-white\/25{border-color:var(--gz-line)!important}
.gz-root .border:not([class*="border-"]){border-color:var(--gz-line)!important}
.gz-root [class*="rounded-2xl"].border:not(.border-2),.gz-root [class*="rounded-3xl"].border:not(.border-2){border-color:transparent!important;box-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px -16px rgba(16,24,40,.16)}
.gz-root .bg-sky-500,.gz-root .bg-sky-600,.gz-root .bg-sky-700,.gz-root .bg-blue-500,.gz-root .bg-blue-600{background-color:var(--gz-accent)!important}
.gz-root .hover\:bg-sky-600:hover,.gz-root .hover\:bg-sky-700:hover,.gz-root .hover\:bg-blue-600:hover{background-color:var(--gz-accent)!important;filter:brightness(.93)}
.gz-root .text-sky-400,.gz-root .text-sky-500,.gz-root .text-sky-600,.gz-root .text-sky-700,.gz-root .text-blue-600{color:var(--gz-accent)!important}
.gz-root .border-sky-500,.gz-root .border-sky-600{border-color:var(--gz-accent)!important}
.gz-root .bg-sky-500\/10,.gz-root .bg-sky-500\/15,.gz-root .bg-blue-500\/10{background-color:color-mix(in srgb,var(--gz-accent) 12%,transparent)!important}
@keyframes gzfade{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:scale(1)}}
.gz-root .gz-fade{animation:gzfade .7s ease}
@keyframes gzstar{0%{transform:scale(0) rotate(-40deg);opacity:0}70%{transform:scale(1.25) rotate(8deg);opacity:1}100%{transform:scale(1) rotate(0)}}
.gz-root .gz-star{animation:gzstar .6s cubic-bezier(.2,1.2,.3,1) both}
@keyframes gzpop{0%{transform:scale(.4);opacity:0}30%{transform:scale(1.15);opacity:1}100%{transform:scale(1);opacity:1}}
.gz-root .gz-pop{animation:gzpop .9s ease both}
@keyframes gzfall{0%{transform:translateY(-20px) rotate(0);opacity:1}100%{transform:translateY(420px) rotate(540deg);opacity:0}}
.gz-root .gz-confetti{animation:gzfall 2.4s ease-in both}
.gz-root .gz-noscroll{scrollbar-width:none}.gz-root .gz-noscroll::-webkit-scrollbar{display:none}
.gz-root input:focus,.gz-root select:focus,.gz-root textarea:focus{outline:none;box-shadow:0 0 0 3px rgba(30,136,229,.2)}
.gz-root button[class*="rounded-"]{transition:transform .15s ease,box-shadow .15s ease,background-color .15s ease}
.gz-root button[class*="rounded-"]:not(:disabled):hover{transform:translateY(-1px)}
.gz-root [class*="z-[1100]"] > div{max-height:92vh;overflow-y:auto}
.gz-root ::-webkit-scrollbar{width:10px;height:10px}
.gz-root ::-webkit-scrollbar-thumb{background:rgba(148,163,184,.5);border-radius:8px}
@media (prefers-reduced-motion:reduce){.gz-root *{transition:none!important;animation:none!important}}
`;

function TypeTestInner() {
  const topAnchorRef = useRef(null);
  const audioCtxRef = useRef(null);
  const activeTileRef = useRef(null);
  const runnerInputRef = useRef(null);
  const lastKeyRef = useRef(Date.now());
  const completionLockRef = useRef(false);

  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved) return DEFAULT_STATE;
      const merged = {
        ...DEFAULT_STATE,
        ...saved,
        gameBestScores: { ...DEFAULT_STATE.gameBestScores, ...(saved.gameBestScores || {}) },
      };
      const weekStats = computeWeekStreakFromList(merged.activeWeeks || []);
      return {
        ...merged,
        currentWeekStreak: weekStats.current,
        longestWeekStreak: Math.max(merged.longestWeekStreak || 0, weekStats.longest),
      };
    } catch {
      return DEFAULT_STATE;
    }
  });

  const [activeTab, setActiveTab] = useState("lessons");
  const [statsFilter, setStatsFilter] = useState("all");
  const [contentStyle, setContentStyle] = useState("paragraphs");
  const [customText, setCustomText] = useState("");
  const [pressedKey, setPressedKey] = useState("");
  const [showKeyboardSettings, setShowKeyboardSettings] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState("");

  const [showThemeModal, setShowThemeModal] = useState(false);
  const [selectedThemePreview, setSelectedThemePreview] = useState(state.themeId);
  const [showPetModal, setShowPetModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalMinutesInput, setGoalMinutesInput] = useState(Math.round((state.dailyGoalSec || 900) / 60));
  const [certificateData, setCertificateData] = useState(null);

  const [showBackToTop, setShowBackToTop] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [legalPage, setLegalPage] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const stageH = useVisualHeight();

  const [runner, setRunner] = useState(null);
  const [examResultModal, setExamResultModal] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState("Learn the Keys 2");

  const [gameMode, setGameMode] = useState("sprint");
  const [gameDifficulty, setGameDifficulty] = useState("normal");
  const [gameActive, setGameActive] = useState(false);
  const [gamePaused, setGamePaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gameTimerSec, setGameTimerSec] = useState(30);
  const [gameScore, setGameScore] = useState(0);
  const [gameHits, setGameHits] = useState(0);
  const [gameMisses, setGameMisses] = useState(0);
  const [gameWord, setGameWord] = useState("sprint");
  const [gameInput, setGameInput] = useState("");
  const [raceProgress, setRaceProgress] = useState(0);
  const [botProgress, setBotProgress] = useState(0);
  const [hunterTarget, setHunterTarget] = useState("f");
  const [bubbleChar, setBubbleChar] = useState("j");
  const [rainY, setRainY] = useState(10);

  useEffect(() => {
    try {
      if (!localStorage.getItem("googizThemeInit")) {
        localStorage.setItem("googizThemeInit", "1");
        const sys = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        const site = document.documentElement.classList.contains("dark") || document.body.classList.contains("dark");
        if (sys || site) setState((p) => ({ ...p, darkMode: true }));
      }
    } catch {
      // storage unavailable
    }
  }, []);

  useEffect(() => {
    const f = (e) => {
      if (e.isTrusted && /^(Key[A-Z]|Digit\d|Space|Numpad|Period|Comma|Semicolon|Quote|Slash|Minus|Equal)/.test(e.code || "")) setState((p) => (p.kbDetected ? p : { ...p, kbDetected: true }));
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  useEffect(() => {
    if (!runner || runner.finished || runner.paused || !runner.typed || runner.typed.length === 0) return undefined;
    const id = setInterval(() => {
      if (Date.now() - lastKeyRef.current > 6000) setRunner((p) => (p && !p.finished && !p.paused ? { ...p, paused: true } : p));
    }, 1000);
    return () => clearInterval(id);
  }, [runner?.finished, runner?.paused, !!runner?.typed?.length]);

  useEffect(() => {
    SFX_ON = state.soundEnabled;
    SFX_PROFILE = state.soundProfile || "mechanical";
  }, [state.soundEnabled, state.soundProfile]);

  useEffect(() => {
    try {
      if (!localStorage.getItem("googizSoundV2")) {
        localStorage.setItem("googizSoundV2", "1");
        setState((p) => ({ ...p, soundEnabled: true }));
      }
    } catch {
      // storage unavailable
    }
  }, []);

  useEffect(() => {
    const t = LESSONS_CATALOG.find((g) => g.grades && g.grades.includes(state.curriculum));
    if (t) setSelectedCourse(t.course);
  }, [state.curriculum]);

  useEffect(() => {
    const t = setInterval(() => {
      setNoticeBanner("Time for a short break: look at something far away for 20 seconds and relax your wrists and shoulders.");
    }, 20 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const currentCurriculumObj = useMemo(
    () => CURRICULUMS.find((c) => c.label === state.curriculum) || CURRICULUMS[0],
    [state.curriculum]
  );

  const toggleDarkMode = () => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", Boolean(state.darkMode));
    }
  }, [state]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 120);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (activeTileRef.current) {
      activeTileRef.current.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [runner?.typed?.length]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      setPressedKey(k);
      if (activeTab === "games" && gameActive && !gamePaused && !gameOver) {
        if (gameMode === "hunter" && k.length === 1) {
          if (k === hunterTarget) {
            setGameScore((s) => s + 15);
            setGameHits((h) => h + 1);
            const pool = "asdfjkl;eiruovmc";
            setHunterTarget(pool[Math.floor(Math.random() * pool.length)]);
          } else {
            setGameMisses((m) => m + 1);
          }
        } else if (gameMode === "bubble" && k.length === 1) {
          if (k === bubbleChar) {
            setGameScore((s) => s + 20);
            setGameHits((h) => h + 1);
            const pool = "fjdkslapoeiurvmc";
            setBubbleChar(pool[Math.floor(Math.random() * pool.length)]);
          } else {
            setGameMisses((m) => m + 1);
          }
        }
      }
    };
    const onKeyUp = () => setPressedKey("");
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [activeTab, gameActive, gamePaused, gameOver, gameMode, hunterTarget, bubbleChar]);

  const finishGameRound = useCallback(
    (finalScore) => {
      setGameActive(false);
      setGamePaused(false);
      setGameOver(true);
      setState((prev) => ({
        ...prev,
        xp: prev.xp + Math.max(10, finalScore * 2),
        gamesPlayed: prev.gamesPlayed + 1,
        gameBestScores: {
          ...prev.gameBestScores,
          [gameMode]: Math.max(prev.gameBestScores?.[gameMode] || 0, finalScore),
        },
      }));
    },
    [gameMode]
  );

  useEffect(() => {
    if (activeTab !== "games" || !gameActive || gamePaused || gameOver) return;
    const speedStep = gameDifficulty === "easy" ? 2.5 : gameDifficulty === "fast" ? 6.5 : 4;
    const t = setInterval(() => {
      setGameTimerSec((sec) => {
        if (sec <= 1) {
          finishGameRound(gameScore);
          return 0;
        }
        return sec - 1;
      });
      if (gameMode === "race") {
        setBotProgress((p) => (p >= 100 ? 100 : Math.min(100, p + speedStep)));
      }
      if (gameMode === "rain") {
        setRainY((y) => {
          if (y >= 80) {
            setGameWord(SAMPLE_WORDS[Math.floor(Math.random() * SAMPLE_WORDS.length)]);
            return 10;
          }
          return y + speedStep * 2.5;
        });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [activeTab, gameActive, gamePaused, gameOver, gameDifficulty, gameMode, gameScore, finishGameRound]);

  const startGameRound = (modeOverride = null) => {
    const m = modeOverride || gameMode;
    if (modeOverride) setGameMode(modeOverride);
    setGameScore(0);
    setGameHits(0);
    setGameMisses(0);
    setGameTimerSec(gameDifficulty === "easy" ? 45 : 30);
    setGameInput("");
    setRaceProgress(0);
    setBotProgress(0);
    setRainY(10);
    setGameWord(
      m === "challenge"
        ? "Steady rhythm builds clean typing accuracy."
        : SAMPLE_WORDS[Math.floor(Math.random() * SAMPLE_WORDS.length)]
    );
    setGameOver(false);
    setGamePaused(false);
    setGameActive(true);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    topAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const playKeySound = (isCorrect = true, ch = "") => sfx(isCorrect ? (ch === " " ? "space" : "key") : "wrong");

  const speakPrompt = (text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setNoticeBanner("Read-aloud is not supported in this browser.");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text || "").slice(0, 220));
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      setNoticeBanner("Unable to play read-aloud audio on this device.");
    }
  };

  const commitRunnerCompletion = useCallback(
    (runnerSnapshot, forceFinish = false) => {
      if (!runnerSnapshot || runnerSnapshot.finished || completionLockRef.current) {
        return runnerSnapshot;
      }

      const evaluation = evaluateRunnerCompletion(
        state,
        runnerSnapshot,
        currentCurriculumObj,
        selectedCourse,
        forceFinish
      );

      if (!evaluation.canFinalize) {
        if (evaluation.notice) setNoticeBanner(evaluation.notice);
        return {
          ...runnerSnapshot,
          finished: true,
          xpEarned: 0,
        };
      }

      completionLockRef.current = true;
      setState(evaluation.nextState);
      setExamResultModal(evaluation.resultSummary);

      return {
        ...runnerSnapshot,
        finished: true,
        wpm: evaluation.metrics.netWpm,
        grossWpm: evaluation.metrics.grossWpm,
        acc: evaluation.metrics.acc,
        errors: evaluation.metrics.uncorrectedErrors,
        xpEarned: evaluation.xpEarned,
      };
    },
    [state, currentCurriculumObj, selectedCourse]
  );

  useEffect(() => {
    if (!runner || runner.finished || runner.paused || !runner.typed?.length) return;
    const interval = setInterval(() => {
      setRunner((prev) => {
        if (!prev || prev.finished || prev.paused) return prev;
        const nextElapsed = prev.elapsedSec + 1;
        if (prev.durationSec && nextElapsed >= prev.durationSec) {
          return {
            ...prev,
            elapsedSec: prev.durationSec,
            pendingTimeExpiry: true,
          };
        }
        return { ...prev, elapsedSec: nextElapsed };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [runner?.finished, runner?.paused, runner?.durationSec, (runner?.typed?.length || 0) > 0]);

  useEffect(() => {
    if (runner?.pendingTimeExpiry && !runner.finished && !completionLockRef.current) {
      const finalized = commitRunnerCompletion({ ...runner, pendingTimeExpiry: false }, true);
      setRunner(finalized);
    }
  }, [runner, commitRunnerCompletion]);

  const exitRunnerWithSave = () => {
    completionLockRef.current = false;
    if (runner && !runner.finished && runner.type === "lesson" && runner.lessonId && runner.typed.length > 0) {
      setState((prev) => {
        const existing = prev.lessonProgress[runner.lessonId] || {
          completed: false,
          stars: 0,
          bestWpm: 0,
          bestAcc: 0,
          timeSec: 0,
          attempts: 0,
          savedTyped: "",
        };
        return {
          ...prev,
          todaySec: prev.todaySec + runner.elapsedSec,
          totalSec: prev.totalSec + runner.elapsedSec,
          lessonProgress: {
            ...prev.lessonProgress,
            [runner.lessonId]: {
              ...existing,
              timeSec: existing.timeSec + runner.elapsedSec,
              savedTyped: existing.completed ? "" : runner.typed,
            },
          },
        };
      });
    }
    setRunner(null);
  };

  const resetCurrentRunnerDrill = () => {
    completionLockRef.current = false;
    setRunner((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        typed: "",
        elapsedSec: 0,
        finished: false,
        paused: false,
        pendingTimeExpiry: false,
        feedback: null,
        wpm: 0,
        grossWpm: 0,
        acc: 100,
        errors: 0,
        correctedErrors: 0,
        totalKeystrokes: 0,
        correctKeystrokes: 0,
        incorrectKeystrokes: 0,
      };
    });
    setTimeout(() => runnerInputRef.current?.focus(), 40);
  };

  const startTestMode = (mode) => {
    completionLockRef.current = false;
    setNoticeBanner("");
    setExamResultModal(null);
    const prompt = generatePromptText(
      mode.wordCount,
      mode.numericOnly,
      contentStyle,
      customText,
      currentCurriculumObj
    );
    setRunner({
      type: "test",
      topic: `${mode.group} • ${mode.label}`,
      title: mode.label,
      modeId: mode.id,
      targetText: prompt,
      typed: "",
      durationSec: mode.durationSec,
      elapsedSec: 0,
      finished: false,
      paused: false,
      pendingTimeExpiry: false,
      feedback: null,
      wpm: 0,
      grossWpm: 0,
      acc: 100,
      errors: 0,
      correctedErrors: 0,
      totalKeystrokes: 0,
      correctKeystrokes: 0,
      incorrectKeystrokes: 0,
      xpEarned: 0,
    });
    setTimeout(() => runnerInputRef.current?.focus(), 50);
    scrollToTop();
  };

  const startLessonItem = (item, stage = "practice", courseOverride = null) => {
    completionLockRef.current = false;
    setNoticeBanner("");
    const activeCourse = courseOverride || selectedCourse;
    if (courseOverride) setSelectedCourse(courseOverride);
    setActiveTab("lessons");
    setExamResultModal(null);

    const baseDrill =
      stage === "review"
        ? item.review || item.drill
        : stage === "assessment"
        ? item.assessment || item.drill
        : item.drill;

    const stageText = adaptTextToCurriculum(baseDrill, currentCurriculumObj);
    const existing = state.lessonProgress[item.id];
    const initialTyped =
      stage === "practice" && existing && !existing.completed ? normalizeTextValue(existing.savedTyped) : "";

    setRunner({
      type: "lesson",
      stage,
      courseName: activeCourse,
      introText: item.intro || "Keep your fingers on home row and type smoothly.",
      topic: `${activeCourse} • ${stage === "review" ? "Review" : stage === "assessment" ? "Quiz" : "Lesson"}`,
      title: item.title,
      lessonId: item.id,
      minAccuracy: item.minAccuracy || currentCurriculumObj.minAcc,
      targetText: stageText,
      typed: initialTyped,
      durationSec: null,
      elapsedSec: 0,
      finished: false,
      paused: false,
      pendingTimeExpiry: false,
      feedback: null,
      wpm: 0,
      grossWpm: 0,
      acc: 100,
      errors: 0,
      correctedErrors: 0,
      totalKeystrokes: initialTyped.length,
      correctKeystrokes: initialTyped.length,
      incorrectKeystrokes: 0,
      xpEarned: 0,
    });
    setTimeout(() => runnerInputRef.current?.focus(), 50);
    scrollToTop();
  };

  const handleRunnerInput = (e) => {
    const val = normalizeTextValue(e.target.value);
    if (!runner || runner.finished || completionLockRef.current) return;

    const safeTarget = normalizeTextValue(runner.targetText);
    const safePrevTyped = normalizeTextValue(runner.typed);
    lastKeyRef.current = Date.now();
    if (state.stopOnError && val.length > safePrevTyped.length && val[val.length - 1] !== safeTarget[val.length - 1]) return;
    const elapsedSec = Math.max(1, runner.elapsedSec || 1);

    let totalKeystrokes = runner.totalKeystrokes || 0;
    let correctKeystrokes = runner.correctKeystrokes || 0;
    let incorrectKeystrokes = runner.incorrectKeystrokes || 0;
    let correctedErrors = runner.correctedErrors || 0;
    let nextFeedback = runner.feedback;

    if (val.length > safePrevTyped.length) {
      const idx = val.length - 1;
      const expected = safeTarget[idx];
      const actual = val[idx];
      totalKeystrokes += 1;
      if (actual === expected) {
        correctKeystrokes += 1;
        playKeySound(true, actual);
        nextFeedback = { ok: true, text: "Nice!" };
      } else {
        incorrectKeystrokes += 1;
        playKeySound(false, actual);
        nextFeedback = { ok: false, text: "Check key" };
      }
    } else if (val.length < safePrevTyped.length) {
      sfx("back");
      totalKeystrokes += 1;
      const removedIdx = safePrevTyped.length - 1;
      if (removedIdx < safeTarget.length && safePrevTyped[removedIdx] !== safeTarget[removedIdx]) {
        correctedErrors += 1;
      }
      nextFeedback = { ok: true, text: "Corrected" };
    }

    const metrics = computeKeystrokeMetrics({
      typed: val,
      targetText: safeTarget,
      elapsedSec,
      totalKeystrokes,
      correctKeystrokes,
      incorrectKeystrokes,
      correctedErrors,
    });

    const nextRunner = {
      ...runner,
      targetText: safeTarget,
      typed: val,
      paused: false,
      feedback: nextFeedback,
      wpm: metrics.netWpm,
      grossWpm: metrics.grossWpm,
      acc: metrics.acc,
      errors: metrics.uncorrectedErrors,
      correctedErrors: metrics.correctedErrors,
      totalKeystrokes,
      correctKeystrokes,
      incorrectKeystrokes,
    };

    if (val.length >= safeTarget.length) {
      setRunner(commitRunnerCompletion(nextRunner, true));
    } else {
      setRunner(nextRunner);
    }
  };

  const handleGameChange = (e) => {
    if (!gameActive || gamePaused || gameOver) return;
    const val = e.target.value;
    setGameInput(val);
    if (val.trim() === gameWord) {
      playKeySound(true);
      const nextScore = gameScore + (gameMode === "challenge" ? 25 : 10);
      setGameScore(nextScore);
      setGameHits((h) => h + 1);
      setGameInput("");
      setRainY(10);
      if (gameMode === "challenge") {
        const prompts = [
          "Steady rhythm builds clean typing accuracy.",
          "Keep home row fingers calm and accurate.",
          "Every sentence strengthens muscle memory.",
        ];
        setGameWord(prompts[Math.floor(Math.random() * prompts.length)]);
      } else {
        setGameWord(SAMPLE_WORDS[Math.floor(Math.random() * SAMPLE_WORDS.length)]);
      }
      if (gameMode === "race") {
        setRaceProgress((p) => {
          const nextP = Math.min(100, p + 15);
          if (nextP >= 100) {
            finishGameRound(nextScore + 30);
          }
          return nextP;
        });
      }
    }
  };

  const filteredSessions = useMemo(() => {
    const now = Date.now();
    return state.sessions.filter((s) => {
      const t = new Date(s.date).getTime();
      if (statsFilter === "today") return now - t <= 24 * 60 * 60 * 1000;
      if (statsFilter === "week") return now - t <= 7 * 24 * 60 * 60 * 1000;
      return true;
    });
  }, [state.sessions, statsFilter]);

  const avgSpeed = filteredSessions.length
    ? Math.round(filteredSessions.reduce((a, b) => a + b.wpm, 0) / filteredSessions.length)
    : null;
  const bestSpeed = filteredSessions.length
    ? Math.max(...filteredSessions.map((s) => s.wpm))
    : null;
  const avgAcc = filteredSessions.length
    ? Math.round(filteredSessions.reduce((a, b) => a + b.acc, 0) / filteredSessions.length)
    : null;

  const levelNum = Math.floor(state.xp / 7000) + 1;
  const xpIntoLevel = state.xp % 7000;
  const xpToGo = 7000 - xpIntoLevel;

  const totalStars = Object.values(state.lessonProgress).reduce((a, b) => a + (b.stars || 0), 0);
  const totalCompletedAllCourses = Object.values(state.lessonProgress).filter((l) => l.completed).length;

  const achievementContext = useMemo(
    () => ({
      completedLessonsCount: totalCompletedAllCourses,
      sessions: state.sessions,
      currentDayStreak: state.currentDayStreak,
      longestDayStreak: state.longestDayStreak,
      currentWeekStreak: state.currentWeekStreak,
      longestWeekStreak: state.longestWeekStreak,
      gamesPlayed: state.gamesPlayed,
      xp: state.xp,
    }),
    [
      totalCompletedAllCourses,
      state.sessions,
      state.currentDayStreak,
      state.longestDayStreak,
      state.currentWeekStreak,
      state.longestWeekStreak,
      state.gamesPlayed,
      state.xp,
    ]
  );

  const unlockedAchievements = useMemo(
    () => ACHIEVEMENTS_CATALOG.filter((ach) => ach.check(achievementContext)),
    [achievementContext]
  );

  const exportHistoryCsv = () => {
    const headers = [
      "Date",
      "Session",
      "Net WPM",
      "Raw WPM",
      "Accuracy %",
      "Uncorrected Errors",
      "Corrected Errors",
      "Duration sec",
      "Passed",
    ];
    const rows = state.sessions.map((s) => [
      s.date,
      `"${String(s.modeLabel || "").replace(/"/g, '""')}"`,
      s.wpm,
      s.grossWpm ?? s.wpm,
      s.acc,
      s.errors,
      s.correctedErrors ?? 0,
      s.durationSec,
      s.passed === false ? "No" : "Yes",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `googiz-typing-history-${getLocalDateKey()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const dark = state.darkMode;
  const highContrast = state.highContrast;
  const dyslexiaFont = state.dyslexiaFont;
  const theme = THEMES[state.themeId] || THEMES.clean;
  const accent = theme.accent || THEME_ACCENT[theme.id] || "#0369a1";

  const pageSurface = highContrast
    ? dark
      ? "bg-black text-yellow-200"
      : "bg-white text-black"
    : dark
    ? "bg-slate-950 text-slate-100"
    : "bg-slate-100 text-slate-900";

  const cardSurface = highContrast
    ? dark
      ? "bg-black border-2 border-yellow-300 text-yellow-100"
      : "bg-white border-2 border-black text-black"
    : dark
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900";

  const softSurface = highContrast
    ? dark
      ? "bg-neutral-950 border-yellow-300/70"
      : "bg-neutral-100 border-black/70"
    : dark
    ? "bg-slate-900/90 border-slate-800"
    : "bg-slate-50 border-slate-200";

  const promptSurface = highContrast
    ? dark
      ? "bg-black border-2 border-yellow-300 text-yellow-100"
      : "bg-white border-2 border-black text-black"
    : dark
    ? "bg-slate-950 border-slate-700 text-slate-100"
    : "bg-white border-slate-300 text-slate-900";

  const fontStyleClass = dyslexiaFont ? "font-sans tracking-wider leading-loose" : "font-sans";
  const accentText = dark ? theme.accentTextDark : theme.accentTextLight;

  const safeRunnerTarget = runner ? normalizeTextValue(runner.targetText) : "";
  const safeRunnerTyped = runner ? normalizeTextValue(runner.typed) : "";
  const nextExpectedChar = runner ? safeRunnerTarget[safeRunnerTyped.length] || "" : "";
  const activeFinger = FINGER_MAP[(nextExpectedChar || "").toLowerCase()] || FINGER_MAP["f"];
  const needsShift = Boolean(
    nextExpectedChar &&
      nextExpectedChar !== nextExpectedChar.toLowerCase() &&
      /[A-Z~!@#$%^&*()_+{}|:"<>?]/.test(nextExpectedChar)
  );

  const activeCourseGroup = LESSONS_CATALOG.find((g) => g.course === selectedCourse) || LESSONS_CATALOG[0];

  const courseCompletedCount = activeCourseGroup.items.filter(
    (item) => state.lessonProgress[item.id]?.completed
  ).length;
  const courseCompletionPct = Math.min(
    100,
    Math.round((courseCompletedCount / Math.max(1, activeCourseGroup.items.length)) * 100)
  );

  const courseCompletedItemsWithMetrics = activeCourseGroup.items
    .map((it) => state.lessonProgress[it.id])
    .filter((p) => p && p.completed);

  const courseAvgWpm =
    courseCompletedItemsWithMetrics.length > 0
      ? Math.round(
          courseCompletedItemsWithMetrics.reduce((sum, p) => sum + (p.bestWpm || 0), 0) /
            courseCompletedItemsWithMetrics.length
        )
      : 0;

  const courseAvgAcc =
    courseCompletedItemsWithMetrics.length > 0
      ? Math.round(
          courseCompletedItemsWithMetrics.reduce((sum, p) => sum + (p.bestAcc || 0), 0) /
            courseCompletedItemsWithMetrics.length
        )
      : 0;

  const courseCertificateEligible =
    courseCompletedCount === activeCourseGroup.items.length &&
    activeCourseGroup.items.length > 0 &&
    courseAvgAcc >= currentCurriculumObj.minAcc;

  const courseSections = useMemo(() => {
    const map = new Map();
    activeCourseGroup.items.forEach((item) => {
      if (!map.has(item.section)) map.set(item.section, []);
      map.get(item.section).push(item);
    });
    return Array.from(map.entries());
  }, [activeCourseGroup]);

  const effectiveTodaySec = state.lastActiveDate === getLocalDateKey() ? state.todaySec : 0;

  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    setRunner(null);
    setExamResultModal(null);
    setCertificateData(null);
  };

  const renderRisingFinger = (side, fingerKey, baseX, baseY, w, h, rx, tipX, tipY) => {
    const handAllowed = state.handFocus === "both" || state.handFocus === side;
    const isActive =
      handAllowed &&
      ((activeFinger.hand === side && activeFinger.finger === fingerKey) ||
        (needsShift && fingerKey === "pinky"));
    const reachX = isActive ? activeFinger.keyX : tipX;
    const reachY = isActive ? activeFinger.keyY : tipY;
    const midX = (baseX + w / 2 + reachX) / 2;
    const midY = (baseY + reachY) / 2;

    return (
      <g key={`${side}-${fingerKey}`} opacity={handAllowed ? 1 : 0.35}>
        {isActive && (
          <line
            x1={baseX + w / 2}
            y1={baseY + 8}
            x2={reachX}
            y2={reachY}
            stroke="#0284c7"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.85"
          />
        )}
        <rect
          x={baseX}
          y={baseY}
          width={w}
          height={h}
          rx={rx}
          fill={isActive ? "rgba(56, 189, 248, 0.72)" : "rgba(226, 232, 240, 0.45)"}
          stroke={isActive ? "#0369a1" : "#64748b"}
          strokeWidth={isActive ? "2.5" : "1.2"}
        />
        {isActive && (
          <circle
            cx={midX}
            cy={midY}
            r="4.5"
            fill="#0284c7"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        )}
      </g>
    );
  };

  const windowStartIdx = safeRunnerTyped.length > 8 ? safeRunnerTyped.length - 8 : 0;
  const visibleTileChars = safeRunnerTarget
    .slice(windowStartIdx, windowStartIdx + 24)
    .split("");

  const stageStepLabel =
    runner?.stage === "review"
      ? "Review"
      : runner?.stage === "assessment"
      ? "Quiz"
      : runner?.type === "lesson"
      ? "Lesson"
      : "Test";

  return (
    <div ref={topAnchorRef} className={`gz-root ${dark ? "gz-dark" : ""} min-h-screen ${pageSurface} ${fontStyleClass} text-base flex flex-col`} style={{ "--gz-accent": accent, ...(theme.page ? { background: dark ? theme.pageDark : theme.page } : {}) }}>
      <style>{GZ_CSS}</style>
      <div className="flex flex-1 w-full">
        {!runner && (
          <>
            {menuOpen && <div className="fixed inset-0 bg-black/40 z-[900] lg:hidden" onClick={() => setMenuOpen(false)} />}
            <aside className={`${menuOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 fixed lg:sticky top-0 lg:top-3 left-0 z-[950] lg:z-10 h-screen lg:h-[calc(100vh-1.5rem)] w-72 lg:w-64 shrink-0 lg:m-3 lg:rounded-3xl flex flex-col gap-3 p-4 transition-transform overflow-y-auto ${dark ? "bg-slate-900" : "bg-white"} shadow-xl lg:shadow-sm`}>
              <button type="button" onClick={() => { setActiveTab("lessons"); exitRunnerWithSave(); setMenuOpen(false); }} className="flex items-center gap-2.5 text-left px-1 pt-1">
                <span className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md" style={{ background: accent }}><Keyboard className="w-5 h-5" strokeWidth={1.75} /></span>
                <span className="gz-head font-semibold text-lg leading-tight">GOOGIZ<span className="block text-xs font-medium opacity-60">Typing Academy</span></span>
              </button>
              <GradeMenu value={state.curriculum} options={CURRICULUMS.map((c) => c.label)} onChange={(v) => setState((prev) => ({ ...prev, curriculum: v }))} dark={dark} accent={accent} />
              <nav className="flex flex-col gap-1">
                {[
                  { id: "lessons", label: "Lessons", icon: BookOpen },
                  { id: "tests", label: "Tests", icon: Keyboard },
                  { id: "games", label: "Games", icon: Gamepad2 },
                  { id: "progress", label: "Progress", icon: BarChart3 },
                  { id: "achievements", label: "Achievements", icon: Trophy },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button key={tab.id} type="button" onClick={() => { setActiveTab(tab.id); exitRunnerWithSave(); setMenuOpen(false); }} style={active ? { background: `${accent}1f`, color: accent } : undefined} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[15px] font-medium text-left ${active ? "" : dark ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}>
                      <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} /><span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="text-[11px] uppercase tracking-wider opacity-45 px-3 mt-2">Customize</div>
              <div className="flex flex-col gap-1">
                {[
                  { label: "Themes", icon: Palette, fn: () => { setSelectedThemePreview(state.themeId); setShowThemeModal(true); setMenuOpen(false); } },
                  { label: "My plant", icon: Sprout, fn: () => { setShowPetModal(true); setMenuOpen(false); } },
                  { label: dark ? "Light mode" : "Dark mode", icon: dark ? Sun : Moon, fn: toggleDarkMode },
                  { label: state.soundEnabled ? "Sound on" : "Sound off", icon: state.soundEnabled ? Volume2 : VolumeX, fn: () => setState((p) => ({ ...p, soundEnabled: !p.soundEnabled })) },
                  { label: `Keyboard: ${{ auto: state.kbDetected ? "auto (physical found)" : "auto", physical: "physical", screen: "on-screen" }[state.kbMode || "auto"]}`, icon: Keyboard, fn: () => setState((p) => ({ ...p, physicalKeyboard: false, kbMode: { auto: "physical", physical: "screen", screen: "auto" }[p.kbMode || "auto"] })) },
                  { label: "Reset data", icon: Trash2, fn: resetAllData },
                ].map((it) => {
                  const Icon = it.icon;
                  return (
                    <button key={it.label} type="button" onClick={it.fn} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[15px] font-medium text-left ${dark ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}>
                      <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} /><span>{it.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-auto space-y-2 pt-3">
                <div className={`rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${dark ? "bg-amber-400/15 text-amber-300" : "bg-amber-100 text-amber-800"}`}>
                  <Crown className="w-[18px] h-[18px]" strokeWidth={1.75} /><span>100% free, no signup</span>
                </div>
                <div className="flex gap-4 text-xs opacity-60 px-1">
                  <button type="button" className="hover:underline" onClick={() => setLegalPage("privacy")}>Privacy</button>
                  <button type="button" className="hover:underline" onClick={() => setLegalPage("terms")}>Terms</button>
                </div>
              </div>
            </aside>
          </>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
      {!runner && (
        <div className="lg:hidden flex items-center gap-3 px-4 sm:px-8 pt-4">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className={`lg:hidden p-2 rounded-xl ${dark ? "hover:bg-slate-800" : "hover:bg-white"}`}><Menu className="w-6 h-6" strokeWidth={1.75} /></button>
          <h1 className="gz-head text-xl font-semibold flex-1">{{ lessons: "Lessons", tests: "Typing Tests", games: "Games", progress: "My Progress", achievements: "Achievements" }[activeTab] || "GOOGIZ Typing"}</h1>
          <button type="button" onClick={toggleDarkMode} aria-label="Navbar Dark Light Toggle" className={`p-2.5 rounded-full ${dark ? "hover:bg-slate-800" : "hover:bg-white"}`}>{dark ? <Sun className="w-5 h-5" strokeWidth={1.75} /> : <Moon className="w-5 h-5" strokeWidth={1.75} />}</button>
        </div>
      )}

      {!runner && (
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 space-y-3">
          {noticeBanner && (
            <div className="px-5 py-3.5 rounded-2xl bg-amber-400/20 border border-amber-500/40 text-sm font-semibold flex items-center justify-between gap-3">
              <span>{noticeBanner}</span>
              <button type="button" onClick={() => setNoticeBanner("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className={`${cardSurface} border rounded-3xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-sm`}>
            <div className="lg:col-span-4 flex items-center gap-4">
              <button type="button" onClick={() => setShowPetModal(true)} aria-label="My plant" className={`shrink-0 w-16 h-16 rounded-full flex items-center justify-center overflow-hidden ${dark ? "bg-slate-800" : "bg-emerald-50"}`}><PlantArt stage={levelNum} className="w-14 h-14" /></button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-base font-extrabold">
                  <span className="truncate">{state.petName} • Lv.{levelNum}</span>
                  <span className="text-xs font-semibold opacity-70 ml-2 shrink-0">{xpToGo.toLocaleString()} xp to go</span>
                </div>
                <div className={`w-full h-2.5 rounded-full mt-2.5 overflow-hidden ${dark ? "bg-slate-800" : "bg-slate-200"}`}>
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${Math.max(5, Math.min(100, (xpIntoLevel / 7000) * 100))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`lg:col-span-4 flex items-center justify-around border-y lg:border-y-0 lg:border-x py-3 lg:py-0 ${dark ? "border-slate-800" : "border-slate-200"}`}>
              <div className="flex items-center gap-2.5">
                <Zap className="w-6 h-6 text-amber-500" />
                <div>
                  <div className="text-xs opacity-70">Avg. Speed</div>
                  <div className="font-extrabold text-xl">{avgSpeed !== null ? `${avgSpeed} WPM` : "--"}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Target className="w-6 h-6 text-emerald-500" />
                <div>
                  <div className="text-xs opacity-70">Avg. Acc.</div>
                  <div className="font-extrabold text-xl">{avgAcc !== null ? `${avgAcc}%` : "--"}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-6 h-6 text-sky-500" />
                <div>
                  <div className="text-xs opacity-70">Typing Time</div>
                  <div className="font-extrabold text-xl">{state.totalSec > 0 ? formatDuration(state.totalSec) : "--"}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-wrap items-center justify-between gap-3">
              <GoalRing sec={effectiveTodaySec} goal={state.dailyGoalSec} accent={accent} dark={dark} onEdit={() => { setGoalMinutesInput(Math.max(1, Math.round(state.dailyGoalSec / 60))); setShowGoalModal(true); }} />
              <select
                aria-label="Stats For"
                value={statsFilter}
                onChange={(e) => setStatsFilter(e.target.value)}
                className={`text-xs border rounded-xl px-3 py-2 font-semibold ${softSurface}`}
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
              </select>
            </div>
          </div>
        </section>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-8">
        {runner && (
          <div className={`fixed inset-0 z-[1000] overflow-hidden ${dark ? "bg-slate-950" : "bg-slate-100"}`} style={{ ...(theme.page ? { background: dark ? theme.pageDark : theme.page } : {}), height: stageH || undefined }}>
            <StageView
              runner={runner}
              setRunner={setRunner}
              state={state}
              setState={setState}
              dark={dark}
              theme={theme}
              inputRef={runnerInputRef}
              onInput={handleRunnerInput}
              onExit={exitRunnerWithSave}
              onRedo={resetCurrentRunnerDrill}
              onSpeak={() => speakPrompt(safeRunnerTarget)}
              onFinish={() => setRunner((prev) => commitRunnerCompletion(prev, true))}
              nextChar={nextExpectedChar}
              typed={safeRunnerTyped}
              target={safeRunnerTarget}
            />
          </div>
        )}

        {!runner && activeTab === "lessons" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
            <aside className={`lg:col-span-4 ${cardSurface} border rounded-3xl p-6 h-fit space-y-2.5 shadow-sm`}>
              <div className="font-extrabold text-xl pb-2">Courses</div>

              {LESSONS_CATALOG.filter((g) => (g.grades ? g.grades.includes(state.curriculum) : currentCurriculumObj.band === "early" ? g.tier === "Beginner" : currentCurriculumObj.band === "mid" ? g.tier !== "Advanced" : true)).sort((a, b) => (b.grades ? 1 : 0) - (a.grades ? 1 : 0)).map((group) => {
                const active = selectedCourse === group.course;
                const doneCount = group.items.filter((it) => state.lessonProgress[it.id]?.completed).length;

                return (
                  <button
                    key={group.course}
                    type="button"
                    onClick={() => setSelectedCourse(group.course)}
                    className={`w-full text-left px-4 py-3.5 rounded-2xl text-base font-bold flex items-center justify-between border transition ${
                      active
                        ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                        : `${softSurface} hover:border-sky-400`
                    }`}
                  >
                    <span className="truncate">{group.course}</span>
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-black/10 ml-2 shrink-0">
                      {doneCount}/{group.items.length}
                    </span>
                  </button>
                );
              })}
            </aside>

            <div className={`lg:col-span-8 ${cardSurface} border rounded-3xl overflow-hidden shadow-sm`}>
              <div className="text-white p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5" style={{ background: `linear-gradient(135deg, ${accent}, ${accent}b8)` }}>
                <div className="space-y-2 flex-1">
                  <div className="text-xs uppercase font-extrabold tracking-wider opacity-85">
                    {activeCourseGroup.category} • {state.curriculum}
                  </div>
                  <h1 className="text-3xl font-extrabold">{activeCourseGroup.course}</h1>
                  <p className="text-sm opacity-90 max-w-xl">{activeCourseGroup.objective}</p>

                  <div className="pt-2 max-w-md space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{courseCompletionPct}% Complete</span>
                      <span>{courseCompletedCount} of {activeCourseGroup.items.length} Lessons</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-white/25 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all"
                        style={{ width: `${courseCompletionPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!courseCertificateEligible) {
                      setNoticeBanner(
                        `Finish all ${activeCourseGroup.items.length} lessons in ${activeCourseGroup.course} to unlock your certificate.`
                      );
                      return;
                    }
                    setCertificateData({
                      course: activeCourseGroup.course,
                      grade: state.curriculum,
                      wpm: courseAvgWpm,
                      acc: courseAvgAcc,
                      date: new Date().toLocaleDateString(),
                    });
                  }}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold shrink-0 ${
                    courseCertificateEligible
                      ? "bg-white text-slate-900 shadow-sm"
                      : "bg-white/20 text-white/85"
                  }`}
                >
                  {courseCertificateEligible ? (
                    <Award className="w-5 h-5 text-amber-500" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>Certificate</span>
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-7">
                {courseSections.map(([sectionName, items]) => (
                  <div key={sectionName} className="space-y-4">
                    <h2 className={`text-xl font-extrabold ${accentText}`}>{sectionName}</h2>

                    <div className="space-y-4">
                      {items.map((item) => {
                        const prog = state.lessonProgress[item.id];
                        const hasSavedDraft = Boolean(prog && !prog.completed && prog.savedTyped);

                        return (
                          <div
                            key={item.id}
                            className={`p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition ${softSurface} hover:border-sky-400`}
                          >
                            <div className="flex items-center gap-5 min-w-0 flex-1">
                              <div
                                className={`w-14 h-14 rounded-full border-2 flex items-center justify-center font-extrabold text-xl shrink-0 ${
                                  prog?.completed
                                    ? "bg-emerald-500 border-emerald-500 text-white"
                                    : "border-sky-500 text-sky-600 dark:text-sky-400"
                                }`}
                              >
                                {prog?.completed ? <CheckCircle2 className="w-7 h-7" /> : item.num}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="font-extrabold text-xl truncate">{item.title}</div>
                                <p className="text-sm opacity-75">{item.desc}</p>
                                {prog?.completed && prog.bestWpm > 0 && (
                                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 pt-0.5">
                                    Completed • {prog.bestWpm} WPM • {prog.bestAcc}% Acc
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => startLessonItem(item, "review")}
                                className={`px-4 py-2.5 rounded-2xl border text-sm font-bold ${cardSurface} hover:border-sky-400`}
                              >
                                Review
                              </button>
                              <button
                                type="button"
                                onClick={() => startLessonItem(item, "practice")}
                                className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-base font-extrabold shadow-sm ${
                                  hasSavedDraft
                                    ? "bg-blue-500 hover:bg-blue-600 text-white"
                                    : theme.accentBg
                                }`}
                              >
                                <Play className="w-4 h-4 fill-current" />
                                <span>{prog?.completed ? "Practice Again" : hasSavedDraft ? "Resume" : "Start"}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!runner && activeTab === "tests" && (
          <div className="space-y-7">
            <div className={`${cardSurface} border rounded-3xl p-7 space-y-5 shadow-sm`}>
              <div>
                <h1 className="text-3xl font-extrabold">Typing Speed Tests</h1>
                <p className="text-sm opacity-75 mt-1">Pick a text style and start a test.</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {[
                  { id: "paragraphs", label: "Paragraphs" },
                  { id: "words", label: "Words" },
                  { id: "sentences", label: "Sentences" },
                  { id: "numbers", label: "Numbers" },
                  { id: "punctuation", label: "Punctuation" },
                  { id: "code", label: "Code" },
                  { id: "custom", label: "Custom Text" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setContentStyle(opt.id)}
                    className={`px-5 py-2.5 rounded-2xl text-sm font-bold border ${
                      contentStyle === opt.id ? "bg-sky-600 text-white border-sky-600" : softSurface
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {contentStyle === "custom" && (
                <textarea
                  rows={3}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Paste or type your own text here..."
                  className={`w-full border rounded-2xl p-4 font-mono text-sm ${
                    dark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-300 text-slate-900"
                  }`}
                />
              )}
            </div>

            {["Timed Tests", "Page Tests", "10 Key Tests"].map((groupName) => (
              <div key={groupName} className={`${cardSurface} border rounded-3xl p-7 space-y-5 shadow-sm`}>
                <h2 className="text-2xl font-extrabold">{groupName}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {TEST_MODES.filter((m) => m.group === groupName).map((mode) => (
                    <div
                      key={mode.id}
                      className={`border rounded-3xl p-6 flex flex-col justify-between gap-5 ${softSurface}`}
                    >
                      <div className="space-y-1.5">
                        <div className="font-extrabold text-xl">{mode.label}</div>
                        <p className="text-sm opacity-75">{mode.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startTestMode(mode)}
                        className={`inline-flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-base font-extrabold ${theme.accentBg}`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Start Test</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {!runner && activeTab === "games" && (
          <>
            <ArcadeGames physical={isPhysical(state)} accent={accent} dark={dark} soundOn={state.soundEnabled} onSound={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))} onEnd={(sc) => setState((prev) => ({ ...prev, xp: prev.xp + Math.round(sc / 5), gamesPlayed: prev.gamesPlayed + 1 }))} />
          </>
        )}

        {!runner && activeTab === "games-legacy" && (
          <div className={`${cardSurface} border rounded-3xl p-7 sm:p-8 space-y-6 shadow-sm`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold">Typing Games</h1>
                <p className="text-sm opacity-75 mt-1">
                  Best: <strong>{state.gameBestScores?.[gameMode] || 0}</strong> • Time: <strong>{gameTimerSec}s</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Game Difficulty"
                  value={gameDifficulty}
                  onChange={(e) => setGameDifficulty(e.target.value)}
                  className={`px-4 py-2.5 rounded-2xl border text-sm font-bold ${softSurface}`}
                >
                  <option value="easy">Easy</option>
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                </select>

                {!gameActive ? (
                  <button
                    type="button"
                    onClick={() => startGameRound()}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-extrabold ${theme.accentBg}`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{gameOver ? "Play Again" : "Start"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setGamePaused((p) => !p)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-sm font-bold ${softSurface}`}
                  >
                    {gamePaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    <span>{gamePaused ? "Resume" : "Pause"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => startGameRound()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border text-sm font-bold ${softSurface}`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>

                <div className="text-2xl font-black text-amber-500 ml-2">Score: {gameScore}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {[
                { id: "sprint", label: "Speed Sprint" },
                { id: "race", label: "Typing Race" },
                { id: "challenge", label: "Sentence Challenge" },
                { id: "rain", label: "Word Rain" },
                { id: "hunter", label: "Key Hunter" },
                { id: "bubble", label: "Letter Bubble" },
              ].map((gm) => (
                <button
                  key={gm.id}
                  type="button"
                  onClick={() => {
                    setGameActive(false);
                    setGameOver(false);
                    setGameMode(gm.id);
                    setRaceProgress(0);
                    setBotProgress(0);
                  }}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-bold border ${
                    gameMode === gm.id ? "bg-sky-600 text-white border-sky-600" : softSurface
                  }`}
                >
                  {gm.label}
                </button>
              ))}
            </div>

            {gameOver && (
              <div className="p-6 rounded-3xl border border-amber-400/50 bg-amber-500/10 flex flex-wrap items-center justify-between gap-4">
                <div className="text-base font-bold">
                  Round Over — Score: <strong>{gameScore}</strong> • Best: <strong>{state.gameBestScores?.[gameMode] || 0}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => startGameRound()}
                  className={`px-5 py-2.5 rounded-2xl text-sm font-extrabold ${theme.accentBg}`}
                >
                  Play Again
                </button>
              </div>
            )}

            {gameMode === "race" && (
              <div className={`p-5 rounded-3xl border space-y-3 ${softSurface}`}>
                <div className="text-sm font-bold">You ({raceProgress}%)</div>
                <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${raceProgress}%` }} />
                </div>
                <div className="text-sm font-bold">Bot ({Math.round(botProgress)}%)</div>
                <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${botProgress}%` }} />
                </div>
              </div>
            )}

            {gameMode === "rain" && (
              <div className={`relative h-48 rounded-3xl border overflow-hidden ${promptSurface}`}>
                <div
                  style={{ top: `${rainY}%` }}
                  className="absolute left-1/2 -translate-x-1/2 px-5 py-2 rounded-2xl bg-sky-600 text-white font-mono text-xl font-extrabold"
                >
                  {gameWord}
                </div>
              </div>
            )}

            {gameMode === "hunter" && (
              <div className={`p-8 rounded-3xl text-center border space-y-3 ${promptSurface}`}>
                <div className="text-sm font-semibold opacity-75">Press this key</div>
                <div className="inline-flex w-20 h-20 rounded-3xl bg-sky-600 text-white font-mono text-4xl font-black items-center justify-center">
                  {hunterTarget.toUpperCase()}
                </div>
              </div>
            )}

            {gameMode === "bubble" && (
              <div className={`p-8 rounded-3xl text-center border space-y-3 ${promptSurface}`}>
                <div className="text-sm font-semibold opacity-75">Type this letter to pop</div>
                <div className="inline-flex w-20 h-20 rounded-full bg-emerald-600 text-white font-mono text-4xl font-black items-center justify-center">
                  {bubbleChar.toUpperCase()}
                </div>
              </div>
            )}

            {(gameMode === "sprint" || gameMode === "race" || gameMode === "challenge") && (
              <div className={`p-8 rounded-3xl text-center border font-mono text-2xl sm:text-3xl font-extrabold ${promptSurface}`}>
                {gameWord}
              </div>
            )}

            {(gameMode === "sprint" || gameMode === "race" || gameMode === "challenge" || gameMode === "rain") && (
              <input
                type="text"
                disabled={!gameActive || gamePaused || gameOver}
                value={gameInput}
                onChange={handleGameChange}
                placeholder={gameActive ? "Type here..." : "Click Start to play"}
                className={`w-full border rounded-2xl px-4 py-3.5 font-mono text-lg ${
                  dark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-300 text-slate-900"
                }`}
              />
            )}
          </div>
        )}

        {!runner && activeTab === "progress" && (
          <div className="space-y-7">
            <ProgressGraph sessions={state.sessions} dark={dark} />
            <StreakCalendar sessions={state.sessions} dark={dark} />
            <div className={`${cardSurface} border rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm`}>
              <div className="text-sm opacity-80">
                Your progress is saved automatically in your browser on this device.
              </div>
              <button
                type="button"
                onClick={exportHistoryCsv}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-extrabold ${theme.accentBg}`}
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-5">
              {[
                { label: "Stars", val: totalStars || "--" },
                { label: "Best Speed", val: bestSpeed !== null ? `${bestSpeed} WPM` : "--" },
                { label: "Avg. Accuracy", val: avgAcc !== null ? `${avgAcc}%` : "--" },
                { label: "Total Time", val: state.totalSec > 0 ? formatDuration(state.totalSec) : "--" },
                { label: "Day Streak", val: `${state.currentDayStreak}d` },
              ].map((card) => (
                <div key={card.label} className={`${cardSurface} border rounded-3xl p-6 shadow-sm`}>
                  <div className="text-xs font-bold uppercase tracking-wider opacity-70">{card.label}</div>
                  <div className="text-3xl font-black mt-2">{card.val}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              <div className={`${cardSurface} border rounded-3xl p-7 shadow-sm`}>
                <h3 className="font-extrabold text-xl mb-4">Keys to Practice</h3>
                {Object.keys(state.problemKeys).length === 0 ? (
                  <p className="text-sm opacity-75">Keep typing to see keys that need extra practice.</p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {Object.entries(state.problemKeys)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 12)
                      .map(([k, count]) => (
                        <span
                          key={k}
                          className="px-4 py-2 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-sm font-mono font-bold"
                        >
                          {k === " " ? "SPACE" : k} ({count})
                        </span>
                      ))}
                  </div>
                )}
              </div>

              <div className={`${cardSurface} border rounded-3xl p-7 shadow-sm`}>
                <h3 className="font-extrabold text-xl mb-4">Recent Activity</h3>
                {filteredSessions.length === 0 ? (
                  <p className="text-sm opacity-75">No sessions yet. Start a lesson or test!</p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto">
                    {filteredSessions.map((s) => (
                      <div
                        key={s.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between text-sm ${softSurface}`}
                      >
                        <span className="font-bold truncate pr-3">{s.modeLabel}</span>
                        <span className="shrink-0 font-mono font-bold">
                          {s.wpm} WPM • {s.acc}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {!runner && activeTab === "achievements" && (
          <div className={`${cardSurface} border rounded-3xl p-7 sm:p-8 space-y-6 shadow-sm`}>
            <div>
              <h1 className="text-3xl font-extrabold">Achievements</h1>
              <p className="text-sm opacity-75 mt-1">
                Unlocked: <strong>{unlockedAchievements.length} / {ACHIEVEMENTS_CATALOG.length}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {ACHIEVEMENTS_CATALOG.map((ach) => {
                const earned = ach.check(achievementContext);
                return (
                  <div
                    key={ach.id}
                    className={`border rounded-3xl p-6 space-y-2.5 ${
                      earned ? "border-amber-400/70 bg-amber-500/10" : `${softSurface} opacity-75`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-extrabold text-lg">
                        <Crown className={`w-5 h-5 ${earned ? "text-amber-500" : "opacity-40"}`} />
                        <span>{ach.name}</span>
                      </span>
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-200 dark:bg-slate-800">
                        {earned ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                    <p className="text-sm opacity-80">{ach.description}</p>
                    <div className="text-xs font-bold text-sky-600 dark:text-sky-400 pt-1">
                      {ach.reward}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!runner && (
          <section className={`${cardSurface} border rounded-3xl p-7 space-y-4 shadow-sm`}>
            <div className="flex items-center gap-2.5">
              <HelpCircle className={`w-6 h-6 ${accentText}`} />
              <h2 className="text-2xl font-extrabold">Quick Answers</h2>
            </div>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = idx === 0 || openFaqIndex === idx;
              return (
                <div key={item.q} className={`rounded-2xl border overflow-hidden ${softSurface}`}>
                  <button
                    type="button"
                    onClick={() => idx !== 0 && setOpenFaqIndex(isOpen ? -1 : idx)}
                    className={`w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-base ${idx === 0 ? "cursor-default" : ""}`}
                  >
                    <span>{item.q}</span>
                    {idx === 0 ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500" strokeWidth={1.75} /> : <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />}
                  </button>
                  {isOpen && <div className="px-6 pb-5 text-sm opacity-85">{item.a}</div>}
                </div>
              );
            })}
          </section>
        )}
      </main>

      <footer className={`border-t py-6 px-5 text-sm ${dark ? "bg-slate-950 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-700"}`}>
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="font-bold">GOOGIZ Type, free typing practice</span>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="hover:underline" onClick={() => setLegalPage("privacy")}>Privacy Policy</button>
            <button type="button" className="hover:underline" onClick={() => setLegalPage("terms")}>Terms of Use</button>
          </div>
        </div>
      </footer>
        </div>
      </div>



      {showBackToTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to Top"
          className={`fixed bottom-6 right-6 z-40 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full shadow-xl font-bold text-sm ${theme.accentBg}`}
        >
          <ArrowUp className="w-4 h-4" />
          <span>Top</span>
        </button>
      )}

      {certificateData && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[1100]">
          <div className={`${cardSurface} border-2 border-amber-400 rounded-3xl max-w-lg w-full p-7 space-y-5 text-center shadow-2xl`}>
            <div className="text-xs uppercase font-extrabold tracking-widest text-amber-500">
              GOOGIZ Certificate
            </div>
            <h3 className="text-2xl font-extrabold">{certificateData.course}</h3>
            <p className="text-sm opacity-80">
              {certificateData.grade} • {certificateData.date}
            </p>
            <div className={`grid grid-cols-2 gap-4 p-4 rounded-2xl border ${softSurface}`}>
              <div>
                <div className="text-xs opacity-70">Speed</div>
                <div className="text-2xl font-extrabold text-sky-600">{certificateData.wpm} WPM</div>
              </div>
              <div>
                <div className="text-xs opacity-70">Accuracy</div>
                <div className="text-2xl font-extrabold text-emerald-600">{certificateData.acc}%</div>
              </div>
            </div>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold ${theme.accentBg}`}
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setCertificateData(null)}
                className={`px-4 py-2.5 rounded-2xl border text-sm font-semibold ${softSurface}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showGoalModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[1100]">
          <div className={`${cardSurface} border rounded-3xl max-w-sm w-full p-6 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Daily Goal</h3>
              <button type="button" onClick={() => setShowGoalModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setGoalMinutesInput(m)}
                  className={`py-2.5 rounded-xl text-sm font-bold border ${
                    goalMinutesInput === m ? "bg-sky-600 text-white border-sky-600" : softSurface
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowGoalModal(false)} className={`px-4 py-2 rounded-xl border text-sm font-semibold ${softSurface}`}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setState((prev) => ({ ...prev, dailyGoalSec: Math.max(60, goalMinutesInput * 60) }));
                  setShowGoalModal(false);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-bold ${theme.accentBg}`}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {examResultModal && (() => {
        const r = examResultModal;
        const stars3 = r.acc >= 97 ? 3 : r.acc >= 90 ? 2 : r.acc >= 80 ? 1 : 0;
        const title = stars3 === 3 ? "Super job!" : stars3 === 2 ? "Great work!" : stars3 === 1 ? "Nice effort!" : "Keep practising";
        const redo = () => { setExamResultModal(null); resetCurrentRunnerDrill(); };
        const back = () => { setExamResultModal(null); setRunner(null); };
        return (
          <div className="fixed inset-0 bg-black/55 flex items-center justify-center p-4 z-[1100] overflow-y-auto">
            <div className={`relative overflow-hidden ${dark ? "bg-slate-900 text-slate-100" : "bg-white text-slate-800"} rounded-3xl max-w-xl w-full p-6 sm:p-8 text-center space-y-5 shadow-2xl`}>
              {stars3 >= 2 && Array.from({ length: 22 }, (_, i) => (
                <span key={i} className="gz-confetti absolute top-0 w-2 h-3 rounded-sm" style={{ left: `${(i * 37) % 100}%`, background: ["#f59e0b", "#22c55e", "#3b82f6", "#ec4899", "#a855f7"][i % 5], animationDelay: `${(i % 7) * 0.12}s` }} />
              ))}
              <div className="flex items-center justify-center gap-4">
                <PlantArt stage={levelNum} className="w-20 h-20 shrink-0" />
                <div>
                  <div className="text-3xl font-extrabold">{title}</div>
                  <div className="text-xs uppercase tracking-wider opacity-50 mt-1">{r.mode}</div>
                </div>
              </div>
              <div className="flex justify-center gap-2">{[0, 1, 2].map((i) => <GStar key={i} i={i} on={i < stars3} size="w-14 h-14" />)}</div>
              {r.type === "lesson" && r.passed === false && <div className="text-sm font-semibold text-amber-600">Aim for {r.requiredAccuracy}% accuracy to pass this lesson.</div>}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[["Speed", `${r.wpm} WPM`], ["Accuracy", `${r.acc}%`], ["Time", formatDuration(r.durationSec)], ["XP", `+${r.xpEarned}`]].map(([l, v]) => (
                  <div key={l} className={`rounded-2xl px-3 py-3 ${dark ? "bg-slate-800" : "bg-slate-50"}`}><div className="text-xs opacity-60">{l}</div><div className="text-lg font-bold">{v}</div></div>
                ))}
              </div>
              <div className="text-left">
                <div className="flex justify-between text-xs font-semibold mb-1"><span>My plant: stage {Math.min(5, levelNum)} of 5</span><span className="opacity-60">{xpToGo.toLocaleString()} XP to go</span></div>
                <div className={`w-full h-3 rounded-full overflow-hidden ${dark ? "bg-slate-800" : "bg-slate-200"}`}><div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.max(4, Math.min(100, (xpIntoLevel / 7000) * 100))}%` }} /></div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/60">
                <button type="button" onClick={back} className="text-sm font-semibold underline underline-offset-4 opacity-80 hover:opacity-100">Back to lessons</button>
                <div className="flex gap-2">
                  <button type="button" onClick={redo} className={`px-5 py-2.5 rounded-2xl text-sm font-bold ${dark ? "bg-slate-800" : "bg-white ring-1 ring-slate-300"}`}>Redo</button>
                  {r.nextLessonInfo ? (
                    <button type="button" onClick={() => { const n = r.nextLessonInfo; setExamResultModal(null); startLessonItem(n.item, "practice", n.courseName); }} className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl text-sm font-extrabold ${theme.accentBg}`}>Continue<ArrowRight className="w-4 h-4" /></button>
                  ) : (
                    <button type="button" onClick={back} className={`px-6 py-2.5 rounded-2xl text-sm font-extrabold ${theme.accentBg}`}>Done</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {showThemeModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[1100]">
          <div className={`${cardSurface} border rounded-3xl max-w-md w-full p-6 flex flex-col gap-4 max-h-[90vh]`}>
            <h3 className="text-xl font-extrabold">Themes</h3>
            <div className="grid grid-cols-2 gap-3 overflow-y-auto min-h-0 flex-1 pr-1">
              {Object.values(THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedThemePreview(t.id)}
                  className={`p-4 rounded-2xl border text-left ${
                    selectedThemePreview === t.id ? "border-sky-500 ring-2 ring-sky-500/30" : softSurface
                  }`}
                >
                  <div className="h-9 rounded-lg mb-2" style={{ background: t.preview || `linear-gradient(135deg, ${t.accent || THEME_ACCENT[t.id] || "#94a3b8"}, ${(t.accent || THEME_ACCENT[t.id] || "#94a3b8")}88)` }} /><div className="font-bold text-sm">{t.name}</div>
                  <div className="text-xs opacity-70">{t.badge}</div>
                </button>
              ))}
            </div>
            <div className="shrink-0 flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowThemeModal(false)} className={`px-4 py-2 rounded-xl border text-sm font-semibold ${softSurface}`}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setState((prev) => ({ ...prev, themeId: selectedThemePreview }));
                  setShowThemeModal(false);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-bold ${theme.accentBg}`}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {showPetModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[1100]">
          <div className={`${cardSurface} border rounded-3xl max-w-sm w-full p-6 space-y-4`}>
            <div className="flex items-center justify-between"><h3 className="text-xl font-extrabold">My plant</h3><button type="button" aria-label="Close" onClick={() => setShowPetModal(false)}><X className="w-5 h-5" /></button></div>
            <div className="flex items-center gap-4">
              <PlantArt stage={levelNum} className="w-24 h-24 shrink-0" />
              <div><div className="font-semibold">Stage {Math.min(5, levelNum)} of 5</div><p className="text-sm opacity-70 mt-1">Your plant grows as you earn XP from lessons, tests and games. Keep practising to help it bloom.</p></div>
            </div>
            <div><div className={`w-full h-2.5 rounded-full overflow-hidden ${dark ? "bg-slate-800" : "bg-slate-200"}`}><div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.max(4, Math.min(100, (xpIntoLevel / 7000) * 100))}%` }} /></div><div className="text-xs opacity-60 mt-1">{xpToGo.toLocaleString()} XP to the next stage</div></div>
            <label className="block text-sm font-semibold">Plant name
              <input type="text" value={state.petName} maxLength={20} onChange={(e) => setState((prev) => ({ ...prev, petName: e.target.value }))} className={`mt-1 w-full border rounded-2xl px-4 py-2.5 text-base ${dark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-300 text-slate-900"}`} />
            </label>
            <div className="flex justify-end"><button type="button" onClick={() => setShowPetModal(false)} className="px-5 py-2.5 rounded-2xl bg-sky-700 text-white text-sm font-bold">Done</button></div>
          </div>
        </div>
      )}

      {legalPage && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[1100]">
          <div className={`${cardSurface} border rounded-2xl max-w-lg w-full p-6 space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">{legalPage === "privacy" ? "Privacy Policy" : "Terms of Use"}</h3>
              <button type="button" aria-label="Close" onClick={() => setLegalPage(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm opacity-85 leading-relaxed">
              {legalPage === "privacy"
                ? "No account is needed. Your name, scores and settings are saved only in this browser on this device and are not sent to our servers. Clearing your browser data erases them. Your hosting provider may keep ordinary visit logs."
                : "This is a free practice tool provided as is, with no guarantees. Certificates show results from a test you took yourself and are not official qualifications. Please do not misuse or copy the service."}
            </p>
            <div className="flex justify-end">
              <button type="button" onClick={() => setLegalPage(null)} className={`px-4 py-2 rounded-xl text-sm font-bold ${theme.accentBg}`}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TypeTest() {
  return (
    <TypingErrorBoundary>
      <TypeTestInner />
    </TypingErrorBoundary>
  );
}