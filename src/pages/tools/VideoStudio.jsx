import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, Scissors, Trash2, Upload, Type, Sparkles, Music, Film, Settings2, ZoomIn, ZoomOut, Download, VolumeX, Volume2, Crop, Copy, Undo2, Redo2, Clapperboard, SkipBack, SkipForward, Maximize2, Minimize2, Layers, Plus, Magnet, Wand2, Pencil, ChevronLeft, ChevronRight, PanelLeftOpen, RotateCcw } from "lucide-react";
import { BRAND, PW, PH, RATIO_MAP, qScale, BLENDS } from "./video-studio/constants.js";
import useSeo from "./video-studio/useSeo.js";
import { uid, safeNum, fmt, fmtTc, readJson } from "./video-studio/utils.js";
import { validateFile, loadAsset, addWebmDuration } from "./video-studio/media.js";
import { makeSeekableMp4 } from "./video-studio/mp4.js";
import { newTransform, newColor, newCrop, syncKeys, isTrackOff, evaluateAnim, clipFromAsset, textClip, getClipOverlayStyle } from "./video-studio/clips.js";
import { paintClip, loadFont, setFontLoadedHandler } from "./video-studio/render.js";
import { createMediaEngine } from "./video-studio/engine.js";
import { INDEX_KEY, draftKeyOf, markKeyOf, readIndex, assetIdOf, projectRows, putMedia, dropMedia, getKeepFull, setKeepFull } from "./video-studio/projects.js";
import { findSpeech, SUBTITLE_API, clipSpeech, toWav } from "./video-studio/audioTools.js";
import { Toast, CrashGuard, Grip, ProjectPanel, KeyframeEditor, Waveform } from "./video-studio/components.jsx";
import { SidePanel } from "./video-studio/SidePanel.jsx";
import { PropsPanel } from "./video-studio/PropsPanel.jsx";

const EDITOR_SEO = {
  title: "Video Studio: Free Online Video Editor | GOOGIZ",
  description: "Edit videos in your browser: cut, join, add text, music, transitions and subtitles. Your files stay on your device.",
  path: "/online-video-editor",
  jsonLd: [],
};

export default function VideoStudio() {
    useSeo(EDITOR_SEO);
  const [index, setIndex] = useState(readIndex);
  const update = (next) => {
    localStorage.setItem(INDEX_KEY, JSON.stringify(next));
    setIndex(next);
  };
  return (
    <CrashGuard>
      <Studio key={index.current} pid={index.current} index={index} setIndex={update} />
    </CrashGuard>
  );
}

let hintShown = false;

function Studio({ pid, index, setIndex }) {
  const draftKey = draftKeyOf(pid);
  const savedDraft = useMemo(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const [name, setName] = useState(savedDraft?.name || "Googiz_Edit");
  const [assets, setAssets] = useState([]);
  const [tracks, setTracks] = useState(
    savedDraft?.tracks || [
      { id: "o1", type: "overlay", name: "Text Layer 1", height: 42, muted: false },
      { id: "v1", type: "video", name: "Video Layer 1", height: 56, muted: false },
      { id: "v2", type: "video", name: "Video Layer 2", height: 56, muted: false },
      { id: "a1", type: "audio", name: "Audio Layer 1", height: 42, muted: false },
    ]
  );
  const [clips, setClips] = useState(
    Array.isArray(savedDraft?.clips)
      ? savedDraft.clips
      : []
  );
  const [sel, setSel] = useState([]);
  const [activeTrackId, setActiveTrackId] = useState(
    savedDraft?.activeTrackId || "v1"
  );
  const [dur, setDur] = useState(15);

  const [ratio, setRatio] = useState(savedDraft?.ratio || "16:9");
  const [snapEnabled, setSnapEnabled] = useState(
    savedDraft?.snapEnabled ?? true
  );
  const [snapLineSec, setSnapLineSec] = useState(null);
  const [showOverlayBox, setShowOverlayBox] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [isFullscreen, setIsFullscreen] = useState(getKeepFull());
  const [sizes, setSizes] = useState(() => ({ left: 225, right: 250, bottom: 224, preview: 100, ...readJson("googiz_layout", {}) }));
  const [bigPreview, setBigPreview] = useState(false);
  useEffect(() => {
    try { localStorage.setItem("googiz_layout", JSON.stringify(sizes)); } catch {}
  }, [sizes]);
  const resize = (key) => (value) => setSizes((p) => ({ ...p, [key]: value }));
  const sizeRef = useRef(sizes.preview);
  sizeRef.current = sizes.preview;
  const [duck, setDuck] = useState(() => readJson("googiz_duck", true));
  const duckRef = useRef(duck);
  duckRef.current = duck;
  useEffect(() => {
    try { localStorage.setItem("googiz_duck", JSON.stringify(duck)); } catch {}
  }, [duck]);
  const [showKeysHelp, setShowKeysHelp] = useState(false);
  const [showProjects, setShowProjects] = useState(false);

  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(0);
  const playRef = useRef(false);
  const durRef = useRef(15);
  const clipsRef = useRef([]);
  const assetsRef = useRef([]);
  const tracksRef = useRef([]);
  const activeTrackRef = useRef("v1");
  const lastTimeSyncRef = useRef(0);

  const [zoom, setZoom] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 36 : 48
  );
  const saved = readJson("googiz_export", {});
  const [quality, setQuality] = useState(["draft", "720p", "1080p", "2k", "4k"].includes(saved.quality) ? saved.quality : "720p");
  const [tab, setTab] = useState("media");
  const [tool, setTool] = useState(null);
  const [mobilePanel, setMobilePanel] = useState(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [exporting, setExporting] = useState(false);
  const [expPct, setExpPct] = useState(0);
  const [expMsg, setExpMsg] = useState("");
  const [masterMute, setMasterMute] = useState(false);
  const [markers, setMarkers] = useState(() => {
    try { return JSON.parse(localStorage.getItem(markKeyOf(pid))) || []; } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(markKeyOf(pid), JSON.stringify(markers)); } catch {}
  }, [markers]);
  const [boxTick, setBoxTick] = useState(0);
  const [fps, setFps] = useState([24, 25, 30, 50, 60].includes(saved.fps) ? saved.fps : 30);
  const [mbps, setMbps] = useState([3, 6, 12, 25, 45].includes(saved.mbps) ? saved.mbps : 12);
  useEffect(() => {
    try { localStorage.setItem("googiz_export", JSON.stringify({ quality, fps, mbps })); } catch {}
  }, [quality, fps, mbps]);

  const historyRef = useRef(null);
  if (!historyRef.current)
    historyRef.current = [savedDraft?.clips || []];
  const exportingRef = useRef(false);
  const histIdx = useRef(0);
  const tracksHist = useRef(null);
  if (!tracksHist.current) tracksHist.current = [tracks];
  const restoringRef = useRef(false);
  const engineRef = useRef(null);
  if (!engineRef.current) engineRef.current = createMediaEngine();

  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const textInputRef = useRef(null);
  const raf = useRef(0);
  const lastTs = useRef(0);
  const fileRef = useRef(null);
  const audioRef = useRef(null);
  const tlRef = useRef(null);
  const trackRowRefs = useRef([]);
  const qualityRef = useRef(quality);
  const masterMuteRef = useRef(false);
  const ratioRef = useRef(ratio);
  const snapRef = useRef(snapEnabled);

  const toast_ = useCallback((m) => setToastMsg(m), []);
  const unsavedRef = useRef(false);
  const wantFsRef = useRef(getKeepFull());
  const pickingRef = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const rows = await projectRows(pid);
      for (const row of rows) {
        const file = row.file;
        const id = assetIdOf(row);
        try {
          const asset = { ...(await loadAsset(file)), id };
          if (!alive) return;
          setAssets((p) => (p.some((a) => a.id === id) ? p : [...p, asset]));
        } catch {
          toast_("A saved file could not be restored");
        }
      }
    })().catch(() => toast_("Saved media is not available in this browser"));
    return () => { alive = false; };
  }, [toast_]);

  useEffect(() => {
    const warn = (e) => {
      if (!unsavedRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);
  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);
  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);
  useEffect(() => {
    activeTrackRef.current = activeTrackId;
  }, [activeTrackId]);
  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);
  useEffect(() => {
    playRef.current = playing;
  }, [playing]);
  useEffect(() => {
    durRef.current = dur;
  }, [dur]);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  useEffect(() => {
    masterMuteRef.current = masterMute;
  }, [masterMute]);
  useEffect(() => {
    ratioRef.current = ratio;
  }, [ratio]);
  useEffect(() => {
    snapRef.current = snapEnabled;
  }, [snapEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          name,
          ratio,
          snapEnabled,
          activeTrackId,
          tracks,
          clips,
        })
      );
    } catch {}
  }, [name, ratio, snapEnabled, activeTrackId, tracks, clips]);

  useEffect(() => {
    const onFsChange = () => {
      if (document.fullscreenElement) return setIsFullscreen(true);
      setIsFullscreen(wantFsRef.current);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const next = !wantFsRef.current;
    wantFsRef.current = next;
    setKeepFull(next);
    setIsFullscreen(next);
    if (next) document.documentElement.requestFullscreen?.()
      .then(() => navigator.keyboard?.lock?.(["Escape"]))
      .catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!isFullscreen || !root?.showPopover) return;
    root.setAttribute("popover", "manual");
    try { root.showPopover(); } catch {}
    return () => {
      try { root.hidePopover(); } catch {}
      root.removeAttribute("popover");
    };
  }, [isFullscreen]);

  const afterFilePick = () => {
    if (!wantFsRef.current || document.fullscreenElement) return;
    document.documentElement.requestFullscreen?.()
      .then(() => navigator.keyboard?.lock?.(["Escape"]))
      .catch(() => {
        if (!hintShown) {
          hintShown = true;
          toast_("Your browser leaves full screen while you choose a file. Press F11 to keep it on all the time, or tap once to return.");
        }
      });
  };

  const restoreFullscreen = (e) => {
    if (e.target.closest?.("[data-exit-fs]")) return;
    pickingRef.current = false;
    if (wantFsRef.current && !document.fullscreenElement)
      document.documentElement.requestFullscreen?.()
        .then(() => navigator.keyboard?.lock?.(["Escape"]))
        .catch(() => {});
  };

  useEffect(() => {
    const max = clips.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
    setDur(max > 0 ? Math.max(max + 2, 5) : 15);
  }, [clips]);

  useEffect(() => {
    const eng = engineRef.current;
    return () => {
      cancelAnimationFrame(raf.current);
      eng.dispose();
      assetsRef.current.forEach((a) => {
        if (a.url?.startsWith("blob:")) URL.revokeObjectURL(a.url);
      });
    };
  }, []);

  const pushHistory = useCallback((nextClips) => {
    const idx = histIdx.current;
    const json = JSON.stringify([nextClips, tracksRef.current]);
    if (json === JSON.stringify([historyRef.current[idx], tracksHist.current[idx]])) return;
    const [snapClips, snapTracks] = JSON.parse(json);
    historyRef.current = historyRef.current.slice(0, idx + 1);
    tracksHist.current = tracksHist.current.slice(0, idx + 1);
    historyRef.current.push(snapClips);
    tracksHist.current.push(snapTracks);
    if (historyRef.current.length > 40) {
      historyRef.current.shift();
      tracksHist.current.shift();
    }
    histIdx.current = historyRef.current.length - 1;
  }, []);

  // track changes (add, rename, mute, solo, hide, lock, delete) are undoable too
  useEffect(() => {
    tracksRef.current = tracks;
    if (restoringRef.current) {
      restoringRef.current = false;
      return;
    }
    pushHistory(clipsRef.current);
  }, [tracks, pushHistory]);

  const restoreTracks = (index) => {
    const saved = tracksHist.current[index];
    if (!saved || JSON.stringify(saved) === JSON.stringify(tracksRef.current)) return;
    restoringRef.current = true;
    tracksRef.current = JSON.parse(JSON.stringify(saved));
    setTracks(tracksRef.current);
    setActiveTrackId((prev) => (saved.some((x) => x.id === prev) ? prev : saved[0].id));
  };

  const commitSnapshot = useCallback(() => {
    pushHistory(clipsRef.current);
  }, [pushHistory]);

  const trackIsLocked = (trackId) => tracksRef.current.some((x) => x.id === trackId && x.locked);

  const commitClips = useCallback(
    (updater) => {
      setClips((prev) => {
        let next = typeof updater === "function" ? updater(prev) : updater;
        const locked = new Set(tracksRef.current.filter((x) => x.locked).map((x) => x.id));
        if (locked.size) {
          // clips on a locked track cannot be changed, removed or added to
          const byId = new Map(next.map((c) => [c.id, c]));
          const known = new Set(prev.map((c) => c.id));
          const guarded = [];
          for (const c of prev) {
            if (locked.has(c.trackId)) guarded.push(c);
            else if (byId.has(c.id)) guarded.push(byId.get(c.id));
          }
          for (const c of next) if (!known.has(c.id) && !locked.has(c.trackId)) guarded.push(c);
          if (JSON.stringify(guarded) !== JSON.stringify(next)) setTimeout(() => toast_("A locked track was left unchanged"), 0);
          next = guarded;
        }
        clipsRef.current = next;
        pushHistory(next);
        return next;
      });
    },
    [pushHistory, toast_]
  );

  const undo = useCallback(() => {
    if (histIdx.current <= 0) return toast_("Nothing to undo");
    histIdx.current -= 1;
    const restored = JSON.parse(
      JSON.stringify(historyRef.current[histIdx.current])
    );
    restoreTracks(histIdx.current);
    clipsRef.current = restored;
    setClips(restored);
    toast_("Undo");
  }, [toast_]);

  const redo = useCallback(() => {
    if (histIdx.current >= historyRef.current.length - 1)
      return toast_("Nothing to redo");
    histIdx.current += 1;
    const restored = JSON.parse(
      JSON.stringify(historyRef.current[histIdx.current])
    );
    restoreTracks(histIdx.current);
    clipsRef.current = restored;
    setClips(restored);
    toast_("Redo");
  }, [toast_]);

  const resetProject = useCallback(() => {
    engineRef.current.pauseAll();
    setPlaying(false);
    setT(0);
    tRef.current = 0;
    setClips([]);
    clipsRef.current = [];
    setSel([]);
    historyRef.current = [[]];
    tracksHist.current = [tracksRef.current];
    setMarkers([]);
    dropMedia(pid).catch(() => {});
    setAssets([]);
    assetsRef.current = [];
    histIdx.current = 0;
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    toast_("Started fresh project");
  }, [toast_]);

  const deleteAsset = useCallback(
    (assetId) => {
      const target = assetsRef.current.find((a) => a.id === assetId);
      if (!target) return;
      dropMedia(pid, assetId).catch(() => {});
      historyRef.current = historyRef.current.map((h) => h.filter((c) => c.assetId !== assetId));
      clipsRef.current
        .filter((c) => c.assetId === assetId)
        .forEach((c) => engineRef.current.removeClipMedia(c.id));

      setClips((prev) => {
        const next = prev.filter((c) => c.assetId !== assetId);
        clipsRef.current = next;
        pushHistory(next);
        return next;
      });

      setAssets((prev) => {
        const next = prev.filter((a) => a.id !== assetId);
        assetsRef.current = next;
        return next;
      });

      if (target.url?.startsWith("blob:")) {
        setTimeout(() => {
          try {
            URL.revokeObjectURL(target.url);
          } catch {}
        }, 400);
      }
      toast_("Deleted media");
    },
    [pushHistory, toast_]
  );

  const selected = useMemo(
    () => clips.find((c) => c.id === sel[0]) || null,
    [clips, sel]
  );

  const selectClipAndOpenEditor = useCallback((clip) => {
    setSel([clip.id]);
    if (clip.trackId) setActiveTrackId(clip.trackId);
    if (clip.type === "text") {
      setTab("text");
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      } else {
        setMobilePanel("props");
      }
      setTimeout(() => textInputRef.current?.focus(), 60);
    }
  }, []);

  const createLayerTrack = useCallback(
    (type = "video", silent = false) => {
      const currentTracks = tracksRef.current;
      const count = currentTracks.filter((tr) => tr.type === type).length + 1;
      const labelPrefix =
        type === "overlay"
          ? "Text Layer"
          : type === "audio"
            ? "Audio Layer"
            : "Video Layer";
      const idPrefix = type === "overlay" ? "o" : type === "audio" ? "a" : "v";
      const newTrack = {
        id: `${idPrefix}${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`,
        type,
        name: `${labelPrefix} ${count}`,
        height: type === "video" ? 56 : 42,
        muted: false,
      };

      let nextTracks;
      if (type === "overlay") {
        const firstOverlayIdx = currentTracks.findIndex(
          (tr) => tr.type === "overlay"
        );
        const insertAt = firstOverlayIdx >= 0 ? firstOverlayIdx + 1 : 0;
        nextTracks = [
          ...currentTracks.slice(0, insertAt),
          newTrack,
          ...currentTracks.slice(insertAt),
        ];
      } else if (type === "audio") {
        nextTracks = [...currentTracks, newTrack];
      } else {
        const lastVideoIdx = [...currentTracks]
          .map((tr, i) => (tr.type === "video" ? i : -1))
          .filter((i) => i >= 0)
          .pop();
        const insertAt =
          lastVideoIdx !== undefined ? lastVideoIdx + 1 : currentTracks.length;
        nextTracks = [
          ...currentTracks.slice(0, insertAt),
          newTrack,
          ...currentTracks.slice(insertAt),
        ];
      }

      tracksRef.current = nextTracks;
      setTracks(nextTracks);
      setActiveTrackId(newTrack.id);
      activeTrackRef.current = newTrack.id;
      if (!silent) {
        toast_(
          `Added ${
            type === "overlay" ? "Text" : type === "audio" ? "Audio" : "Video"
          } layer`
        );
      }
      return newTrack.id;
    },
    [toast_]
  );

  const toggleTrackMute = useCallback((trackId) => {
    setTracks((prev) =>
      prev.map((tr) => (tr.id === trackId ? { ...tr, muted: !tr.muted } : tr))
    );
  }, []);

  const reveal = useCallback((id) => {
    const c = clipsRef.current.find((x) => x.id === id);
    if (!c || c.type === "audio" || (tRef.current >= c.start && tRef.current < c.start + c.duration)) return;
    const next = c.start + Math.min(Math.max(c.fadeIn || 0, 0.05), c.duration / 2);
    tRef.current = next;
    setT(next);
  }, []);

  const patchClip = useCallback(
    (id, patch) =>
      commitClips((prev) =>
        prev.map((c) => (c.id === id ? syncKeys({ ...c, ...patch }, patch, tRef.current) : c))
      ),
    [commitClips]
  );

  const patchNested = useCallback(
    (id, key, patch) =>
      commitClips((prev) =>
        prev.map((c) =>
          c.id === id ? syncKeys({ ...c, [key]: { ...c[key], ...patch } }, key === "transform" ? patch : {}, tRef.current) : c
        )
      ),
    [commitClips]
  );

  const liveNested = useCallback((id, key, patch) => {
    if (trackIsLocked(clipsRef.current.find((c) => c.id === id)?.trackId)) return;
    reveal(id);
    setClips((prev) => {
      const next = prev.map((c) =>
        c.id === id ? syncKeys({ ...c, [key]: { ...c[key], ...patch } }, key === "transform" ? patch : {}, tRef.current) : c
      );
      clipsRef.current = next;
      return next;
    });
  }, []);

  const livePatch = useCallback((id, patch) => {
    if (trackIsLocked(clipsRef.current.find((c) => c.id === id)?.trackId)) return;
    reveal(id);
    setClips((prev) => {
      const target = prev.find((c) => c.id === id);
      const delta = patch.speed && target && target.type !== "image" && target.type !== "text"
        ? Math.max(0.2, (target.duration * (target.speed || 1)) / patch.speed) - target.duration : 0;
      const next = prev.map((c) => {
        if (c.id !== id)
          return delta && c.trackId === target.trackId && c.start >= target.start + target.duration - 0.05
            ? { ...c, start: Math.max(0, c.start + delta) } : c;
        const out = { ...c, ...patch };
        if (patch.volume > 0) out.muted = false;
        if (patch.speed && c.type !== "image" && c.type !== "text")
          out.duration = Math.max(0.2, (c.duration * (c.speed || 1)) / patch.speed);
        return syncKeys(out, patch, tRef.current);
      });
      clipsRef.current = next;
      return next;
    });
  }, []);

  const applySmartEnhance = useCallback(() => {
    if (!selected) return toast_("Select a clip first");
    const nextColor = {
      brightness: selected.color?.brightness ? 0 : 12,
      contrast: selected.color?.contrast ? 0 : 18,
      saturation: selected.color?.saturation ? 0 : 16,
    };
    patchNested(selected.id, "color", nextColor);
    toast_(
      nextColor.brightness ? "Applied Auto Color Enhance" : "Reset Auto Color"
    );
  }, [selected, patchNested, toast_]);

  const deleteSelected = useCallback(() => {
    if (!sel.length) return toast_("No clip selected");
    sel.forEach((id) => engineRef.current.removeClipMedia(id));
    commitClips((prev) => prev.filter((c) => !sel.includes(c.id)));
    setSel([]);
    setTool(null);
    toast_("Deleted");
  }, [sel, commitClips, toast_]);

  const rippleDelete = () => {
    if (!sel.length) return toast_("No clip selected");
    const gone = clips.filter((c) => sel.includes(c.id));
    sel.forEach((id) => engineRef.current.removeClipMedia(id));
    commitClips((prev) =>
      prev.filter((c) => !sel.includes(c.id)).map((c) => {
        const shift = gone
          .filter((g) => g.trackId === c.trackId && g.start < c.start)
          .reduce((sum, g) => sum + g.duration, 0);
        return shift ? { ...c, start: Math.max(0, c.start - shift) } : c;
      })
    );
    setSel([]);
  };

  const editTrack = async (action) => {
    const track = tracks.find((x) => x.id === activeTrackId);
    if (!track) return toast_("Tap a track first");
    if (action === "hide")
      return setTracks((p) => p.map((x) => (x.id === track.id ? { ...x, hidden: !x.hidden } : x)));
    if (action === "solo")
      return setTracks((p) => p.map((x) => (x.id === track.id ? { ...x, solo: !x.solo } : x)));
    if (action === "rename") {
      const next = await ask("Track name", track.name);
      if (next?.trim())
        setTracks((p) => p.map((x) => (x.id === track.id ? { ...x, name: next.trim() } : x)));
      return;
    }
    if (tracks.filter((x) => x.type === track.type).length < 2)
      return toast_("Keep at least one track of each type");
    if (!(await ask(`Delete ${track.name} and its clips?`))) return;
    clips.filter((c) => c.trackId === track.id).forEach((c) => engineRef.current.removeClipMedia(c.id));
    const rest = tracks.filter((x) => x.id !== track.id);
    tracksRef.current = rest;
    setTracks(rest);
    commitClips((p) => p.filter((c) => c.trackId !== track.id));
    setActiveTrackId(rest[0].id);
    setSel([]);
  };

  const exportSrt = () => {
    const stamp = (sec) => new Date(Math.round(sec * 1000)).toISOString().slice(11, 23).replace(".", ",");
    const body = clips
      .filter((c) => c.type === "text")
      .sort((a, b) => a.start - b.start)
      .map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.start + c.duration)}\n${c.text.content}\n`)
      .join("\n");
    if (!body) return toast_("Add text clips first");
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name || "subtitles"}.srt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const importSrt = async (file) => {
    if (!file) return;
    const track = tracks.find((x) => x.type === "overlay");
    const sec = (v) => {
      const [h, m, rest] = v.trim().replace(",", ".").split(":");
      return h * 3600 + m * 60 + parseFloat(rest);
    };
    const made = (await file.text()).replace(/\r/g, "").split(/\n{2,}/).flatMap((block) => {
      const lines = block.split("\n");
      const i = lines.findIndex((l) => l.includes("-->"));
      if (i < 0) return [];
      const [from, to] = lines[i].split("-->").map(sec);
      if (!(to > from)) return [];
      const clip = textClip(track.id, from, lines.slice(i + 1).join("\n"));
      return [{ ...clip, duration: to - from, transform: { ...clip.transform, y: 260 } }];
    });
    if (!made.length) return toast_("No subtitles found in this file");
    commitClips((p) => [...p, ...made]);
    toast_(`Imported ${made.length} subtitles`);
  };

  const [countdown, setCountdown] = useState(0);
  const [recTime, setRecTime] = useState(0);
  const [showKeys, setShowKeys] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef(null);

  const saveFile = async (file) => {
    const asset = await loadAsset(file);
    setAssets((p) => [...p, asset]);
    putMedia(pid, asset.id, file).catch(() => toast_("Could not save this file locally"));
    return asset;
  };

  const toggleVoice = async () => {
    if (recorderRef.current) {
      if (recorderRef.current.state === "recording") recorderRef.current.stop();
      return;
    }
    const track = tracks.find((x) => x.type === "audio");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      const startAt = tRef.current;
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop());
        recorderRef.current = null;
        setRecording(false);
        try {
          const asset = await saveFile(await toWav(new Blob(chunks, { type: rec.mimeType })));
          commitClips((p) => [...p, clipFromAsset(asset, track.id, startAt)]);
          toast_("Voiceover added");
        } catch {
          toast_("The recording could not be processed");
        }
      };
      recorderRef.current = rec;
      for (let n = 3; n > 0; n--) {
        setCountdown(n);
        await new Promise((r) => setTimeout(r, 800));
      }
      setCountdown(0);
      if (!recorderRef.current) return;
      const wasMuted = masterMuteRef.current;
      setMasterMute(true);
      setRecTime(0);
      const timer = setInterval(() => setRecTime((n) => n + 1), 1000);
      rec.addEventListener("stop", () => {
        clearInterval(timer);
        setMasterMute(wasMuted);
        setPlaying(false);
      });
      rec.start();
      setRecording(true);
      setPlaying(true);
    } catch {
      toast_("Microphone unavailable or permission denied");
    }
  };

  const freezeFrame = async () => {
    const time = tRef.current;
    const clip = clips.find((c) => c.type === "video" && time > c.start && time < c.start + c.duration);
    const asset = clip && assets.find((a) => a.id === clip.assetId);
    const video = asset && engineRef.current.getClipVideo(clip, asset);
    if (!video) return toast_("Move the playhead over a video clip");
    setPlaying(false);
    video.pause();
    const target = (clip.trimIn || 0) + (time - clip.start) * (clip.speed || 1);
    if (Math.abs(video.currentTime - target) > 0.02 || video.seeking || video.readyState < 2) {
      await new Promise((resolve) => {
        const done = () => {
          clearTimeout(timer);
          video.removeEventListener("seeked", done);
          resolve();
        };
        const timer = setTimeout(done, 5000);
        video.addEventListener("seeked", done);
        video.currentTime = target;
      });
    }
    if (!video.videoWidth || video.readyState < 2 || video.seeking || Math.abs(video.currentTime - target) > 0.1) return toast_("That frame is not ready yet. Try again.");
    const c2 = document.createElement("canvas");
    c2.width = video.videoWidth;
    c2.height = video.videoHeight;
    c2.getContext("2d").drawImage(video, 0, 0);
    const blob = await new Promise((r) => c2.toBlob(r, "image/png"));
    if (!blob) return toast_("Could not capture this frame");
    const still = await saveFile(new File([blob], `freeze-${Date.now()}.png`, { type: "image/png" }));
    const left = time - clip.start;
    const hold = 2;
    commitClips((prev) =>
      prev.flatMap((c) => {
        if (c.id !== clip.id)
          return [c.trackId === clip.trackId && c.start >= time ? { ...c, start: c.start + hold } : c];
        return [
          { ...c, duration: left, fadeOut: 0 },
          { ...c, id: uid(), assetId: still.id, type: "image", start: time, duration: hold, trimIn: 0,
            keyframes: {}, transition: null },
          { ...c, id: uid(), start: time + hold, duration: c.duration - left,
            trimIn: (c.trimIn || 0) + left * (c.speed || 1), fadeIn: 0, transition: null,
            keyframes: Object.fromEntries(Object.entries(c.keyframes || {}).map(([k, list]) =>
              [k, list.map((f) => ({ ...f, time: f.time - left }))])) },
        ];
      }).filter((c) => c.duration > 0.05)
    );
  };

  const [dialog, setDialog] = useState(null);
  const ask = (title, value) => new Promise((resolve) => setDialog({ title, value, resolve }));
  const answer = (result) => { dialog.resolve(result); setDialog(null); };

  const addTemplate = (key) => {
    const track = tracks.find((x) => x.type === "overlay");
    const t0 = tRef.current;
    const preset = {
      "Intro title": { text: "My Video", y: 0, scale: 1.6, look: "Zoom In" },
      "Lower third": { text: "Your Name", y: 230, scale: 0.8, look: "Slide Right" },
      "Subtitle": { text: "Type your subtitle", y: 280, scale: 0.6, look: "Fade" },
      "Outro": { text: "Thanks for watching", y: 0, scale: 1.1, look: "Slide Up" },
    }[key];
    const base = textClip(track.id, t0, preset.text);
    const clip = { ...base, fadeOut: 0.4, transition: { type: preset.look, dur: 0.6 },
      transform: { ...base.transform, y: preset.y, scale: preset.scale } };
    commitClips((p) => [...p, clip]);
    setSel([clip.id]);
    setActiveTrackId(track.id);
    // show the finished title, after its entrance animation
    const shown = t0 + Math.min(0.7, clip.duration / 2);
    tRef.current = shown;
    setT(shown);
  };

  const removeSilence = async () => {
    const clip = clips.find((c) => sel.includes(c.id) && (c.type === "video" || c.type === "audio"));
    const asset = clip && assets.find((a) => a.id === clip.assetId);
    if (!asset) return toast_("Select a video or audio clip first");
    toast_("Looking for quiet parts…");
    try {
      const keep = await findSpeech(asset.url, clip);
      if (!keep.length) return toast_("The whole clip is quiet");
      const speed = clip.speed || 1;
      const from = clip.trimIn || 0;
      let cursor = clip.start;
      const pieces = keep.map(([a, b], i) => {
        const duration = (b - a) / speed;
        const shift = (a - from) / speed;
        const piece = {
          ...clip, id: i === 0 ? clip.id : uid(), start: cursor, trimIn: a, duration,
          fadeIn: i === 0 ? clip.fadeIn : 0, fadeOut: i === keep.length - 1 ? clip.fadeOut : 0,
          transition: i === 0 ? clip.transition : null,
          keyframes: Object.fromEntries(Object.entries(clip.keyframes || {}).map(([k, list]) =>
            [k, list.map((f) => ({ ...f, time: f.time - shift }))])),
        };
        cursor += duration;
        return piece;
      });
      const removed = clip.duration - (cursor - clip.start);
      if (removed < 0.2) return toast_("No long quiet parts found");
      commitClips((prev) =>
        prev.flatMap((c) => {
          if (c.id === clip.id) return pieces;
          return [c.trackId === clip.trackId && c.start >= clip.start + clip.duration - 0.05
            ? { ...c, start: Math.max(0, c.start - removed) } : c];
        })
      );
      setSel([clip.id]);
      toast_(`Removed ${removed.toFixed(1)}s of silence`);
    } catch (err) {
      toast_(err.message || "Could not analyse this clip");
    }
  };

  const addSticker = (emoji) => {
    const track = tracks.find((x) => x.type === "overlay");
    const base = textClip(track.id, tRef.current, emoji);
    const clip = { ...base, duration: 3, transition: { type: "Zoom In", dur: 0.4 },
      transform: { ...base.transform, scale: 3 } };
    commitClips((p) => [...p, clip]);
    setSel([clip.id]);
    setActiveTrackId(track.id);
  };

  const [aiStatus, setAiStatus] = useState("");
  const aiAbort = useRef(null);
  useEffect(() => () => aiAbort.current?.abort(), []);

  const autoSubtitles = async () => {
    if (aiAbort.current) return;
    const speaks = (c) => c.type === "video" || c.type === "audio";
    const clip = clips.find((c) => sel.includes(c.id) && speaks(c)) || clips.find(speaks);
    const asset = clip && assets.find((a) => a.id === clip.assetId);
    const track = tracks.find((x) => x.type === "overlay");
    if (!asset) return toast_("Add a video or audio clip first");
    if (!(await ask(`Send the sound of "${asset.name}" to the server to make subtitles?`))) return;
    const abort = (aiAbort.current = new AbortController());
    const made = [];
    try {
      const PART = 120; // seconds per request keeps each upload under 4 MB
      for (let from = 0; from < clip.duration; from += PART) {
        const length = Math.min(PART, clip.duration - from);
        setAiStatus(`Making subtitles… ${Math.round((from / clip.duration) * 100)}%`);
        const form = new FormData();
        form.append("file", await clipSpeech(asset.url, clip, from, length));
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Please log in to use AI subtitles");
        const res = await fetch(SUBTITLE_API, {
          method: "POST", body: form, signal: abort.signal, headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) throw new Error("Please log in again");
        if (res.status === 403) throw new Error("AI subtitles are for Pro members");
        if (res.status === 429) throw new Error("Daily AI subtitle limit reached. Try again tomorrow");
        if (!res.ok) throw new Error(`Subtitle server error ${res.status}`);
        const data = await res.json();
        if (!Array.isArray(data.segments)) throw new Error("The server reply has no segments list");
        for (const seg of data.segments) {
          const start = Number(seg.start);
          const end = Math.min(Number(seg.end), length);
          const words = String(seg.text || "").trim();
          if (!words || !(start >= 0) || !(end > start)) continue;
          const base = textClip(track.id, clip.start + from + start, words);
          made.push({ ...base, duration: end - start,
            transform: { ...base.transform, y: 270, scale: 0.6 } });
        }
      }
      if (abort.signal.aborted) return;
      if (!made.length) return toast_("No speech was found");
      commitClips((p) => [...p, ...made]);
      toast_(`Added ${made.length} subtitles. Please check the spelling.`);
    } catch (err) {
      if (!abort.signal.aborted) toast_(`Subtitles failed: ${err.message}`);
    } finally {
      aiAbort.current = null;
      setAiStatus("");
    }
  };

  const splitAtPlayhead = useCallback(() => {
    const time = tRef.current;
    const under = (c) => time > c.start + 0.08 && time < c.start + c.duration - 0.08;
    const picked = clips.filter((c) => sel.includes(c.id) && under(c));
    const targets = picked.length ? picked : clips.filter(under);
    if (!targets.length) return toast_("Move the playhead over a clip to split it");
    const ids = new Set(targets.map((c) => c.id));
    commitClips((prev) =>
      prev.flatMap((c) => {
        if (!ids.has(c.id)) return [c];
        const left = time - c.start;
        return [
          { ...c, duration: left, fadeOut: 0 },
          { ...c, id: uid(), start: time, duration: c.duration - left,
            trimIn: (c.trimIn || 0) + left * (c.speed || 1), fadeIn: 0, transition: null,
            keyframes: Object.fromEntries(Object.entries(c.keyframes || {}).map(([k, list]) =>
              [k, list.map((f) => ({ ...f, time: f.time - left }))])) },
        ];
      })
    );
    toast_("Split clip");
  }, [clips, sel, commitClips, toast_]);

  const setLook = (patch) => {
    if (!sel.length) return toast_("Select a clip first");
    if (BLENDS.includes(patch.transition?.type) && !clips.some((c) => sel.includes(c.id) &&
        clips.some((a) => a !== c && a.trackId === c.trackId && Math.abs(a.start + a.duration - c.start) < 0.05)))
      return toast_("Select the second of two touching clips");
    commitClips((prev) => prev.map((c) => (sel.includes(c.id) && c.type !== "audio" ? { ...c, ...patch } : c)));
  };

  const duplicateSelected = useCallback(() => {
    if (!selected) return toast_("Select a clip");
    commitClips((prev) => [
      ...prev,
      {
        ...JSON.parse(JSON.stringify(selected)),
        id: uid(),
        start: selected.start + selected.duration + 0.2,
      },
    ]);
    toast_("Duplicated clip");
  }, [selected, commitClips, toast_]);

  const doFlipH = useCallback(() => {
    if (!selected) return toast_("Select a clip");
    patchNested(selected.id, "transform", { flipH: !selected.transform.flipH });
  }, [selected, patchNested, toast_]);

  const doFlipV = useCallback(() => {
    if (!selected) return toast_("Select a clip");
    patchNested(selected.id, "transform", { flipV: !selected.transform.flipV });
  }, [selected, patchNested, toast_]);

  const doRotate = useCallback(() => {
    if (!selected) return toast_("Select a clip");
    patchNested(selected.id, "transform", {
      rotation: (selected.transform.rotation + 90) % 360,
    });
  }, [selected, patchNested, toast_]);

  const doMute = useCallback(() => {
    if (!selected) return toast_("Select a clip");
    patchClip(selected.id, { muted: !selected.muted });
    toast_(selected.muted ? "Unmuted" : "Muted");
  }, [selected, patchClip, toast_]);

  const doReset = useCallback(() => {
    if (!selected) return toast_("Select a clip");
    commitClips((prev) =>
      prev.map((c) =>
        c.id === selected.id
          ? {
              ...c,
              transform: newTransform(),
              color: newColor(),
              crop: newCrop(),
              fadeIn: 0,
              fadeOut: 0,
              speed: 1,
              volume: 1,
            }
          : c
      )
    );
    toast_("Reset properties");
  }, [selected, commitClips, toast_]);

  const toggleCrop = useCallback(() => {
    if (!selected || selected.type === "text" || selected.type === "audio")
      return toast_("Select a video or image clip");
    setTool((p) => (p === "crop" ? null : "crop"));
  }, [selected, toast_]);

  const addText = useCallback(
    (customContent, targetTrackId = null) => {
      const currentTracks = tracksRef.current;
      const track =
        currentTracks.find((x) => x.id === targetTrackId) ||
        currentTracks.find((x) => x.type === "overlay") ||
        currentTracks[0];
      const created = textClip(track.id, tRef.current, customContent);
      commitClips((prev) => [...prev, created]);
      setSel([created.id]);
      setActiveTrackId(track.id);
      setTab("text");
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      } else {
        setMobilePanel("props");
      }
      setTimeout(() => textInputRef.current?.focus(), 60);
      toast_("Text layer added");
    },
    [commitClips, toast_]
  );

  const resolveTrackForAsset = useCallback(
    (kind, existingClips, preferredTrackId = null, forceNewLayer = false) => {
      const desiredType = kind === "audio" ? "audio" : "video";
      if (forceNewLayer) {
        return createLayerTrack(desiredType, true);
      }
      if (preferredTrackId) {
        const pref = tracksRef.current.find((tr) => tr.id === preferredTrackId);
        if (pref && pref.type === desiredType) return pref.id;
      }
      const active = tracksRef.current.find(
        (tr) => tr.id === activeTrackRef.current && tr.type === desiredType
      );
      if (active) return active.id;

      const matching = tracksRef.current.filter((tr) => tr.type === desiredType);
      const now = tRef.current;
      for (const tr of matching) {
        const busy = existingClips.some(
          (c) =>
            c.trackId === tr.id &&
            now >= c.start - 0.1 &&
            now <= c.start + c.duration + 0.1
        );
        if (!busy) return tr.id;
      }
      return matching[0]?.id || tracksRef.current[0].id;
    },
    [createLayerTrack]
  );

  const addAssetToTimeline = useCallback(
    (asset, targetTrackId = null, forceNewLayer = false) => {
      const currentClips = clipsRef.current;
      const tid = resolveTrackForAsset(
        asset.type,
        currentClips,
        targetTrackId,
        forceNewLayer
      );
      const same = currentClips.filter((c) => c.trackId === tid);
      const endOfTrack = same.reduce(
        (m, c) => Math.max(m, c.start + c.duration),
        0
      );
      const start = forceNewLayer ? tRef.current : endOfTrack;
      const addedClip = clipFromAsset(asset, tid, start);
      commitClips((prev) => [...prev, addedClip]);
      setSel([addedClip.id]);
      setActiveTrackId(tid);
      return addedClip;
    },
    [resolveTrackForAsset, commitClips]
  );

  const importFiles = useCallback(
    async (list, targetTrackId = null, forceNewLayer = false) => {
      for (const file of [...list]) {
        const v = validateFile(file);
        if (!v.ok) {
          toast_(v.error);
          continue;
        }
        try {
          toast_(`Loading ${file.name}…`);
          const asset = await loadAsset(file);
          putMedia(pid, asset.id, file).catch((err) => {
            unsavedRef.current = true;
            if (err?.name !== "QuotaExceededError" && err?.name !== "AbortError") return toast_("Could not save this file locally. It will not survive a reload.");
            toast_("Storage is full. This file will not survive a reload. Delete old projects to free space.");
          });
          setAssets((p) => {
            const updated = [...p, asset];
            assetsRef.current = updated;
            return updated;
          });
          if (asset.type === "image") engineRef.current.getImage(asset);

          const addedClip = addAssetToTimeline(
            asset,
            targetTrackId,
            forceNewLayer
          );
          if (addedClip) {
            if (asset.type === "video")
              engineRef.current.getClipVideo(addedClip, asset);
            if (asset.type === "audio")
              engineRef.current.getClipAudio(addedClip, asset);
          }
          toast_(`Added ${file.name} (${fmt(asset.duration)})`);
        } catch (err) {
          toast_(err.message || "Failed to load media");
        }
      }
    },
    [addAssetToTimeline, toast_]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const eng = engineRef.current;

    const [baseW, baseH] = RATIO_MAP[ratioRef.current] || [PW, PH];
    // the quality label (720p, 1080p, 4K) always describes the shorter side of the picture
    const scale = (qScale(qualityRef.current) * 720) / Math.min(baseW, baseH);
    const tw = Math.round(baseW * scale);
    const th = Math.round(baseH * scale);
    const end = clipsRef.current.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
    const time = end > 0 && tRef.current >= end ? end - 0.001 : tRef.current;
    const waiting = clipsRef.current.some((c) => {
      if (c.type !== "video" || time < c.start || time >= c.start + c.duration) return false;
      if (isTrackOff(tracksRef.current.find((x) => x.id === c.trackId), tracksRef.current)) return false;
      const asset = assetsRef.current.find((a) => a.id === c.assetId);
      if (!asset) return false;
      const video = eng.getClipVideo(c, asset);
      return !video.error && (video.seeking || video.readyState < 2);
    });
    if (waiting) return;
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }

    const wrap = canvas.parentElement?.parentElement;
    if (wrap) {
      const aw = Math.max(wrap.clientWidth - 20, 100);
      const ah = Math.max(wrap.clientHeight - 20, 100);
      const fit = Math.min(aw / baseW, ah / baseH) * ((sizeRef.current || 100) / 100);
      canvas.style.width = `${Math.max(72, Math.floor(baseW * fit))}px`;
      canvas.style.height = `${Math.max(72, Math.floor(baseH * fit))}px`;
    }

    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, tw, th);

    const list = clipsRef.current;
    const al = assetsRef.current;
    const trList = tracksRef.current;

    const ordered = [...list].sort((a, b) => {
      const ia = trList.findIndex((tr) => tr.id === a.trackId);
      const ib = trList.findIndex((tr) => tr.id === b.trackId);
      if (ia !== ib) return ib - ia;
      const rank = (c) => (c.type === "text" ? 2 : c.type === "audio" ? 3 : 1);
      return rank(a) - rank(b) || a.start - b.start;
    });

    for (const clip of ordered) {
      const clipEnd = clip.start + clip.duration;
      const next = ordered.find((n) => n !== clip && n.trackId === clip.trackId && BLENDS.includes(n.transition?.type) &&
        Math.abs(clipEnd - n.start) < 0.05 && time >= n.start && time < n.start + Math.min(n.transition.dur, n.duration));
      const tail = !!next && time >= clipEnd - 0.05;
      if (time < clip.start || (!tail && time >= clipEnd)) continue;
      if (clip.type === "audio" || isTrackOff(trList.find((x) => x.id === clip.trackId), trList)) continue;

      const anim = evaluateAnim(clip, tail ? clipEnd - 0.001 : time);
      const tf = clip.transform;
      const col = clip.color;
      const crop = clip.crop || newCrop();

      const tr = tail ? null : clip.transition;
      const mix = tail ? (time - next.start) / Math.min(next.transition.dur, next.duration) : 0;
      const q = tr ? Math.min(1, Math.max(0, (time - clip.start) / Math.min(tr.dur, clip.duration))) : 1;
      const out = 1 - q * q * (3 - 2 * q);
      const kind = out > 0 ? tr.type : "";
      let dx = 0, dy = 0, zoomBy = 1, turn = 0;
      if (kind === "Slide Left") dx = out * baseW;
      if (kind === "Slide Right") dx = -out * baseW;
      if (kind === "Slide Up") dy = out * baseH;
      if (kind === "Slide Down") dy = -out * baseH;
      if (kind === "Zoom In") zoomBy = 1 - out * 0.7;
      if (kind === "Zoom Out") zoomBy = 1 + out;
      if (kind === "Spin") { turn = out * Math.PI * 2; zoomBy = 1 - out * 0.8; }

      ctx.save();
      if (kind === "Wipe") {
        ctx.beginPath();
        ctx.rect(0, 0, baseW * scale * (1 - out), baseH * scale);
        ctx.clip();
      }
      ctx.translate(
        (baseW / 2 + anim.x + dx) * scale,
        (baseH / 2 + anim.y + dy) * scale
      );
      ctx.rotate(turn);
      ctx.scale(zoomBy, zoomBy);
      ctx.rotate((anim.rotation * Math.PI) / 180);
      ctx.scale(
        anim.scale * (tf.flipH ? -1 : 1),
        anim.scale * (tf.flipV ? -1 : 1)
      );
      ctx.globalAlpha = Math.max(0, Math.min(1, anim.opacity * (kind === "Fade" ? 1 - out : 1) *
        (tail && next.transition.type === "Fade Black" ? Math.max(0, 1 - 2 * mix) : 1) *
        (kind === "Crossfade" ? q : kind === "Fade Black" ? Math.max(0, 2 * q - 1) : 1)));

      const filters = [];
      if (col.brightness) filters.push(`brightness(${100 + col.brightness}%)`);
      if (col.contrast) filters.push(`contrast(${100 + col.contrast}%)`);
      if (col.saturation) filters.push(`saturate(${100 + col.saturation}%)`);
      const looks = { Blur: "blur(6px)", "Black & White": "grayscale(1)", Vintage: "sepia(0.7) contrast(90%)",
        Cinematic: "contrast(120%) saturate(80%) brightness(92%)", Glow: "brightness(115%) saturate(130%) blur(1px)" };
      if (looks[clip.effect]) filters.push(looks[clip.effect]);
      if (kind === "Blur") filters.push(`blur(${out * 30 * scale}px)`);
      ctx.filter = filters.length ? filters.join(" ") : "none";

      if (clip.type === "text" && clip.text) {
        const tx = clip.text;
        const fs = safeNum(tx.fontSize, 48) * scale;
        loadFont(tx.font);
        ctx.font = `${tx.italic ? "italic " : ""}${tx.bold ? "bold " : ""}${fs}px "${tx.font || "Inter"}", Inter, system-ui, sans-serif`;
        if ("letterSpacing" in ctx) ctx.letterSpacing = `${safeNum(tx.spacing, 0) * scale}px`;
        ctx.textAlign = tx.align || "center";
        ctx.textBaseline = "middle";

        const lines = String(tx.content || "").split("\n");
        const lh = fs * safeNum(tx.lineHeight, 1.3);
        const y0 = -((lines.length - 1) * lh) / 2;

        if (tx.hasBg !== false) {
          const maxLineW = Math.max(
            20,
            ...lines.map((l) => ctx.measureText(l).width)
          );
          const padX = 18 * scale;
          const padY = 8 * scale;
          const boxW = maxLineW + padX * 2;
          const boxH = lines.length * lh + padY * 2;
          let boxX = -boxW / 2;
          if (tx.align === "left") boxX = -padX;
          if (tx.align === "right") boxX = -maxLineW - padX;
          const boxY = y0 - lh / 2 - padY;

          ctx.fillStyle = tx.bgColor || "rgba(9, 9, 11, 0.72)";
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 10 * scale);
          ctx.fill();
        }

        ctx.fillStyle = tx.color || "#fff";
        if (tx.outline > 0) {
          ctx.lineJoin = "round";
          ctx.lineWidth = tx.outline * scale * 2;
          ctx.strokeStyle = tx.outlineColor || "#000000";
          lines.forEach((line, i) => ctx.strokeText(line, 0, y0 + i * lh));
        }
        if (tx.shadow) {
          ctx.shadowColor = "rgba(0,0,0,0.75)";
          ctx.shadowBlur = 8 * scale;
          ctx.shadowOffsetX = 2 * scale;
          ctx.shadowOffsetY = 3 * scale;
        }
        lines.forEach((line, i) => ctx.fillText(line, 0, y0 + i * lh));
        ctx.shadowColor = "transparent";
        if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      } else if (clip.assetId) {
        const asset = al.find((a) => a.id === clip.assetId);
        if (!asset) {
          ctx.restore();
          continue;
        }

        if (asset.type === "image") {
          const img = eng.getImage(asset);
          if (img.complete && img.naturalWidth) {
            const sw = img.naturalWidth;
            const sh = img.naturalHeight;
            const sx0 = crop.x * sw;
            const sy0 = crop.y * sh;
            const sw0 = Math.max(1, crop.w * sw);
            const sh0 = Math.max(1, crop.h * sh);
            const fit = Math.min(tw / sw0, th / sh0);
            const dw = sw0 * fit;
            const dh = sh0 * fit;
            paintClip(ctx, img, sx0, sy0, sw0, sh0, -dw / 2, -dh / 2, dw, dh, clip);
          }
        } else if (asset.type === "video") {
          const video = eng.getClipVideo(clip, asset);
          if (tail && video.paused && !video.seeking) {
            const last = (clip.trimIn || 0) + clip.duration * (clip.speed || 1) - 0.05;
            if (Math.abs(video.currentTime - last) > 0.1) video.currentTime = Math.max(0, last);
          }
          if (video.readyState >= 2 && video.videoWidth) {
            const sw = video.videoWidth;
            const sh = video.videoHeight;
            const sx0 = crop.x * sw;
            const sy0 = crop.y * sh;
            const sw0 = Math.max(1, crop.w * sw);
            const sh0 = Math.max(1, crop.h * sh);
            const fit = Math.min(tw / sw0, th / sh0);
            const dw = sw0 * fit;
            const dh = sh0 * fit;
            paintClip(ctx, video, sx0, sy0, sw0, sh0, -dw / 2, -dh / 2, dw, dh, clip);
          }
        }
      }
      ctx.restore();
    }
  }, []);

  const syncMedia = useCallback((forcePlaying = null) => {
    const mutedTrackIds = new Set(
      tracksRef.current.filter((tr, _, all) => tr.muted || tr.hidden || (!tr.solo && all.some((x) => x.solo))).map((tr) => tr.id)
    );
    const now = tRef.current;
    const isVoice = (c) => assetsRef.current.find((a) => a.id === c.assetId)?.name?.startsWith("voiceover-");
    const speaking = duckRef.current && clipsRef.current.some((c) => now >= c.start && now < c.start + c.duration &&
      !c.muted && !mutedTrackIds.has(c.trackId) && isVoice(c));
    const clipsNow = clipsRef.current.map((c) => ({
      ...c,
      duck: speaking && !isVoice(c) ? 0.25 : 1,
      muted:
        masterMuteRef.current || mutedTrackIds.has(c.trackId) ? true : c.muted,
    }));
    const isPlay = forcePlaying !== null ? forcePlaying : playRef.current;
    engineRef.current.sync(tRef.current, clipsNow, assetsRef.current, isPlay);
  }, []);

  useEffect(() => {
    if (exportingRef.current) return;
    if (!playing) { cancelAnimationFrame(raf.current);
      raf.current = 0;
      engineRef.current.pauseAll();
      syncMedia(false);
      draw();
      return;
    }

    lastTs.current = 0;
    tRef.current = t;
    engineRef.current.resumeAudio().then(() => syncMedia(true));

    const tick = (ts) => {
      if (!playRef.current) return;
      if (!lastTs.current) lastTs.current = ts;
      const dt = Math.min((ts - lastTs.current) / 1000, 0.1);
      lastTs.current = ts;
      tRef.current += dt;

      if (tRef.current >= durRef.current) {
        tRef.current = durRef.current;
        setT(durRef.current);
        setPlaying(false);
        engineRef.current.pauseAll();
        draw();
        return;
      }

      if (ts - lastTimeSyncRef.current > 100) {
        lastTimeSyncRef.current = ts;
        setT(tRef.current);
      }
      syncMedia(true);
      draw();
      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, draw, syncMedia]);

  useEffect(() => {
    setFontLoadedHandler(() => draw());
    engineRef.current.onFrame = () => {
      if (!playRef.current && !exportingRef.current) draw();
    };
  }, [draw]);

  useEffect(() => { if (!playing && !exportingRef.current) { tRef.current = t;
      syncMedia(false);
      draw();
    }
  }, [t, playing, clips, assets, tracks, quality, ratio, draw, syncMedia, sizes.preview, bigPreview]);

  useEffect(() => {
    const wrap = canvasRef.current?.parentElement?.parentElement;
    if (!wrap || !window.ResizeObserver) return;
    const ro = new ResizeObserver(() => { draw(); setBoxTick((n) => n + 1); });
    ro.observe(wrap);
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    const onKey = (e) => {
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
        e.target.isContentEditable || exportingRef.current
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => {
          if (!p && tRef.current >= durRef.current - 0.05) {
            tRef.current = 0;
            setT(0);
          }
          return !p;
        });
      }
      if ((e.key === "s" || e.key === "S") && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        splitAtPlayhead();
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelected();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [splitAtPlayhead, deleteSelected, undo, redo, duplicateSelected]);

  const scrub = useCallback(
    (clientX) => {
      const el = tlRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left + el.scrollLeft - 104;
      const time = Math.max(0, Math.min(x / zoom, dur));
      tRef.current = time;
      setT(time);
      setPlaying(false);
    },
    [zoom, dur]
  );

  const applySnap = useCallback((val, ignoreClipId = null) => {
    if (!snapRef.current) {
      setSnapLineSec(null);
      return Math.max(0, val);
    }
    const threshold = 0.22;
    const targets = [0, tRef.current];
    for (const c of clipsRef.current) {
      if (c.id === ignoreClipId) continue;
      targets.push(c.start, c.start + c.duration);
    }
    for (const target of targets) {
      if (Math.abs(val - target) <= threshold) {
        setSnapLineSec(target);
        return target;
      }
    }
    setSnapLineSec(null);
    return Math.max(0, val);
  }, []);

  const findTrackAtClientY = useCallback((clientY, fallbackTrackId) => {
    for (let i = 0; i < tracksRef.current.length; i++) {
      const row = trackRowRefs.current[i];
      if (!row) continue;
      const r = row.getBoundingClientRect();
      if (clientY >= r.top && clientY <= r.bottom) {
        const from = tracksRef.current.find((x) => x.id === fallbackTrackId);
        return tracksRef.current[i].type === from?.type && !tracksRef.current[i].locked ? tracksRef.current[i].id : fallbackTrackId;
      }
    }
    return fallbackTrackId;
  }, []);

  const startCanvasDrag = useCallback(
    (e, mode = "move") => {
      e.stopPropagation();
      if (trackIsLocked(clipsRef.current.find((c) => c.id === sel[0])?.trackId)) return;
      const targetClip =
        clipsRef.current.find(
          (c) =>
            c.id === sel[0] &&
            c.type !== "audio" &&
            tRef.current >= c.start &&
            tRef.current <= c.start + c.duration
        ) ||
        clipsRef.current.find(
          (c) =>
            c.type !== "audio" &&
            tRef.current >= c.start &&
            tRef.current <= c.start + c.duration
        );
      if (!targetClip) return;
      setSel([targetClip.id]);

      const startX = e.clientX;
      const startY = e.clientY;
      const ox = targetClip.transform?.x || 0;
      const oy = targetClip.transform?.y || 0;
      const oScale = targetClip.transform?.scale || 1;
      const [baseW] = RATIO_MAP[ratioRef.current] || [PW, PH];
      const rect = canvasRef.current?.getBoundingClientRect();
      const ratioScale = rect && rect.width ? baseW / rect.width : 1.4;

      const move = (ev) => {
        if (mode === "scale") {
          const delta =
            (ev.clientX - startX + (ev.clientY - startY)) * 0.004;
          liveNested(targetClip.id, "transform", {
            scale: Math.max(
              0.15,
              Math.min(3, Number((oScale + delta).toFixed(2)))
            ),
          });
        } else {
          liveNested(targetClip.id, "transform", {
            x: Math.round(ox + (ev.clientX - startX) * ratioScale),
            y: Math.round(oy + (ev.clientY - startY) * ratioScale),
          });
        }
      };

      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        commitSnapshot();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    },
    [sel, liveNested, commitSnapshot]
  );

  // Continuous frame capture from live playback/seek so exported video renders frames cleanly
  const cancelRef = useRef(false);
  useEffect(() => () => {
    cancelRef.current = true;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);
  const doExport = useCallback(async () => {
    if (!clipsRef.current.length) return toast_("Add media or text first");

    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      return toast_("Export not supported in this browser");
    }

    const contentEnd = clipsRef.current.reduce(
      (m, c) => Math.max(m, c.start + c.duration),
      0
    );
    const exportDur = Math.max(0.5, contentEnd);

    cancelRef.current = false;
    let recorder, videoStream;
    exportingRef.current = true;
    setExporting(true); setExpPct(0);
    setExpMsg("Rendering first frame…");
    setPlaying(false);
    engineRef.current.pauseAll();

    try {
      await engineRef.current.resumeAudio();
      tRef.current = 0;
      setT(0);
      syncMedia(false);
      draw();
      await new Promise((r) => setTimeout(r, 180));
      draw();

      const canvasStream = (videoStream = canvas.captureStream(fps));
      const audioStream = engineRef.current.getAudioCaptureStream();
      const combined = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...(audioStream && !masterMuteRef.current
          ? audioStream.getAudioTracks()
          : []),
      ]);

      const mime = [
        "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
        "video/mp4",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ].find((m) => MediaRecorder.isTypeSupported(m)) || "";

      const rec = mime
        ? new MediaRecorder(combined, {
            mimeType: mime,
            videoBitsPerSecond: mbps * 1e6,
          })
        : new MediaRecorder(combined);

      recorder = rec;
      const chunks = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise((r) => {
        rec.onstop = r;
      });

      rec.start(100);
      syncMedia(true);
      const t0 = performance.now();

      let drawn = 0;
      await new Promise((resolve) => {
        const stepFrame = (now) => {
          drawn += 1;
          const cur = Math.min((now - t0) / 1000, exportDur);
          tRef.current = cur;
          syncMedia(true);
          draw();

          const pct = Math.min(
            100,
            Math.round((cur / Math.max(0.1, exportDur)) * 100)
          );
          setExpPct(pct);
          setT(cur);
          setExpMsg(`Exporting ${pct}%`);

          if (cur >= exportDur || cancelRef.current) {
            resolve();
            return;
          }
          requestAnimationFrame(stepFrame);
        };
        requestAnimationFrame(stepFrame);
      });

      engineRef.current.pauseAll();
      await new Promise((r) => setTimeout(r, 250));
      rec.stop();
      await done;
      if (cancelRef.current) {
        toast_("Export cancelled");
        return;
      }

      let blob = new Blob(chunks, { type: mime || "video/webm" });
      // MediaRecorder WebM files have no length stored; add it so players show the duration and can seek
      if (blob.type.includes("webm")) blob = await addWebmDuration(blob, exportDur);
      // MP4 from MediaRecorder has no seek index; rewrite it so players can jump forward and back
      else if (blob.type.includes("mp4")) blob = await makeSeekableMp4(blob);
      if (!blob.size) throw new Error("Empty export file");

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(name || "googiz-video").trim().replace(/\s+/g, "-")}.${blob.type.includes("mp4") ? "mp4" : "webm"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      setExpPct(100);
      setExpMsg("Export complete!");
      const reached = Math.round(drawn / Math.max(0.1, exportDur));
      const asMp4 = blob.type.includes("mp4");
      toast_(
        reached < fps * 0.8
          ? `Exported as ${asMp4 ? "MP4" : "WebM"}, but this device made only about ${reached} frames per second. For smoother video choose a lower resolution.`
          : asMp4
            ? "Exported as MP4"
            : "Exported as WebM (this browser cannot save MP4)"
      );
    } catch (err) {
      setExpMsg("Export failed");
      toast_(err.message || "Export failed");
    } finally {
      if (recorder && recorder.state !== "inactive") recorder.stop();
      videoStream?.getTracks().forEach((track) => track.stop());
      engineRef.current.closeCapture();
      engineRef.current.pauseAll();
      exportingRef.current = false;
      setTimeout(() => setExporting(false), 500);
    }
  }, [draw, syncMedia, name, toast_, fps, mbps]);

  const px = (sec) => sec * zoom;
  const hasVisual = clips.some((c) => c.type !== "audio");
  const activeVisualClip = useMemo(
    () =>
      clips.find(
        (c) =>
          c.id === sel[0] &&
          c.type !== "audio" &&
          t >= c.start &&
          t <= c.start + c.duration
      ) ||
      clips.find(
        (c) => c.type !== "audio" && t >= c.start && t <= c.start + c.duration
      ) ||
      null,
    [clips, sel, t]
  );

  const tabs = [
    { id: "media", label: "Media", icon: Film },
    { id: "text", label: "Text", icon: Type },
    { id: "tools", label: "Tools", icon: Crop },
    { id: "audio", label: "Audio", icon: Music },
    { id: "ai", label: "Smart", icon: Sparkles },
  ];

  const overlayBoxStyle = useMemo(
    () =>
      showOverlayBox && activeVisualClip
        ? getClipOverlayStyle(activeVisualClip, ratio, canvasRef.current)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showOverlayBox, activeVisualClip, ratio, t, zoom, boxTick]
  );

  return (
    <div
      ref={rootRef}
      onClickCapture={(e) => {
        if (e.target.type === "file") pickingRef.current = true;
      }}
      onPointerUpCapture={restoreFullscreen}
      onChangeCapture={(e) => { if (e.target.type === "file") afterFilePick(); }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingOver) setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (e.dataTransfer.files?.length) importFiles(e.dataTransfer.files);
      }}
      className={`${isFullscreen ? "fixed inset-0 z-[2147483000] m-0 h-full max-h-none w-full max-w-none border-0 p-0" : "relative"} flex h-[100dvh] w-full flex-col overflow-hidden bg-zinc-950 text-zinc-100 select-none`}
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      {isDraggingOver && (
        <div className="pointer-events-none fixed inset-0 z-[250] flex items-center justify-center bg-emerald-500/15 backdrop-blur-[2px]">
          <div className="rounded-xl border-2 border-dashed border-emerald-400 bg-zinc-900/95 px-6 py-4 text-sm font-semibold text-emerald-300">
            Drop multiple videos, images, or audio to add
          </div>
        </div>
      )}

      {/* TOP HEADER */}
      <header className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-zinc-800 bg-zinc-900 px-2 sm:px-3">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            title="Toggle Tool Drawer"
            className="hidden rounded p-1 text-zinc-400 hover:bg-zinc-800 lg:inline-flex"
          >
            <PanelLeftOpen size={15} />
          </button>
          <Clapperboard size={17} className="shrink-0 text-emerald-400" />
          <span className="hidden text-sm font-semibold text-emerald-400 lg:inline">
            {BRAND}
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-24 truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs outline-none hover:border-zinc-700 focus:border-zinc-600 focus:bg-zinc-800 sm:w-36"
          />
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={undo}
            title="Undo (Ctrl+Z)"
            className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            onClick={redo}
            title="Redo (Ctrl+Shift+Z)"
            className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800"
          >
            <Redo2 size={15} />
          </button>
          <button
            type="button"
            onClick={async () => { if (await ask("Clear this project and its media?")) resetProject(); }}
            title="Reset Project"
            className="inline-flex rounded p-1.5 text-zinc-400 hover:bg-zinc-800"
          >
            <RotateCcw size={14} />
          </button>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            className="ml-0.5 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-1 text-[11px] text-zinc-300"
          >
            <option value="draft">Draft</option>
            <option value="720p">720p</option>
            <option value="1080p">1080p HD</option>
            <option value="2k">2K</option>
            <option value="4k">4K</option>
          </select>
          <select value={fps} onChange={(e) => setFps(Number(e.target.value))} title="Export frame rate"
            className="rounded border border-zinc-700 bg-zinc-800 px-1 py-1 text-[11px] text-zinc-300">
            {[24, 25, 30, 50, 60].map((n) => <option key={n} value={n}>{n} fps</option>)}
          </select>
          <select value={mbps} onChange={(e) => setMbps(Number(e.target.value))} title="Export bitrate"
            className="rounded border border-zinc-700 bg-zinc-800 px-1 py-1 text-[11px] text-zinc-300">
            {[3, 6, 12, 25, 45].map((n) => <option key={n} value={n}>{n} Mbps</option>)}
          </select>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <span className="hidden rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 sm:inline-block">
            FREE ALL ACCESS
          </span>
          <button
            type="button"
            onClick={() => setMasterMute((m) => !m)}
            className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800"
            title="Master mute"
          >
            {masterMute ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <select aria-label="Preview size" value={sizes.preview} onChange={(e) => resize("preview")(Number(e.target.value))}
            className="rounded border border-zinc-700 bg-zinc-800 px-1 py-1 text-[11px] text-zinc-300">
            {[40, 60, 80, 100].map((n) => <option key={n} value={n}>View {n}%</option>)}
          </select>
          <button type="button" onClick={() => { if (!bigPreview && !wantFsRef.current) toggleFullscreen(); setBigPreview((v) => !v); }}
            className="rounded border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700">
            {bigPreview ? "Back to editing" : "Watch preview"}
          </button>
          <button type="button" title="Keyboard shortcuts" onClick={() => setShowKeysHelp(true)}
            className="hidden rounded border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700 lg:inline-flex">
            Shortcuts
          </button>
          <button type="button" title="Projects" onClick={() => { if (!recording) setShowProjects(true); }}
            className="rounded border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700">
            Projects
          </button>
          <button
            type="button"
            data-exit-fs
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Editor"}
            className="inline-flex rounded border border-zinc-700 bg-zinc-800/80 p-1.5 text-zinc-200 hover:bg-zinc-700"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            {isFullscreen && <span className="ml-1 text-[11px] font-semibold">Exit full screen</span>}
          </button>
          <button
            type="button"
            onClick={doExport}
            disabled={exporting}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-400 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-500 disabled:opacity-50"
          >
            <Download size={13} /> Export
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {sidebarOpen && (
          <aside style={{ width: sizes.left }} className={`relative hidden shrink-0 flex-col border-r border-zinc-800 bg-zinc-900 ${bigPreview ? "" : "lg:flex"}`}>
            <Grip side="left" size={sizes.left} onSize={resize("left")} />
            <nav className="grid grid-cols-3 gap-1 border-b border-zinc-800 p-1.5">
              {tabs.map((tb) => {
                const Icon = tb.icon;
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setTab(tb.id)}
                    className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-medium ${
                      tab === tb.id
                        ? "bg-zinc-800 text-emerald-400"
                        : "text-zinc-400 hover:bg-zinc-800/70"
                    }`}
                  >
                    <Icon size={16} />
                    {tb.label}
                  </button>
                );
              })}
            </nav>
            <div className="flex-1 overflow-y-auto p-2.5">
              <SidePanel
                tab={tab}
                assets={assets}
                tool={tool}
                hasSelection={!!selected}
                onImport={() => fileRef.current?.click()}
                onImportAudio={() => audioRef.current?.click()}
                onAddText={(txt) => addText(txt)}
                onAddAsset={(a) => addAssetToTimeline(a, null, false)}
                onAddAssetNewLayer={(a) => addAssetToTimeline(a, null, true)}
                onDeleteAsset={deleteAsset}
                onFlipH={doFlipH}
                onFlipV={doFlipV}
                onRotate={doRotate}
                onMute={doMute}
                onCrop={toggleCrop}
                onReset={doReset}
                onDuplicate={duplicateSelected}
                onSplit={splitAtPlayhead}
                onDelete={deleteSelected}
                onEnhance={applySmartEnhance}
                toast={toast_}
              />
            </div>
          </aside>
        )}

        {/* CENTER CANVAS & CONTROLS */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-zinc-950 text-zinc-100">
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black p-2">
            <button
              type="button"
              onClick={() =>
                setRatio((r) =>
                  r === "16:9"
                    ? "9:16"
                    : r === "9:16"
                      ? "1:1"
                      : r === "1:1"
                        ? "4:5"
                        : r === "4:5"
                          ? "4:3"
                          : "16:9"
                )
              }
              title="Change Aspect Ratio"
              className="absolute left-2.5 top-2.5 z-20 flex flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900/95 px-2 py-1.5 text-[10px] font-medium text-zinc-200 shadow hover:border-emerald-500/50 sm:px-2.5 sm:py-2 sm:text-[11px]"
            >
              <Crop size={14} className="mb-0.5 text-emerald-400" />
              <span>Ratio</span>
              <span className="text-[9px] text-zinc-400">{ratio}</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen((s) => !s)}
              title="Toggle Library Panel"
              className="absolute left-0 top-1/2 z-20 hidden -translate-y-1/2 rounded-r-lg border border-l-0 border-zinc-700 bg-zinc-900 px-0.5 py-2 text-zinc-400 hover:text-emerald-400 lg:flex"
            >
              {sidebarOpen ? (
                <ChevronLeft size={14} />
              ) : (
                <ChevronRight size={14} />
              )}
            </button>

            <div
              className="relative flex items-center justify-center"
              onDoubleClick={() => {
                if (activeVisualClip?.type === "text") {
                  selectClipAndOpenEditor(activeVisualClip);
                }
              }}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => startCanvasDrag(e, "move")}
                className="cursor-move rounded border border-zinc-800 shadow-lg touch-none"
              />

              {!bigPreview && overlayBoxStyle && (
                <div
                  onPointerDown={(e) => startCanvasDrag(e, "move")}
                  style={overlayBoxStyle}
                  className="pointer-events-auto absolute z-10 cursor-move border border-emerald-400/80 touch-none"
                >
                  <span
                    onPointerDown={(e) => startCanvasDrag(e, "scale")}
                    title="Drag to Scale"
                    className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-zinc-950 bg-emerald-400"
                  />
                  <span
                    onPointerDown={(e) => startCanvasDrag(e, "scale")}
                    title="Drag to Scale"
                    className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-zinc-950 bg-emerald-400"
                  />
                  <span
                    onPointerDown={(e) => startCanvasDrag(e, "scale")}
                    title="Drag to Scale"
                    className="absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-zinc-950 bg-emerald-400"
                  />
                  <span
                    onPointerDown={(e) => startCanvasDrag(e, "scale")}
                    title="Drag to Scale"
                    className="absolute -top-1.5 -left-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-zinc-950 bg-emerald-400"
                  />
                </div>
              )}
            </div>

            {!hasVisual && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-zinc-500">
                <Upload size={32} className="mb-2 opacity-40" />
                <p className="text-xs font-medium text-zinc-400 sm:text-sm">
                  Drop or import multiple videos, images, or audio
                </p>
                <p className="mt-1 text-[11px] text-zinc-600">
                  Multi-layer timeline • Drag on canvas to move or scale
                </p>
              </div>
            )}
            {tool === "crop" && selected && (
              <div className="absolute left-20 top-2.5 z-20 rounded bg-emerald-400 px-2 py-1 text-[11px] font-medium text-zinc-950">
                Crop mode active — adjust in Properties
              </div>
            )}
          </div>

          {/* TRANSPORT & ACTION BAR */}
          <div className="flex shrink-0 items-center justify-between gap-1.5 border-y border-zinc-800 bg-zinc-900 px-2 py-1 text-zinc-200 sm:px-2.5 flex-wrap gap-y-1">
            <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
              <button
                type="button"
                onClick={splitAtPlayhead}
                title="Split at Playhead (S)"
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Scissors size={15} />
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                title="Delete Selected (Del)"
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => addText()}
                title="Add Text Layer"
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-amber-300 hover:bg-zinc-800"
              >
                <Layers size={13} /> +Text
              </button>
              <button
                type="button"
                onClick={duplicateSelected}
                title="Duplicate Clip (Ctrl+D)"
                className="inline-flex rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Copy size={14} />
              </button>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  tRef.current = 0;
                  setT(0);
                  setPlaying(false);
                }}
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800"
              >
                <SkipBack size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!playing && tRef.current >= durRef.current - 0.05) {
                    tRef.current = 0;
                    setT(0);
                  }
                  setPlaying((p) => !p);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400 text-zinc-950 hover:bg-emerald-500"
              >
                {playing ? (
                  <Pause size={15} fill="currentColor" />
                ) : (
                  <Play size={15} fill="currentColor" className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  tRef.current = dur;
                  setT(dur);
                  setPlaying(false);
                }}
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800"
              >
                <SkipForward size={14} />
              </button>
              <span className="ml-0.5 text-[10px] tabular-nums text-zinc-300 sm:text-[11px]">
                {fmtTc(t)}{" "}
                <span className="hidden text-zinc-500 sm:inline">
                  | {fmtTc(dur)}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={applySmartEnhance}
                title="Auto Color Enhance"
                className="rounded-md bg-zinc-800 p-1.5 text-cyan-400 hover:bg-zinc-700"
              >
                <Wand2 size={14} />
              </button>
              <button
                type="button"
                onClick={() => setSnapEnabled((s) => !s)}
                title="Snap to Playhead & Clips"
                className={`rounded-md p-1.5 ${
                  snapEnabled
                    ? "bg-zinc-700 text-emerald-400"
                    : "text-zinc-500 hover:bg-zinc-800"
                }`}
              >
                <Magnet size={14} />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(12, z - 8))}
                title="Zoom Out Timeline"
                className="inline-flex rounded p-1 text-zinc-400 hover:bg-zinc-800"
              >
                <ZoomOut size={14} />
              </button>
              <input
                type="range"
                min={12}
                max={140}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="h-1 w-12 accent-emerald-400 sm:w-20"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(140, z + 8))}
                title="Zoom In Timeline"
                className="inline-flex rounded p-1 text-zinc-400 hover:bg-zinc-800"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                onClick={() => setShowOverlayBox((b) => !b)}
                title="Toggle Canvas Selection Box"
                className={`inline-flex rounded p-1 ${
                  showOverlayBox
                    ? "bg-zinc-700 text-emerald-400"
                    : "text-zinc-500 hover:bg-zinc-800"
                }`}
              >
                <Layers size={14} />
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PROPERTIES PANEL */}
        <aside style={{ width: sizes.right }} className={`relative hidden shrink-0 flex-col border-l border-zinc-800 bg-zinc-900 ${bigPreview ? "" : "lg:flex"}`}>
            <Grip side="right" size={sizes.right} onSize={resize("right")} />
          <div className="border-b border-zinc-800 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-300">
            Properties
          </div>
          <div className="flex-1 overflow-y-auto p-2.5">
            <PropsPanel
              clip={selected}
              textInputRef={textInputRef}
              onLiveNested={liveNested}
              onLivePatch={livePatch}
              onCommitNested={patchNested}
              onCommitPatch={patchClip}
              onCommitSnapshot={commitSnapshot}
            />
          </div>
        </aside>
      </div>

      {showKeys && (
        <KeyframeEditor clip={selected} time={t} onClose={() => setShowKeys(false)}
          onSeek={(x) => { tRef.current = x; setT(x); }}
          onChange={(id, keyframes) => commitClips((p) => p.map((c) => (c.id === id ? { ...c, keyframes } : c)))} />
      )}

      {/* MOBILE BOTTOM BAR */}
      <div className="flex shrink-0 border-t border-zinc-800 bg-zinc-900 lg:hidden">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => {
                setTab(tb.id);
                setMobilePanel((p) =>
                  p === "side" && tab === tb.id ? null : "side"
                );
              }}
              className={`flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[10px] ${
                mobilePanel === "side" && tab === tb.id
                  ? "text-emerald-400"
                  : "text-zinc-500"
              }`}
            >
              <Icon size={16} />
              {tb.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() =>
            setMobilePanel((p) => (p === "props" ? null : "props"))
          }
          className={`flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[10px] ${
            mobilePanel === "props" ? "text-emerald-400" : "text-zinc-500"
          }`}
        >
          <Settings2 size={16} />
          Props
        </button>
      </div>

      {mobilePanel === "side" && (
        <div className="fixed inset-x-0 bottom-0 z-[120] max-h-[65dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-zinc-700 bg-zinc-900 p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-2xl lg:hidden">
          <button type="button" onClick={() => setMobilePanel(null)} className="sticky top-0 z-10 mb-2 w-full rounded-lg bg-zinc-800 py-2 text-xs font-semibold text-emerald-300">
            Close
          </button>
          <SidePanel
            tab={tab}
            assets={assets}
            tool={tool}
            hasSelection={!!selected}
            onImport={() => fileRef.current?.click()}
            onImportAudio={() => audioRef.current?.click()}
            onAddText={(txt) => addText(txt)}
            onAddAsset={(a) => addAssetToTimeline(a, null, false)}
            onAddAssetNewLayer={(a) => addAssetToTimeline(a, null, true)}
            onDeleteAsset={deleteAsset}
            onFlipH={doFlipH}
            onFlipV={doFlipV}
            onRotate={doRotate}
            onMute={doMute}
            onCrop={toggleCrop}
            onReset={doReset}
            onDuplicate={duplicateSelected}
            onSplit={splitAtPlayhead}
            onDelete={deleteSelected}
            onEnhance={applySmartEnhance}
            toast={toast_}
          />
        </div>
      )}

      {mobilePanel === "props" && (
        <div className="fixed inset-x-0 bottom-0 z-[120] max-h-[65dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-zinc-700 bg-zinc-900 p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-2xl lg:hidden">
          <button type="button" onClick={() => setMobilePanel(null)} className="sticky top-0 z-10 mb-2 w-full rounded-lg bg-zinc-800 py-2 text-xs font-semibold text-emerald-300">
            Close
          </button>
          <PropsPanel
            clip={selected}
            textInputRef={textInputRef}
            onLiveNested={liveNested}
            onLivePatch={livePatch}
            onCommitNested={patchNested}
            onCommitPatch={patchClip}
            onCommitSnapshot={commitSnapshot}
          />
        </div>
      )}

      {/* MULTI-LAYER TIMELINE FOOTER */}
      <footer style={{ height: `min(${sizes.bottom}px, 65dvh)` }}
        className={`relative shrink-0 flex-col border-t border-zinc-800 bg-zinc-900 text-zinc-100 ${bigPreview ? "hidden" : "flex"}`}>
        <Grip side="top" size={sizes.bottom} onSize={resize("bottom")} />
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-2 py-1 text-[11px] sm:px-2.5">
          <div className="flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap [&>*]:shrink-0">
            <button
              type="button"
              onClick={() => createLayerTrack("video")}
              className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-zinc-700 sm:px-2"
            >
              <Plus size={11} /> Video
            </button>
            <button
              type="button"
              onClick={() => createLayerTrack("overlay")}
              className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-amber-300 hover:bg-zinc-700 sm:px-2"
            >
              <Plus size={11} /> Text
            </button>
            <button
              type="button"
              onClick={() => createLayerTrack("audio")}
              className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-indigo-300 hover:bg-zinc-700 sm:px-2"
            >
              <Plus size={11} /> Audio
            </button>
            <select value="" aria-label="Transition" onChange={(e) => setLook({ transition: e.target.value === "None" ? null : { type: e.target.value, dur: 0.8 } })}
              className="rounded border border-zinc-700 bg-zinc-800 py-0.5 text-[10px] text-zinc-200">
              <option value="" disabled>Transition</option>
              <option disabled>— Between two clips —</option>
              {BLENDS.map((x) => <option key={x}>{x}</option>)}
              <option disabled>— Clip entrance —</option>
              {["None", "Fade", "Wipe", "Slide Left", "Slide Right", "Slide Up", "Slide Down", "Zoom In", "Zoom Out", "Blur", "Spin"].map((x) => <option key={x}>{x}</option>)}
            </select>
            <select value="" aria-label="Effect" onChange={(e) => setLook({ effect: e.target.value })}
              className="rounded border border-zinc-700 bg-zinc-800 py-0.5 text-[10px] text-zinc-200">
              <option value="" disabled>Effect</option>
              {["None", "Blur", "Black & White", "Vintage", "Cinematic", "Glow"].map((x) => <option key={x}>{x}</option>)}
            </select>
            <button type="button" onClick={removeSilence}
              className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200 hover:bg-zinc-700">
              Cut silences
            </button>
            <select value="" aria-label="Sticker" onChange={(e) => addSticker(e.target.value)}
              className="rounded border border-zinc-700 bg-zinc-800 py-0.5 text-[10px] text-zinc-200">
              <option value="" disabled>+ Sticker</option>
              {["😀", "😂", "😍", "🔥", "👍", "❤️", "⭐", "🎉", "👑", "💯", "✅", "➡️", "⚡", "🎬", "📌"].map((x) => <option key={x}>{x}</option>)}
            </select>
            <button type="button" onClick={autoSubtitles}
              className="rounded border border-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              AI subtitles
            </button>
            <select value="" aria-label="Title template" onChange={(e) => addTemplate(e.target.value)}
              className="rounded border border-zinc-700 bg-zinc-800 py-0.5 text-[10px] text-zinc-200">
              <option value="" disabled>+ Title</option>
              {["Intro title", "Lower third", "Subtitle", "Outro"].map((x) => <option key={x}>{x}</option>)}
            </select>
            <button type="button" aria-pressed={duck} title="Lower music and video sound while a voiceover plays"
              onClick={() => setDuck((v) => !v)}
              className={`rounded border px-1.5 py-0.5 text-[10px] ${duck ? "border-emerald-500 text-emerald-300" : "border-zinc-700 text-zinc-300"}`}>
              Auto duck {duck ? "ON" : "OFF"}
            </button>
            <select value="" aria-label="Transition length" onChange={(e) => commitClips((p) => p.map((c) =>
                sel.includes(c.id) && c.transition ? { ...c, transition: { ...c.transition, dur: Number(e.target.value) } } : c))}
              className="rounded border border-zinc-700 bg-zinc-800 py-0.5 text-[10px] text-zinc-200">
              <option value="" disabled>Length</option>
              {[0.3, 0.5, 0.8, 1.2, 2].map((x) => <option key={x} value={x}>{x}s</option>)}
            </select>
            {[["◇ Keyframes", () => setShowKeys((v) => !v)], [recording ? "■ Stop recording" : "● Voiceover", toggleVoice],
              ["Freeze frame", freezeFrame], ["✂ Split", splitAtPlayhead], ["Ripple delete", rippleDelete], ["Hide/show track", () => editTrack("hide")],
              ["Rename track", () => editTrack("rename")], ["Delete track", () => editTrack("delete")],
              ["Export SRT", exportSrt], ["Solo track", () => editTrack("solo")],
              ["+ Marker", () => setMarkers((p) => [...new Set([...p, Math.round(tRef.current * 10) / 10])].sort((a, b) => a - b))],
              ...markers.map((m) => [`◆ ${m}s`, () => { tRef.current = m; setT(m); }]),
              ...(markers.length ? [["Clear markers", () => setMarkers([])]] : [])].map(([label, run]) => (
              <button key={label} type="button" onClick={run}
                className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200 hover:bg-zinc-700">
                {label}
              </button>
            ))}
            <label className="cursor-pointer rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-200 hover:bg-zinc-700">
              Import SRT
              <input type="file" accept=".srt" className="hidden"
                onChange={(e) => { importSrt(e.target.files[0]); e.target.value = ""; }} />
            </label>
          </div>
          <span className="truncate text-[10px] text-zinc-500">
            {tracks.find((tr) => tr.id === activeTrackId)?.name || "V1"} •{" "}
            {snapEnabled ? "Snap ON" : "Snap OFF"} • {clips.length} clips
          </span>
        </div>

        <div
          ref={tlRef}
          className="relative flex-1 overflow-auto touch-pan-x"
          onPointerDown={(e) => {
            if (e.target.closest("[data-clip]")) return;
            scrub(e.clientX);
            const move = (ev) => scrub(ev.clientX);
            const up = () => {
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", up);
            };
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
          }}
        >
          <div
            className="sticky top-0 z-[5] h-5 border-b border-zinc-800 bg-zinc-900"
            style={{ width: Math.max(px(dur) + 160, 480) }}
          >
            {Array.from(
              {
                length:
                  Math.ceil(dur / (zoom >= 70 ? 1 : zoom >= 35 ? 2 : 5)) + 3,
              },
              (_, i) => {
                const step = zoom >= 70 ? 1 : zoom >= 35 ? 2 : 5;
                const sec = i * step;
                return (
                  <div
                    key={sec}
                    className="absolute top-0 h-full border-l border-zinc-800 pl-1 text-[9px] leading-5 text-zinc-500"
                    style={{ left: px(sec) + 104 }}
                  >
                    {fmt(sec).slice(0, 5)}
                  </div>
                );
              }
            )}
          </div>

          <div style={{ width: Math.max(px(dur) + 160, 480) }}>
            {tracks.map((track, idx) => {
              const isActiveTrack = activeTrackId === track.id;
              return (
                <div
                  key={track.id}
                  ref={(el) => {
                    trackRowRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveTrackId(track.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveTrackId(track.id);
                    if (e.dataTransfer.files?.length) {
                      importFiles(e.dataTransfer.files, track.id, false);
                    }
                  }}
                  className={`relative flex border-b border-zinc-800 ${
                    isActiveTrack ? "bg-zinc-900/90" : "bg-zinc-950/60"
                  }`}
                  style={{ height: track.height }}
                >
                  <div
                    className={`sticky left-0 z-[4] flex w-[104px] shrink-0 items-center justify-between gap-1 border-r border-zinc-800 px-1.5 text-[10px] ${
                      isActiveTrack
                        ? "bg-zinc-800 text-emerald-300"
                        : "bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTrackMute(track.id);
                      }}
                      title="Mute/Unmute Layer"
                      className="rounded p-0.5 text-zinc-400 hover:bg-zinc-700"
                    >
                      {track.muted ? (
                        <VolumeX size={12} />
                      ) : (
                        <Volume2 size={12} />
                      )}
                    </button>
                    <button type="button" aria-pressed={!!track.locked}
                      title={track.locked ? "Unlock layer" : "Lock layer"}
                      onClick={(e) => {
                        e.stopPropagation();
                        setTracks((p) => p.map((x) => (x.id === track.id ? { ...x, locked: !x.locked } : x)));
                      }}
                      className={`rounded p-0.5 text-[11px] leading-none hover:bg-zinc-700 ${track.locked ? "text-amber-300" : "text-zinc-500"}`}>
                      {track.locked ? "🔒" : "🔓"}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTrackId(track.id);
                        if (track.type === "overlay") {
                          addText(undefined, track.id);
                        } else {
                          fileRef.current?.click();
                        }
                      }}
                      title="Add / Edit in Layer"
                      className="flex h-5 w-5 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-700"
                    >
                      <Pencil size={11} />
                    </button>
                    <span className="truncate text-[9px]">
                      {track.name.replace(" Layer", "")}
                    </span>
                  </div>

                  <div className="relative flex-1">
                    {clips
                      .filter((c) => c.trackId === track.id)
                      .map((clip) => {
                        const asset = assets.find((a) => a.id === clip.assetId);
                        const on = sel.includes(clip.id);
                        const clipWidth = Math.max(px(clip.duration), 24);
                        const tileCount =
                          asset?.thumbnail && clip.type !== "audio"
                            ? Math.min(8, Math.max(1, Math.ceil(clipWidth / 44)))
                            : 0;

                        const bg =
                          clip.type === "audio"
                            ? "from-indigo-900 to-indigo-950 border-indigo-500/30"
                            : clip.type === "text"
                              ? "from-amber-900 to-amber-950 border-amber-500/30"
                              : "from-emerald-900 to-emerald-950 border-emerald-500/30";

                        return (
                          <div
                            key={clip.id}
                            data-clip
                            onClick={(e) => {
                              e.stopPropagation();
                            if (e.shiftKey || e.ctrlKey || e.metaKey) return;
                            selectClipAndOpenEditor(clip);
                          }}
                          onDoubleClick={(e) => {
                              e.stopPropagation();
                              if (clip.type === "text") {
                                selectClipAndOpenEditor(clip);
                              }
                            }}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              if (trackIsLocked(clip.trackId)) { setSel([clip.id]); setActiveTrackId(clip.trackId); toast_("This track is locked"); return; }
                            if (e.shiftKey || e.ctrlKey || e.metaKey) {
                              setSel((p) => p.includes(clip.id) ? p.filter((x) => x !== clip.id) : [...p, clip.id]);
                              return;
                            }
                            setSel([clip.id]);
                            setActiveTrackId(clip.trackId);
                              const startX = e.clientX;
                              const origStart = clip.start;
                              const origTrack = clip.trackId;
                              const move = (ev) => {
                                const rawStart =
                                  origStart + (ev.clientX - startX) / zoom;
                                const nextStart = applySnap(rawStart, clip.id);
                                const nextTrack = findTrackAtClientY(
                                  ev.clientY,
                                  origTrack
                                );
                                setActiveTrackId(nextTrack);
                                livePatch(clip.id, {
                                  start: nextStart,
                                  trackId: nextTrack,
                                });
                              };
                              const up = () => {
                                setSnapLineSec(null);
                                window.removeEventListener("pointermove", move);
                                window.removeEventListener("pointerup", up);
                                commitSnapshot();
                              };
                              window.addEventListener("pointermove", move);
                              window.addEventListener("pointerup", up);
                            }}
                            className={`group absolute top-1 bottom-1 flex cursor-grab items-center overflow-hidden rounded-md border bg-gradient-to-br text-[10px] text-white active:cursor-grabbing touch-none ${bg} ${
                              on ? "ring-1 ring-emerald-400" : ""
                            }`}
                            style={{
                              left: px(clip.start),
                              width: clipWidth,
                            }}
                          >
                          {clip.type === "audio" && assets.find((a) => a.id === clip.assetId) && (
                            <Waveform url={assets.find((a) => a.id === clip.assetId).url}
                              from={clip.trimIn || 0} length={clip.duration * (clip.speed || 1)}
                              total={assets.find((a) => a.id === clip.assetId).duration} />
                          )}
                          {[...new Set(Object.values(clip.keyframes || {}).flat().map((k) => k.time))]
                            .filter((x) => x >= 0 && x <= clip.duration)
                            .map((x) => (
                              <span key={x} data-diamond className="pointer-events-none absolute bottom-0 z-10 -ml-1 text-[10px] text-amber-300"
                                style={{ left: px(x) }}>◆</span>
                            ))}
                            <span
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                if (trackIsLocked(clip.trackId)) return;
                                const startX = e.clientX;
                                const origStart = clip.start;
                                const origDur = clip.duration;
                                const origTrimIn = clip.trimIn || 0;
                                const speed = clip.speed || 1;
                                const move = (ev) => {
                                  const deltaSec = (ev.clientX - startX) / zoom;
                                  const minStart = clip.type === "video" || clip.type === "audio"
                                  ? Math.max(0, origStart - origTrimIn / speed) : 0;
                                const nextStart = Math.max(minStart,
                                  Math.min(origStart + origDur - 0.2, origStart + deltaSec));
                                  const diff = nextStart - origStart;
                                  const nextDur = Math.max(0.2, origDur - diff);
                                  const nextTrimIn = Math.max(
                                    0,
                                    origTrimIn + diff * speed
                                  );
                                  livePatch(clip.id, {
                                    start: nextStart,
                                    duration: nextDur,
                                    trimIn: nextTrimIn,
                                  });
                                };
                                const up = () => {
                                  window.removeEventListener(
                                    "pointermove",
                                    move
                                  );
                                  window.removeEventListener("pointerup", up);
                                  commitSnapshot();
                                };
                                window.addEventListener("pointermove", move);
                                window.addEventListener("pointerup", up);
                              }}
                              className="absolute left-0 top-0 bottom-0 z-10 w-2 cursor-ew-resize bg-white/0 hover:bg-emerald-400/60"
                            />

                            {tileCount > 0 && (
                              <div className="pointer-events-none flex h-full w-full">
                                {Array.from({ length: tileCount }, (_, i) => (
                                  <img
                                    key={i}
                                    src={asset.thumbnail}
                                    alt=""
                                    draggable={false}
                                    className="h-full min-w-[44px] flex-1 object-cover opacity-80"
                                  />
                                ))}
                              </div>
                            )}

                            <span className="relative z-[2] truncate rounded bg-zinc-950/70 px-1.5 py-0.5">
                              {clip.type === "text"
                                ? clip.text?.content?.slice(0, 16) || "Text"
                                : asset?.name?.slice(0, 14) || clip.type}{" "}
                              <span className="text-[9px] text-emerald-300">
                                ({clip.duration.toFixed(1)}s)
                              </span>
                            </span>

                            <span
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                if (trackIsLocked(clip.trackId)) return;
                                const startX = e.clientX;
                                const origDur = clip.duration;
                                const move = (ev) => {
                                  const deltaSec = (ev.clientX - startX) / zoom;
                                  livePatch(clip.id, {
                                    duration: Math.max(0.2, Math.min(origDur + deltaSec,
                                    clip.type === "video" || clip.type === "audio"
                                      ? (clip.sourceDuration - (clip.trimIn || 0)) / (clip.speed || 1)
                                      : Infinity)),
                                  });
                                };
                                const up = () => {
                                  window.removeEventListener("pointermove", move);
                                  window.removeEventListener("pointerup", up);
                                  commitSnapshot();
                                };
                                window.addEventListener("pointermove", move);
                                window.addEventListener("pointerup", up);
                              }}
                              className="absolute right-0 top-0 bottom-0 z-10 w-2 cursor-ew-resize bg-white/0 hover:bg-emerald-400/60"
                            />
                          </div>
                        );
                      })}
                  </div>
                </div>
              );
            })}
          </div>

          {snapLineSec !== null && (
            <div
              className="pointer-events-none absolute top-0 z-[9] w-0.5 bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.8)]"
              style={{ transform: `translateX(${px(snapLineSec) + 104}px)`, height: 20 + tracks.reduce((n, x) => n + x.height + 1, 0), minHeight: "100%" }}
            />
          )}

          <div
            className="pointer-events-none absolute top-0 z-10"
            style={{ transform: `translateX(${px(t) + 104}px)`, height: 20 + tracks.reduce((n, x) => n + x.height + 1, 0), minHeight: "100%" }}
          >
            <div className="absolute inset-y-0 left-0 w-0.5 -translate-x-px bg-emerald-400" />
            <div
              className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-[4px] bg-emerald-400"
              style={{
                clipPath:
                  "polygon(0 0, 100% 0, 100% 55%, 50% 100%, 0 55%)",
              }}
            />
          </div>
        </div>
      </footer>

      <input
        ref={fileRef}
        type="file"
        accept="video/*,image/*,audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length)
            importFiles(e.target.files, activeTrackId, false);
          e.target.value = "";
        }}
      />
      <input
        ref={audioRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length)
            importFiles(e.target.files, activeTrackId, false);
          e.target.value = "";
        }}
      />

      {exporting && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xs rounded-xl border border-zinc-700 bg-zinc-900 p-5 text-center text-zinc-100">
            <h3 className="mb-3 text-sm font-semibold">Exporting…</h3>
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full bg-emerald-400 transition-all"
                style={{ width: `${expPct}%` }}
              />
            </div>
            <p className="text-xs text-zinc-500">{expMsg}</p>
            <p className="mt-1 text-[11px] text-amber-300">Export runs in real time. Keep this tab open and visible, or frames can be dropped.</p>
            <button type="button" onClick={() => { cancelRef.current = true; }}
              className="mt-3 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-1.5 text-xs text-zinc-200 hover:bg-zinc-700">
              Cancel export
            </button>
          </div>
        </div>
      )}

      {countdown > 0 && (
        <div className="absolute inset-0 z-[250] flex items-center justify-center bg-black/60 text-7xl font-bold text-white">
          {countdown}
        </div>
      )}
      {recording && (
        <button type="button" onClick={toggleVoice}
          className="absolute left-1/2 top-14 z-[250] -translate-x-1/2 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white shadow-xl">
          ● Recording {recTime}s · Tap to stop
        </button>
      )}
      {bigPreview && (
        <input type="range" aria-label="Preview position" min={0} step={0.05} value={Math.min(t, durRef.current)} max={durRef.current}
          onChange={(e) => { const v = Number(e.target.value); tRef.current = v; setT(v); }}
          className="mx-4 my-2 shrink-0 accent-emerald-500" />
      )}
      {aiStatus && (
        <div className="absolute left-1/2 top-14 z-[245] flex -translate-x-1/2 items-center gap-3 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs text-zinc-100 shadow-xl">
          {aiStatus}
          <button type="button" className="rounded bg-zinc-800 px-2 py-1" onClick={() => aiAbort.current?.abort()}>Cancel</button>
        </div>
      )}
      {showKeysHelp && (
        <div className="absolute inset-0 z-[240] flex items-center justify-center bg-black/70 p-3" onClick={() => setShowKeysHelp(false)}>
          <div className="w-full max-w-xs space-y-1 rounded-xl border border-zinc-700 bg-zinc-900 p-4 text-xs text-zinc-200" onClick={(e) => e.stopPropagation()}>
            <p className="mb-2 text-sm font-semibold">Keyboard shortcuts</p>
            {[["Space", "Play / pause"], ["S", "Split at playhead"], ["Delete", "Delete selected clips"],
              ["Ctrl + Z", "Undo"], ["Ctrl + Shift + Z", "Redo"], ["Ctrl + D", "Duplicate clip"],
              ["Shift + click", "Select more clips"]].map(([k, d]) => (
              <div key={k} className="flex justify-between gap-3"><kbd className="rounded bg-zinc-800 px-1.5">{k}</kbd><span>{d}</span></div>
            ))}
            <button type="button" className="mt-3 w-full rounded bg-zinc-800 py-1.5" onClick={() => setShowKeysHelp(false)}>Close</button>
          </div>
        </div>
      )}
      {showProjects && (
        <ProjectPanel pid={pid} index={index} setIndex={setIndex} name={name} setName={setName}
          ask={ask} toast={toast_} onClose={() => setShowProjects(false)} />
      )}
      {dialog && (
        <div className="absolute inset-0 z-[260] flex items-center justify-center bg-black/70 p-4">
          <form className="w-full max-w-xs space-y-3 rounded-xl border border-zinc-700 bg-zinc-900 p-4"
            onSubmit={(e) => { e.preventDefault(); answer(dialog.value === undefined ? true : e.target.elements.v.value); }}>
            <p className="text-sm text-zinc-100">{dialog.title}</p>
            {dialog.value !== undefined && (
              <input name="v" autoFocus defaultValue={dialog.value} aria-label={dialog.title}
                className="w-full rounded border border-zinc-700 bg-zinc-800 px-2 py-1.5 text-sm text-zinc-100" />
            )}
            <div className="flex justify-end gap-2 text-xs">
              <button type="button" onClick={() => answer(null)} className="rounded bg-zinc-800 px-3 py-1.5 text-zinc-200">No, go back</button>
              <button type="submit" className="rounded bg-emerald-500 px-3 py-1.5 font-semibold text-zinc-950">Yes</button>
            </div>
          </form>
        </div>
      )}

      <Toast msg={toastMsg} clear={() => setToastMsg("")} />
    </div>
  );
}
