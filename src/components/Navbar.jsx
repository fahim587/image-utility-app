import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  Download,
  FileDigit,
  Maximize,
  RefreshCw,
  Menu,
  X,
  RotateCw,
  Eraser,
  FileImage,
  FileText,
  Video,
  Music,
  Settings,
  Scissors,
  Files,
  Lock,
  QrCode,
  Key,
  Braces,
  Palette,
  Volume2,
  FastForward,
  Type,
  Droplets,
  Layers,
  ShieldCheck,
  Image,
  FlipHorizontal,
  Sparkles,
  Hash,
  CaseUpper,
  Link as LinkIcon,
  ScanBarcode,
  Eye,
  EyeOff,
  Search,
  Mail,
  Zap,
  Languages,
  FileX,
  Unlock,
  PenTool,
  LayoutGrid,
  Tag,
  Globe,
  FileEdit,
  User,
  FileSpreadsheet,
  Presentation,
  Sun,
  Moon,
} from "lucide-react";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileOpenDropdown, setMobileOpenDropdown] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [dark, setDark] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const [prevPath, setPrevPath] = useState(location.pathname);

  const navRootRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem("googiz-theme");
    const prefer = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = saved === "dark" || (!saved && prefer);
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("googiz-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  useEffect(() => {
    if (location.pathname !== prevPath) {
      setPrevPath(location.pathname);
      setIsMenuOpen(false);
      setOpenDropdown(null);
      setMobileOpenDropdown(null);
      setIsSearchOpen(false);
      setSearchQuery("");
    }
  }, [location.pathname, prevPath]);

  const closeAllMenus = useCallback(() => {
    setIsMenuOpen(false);
    setOpenDropdown(null);
    setMobileOpenDropdown(null);
    setIsSearchOpen(false);
    setSearchQuery("");
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRootRef.current && !navRootRef.current.contains(e.target)) {
        setOpenDropdown(null);
        setIsSearchOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setIsSearchOpen(false);
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toolCategories = useMemo(
    () => [
      {
        name: "AI Magic",
        id: "ai",
        path: "/ai-tools",
        colorClass: "violet",
        accent: "bg-indigo-600",
        accentText: "text-indigo-600 dark:text-indigo-400",
        icon: (
          <Sparkles size={16} className="text-indigo-600 animate-pulse" />
        ),
        items: [
          {
            name: "AI Content Writer",
            path: "/ai-content-writer",
            icon: <PenTool size={14} />,
          },
          {
            name: "AI Video Script",
            path: "/ai-video-script",
            icon: <Video size={14} />,
          },
          {
            name: "AI Image Explainer",
            path: "/ai-image-explainer",
            icon: <Eye size={14} />,
          },
          {
            name: "AI PDF Summary",
            path: "/ai-pdf-summarizer",
            icon: <Sparkles size={14} />,
          },
        ],
      },
      {
        name: "Image",
        id: "image",
        path: "/image-tools",
        colorClass: "blue",
        accent: "bg-blue-600",
        accentText: "text-[#0583F2] dark:text-sky-400",
        icon: <FileImage size={16} className="text-blue-600" />,
        items: [
          {
            name: "Compress Image",
            path: "/compress",
            icon: <Download size={14} />,
          },
          {
            name: "Resize Image",
            path: "/resize",
            icon: <FileDigit size={14} />,
          },
          { name: "Crop Image", path: "/crop", icon: <Maximize size={14} /> },
          {
            name: "Convert Format",
            path: "/convert",
            icon: <RefreshCw size={14} />,
          },
          {
            name: "Rotate Image",
            path: "/rotate",
            icon: <RotateCw size={14} />,
          },
          {
            name: "Flip Image",
            path: "/flip",
            icon: <FlipHorizontal size={14} />,
          },
          {
            name: "Add Watermark",
            path: "/watermark",
            icon: <ShieldCheck size={14} />,
          },
          { name: "Add Text", path: "/add-text", icon: <Type size={14} /> },
          { name: "Blur Image", path: "/blur", icon: <Droplets size={14} /> },
          {
            name: "Image Filters",
            path: "/filters",
            icon: <Layers size={14} />,
          },
          {
            name: "Image to PDF",
            path: "/image-to-pdf",
            icon: <FileText size={14} />,
          },
          {
            name: "Remove Background",
            path: "/remove-bg",
            icon: <Eraser size={14} />,
          },
          {
            name: "HEIC to JPG",
            path: "/heic-to-jpg",
            icon: <Languages size={14} />,
          },
          {
            name: "SVG Optimizer",
            path: "/svg-optimizer",
            icon: <Layers size={14} />,
          },
          {
            name: "Image to Text",
            path: "/image-to-text",
            icon: <Type size={14} />,
          },
          {
            name: "Color Palette Generator",
            path: "/color-palette-generator",
            icon: <Palette size={14} />,
          },
        ],
      },
      {
        name: "PDF",
        id: "pdf",
        path: "/pdf-tools",
        colorClass: "rose",
        accent: "bg-rose-600",
        accentText: "text-rose-600 dark:text-rose-400",
        icon: <FileText size={16} className="text-rose-600" />,
        items: [
          { name: "Merge PDF", path: "/merge-pdf", icon: <Files size={14} /> },
          { name: "Split PDF", path: "/split-pdf", icon: <Scissors size={14} /> },
          {
            name: "Compress PDF",
            path: "/compress-pdf",
            icon: <Download size={14} />,
          },
          {
            name: "Rotate PDF",
            path: "/rotate-pdf",
            icon: <RotateCw size={14} />,
          },
          { name: "PDF to JPG", path: "/pdf-to-jpg", icon: <Image size={14} /> },
          {
            name: "JPG to PDF",
            path: "/jpg-to-pdf",
            icon: <FileImage size={14} />,
          },
          {
            name: "Watermark PDF",
            path: "/watermark-pdf",
            icon: <ShieldCheck size={14} />,
          },
          {
            name: "Protect PDF",
            path: "/protect-pdf",
            icon: <Lock size={14} />,
          },
          {
            name: "Add Page Numbers",
            path: "/add-page-numbers",
            icon: <Hash size={14} />,
          },
          {
            name: "Remove PDF Pages",
            path: "/remove-pdf-pages",
            icon: <FileX size={14} />,
          },
          {
            name: "Unlock PDF",
            path: "/unlock-pdf",
            icon: <Unlock size={14} />,
          },
          { name: "Sign PDF", path: "/sign-pdf", icon: <PenTool size={14} /> },
          {
            name: "Organized PDF",
            path: "/organized-pdf",
            icon: <LayoutGrid size={14} />,
          },
          {
            name: "Metadata Editor",
            path: "/metadata-editor",
            icon: <Tag size={14} />,
          },
          {
            name: "HTML to PDF",
            path: "/html-to-pdf",
            icon: <Globe size={14} />,
          },
          { name: "Edit PDF", path: "/edit-pdf", icon: <FileEdit size={14} /> },
          {
            name: "PDF to Word",
            path: "/pdf-to-word",
            icon: <FileText size={14} />,
          },
          {
            name: "Word to PDF",
            path: "/word-to-pdf",
            icon: <FileText size={14} />,
          },
          {
            name: "PDF to Excel",
            path: "/pdf-to-excel",
            icon: <FileSpreadsheet size={14} />,
          },
          {
            name: "Excel to PDF",
            path: "/excel-to-pdf",
            icon: <FileSpreadsheet size={14} />,
          },
          {
            name: "PDF to PPT",
            path: "/pdf-to-powerpoint",
            icon: <Presentation size={14} />,
          },
          {
            name: "PPT to PDF",
            path: "/powerpoint-to-pdf",
            icon: <Presentation size={14} />,
          },
        ],
      },
      {
        name: "Video",
        id: "video",
        path: "/video-tools",
        colorClass: "violet",
        accent: "bg-violet-600",
        accentText: "text-violet-600 dark:text-violet-400",
        icon: <Video size={16} className="text-violet-600" />,
        items: [
          {
            name: "Video Cutter",
            path: "/video-cutter",
            icon: <Scissors size={14} />,
          },
          {
            name: "Video Compressor",
            path: "/video-compress",
            icon: <Download size={14} />,
          },
          {
            name: "Video Convert",
            path: "/video-convert",
            icon: <RefreshCw size={14} />,
          },
          {
            name: "Video Rotate",
            path: "/video-rotate",
            icon: <RotateCw size={14} />,
          },
          {
            name: "Video Crop",
            path: "/video-crop",
            icon: <Maximize size={14} />,
          },
          {
            name: "Video to GIF",
            path: "/video-to-gif",
            icon: <Image size={14} />,
          },
          {

            name: "Video Studio",
            path: "/video-studio",
            icon: <Video size={14} />,
          }
        ],
      },
      {
        name: "Audio",
        id: "audio",
        path: "/audio-tools",
        colorClass: "amber",
        accent: "bg-amber-600",
        accentText: "text-amber-600 dark:text-amber-400",
        icon: <Music size={16} className="text-amber-600" />,
        items: [
          {
            name: "MP3 Cutter",
            path: "/mp3-cutter",
            icon: <Scissors size={14} />,
          },
          {
            name: "Audio Convert",
            path: "/audio-convert",
            icon: <RefreshCw size={14} />,
          },
          {
            name: "Volume Booster",
            path: "/volume-booster",
            icon: <Volume2 size={14} />,
          },
          {
            name: "Audio Speed",
            path: "/audio-speed",
            icon: <FastForward size={14} />,
          },
        ],
      },
      {
        name: "Utility",
        id: "utility",
        path: "/utility-tools",
        colorClass: "emerald",
        accent: "bg-emerald-600",
        accentText: "text-emerald-600 dark:text-emerald-400",
        icon: <Settings size={16} className="text-emerald-600" />,
        items: [
          {
            name: "QR Generator",
            path: "/qr-generator",
            icon: <QrCode size={14} />,
          },
          {
            name: "Barcode",
            path: "/barcode",
            icon: <ScanBarcode size={14} />,
          },
          {
            name: "Password Gen",
            path: "/password-gen",
            icon: <Key size={14} />,
          },
          {
            name: "Base64 Encode",
            path: "/base64-encode",
            icon: <EyeOff size={14} />,
          },
          {
            name: "Base64 Decode",
            path: "/base64-decode",
            icon: <Eye size={14} />,
          },
          {
            name: "URL Encode",
            path: "/url-encode",
            icon: <LinkIcon size={14} />,
          },
          {
            name: "URL Decode",
            path: "/url-decode",
            icon: <LinkIcon size={14} />,
          },
          {
            name: "Case Converter",
            path: "/case-converter",
            icon: <CaseUpper size={14} />,
          },
          {
            name: "JSON Formatter",
            path: "/json-formatter",
            icon: <Braces size={14} />,
          },
          {
            name: "Color Picker",
            path: "/color-picker",
            icon: <Palette size={14} />,
          },
          {
            name: "Temp Email",
            path: "/temp-email",
            icon: <Mail size={14} />,
          },
          { name: "Typing Test", path: "/typing-test", icon: <Zap size={14} /> },
          {
            name: "Lorem Ipsum",
            path: "/lorem-ipsum",
            icon: <FileText size={14} />,
          },
        ],
      },
    ],
    []
  );

  const filteredTools = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const allItems = toolCategories.flatMap((cat) =>
      cat.items.map((item) => ({ ...item, categoryName: cat.name }))
    );
    return allItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q)
    );
  }, [searchQuery, toolCategories]);

  const getThemeClasses = (color) => {
    const themes = {
      blue: "hover:bg-blue-50/80 dark:hover:bg-white/[0.05] hover:text-blue-600 dark:hover:text-sky-400",
      rose: "hover:bg-rose-50/80 dark:hover:bg-white/[0.05] hover:text-rose-600 dark:hover:text-rose-400",
      violet:
        "hover:bg-violet-50/80 dark:hover:bg-white/[0.05] hover:text-violet-600 dark:hover:text-violet-400",
      amber:
        "hover:bg-amber-50/80 dark:hover:bg-white/[0.05] hover:text-amber-600 dark:hover:text-amber-400",
      emerald:
        "hover:bg-emerald-50/80 dark:hover:bg-white/[0.05] hover:text-emerald-600 dark:hover:text-emerald-400",
    };
    return themes[color] || themes.blue;
  };

  const toggleMobileDropdown = (id) => {
    setMobileOpenDropdown((prev) => (prev === id ? null : id));
  };

  return (
    <header
      ref={navRootRef}
      className={`sticky top-0 left-0 right-0 z-[100] transition-all duration-300 ${
        scrolled
          ? "bg-white/95 dark:bg-[#000326]/95 backdrop-blur-xl border-b border-slate-200/90 dark:border-white/10 shadow-sm"
          : "bg-white dark:bg-[#000326] border-b border-slate-200/70 dark:border-white/[0.07]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <nav
          aria-label="Main navigation"
          className="relative flex items-center justify-between h-16 gap-3"
        >
          {/* Logo */}
          <Link
            to="/"
            onClick={closeAllMenus}
            className="flex items-center gap-2.5 group shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <img
                src="/logo.svg"
                alt="GOOGIZ Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-lg sm:text-xl font-black text-[#010326] dark:text-white tracking-tight">
              GOOGIZ<span className="text-[#0583F2]">.</span>
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden lg:flex items-center gap-1 mx-2 flex-1 justify-center">
            {toolCategories.map((category) => {
              const isOpen = openDropdown === category.id;
              return (
                <div
                  key={category.id}
                  className="relative"
                  onMouseEnter={() => {
                    setIsSearchOpen(false);
                    setOpenDropdown(category.id);
                  }}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      setIsSearchOpen(false);
                      setOpenDropdown((prev) =>
                        prev === category.id ? null : category.id
                      );
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-bold transition-all duration-200 ${
                      isOpen
                        ? "bg-slate-900 dark:bg-[#0583F2] text-white"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    {category.name}
                    {category.id === "ai" && (
                      <span className="ml-0.5 px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-[9px] font-black uppercase rounded-md animate-pulse">
                        New
                      </span>
                    )}
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16 }}
                        className="absolute top-full left-1/2 -translate-x-1/2 pt-2 z-[120]"
                      >
                        <div
                          className={`bg-white dark:bg-[#0B1424] rounded-3xl shadow-[0_24px_64px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] border border-slate-200/90 dark:border-white/15 p-4 grid gap-1.5 ${
                            category.items.length > 8
                              ? "grid-cols-2 sm:grid-cols-3 w-[600px]"
                              : "grid-cols-1 sm:grid-cols-2 w-[380px]"
                          }`}
                        >
                          {category.items.map((item, index) => (
                            <motion.div
                              key={item.path}
                              initial={{ opacity: 0, x: -6 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.012 }}
                            >
                              <Link
                                to={item.path}
                                onClick={closeAllMenus}
                                className={`flex items-center gap-2.5 p-2.5 rounded-2xl transition-all group/item ${getThemeClasses(
                                  category.colorClass
                                )}`}
                              >
                                <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-white/[0.05] flex items-center justify-center text-slate-500 dark:text-slate-300 group-hover/item:bg-white dark:group-hover/item:bg-[#000326] group-hover/item:shadow-xs transition-all shrink-0">
                                  {item.icon}
                                </div>
                                <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200 leading-tight truncate">
                                  {item.name}
                                </span>
                              </Link>
                            </motion.div>
                          ))}

                          <Link
                            to={category.path}
                            onClick={closeAllMenus}
                            className="col-span-full mt-1 pt-2.5 border-t border-slate-100 dark:border-white/[0.08] flex items-center justify-center gap-1 text-xs font-bold text-[#0583F2] hover:underline"
                          >
                            View all {category.name} tools →
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Right Side Icons & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                aria-label="Search tools"
                aria-expanded={isSearchOpen}
                onClick={() => {
                  setOpenDropdown(null);
                  setIsSearchOpen((prev) => !prev);
                }}
                className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-slate-300 transition-colors"
              >
                <Search size={19} />
              </button>

              <AnimatePresence>
                {isSearchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.15 }}
                    className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-[calc(100%+10px)] w-auto sm:w-96 bg-white dark:bg-[#0B1424] rounded-3xl shadow-2xl border border-slate-200/90 dark:border-white/15 p-4 z-[120]"
                  >
                    <div className="relative flex items-center">
                      <Search
                        className="absolute left-3.5 text-slate-400 pointer-events-none"
                        size={16}
                      />
                      <input
                        autoFocus
                        type="text"
                        placeholder="Search tools..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10 rounded-2xl py-2.5 pl-10 pr-9 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0583F2]/25"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          aria-label="Clear search"
                          className="absolute right-2.5 w-6 h-6 rounded-full bg-slate-200/80 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    {searchQuery.trim() && (
                      <div className="mt-3 max-h-72 overflow-y-auto space-y-1 pr-0.5">
                        {filteredTools.length > 0 ? (
                          filteredTools.map((item) => (
                            <Link
                              key={item.path}
                              to={item.path}
                              onClick={closeAllMenus}
                              className="flex items-center justify-between gap-3 p-2.5 hover:bg-blue-50/70 dark:hover:bg-white/[0.05] rounded-xl transition-colors group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 bg-slate-50 dark:bg-white/[0.05] rounded-lg flex items-center justify-center text-[#0583F2] border border-slate-100 dark:border-white/10 shrink-0">
                                  {item.icon}
                                </div>
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-[#0583F2] truncate">
                                  {item.name}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-400 shrink-0">
                                {item.categoryName}
                              </span>
                            </Link>
                          ))
                        ) : (
                          <div className="py-7 text-center text-slate-400 text-sm">
                            No tools found
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="hidden sm:flex w-9 h-9 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-slate-300 transition-colors"
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                navigate("/pricing");
              }}
              className="hidden sm:block px-3.5 py-2 font-bold text-slate-600 dark:text-slate-300 hover:text-[#0583F2] text-[13px] transition-colors"
            >
              Pricing
            </button>

            <div className="hidden lg:flex items-center gap-3">
              <Link
                to="/signup"
                onClick={closeAllMenus}
                className="bg-[#0583F2] text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-[#010326] transition-all active:scale-95"
              >
                Get Started
              </Link>
            </div>

            <button
              type="button"
              aria-label="Toggle mobile menu"
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-slate-900 dark:bg-[#0583F2] text-white"
              onClick={() => {
                setIsSearchOpen(false);
                setIsMenuOpen((prev) => !prev);
              }}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Sidebar Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-white dark:bg-[#000326] z-[130] lg:hidden p-5 overflow-y-auto flex flex-col"
          >
            <div className="flex items-center justify-between mb-6">
              <Link
                to="/"
                onClick={closeAllMenus}
                className="flex items-center gap-2"
              >
                <img
                  src="/logo.svg"
                  alt="GOOGIZ Logo"
                  className="w-8 h-8 object-contain"
                />
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  GOOGIZ<span className="text-[#0583F2]">.</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={closeAllMenus}
                aria-label="Close mobile menu"
                className="w-10 h-10 bg-slate-100 dark:bg-white/10 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-5 relative z-20">
              <div className="relative flex items-center">
                <Search
                  className="absolute left-3.5 text-slate-400 pointer-events-none"
                  size={17}
                />
                <input
                  type="text"
                  placeholder="Search tools..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-white/[0.06] border-none rounded-2xl py-3.5 pl-10 pr-10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0583F2]/30"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear mobile search"
                    className="absolute right-3 w-6 h-6 rounded-full bg-slate-200 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {searchQuery.trim() && (
                <div className="mt-2 bg-white dark:bg-[#0B1424] border border-slate-200 dark:border-white/10 rounded-2xl shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                  {filteredTools.length > 0 ? (
                    filteredTools.slice(0, 10).map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={closeAllMenus}
                        className="flex items-center justify-between gap-3 p-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.05] border-b border-slate-100 dark:border-white/[0.05] last:border-none"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="text-[#0583F2] shrink-0">
                            {item.icon}
                          </div>
                          <span className="font-bold text-slate-800 dark:text-slate-100 text-sm truncate">
                            {item.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {item.categoryName}
                        </span>
                      </Link>
                    ))
                  ) : (
                    <div className="py-5 text-center text-slate-400 text-sm">
                      No tools found
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1.5">
              {toolCategories.map((category) => {
                const isExpanded = mobileOpenDropdown === category.id;
                return (
                  <div
                    key={category.id}
                    className="border-b border-slate-100 dark:border-white/[0.06] last:border-none overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleMobileDropdown(category.id)}
                      className="w-full flex items-center justify-between py-3.5 px-2 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2 rounded-lg bg-slate-50 dark:bg-white/[0.05] ${
                            category.colorClass === "rose"
                              ? "text-rose-600"
                              : category.colorClass === "blue"
                              ? "text-blue-600"
                              : category.colorClass === "violet"
                              ? "text-violet-600"
                              : category.colorClass === "amber"
                              ? "text-amber-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {category.icon}
                        </div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {category.name}
                        </span>
                      </div>
                      <ChevronDown
                        size={18}
                        className={`text-slate-400 transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="grid grid-cols-1 gap-1 pb-3 px-2"
                        >
                          {category.items.map((item) => (
                            <Link
                              key={item.path}
                              to={item.path}
                              onClick={closeAllMenus}
                              className="flex items-center gap-3 p-2.5 bg-slate-50/70 dark:bg-white/[0.04] rounded-xl active:bg-slate-100 transition-colors"
                            >
                              <div className="text-slate-400">{item.icon}</div>
                              <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">
                                {item.name}
                              </span>
                            </Link>
                          ))}
                          <Link
                            to={category.path}
                            onClick={closeAllMenus}
                            className="flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-[#0583F2]"
                          >
                            View all {category.name} →
                          </Link>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 mt-6 pt-5 border-t border-slate-100 dark:border-white/[0.08]">
              <Link
                to="/signup"
                onClick={closeAllMenus}
                className="w-full bg-[#0583F2] text-white py-3.5 rounded-2xl text-center font-bold shadow-md shadow-blue-500/15"
              >
                Get Started
              </Link>
              <div className="grid grid-cols-3 gap-2.5">
                <Link
                  to="/login"
                  onClick={closeAllMenus}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-slate-50 dark:bg-white/[0.05] rounded-xl font-bold text-slate-700 dark:text-slate-200 text-xs border border-slate-100 dark:border-white/10"
                >
                  <User size={15} /> Login
                </Link>
                <Link
                  to="/pricing"
                  onClick={closeAllMenus}
                  className="flex items-center justify-center py-2.5 px-3 bg-slate-50 dark:bg-white/[0.05] rounded-xl font-bold text-slate-700 dark:text-slate-200 text-xs border border-slate-100 dark:border-white/10"
                >
                  Pricing
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-slate-50 dark:bg-white/[0.05] rounded-xl font-bold text-slate-700 dark:text-slate-200 text-xs border border-slate-100 dark:border-white/10"
                >
                  {dark ? <Sun size={14} /> : <Moon size={14} />}
                  {dark ? "Light" : "Dark"}
                </button>
              </div>
              <div className="flex justify-center gap-6 mt-1">
                <Link
                  to="/contact"
                  onClick={closeAllMenus}
                  className="text-xs font-bold text-slate-400 uppercase tracking-widest"
                >
                  Contact
                </Link>
                <Link
                  to="/privacy"
                  onClick={closeAllMenus}
                  className="text-xs font-bold text-slate-400 uppercase tracking-widest"
                >
                  Privacy
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;