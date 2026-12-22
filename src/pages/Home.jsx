import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sparkles, FileText, Video, Music, Settings, Search, X, ChevronRight, ChevronDown,
  CheckCircle, ShieldCheck, Download, Layers, Sun, Moon, ArrowRight, ArrowUp,
  FileImage, Files,
} from "lucide-react";
import BlogMarquee from "../components/BlogMarquee";
import { toolCategories } from "../data/toolsData";

/* GOOGIZ-only palette (not TinyWow clone) */
const SOFT = {
  ai: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300",
  pdf: "bg-[#ECFDF5] text-[#059669] dark:bg-emerald-500/15 dark:text-emerald-300",
  image: "bg-[#FFF7ED] text-[#C2410C] dark:bg-orange-500/15 dark:text-orange-300",
  video: "bg-[#FDF2F8] text-[#DB2777] dark:bg-pink-500/15 dark:text-pink-300",
  audio: "bg-[#F0F9FF] text-[#0284C7] dark:bg-sky-500/15 dark:text-sky-300",
  utility: "bg-[#F8FAFC] text-[#334155] dark:bg-slate-500/15 dark:text-slate-300",
};

const SOLID = {
  ai: "bg-gradient-to-br from-[#4F46E5] to-[#6366F1]",
  pdf: "bg-gradient-to-br from-[#059669] to-[#10B981]",
  image: "bg-gradient-to-br from-[#EA580C] to-[#F97316]",
  video: "bg-gradient-to-br from-[#DB2777] to-[#EC4899]",
  audio: "bg-gradient-to-br from-[#0284C7] to-[#0EA5E9]",
  utility: "bg-gradient-to-br from-[#334155] to-[#475569]",
};

const ALL_TOOLS = toolCategories.flatMap((cat) =>
  cat.items.map((item) => ({
    name: item.name,
    path: item.path,
    icon: item.icon,
    category: cat.name,
    categoryId: cat.id,
    soft: SOFT[cat.id] || SOFT.utility,
  }))
);

const TOTAL = ALL_TOOLS.length;

const TABS = [
  { id: "all", label: "All Tools" },
  ...toolCategories.map((c) => ({
    id: c.id,
    label: c.name.replace(" Tools", "").replace(" Magic", "") + (c.name.includes("Tools") ? " Tools" : ""),
  })),
];

function ImageIconSafe({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </svg>
  );
}

const CATEGORIES = [
  { id: "ai", name: "AI Magic", path: "/ai-tools", icon: <Sparkles size={22} strokeWidth={1.75} />, solid: SOLID.ai, desc: "Writers, scripts & AI summaries" },
  { id: "pdf", name: "PDF Tools", path: "/pdf-tools", icon: <FileText size={22} strokeWidth={1.75} />, solid: SOLID.pdf, desc: "Merge, split, compress & convert" },
  { id: "image", name: "Image Tools", path: "/image-tools", icon: <ImageIconSafe size={22} />, solid: SOLID.image, desc: "Compress, resize & remove BG" },
  { id: "video", name: "Video Tools", path: "/video-tools", icon: <Video size={22} strokeWidth={1.75} />, solid: SOLID.video, desc: "Trim, compress, crop & GIF" },
  { id: "audio", name: "Audio Tools", path: "/audio-tools", icon: <Music size={22} strokeWidth={1.75} />, solid: SOLID.audio, desc: "Cut MP3, boost & change speed" },
  { id: "utility", name: "Utility Tools", path: "/utility-tools", icon: <Settings size={22} strokeWidth={1.75} />, solid: SOLID.utility, desc: "QR, passwords, JSON & text" },
];

const TRENDING = [
  { name: "Merge PDF", path: "/merge-pdf" },
  { name: "Compress PDF", path: "/compress-pdf" },
  { name: "Remove BG", path: "/remove-bg" },
  { name: "Compress Image", path: "/compress" },
  { name: "AI Summary", path: "/ai-pdf-summarizer" },
];

const POPULAR_PATHS = [
  "/merge-pdf",
  "/compress-pdf",
  "/remove-bg",
  "/compress",
  "/ai-content-writer",
  "/ai-pdf-summarizer",
  "/split-pdf",
  "/sign-pdf",
];

const POPULAR = POPULAR_PATHS.map((path) => {
  const t = ALL_TOOLS.find((x) => x.path === path);
  if (!t) return null;
  const desc = {
    "/merge-pdf": "Combine multiple PDFs into one",
    "/compress-pdf": "Reduce size, keep text sharp",
    "/remove-bg": "Cut out backgrounds instantly",
    "/compress": "Shrink images, keep quality",
    "/ai-content-writer": "Write articles with AI",
    "/ai-pdf-summarizer": "Key insights from PDFs",
    "/split-pdf": "Extract pages or ranges",
    "/sign-pdf": "Add a digital signature",
  };
  return { ...t, desc: desc[path] || t.category };
}).filter(Boolean);

const WORDS = ["PDF", "Image", "Video", "AI", "Utility"];

const FAQ = [
  { q: "Is GOOGIZ private?", a: "Many tools run in your browser. We minimize unnecessary file transfers. Check each tool page for details." },
  { q: "Do I need an account?", a: "No. Most tools work without signing up. Account is only for Pro and higher limits." },
  { q: "Are there file size limits?", a: "Free has practical limits. Pro unlocks batch processing and larger files." },
  { q: "How is GOOGIZ different?", a: "A calm interface and focused high-quality tools — not hundreds of low-value utilities." },
];

const INSIGHTS = [
  { tag: "IMAGE", title: "Compress Images Without Losing Quality", desc: "Keep visuals sharp while reducing file size.", read: "1 min", date: "Apr 04, 2026", path: "/blog" },
  { tag: "PDF", title: "Merge PDF Pages Online", desc: "Combine multiple PDFs into one clean file.", read: "1 min", date: "Apr 04, 2026", path: "/blog" },
  { tag: "AI", title: "AI for Professional Writing", desc: "Draft high-quality posts faster with AI.", read: "1 min", date: "Apr 04, 2026", path: "/blog" },
];

function ToolIcon({ icon, soft, size = 40 }) {
  return (
    <div className={`shrink-0 rounded-xl flex items-center justify-center ${soft}`} style={{ width: size, height: size }}>
      {icon}
    </div>
  );
}

function ToolCard({ tool, desc }) {
  return (
    <Link
      to={tool.path}
      className="group flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#0B1424] border border-slate-200/90 dark:border-white/[0.08] hover:border-[#0583F2]/40 hover:shadow-sm transition-all duration-150"
    >
      <ToolIcon icon={tool.icon} soft={tool.soft} size={40} />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-[14px] text-slate-900 dark:text-white group-hover:text-[#0583F2] transition-colors truncate">
          {tool.name}
        </h3>
        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
          {desc || tool.category}
        </p>
      </div>
      <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 group-hover:text-[#0583F2] group-hover:translate-x-0.5 transition-all shrink-0" />
    </Link>
  );
}

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B1424] overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
        aria-expanded={open}
      >
        <span className="font-medium text-[14.5px] text-slate-900 dark:text-white">{q}</span>
        <ChevronDown size={16} className={`text-slate-400 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="px-4 sm:px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-white/[0.06] pt-3">
              {a}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProIllustration() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto sm:mx-0 aspect-[4/3] select-none pointer-events-none">
      <div className="absolute inset-x-6 top-2 bottom-6 rounded-2xl bg-white/10 rotate-[-6deg]" />
      <div className="absolute inset-x-4 top-4 bottom-4 rounded-2xl bg-white/15 rotate-[4deg]" />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[42%] w-[70%]">
        <div className="rounded-t-xl bg-white border border-white/60 shadow-lg overflow-hidden">
          <div className="h-2 bg-slate-100 flex items-center gap-1 px-2">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          </div>
          <div className="h-24 sm:h-28 bg-gradient-to-br from-[#E8F3FF] to-white flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-[#0583F2] flex items-center justify-center shadow-md">
              <Sparkles size={22} className="text-white" />
            </div>
          </div>
        </div>
        <div className="h-2.5 rounded-b-lg bg-slate-200 mx-[-4%]" />
        <div className="h-1.5 w-[85%] mx-auto rounded-b bg-slate-300/80" />
      </div>
      <div className="absolute left-[8%] top-[18%] w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center text-rose-500">
        <FileText size={16} />
      </div>
      <div className="absolute right-[6%] top-[28%] w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center text-orange-500">
        <FileImage size={16} />
      </div>
      <div className="absolute left-[12%] bottom-[14%] w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-emerald-600">
        <Files size={14} />
      </div>
      <div className="absolute right-[14%] bottom-[18%] w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-indigo-500">
        <Sparkles size={14} />
      </div>
      <span className="absolute left-[22%] top-[8%] w-1.5 h-1.5 rounded-full bg-white/50" />
      <span className="absolute right-[20%] top-[12%] w-1 h-1 rounded-full bg-white/40" />
      <span className="absolute right-[30%] bottom-[10%] w-1.5 h-1.5 rounded-full bg-white/45" />
    </div>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [word, setWord] = useState(0);
  const [openDrop, setOpenDrop] = useState(false);
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const inputRef = useRef(null);
  const dropRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const saved = localStorage.getItem("googiz-theme");
    const prefer = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = saved === "dark" || (!saved && prefer);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    setReady(true);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("googiz-theme", next ? "dark" : "light");
  };

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setWord((i) => (i + 1) % WORDS.length), 2600);
    return () => clearInterval(id);
  }, [reduced]);

  const displayedTools = useMemo(() => {
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      return ALL_TOOLS.filter(
        (t) => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
      );
    }
    if (tab === "all") {
      const popularList = POPULAR.slice(0, 8);
      const extraNeeded = Math.max(0, 12 - popularList.length);
      const usedPaths = new Set(popularList.map((x) => x.path));
      const extras = ALL_TOOLS.filter((x) => !usedPaths.has(x.path)).slice(0, extraNeeded);
      return [...popularList, ...extras];
    }
    return ALL_TOOLS.filter((t) => t.categoryId === tab);
  }, [query, tab]);

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return ALL_TOOLS.filter(
      (t) => t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [query]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setQuery("");
        setOpenDrop(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target) && !inputRef.current?.contains(e.target)) {
        setOpenDrop(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const activeTabLabel = query.trim()
    ? `Search results for “${query.trim()}”`
    : tab === "all"
      ? "Most Popular Tools"
      : TABS.find((t) => t.id === tab)?.label || "Tools";

  return (
    <div className={`min-h-screen transition-colors duration-300 bg-[#F8FAFC] dark:bg-[#000326] ${ready ? "" : "opacity-0"}`}>
      <button
        onClick={toggleTheme}
        className="fixed bottom-5 right-5 z-50 w-11 h-11 rounded-xl bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/10 shadow-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#0583F2]"
        aria-label="Toggle theme"
      >
        {dark ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      <AnimatePresence>
        {showTop && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-5 left-5 z-50 w-11 h-11 rounded-xl bg-[#0583F2] text-white shadow-lg flex items-center justify-center hover:bg-[#0470d4]"
            aria-label="Scroll to top"
          >
            <ArrowUp size={18} />
          </motion.button>
        )}
      </AnimatePresence>

      <main>
        {/* ===== HERO – tight, balanced distance from Navbar ===== */}
        <section className="pt-2 sm:pt-3 pb-3.5 sm:pb-4 px-4 sm:px-6">
          <div className="max-w-2xl mx-auto text-center">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0583F2] bg-[#0583F2]/10 rounded-full px-2.5 py-0.5 mb-2">
              <Sparkles size={11} />
              {TOTAL}+ tools · Fast & private
            </p>

            <h1 className="text-[1.55rem] sm:text-[2.2rem] md:text-[2.45rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.2]">
              The calm place for everyday{" "}
              <span className="relative inline-grid align-middle" style={{ gridTemplateAreas: '"w"' }}>
                {WORDS.map((w, i) => (
                  <span
                    key={w}
                    style={{ gridArea: "w" }}
                    className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-[#0583F2] text-white leading-none transition-all duration-500 ${
                      i === word ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
                    }`}
                    aria-hidden={i !== word}
                  >
                    {w}
                  </span>
                ))}
              </span>{" "}
              work
            </h1>

            <p className="mt-2 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-snug">
              Merge PDFs, compress images, remove backgrounds, generate AI content — clean tools, clear results.
            </p>

            <div className="mt-3.5 sm:mt-4 max-w-md mx-auto relative z-40">
              <div className="relative flex items-center bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/10 rounded-full shadow-sm focus-within:ring-2 focus-within:ring-[#0583F2]/25 focus-within:border-[#0583F2]">
                <Search size={17} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setOpenDrop(true);
                  }}
                  onFocus={() => query.trim() && setOpenDrop(true)}
                  placeholder="Search tools like Merge PDF, Compress Image…"
                  className="w-full h-11 sm:h-12 pl-10 pr-20 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none rounded-full"
                  autoComplete="off"
                  spellCheck={false}
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setOpenDrop(false);
                      inputRef.current?.focus();
                    }}
                    className="absolute right-14 sm:right-[5.2rem] w-6 h-6 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-500"
                    aria-label="Clear"
                  >
                    <X size={13} strokeWidth={2.5} />
                  </button>
                )}
                <button
                  type="button"
                  className="absolute right-1 h-9 px-3.5 rounded-full bg-[#0583F2] hover:bg-[#0470d4] text-white text-sm font-semibold"
                  onClick={() => inputRef.current?.focus()}
                >
                  Search
                </button>
              </div>

              <AnimatePresence>
                {openDrop && suggestions.length > 0 && (
                  <motion.div
                    ref={dropRef}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="absolute left-0 right-0 top-[calc(100%+6px)] z-[60] bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/10 rounded-2xl shadow-xl overflow-hidden"
                  >
                    <ul className="py-1.5 max-h-[min(24rem,55vh)] overflow-y-auto">
                      {suggestions.map((t) => (
                        <li key={t.path}>
                          <Link
                            to={t.path}
                            onClick={() => {
                              setQuery("");
                              setOpenDrop(false);
                            }}
                            className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                          >
                            <ToolIcon icon={t.icon} soft={t.soft} size={36} />
                            <div className="min-w-0 flex-1 text-left">
                              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{t.name}</p>
                              <p className="text-[11px] text-slate-500">{t.category}</p>
                            </div>
                            <ChevronRight size={13} className="text-slate-300" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {TRENDING.map((t) => (
                <Link
                  key={t.path}
                  to={t.path}
                  className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/10 rounded-full px-2.5 py-1 hover:border-[#0583F2]/40 hover:text-[#0583F2] transition-colors"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ===== CATEGORY CARDS – unique GOOGIZ gradients ===== */}
        <section className="px-4 sm:px-6 pb-6 sm:pb-8">
          <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
            {CATEGORIES.map((c) => (
              <Link
                key={c.id}
                to={c.path}
                className={`group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl text-white ${c.solid} shadow-sm hover:shadow-md hover:brightness-105 transition-all min-h-[104px] sm:min-h-[114px]`}
              >
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center mb-2">
                  {c.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-[13px] sm:text-[14px] leading-snug">{c.name}</h3>
                  <p className="text-[11px] text-white/85 mt-0.5 leading-snug line-clamp-2">{c.desc}</p>
                </div>
                <ArrowRight size={14} className="absolute top-3.5 right-3.5 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </Link>
            ))}
          </div>
        </section>

        {/* ===== TINYWOW-STYLE TOOLS SECTION ===== */}
        <section className="px-4 sm:px-6 pb-10">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-4 sm:mb-5">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {activeTabLabel}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {tab === "all" && !query.trim()
                  ? "Quick picks from our most used tools — browse the full library anytime."
                  : `${displayedTools.length} ${displayedTools.length === 1 ? "tool" : "tools"} available`}
              </p>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-2 mb-5 justify-start sm:justify-center">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
                    tab === t.id
                      ? "bg-[#0583F2] text-white shadow-sm"
                      : "bg-white dark:bg-[#0B1424] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#0583F2]/40"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {displayedTools.length === 0 ? (
              <div className="text-center py-12 rounded-2xl bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/10">
                <p className="text-sm text-slate-500">Nothing matched.</p>
                <button
                  onClick={() => {
                    setQuery("");
                    setTab("all");
                  }}
                  className="mt-2 text-sm font-medium text-[#0583F2]"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {displayedTools.map((t) => (
                  <ToolCard key={t.path} tool={t} desc={t.desc} />
                ))}
              </div>
            )}

            <div className="mt-7 flex justify-center">
              <Link
                to="/all-tools"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0583F2] hover:bg-[#0470d4] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                All Tools
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="px-4 sm:px-6 py-9 bg-white dark:bg-[#050A18] border-y border-slate-200 dark:border-white/[0.05]">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white text-center mb-5">How it works</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { n: "1", title: "Pick a tool", desc: "PDF, image, video, audio, AI or utility.", icon: <Layers size={20} className="text-[#0583F2]" /> },
                { n: "2", title: "Drop your file", desc: "Simple interface. Fast processing.", icon: <ShieldCheck size={20} className="text-emerald-500" /> },
                { n: "3", title: "Download", desc: "Clean result. No watermarks.", icon: <Download size={20} className="text-[#0583F2]" /> },
              ].map((s) => (
                <div key={s.n} className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1424] border border-slate-100 dark:border-white/[0.06] text-center">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-xl bg-white dark:bg-[#000326] border border-slate-200 dark:border-white/10 flex items-center justify-center">
                    {s.icon}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-400">Step {s.n}</p>
                  <h3 className="font-semibold text-slate-900 dark:text-white text-[14.5px] mt-0.5">{s.title}</h3>
                  <p className="mt-1 text-[13px] text-slate-600 dark:text-slate-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== PRO BANNER ===== */}
        <section className="px-4 sm:px-6 py-9">
          <div className="max-w-5xl mx-auto">
            <div className="relative overflow-hidden rounded-3xl bg-[#0583F2] text-white">
              <div className="absolute inset-0 opacity-30">
                <div className="absolute -right-10 -top-10 w-48 h-48 rounded-3xl bg-white/10 rotate-12" />
                <div className="absolute right-20 bottom-0 w-32 h-32 rounded-2xl bg-white/10 -rotate-6" />
              </div>
              <div className="relative grid grid-cols-1 md:grid-cols-2 gap-6 items-center p-6 sm:p-10">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100 mb-1">GOOGIZ Pro</p>
                  <h2 className="text-xl sm:text-2xl font-bold leading-snug">Work faster with higher limits</h2>
                  <ul className="mt-4 space-y-2 text-sm text-blue-50">
                    <li className="flex items-start gap-2">
                      <CheckCircle size={16} className="mt-0.5 shrink-0 text-white" />
                      Batch process many files in one go
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle size={16} className="mt-0.5 shrink-0 text-white" />
                      Higher AI Magic usage for writing & summaries
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle size={16} className="mt-0.5 shrink-0 text-white" />
                      Larger file support without free-tier caps
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle size={16} className="mt-0.5 shrink-0 text-white" />
                      Priority speed when the free queue is busy
                    </li>
                  </ul>
                  <Link
                    to="/pricing"
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0583F2] text-sm font-semibold hover:bg-blue-50 transition-colors"
                  >
                    See Pro plans <ArrowRight size={15} />
                  </Link>
                </div>
                <ProIllustration />
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 sm:px-6 py-8 bg-white dark:bg-[#050A18] border-t border-slate-200 dark:border-white/[0.05]" id="faq">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white text-center">FAQ</h2>
            <p className="text-center text-sm text-slate-500 mt-1 mb-5">Privacy, limits, and how it works.</p>
            <div className="space-y-2">
              {FAQ.map((item) => (
                <FAQItem key={item.q} q={item.q} a={item.a} />
              ))}
            </div>
          </div>
        </section>

        {/* Blog */}
        <section className="px-4 sm:px-6 py-8">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-end justify-between mb-4">
              <div>
                <p className="text-[11px] font-medium text-[#0583F2] mb-0.5">Blog</p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Latest from GOOGIZ</h2>
              </div>
              <Link to="/blog" className="text-sm text-[#0583F2] font-medium inline-flex items-center gap-0.5">
                View all <ChevronRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {INSIGHTS.map((a) => (
                <Link
                  key={a.title}
                  to={a.path}
                  className="group flex flex-col p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/[0.08] hover:shadow-md transition-all"
                >
                  <span className="self-start text-[10px] font-semibold text-[#0583F2] bg-[#0583F2]/10 rounded-md px-2 py-0.5">{a.tag}</span>
                  <h3 className="mt-2.5 font-semibold text-[14px] text-slate-900 dark:text-white group-hover:text-[#0583F2] transition-colors leading-snug">{a.title}</h3>
                  <p className="text-[12.5px] text-slate-500 mt-1.5 line-clamp-2 flex-1">{a.desc}</p>
                  <p className="mt-3 text-[11px] text-slate-400">{a.read} · {a.date}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <BlogMarquee />
      </main>
    </div>
  );
}