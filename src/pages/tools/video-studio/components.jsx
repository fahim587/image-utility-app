import React, { useEffect, useRef, useState } from "react";
import { safeNum, readJson } from "./utils.js";
import { draftKeyOf, markKeyOf, assetIdOf, projectRows, putMedia, dropMedia, makeBackup, readBackup } from "./projects.js";

export function Toast({ msg, clear }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(clear, 2600);
    return () => clearTimeout(t);
  }, [msg, clear]);
  if (!msg) return null;
  return (
    <div className="fixed bottom-5 left-1/2 z-[300] -translate-x-1/2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-100 shadow-xl">
      {msg}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, onCommit }) {
  const safeVal = safeNum(value, min);
  return (
    <div className="mb-2.5 flex items-center gap-2">
      <span className="w-16 shrink-0 text-[11px] text-zinc-400">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={safeVal}
        onChange={(e) => onChange(safeNum(e.target.value, safeVal))}
        onPointerUp={() => onCommit?.()}
        onKeyUp={() => onCommit?.()}
        className="h-1.5 flex-1 touch-none cursor-pointer appearance-none rounded-full bg-zinc-700 accent-emerald-400 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-950 [&::-webkit-slider-thumb]:bg-emerald-400"
      />
      <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-zinc-500">
        {step < 1 ? safeVal.toFixed(2) : Math.round(safeVal)}
      </span>
    </div>
  );
}

export function ToolBtn({ icon: Icon, label, onClick, active, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs transition ${
        active
          ? "bg-zinc-700 text-emerald-400"
          : "bg-zinc-800/70 text-zinc-200 hover:bg-zinc-800"
      } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
    >
      <Icon size={15} className="text-emerald-400/90" />
      <span className="flex-1">{label}</span>
    </button>
  );
}

export class CrashGuard extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("VideoStudio crashed", error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-3 bg-zinc-950 p-6 text-center text-zinc-100">
        <p className="text-lg font-semibold">The editor hit a problem</p>
        <p className="max-w-sm text-sm text-zinc-400">Your project was saved automatically. Reload the editor to continue.</p>
        <button type="button" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950"
          onClick={() => this.setState({ failed: false })}>Reload editor</button>
      </div>
    );
  }
}

export function Grip({ side, size, onSize }) {
  const start = (e) => {
    e.preventDefault();
    const x = e.clientX, y = e.clientY;
    const move = (ev) => {
      const d = side === "left" ? ev.clientX - x : side === "right" ? x - ev.clientX : y - ev.clientY;
      const limit = side === "top" ? [120, window.innerHeight * 0.65] : [180, window.innerWidth * 0.35];
      onSize(Math.round(Math.min(limit[1], Math.max(limit[0], size + d))));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const place = { left: "right-0 top-0 h-full w-1.5 cursor-col-resize", right: "left-0 top-0 h-full w-1.5 cursor-col-resize",
    top: "left-0 top-0 h-1.5 w-full cursor-row-resize" }[side];
  return <div data-grip={side} title="Drag to resize" onPointerDown={start}
    className={`absolute z-30 touch-none bg-zinc-700/40 hover:bg-emerald-500 ${place}`} />;
}

export function ProjectPanel({ pid, index, setIndex, name, setName, ask, toast, onClose }) {
  const [, refresh] = useState(0);
  const nameOf = (id) => (id === pid ? name : readJson(draftKeyOf(id), {}).name || "Untitled");
  const newId = () => `p${Date.now().toString(36)}`;

  const create = () => {
    const id = newId();
    try {
      localStorage.setItem(draftKeyOf(id), JSON.stringify({ name: `Project ${index.ids.length + 1}` }));
      setIndex({ current: id, ids: [...index.ids, id] });
    } catch { toast("Browser storage is full"); }
  };
  const rename = async (id) => {
    const next = (await ask("Project name", nameOf(id)))?.trim();
    if (!next) return;
    if (id === pid) setName(next);
    else localStorage.setItem(draftKeyOf(id), JSON.stringify({ ...readJson(draftKeyOf(id), {}), name: next }));
    refresh((n) => n + 1);
  };
  const duplicate = async (id) => {
    const copy = newId();
    try {
      for (const row of await projectRows(id)) await putMedia(copy, assetIdOf(row), row.file);
      localStorage.setItem(draftKeyOf(copy),
        JSON.stringify({ ...readJson(draftKeyOf(id), {}), name: `${nameOf(id)} copy` }));
      localStorage.setItem(markKeyOf(copy), JSON.stringify(readJson(markKeyOf(id), [])));
      setIndex({ ...index, ids: [...index.ids, copy] });
      toast("Project duplicated");
    } catch {
      dropMedia(copy).catch(() => {});
      toast("Could not duplicate: storage may be full");
    }
  };
  const remove = async (id) => {
    if (index.ids.length < 2) return toast("Keep at least one project");
    if (!(await ask(`Delete "${nameOf(id)}" and its media?`))) return;
    const ids = index.ids.filter((x) => x !== id);
    await dropMedia(id).catch(() => {});
    setIndex({ current: id === index.current ? ids[0] : index.current, ids });
    // the open project rewrites its draft until it unmounts, so remove it afterwards
    setTimeout(() => {
      localStorage.removeItem(draftKeyOf(id));
      localStorage.removeItem(markKeyOf(id));
    }, 100);
  };

  const backup = async (id) => {
    try {
      const blob = await makeBackup(id, nameOf(id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${nameOf(id).replace(/[^\w-]+/g, "_")}.googiz`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch { toast("Could not create the backup"); }
  };
  const restore = async (file) => {
    if (!file) return;
    const id = newId();
    try {
      const data = await readBackup(file);
      for (const f of data.files) await putMedia(id, f.id, f.file);
      const draft = data.draft ? JSON.parse(data.draft) : {};
      localStorage.setItem(draftKeyOf(id), JSON.stringify({ ...draft, name: `${data.name || "Project"} (restored)` }));
      if (data.markers) localStorage.setItem(markKeyOf(id), data.markers);
      setIndex({ current: id, ids: [...index.ids, id] });
    } catch (err) {
      dropMedia(id).catch(() => {});
      toast(err.message || "Could not restore this file");
    }
  };

  const b = "rounded bg-zinc-800 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700";
  return (
    <div className="absolute inset-0 z-[240] flex items-center justify-center bg-black/70 p-3">
      <div className="max-h-full w-full max-w-md space-y-2 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-900 p-3">
        <div className="flex items-center gap-2">
          <p className="mr-auto text-sm font-semibold text-zinc-100">Projects (saved on this device)</p>
          <button type="button" className={b} onClick={create}>+ New</button>
          <label className={`${b} cursor-pointer`}>
            Restore file
            <input type="file" accept=".googiz" className="hidden"
              onChange={(e) => { restore(e.target.files[0]); e.target.value = ""; }} />
          </label>
          <button type="button" className={b} onClick={onClose}>Close</button>
        </div>
        {index.ids.map((id) => (
          <div key={id} data-project className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 p-2">
            <span className="mr-auto truncate text-xs text-zinc-100">{nameOf(id)}{id === pid ? " (open)" : ""}</span>
            <button type="button" className={b} disabled={id === pid}
              onClick={() => setIndex({ ...index, current: id })}>Open</button>
            <button type="button" className={b} onClick={() => rename(id)}>Rename</button>
            <button type="button" className={b} onClick={() => duplicate(id)}>Duplicate</button>
            <button type="button" className={b} onClick={() => backup(id)}>Back up</button>
            <button type="button" className={b} onClick={() => remove(id)}>Delete</button>
          </div>
        ))}
        <p className="text-[10px] text-zinc-500">Changes save automatically on this device only. Use Back up to keep a copy as a file.</p>
      </div>
    </div>
  );
}

const KF_PROPS = {
  x: [-640, 640, 1, 0], y: [-640, 640, 1, 0], scale: [0.1, 4, 0.05, 1],
  rotation: [-180, 180, 1, 0], opacity: [0, 1, 0.05, 1], volume: [0, 2, 0.05, 1],
};

const kfBtn = "rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] text-zinc-200";

export function KeyframeEditor({ clip, time, onChange, onSeek, onClose }) {
  const [prop, setProp] = useState("scale");
  const lane = useRef(null);
  if (!clip)
    return (
      <div className="fixed inset-x-2 bottom-2 z-[130] rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-xs">
        Select a clip first. <button className={kfBtn} onClick={onClose}>Close</button>
      </div>
    );
  const [min, max, step, base] = KF_PROPS[prop];
  const list = clip.keyframes?.[prop] || [];
  const rel = Math.round(Math.min(clip.duration, Math.max(0, time - clip.start)) * 100) / 100;
  const here = list.find((k) => Math.abs(k.time - rel) < 0.05);
  const fallback = prop === "volume" ? clip.volume ?? 1 : clip.transform?.[prop] ?? base;
  const previous = [...list].reverse().find((k) => k.time <= rel);
  const value = here?.value ?? previous?.value ?? list[0]?.value ?? fallback;
  const save = (next) =>
    onChange(clip.id, { ...clip.keyframes, [prop]: [...next].sort((a, b) => a.time - b.time) });
  const put = (patch) =>
    save([...list.filter((k) => k !== here), { time: rel, value, ease: "easeInOut", ...here, ...patch }]);

  const drag = (e, key) => {
    e.preventDefault();
    const box = lane.current.getBoundingClientRect();
    const at = (x) => Math.round(Math.min(1, Math.max(0, (x - box.left) / box.width)) * clip.duration * 100) / 100;
    const startX = e.clientX;
    const up = (ev) => {
      window.removeEventListener("pointerup", up);
      if (Math.abs(ev.clientX - startX) < 4) return onSeek(clip.start + key.time);
      save(list.map((k) => (k === key ? { ...k, time: at(ev.clientX) } : k)));
      onSeek(clip.start + at(ev.clientX));
    };
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="fixed inset-x-2 bottom-2 z-[130] mx-auto max-w-xl space-y-2 rounded-xl border border-zinc-700 bg-zinc-900 p-3 shadow-2xl">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Property" className={kfBtn} value={prop} onChange={(e) => setProp(e.target.value)}>
          {Object.keys(KF_PROPS).map((p) => <option key={p}>{p}</option>)}
        </select>
        <button className={kfBtn} onClick={() => put({})}>Add keyframe</button>
        <button className={kfBtn} disabled={!here} onClick={() => save(list.filter((k) => k !== here))}>Delete</button>
        <select aria-label="Easing" className={kfBtn} disabled={!here} value={here?.ease || "easeInOut"}
          onChange={(e) => put({ ease: e.target.value })}>
          {["linear", "easeIn", "easeOut", "easeInOut"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <button className={`${kfBtn} ml-auto`} onClick={onClose}>Close</button>
      </div>
      <label className="flex items-center gap-2 text-[11px] text-zinc-400">
        Value
        <input aria-label="Value" type="range" className="flex-1" min={min} max={max} step={step} value={value}
          onChange={(e) => put({ value: Number(e.target.value) })} />
        <span className="w-10">{value}</span>
      </label>
      <div ref={lane} className="relative mx-2 h-7 touch-none rounded bg-zinc-800">
        <span className="absolute top-0 h-full w-px bg-emerald-400" style={{ left: `${(rel / clip.duration) * 100}%` }} />
        {list.filter((k) => k.time >= 0 && k.time <= clip.duration).map((k) => (
          <button key={k.time} aria-label={`Keyframe at ${k.time}s`} onPointerDown={(e) => drag(e, k)}
            className="absolute top-1 -ml-2 text-base leading-5 text-amber-300"
            style={{ left: `${(k.time / clip.duration) * 100}%` }}>◆</button>
        ))}
      </div>
      <p className="text-[10px] text-zinc-500">
        Move the playhead, then set a value. Drag a diamond to move it. A keyframed property overrides its normal slider.
      </p>
    </div>
  );
}

export function Waveform({ url, from, length, total }) {
  const [peaks, setPeaks] = useState([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!Offline) return;
      let buffer = null;
      try {
        const blob = await (await fetch(url)).blob();
        if (blob.size > 40 * 1024 * 1024) return; // too large to decode safely
        buffer = await blob.arrayBuffer();
        // decoding at 8 kHz keeps the sample data small
        const data = (await new Offline(1, 1, 8000).decodeAudioData(buffer)).getChannelData(0);
        const size = Math.floor(data.length / 400);
        const out = Array.from({ length: 400 }, (_, i) => {
          let m = 0;
          for (let j = i * size; j < (i + 1) * size; j += 4) m = Math.max(m, Math.abs(data[j]));
          return m;
        });
        if (alive) setPeaks(out);
      } catch {
        /* no decodable audio: show no waveform */
      } finally {
        buffer = null;
      }
    })();
    return () => { alive = false; };
  }, [url]);
  const span = total || length;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="none"
      viewBox={`${(from / span) * 400} 0 ${(length / span) * 400} 2`}>
      {peaks.map((p, i) => <rect key={i} x={i} y={1 - p} width="0.6" height={p * 2} fill="#a5b4fc" />)}
    </svg>
  );
}
