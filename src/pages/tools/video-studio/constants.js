import { Captions, Eraser, Clapperboard, Cloud } from "lucide-react";

export const BRAND = "Googiz Video Studio";

export const STORAGE_KEY = "googiz_video_studio_v3";

export const MAX_DUR = 10 * 60;

export const MAX_SIZE_DESKTOP = 400 * 1024 * 1024;

export const MAX_SIZE_MOBILE = 120 * 1024 * 1024;

export const PW = 1280;

export const PH = 720;

export const RATIO_MAP = {
  "16:9": [1280, 720],
  "9:16": [720, 1280],
  "1:1": [1080, 1080],
  "4:5": [1080, 1350],
  "4:3": [1080, 810],
};

export const FILTER_PRESETS = [
  { id: "none", label: "Original", color: { brightness: 0, contrast: 0, saturation: 0 } },
  { id: "vivid", label: "Vivid", color: { brightness: 10, contrast: 22, saturation: 32 } },
  { id: "warm", label: "Golden Warm", color: { brightness: 8, contrast: 12, saturation: 20 } },
  { id: "cool", label: "Teal Cool", color: { brightness: 2, contrast: 16, saturation: -12 } },
  { id: "cinema", label: "Cinema Mood", color: { brightness: -6, contrast: 28, saturation: -8 } },
  { id: "fade", label: "Soft Fade", color: { brightness: 12, contrast: -18, saturation: -15 } },
  { id: "punch", label: "Punchy", color: { brightness: 0, contrast: 30, saturation: 45 } },
  { id: "moody", label: "Deep Moody", color: { brightness: -14, contrast: 20, saturation: -25 } },
  { id: "bw", label: "Noir B&W", color: { brightness: 4, contrast: 24, saturation: -100 } },
];

export const AI_TOOLS = [
  { id: "captions", label: "Caption Line (manual)", icon: Captions },
  { id: "bg-remove", label: "Auto Color Enhance", icon: Eraser },
  { id: "script-to-video", label: "Title Card", icon: Clapperboard },
  { id: "generate", label: "Headline Text", icon: Captions },
  { id: "cloud-save", label: "Save Draft Local", icon: Cloud },
];

export const qScale = (q) => ({ draft: 0.5, "1080p": 1.5, "2k": 2, "4k": 3 })[q] || 1;

export const KEY_DEFAULT = { on: false, color: "#00ff00", similarity: 0.35, smooth: 0.12, spill: 0.5 };

export const MASK_DEFAULT = { shape: "none", x: 0, y: 0, w: 0.8, h: 0.8, feather: 0.02 };

export const WEB_FONTS = ["Hind Siliguri", "Noto Sans Bengali"];

export const BLENDS = ["Crossfade", "Fade Black"];
