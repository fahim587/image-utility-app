import React from "react";
import { Crop, AlignLeft, AlignCenter, AlignRight, Bold } from "lucide-react";
import { FILTER_PRESETS, KEY_DEFAULT, MASK_DEFAULT } from "./constants.js";
import { safeNum } from "./utils.js";
import { newCrop } from "./clips.js";
import { loadFont } from "./render.js";
import { Slider } from "./components.jsx";

export function PropsPanel({
  clip,
  textInputRef,
  onLiveNested,
  onLivePatch,
  onCommitNested,
  onCommitPatch,
  onCommitSnapshot,
}) {
  if (!clip)
    return (
      <p className="py-10 text-center text-xs text-zinc-600">
        Select a clip on the timeline
      </p>
    );

  const isText = clip.type === "text";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-wide text-zinc-500">
        <span>{clip.type} layer</span>
        {clip.sourceDuration ? (
          <span className="text-emerald-400">
            Orig: {clip.sourceDuration.toFixed(1)}s
          </span>
        ) : null}
      </div>

      <div className="mb-3 flex gap-2">
        <div className="flex-1">
          <label className="mb-0.5 block text-[10px] text-zinc-500">Start</label>
          <input
            type="number"
            step={0.1}
            min={0}
            value={Number(safeNum(clip.start, 0).toFixed(2))}
            onChange={(e) =>
              onCommitPatch(clip.id, {
                start: Math.max(0, safeNum(e.target.value, clip.start)),
              })
            }
            className="w-full rounded border border-zinc-700 bg-zinc-800 px-1.5 py-1 text-xs outline-none focus:border-emerald-500/40"
          />
        </div>
        <div className="flex-1">
          <label className="mb-0.5 block text-[10px] text-zinc-500">
            Duration
          </label>
          <input
            type="number"
            step={0.1}
            min={0.1}
            value={Number(safeNum(clip.duration, 1).toFixed(2))}
            onChange={(e) =>
              onCommitPatch(clip.id, {
                duration: Math.max(0.1, safeNum(e.target.value, clip.duration)),
              })
            }
            className="w-full rounded border border-zinc-700 bg-zinc-800 px-1.5 py-1 text-xs outline-none focus:border-emerald-500/40"
          />
        </div>
      </div>

      {!isText && (
        <>
          <div className="mb-3">
            <div className="mb-1 text-[11px] font-medium text-zinc-400">
              Speed & Audio
            </div>
            <Slider
              label="Speed"
              value={clip.speed}
              min={0.25}
              max={4}
              step={0.05}
              onChange={(v) => onLivePatch(clip.id, { speed: v })}
              onCommit={onCommitSnapshot}
            />
            <div className="flex flex-wrap gap-1">
              {[0.5, 1, 1.5, 2, 4].map((x) => (
                <button key={x} type="button" onClick={() => { onLivePatch(clip.id, { speed: x }); setTimeout(onCommitSnapshot, 50); }}
                  className={`rounded px-2 py-1 text-[11px] ${clip.speed === x ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-200"}`}>
                  {x}x
                </button>
              ))}
              <span className="ml-auto self-center text-[11px] text-zinc-500">{clip.duration.toFixed(1)}s long</span>
            </div>
            <Slider
              label="Volume"
              value={clip.volume}
              min={0}
              max={2}
              step={0.01}
              onChange={(v) => onLivePatch(clip.id, { volume: v })}
              onCommit={onCommitSnapshot}
            />
            <label className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={!!clip.muted}
                onChange={(e) =>
                  onCommitPatch(clip.id, { muted: e.target.checked })
                }
                className="accent-emerald-400"
              />
              Muted
            </label>
          </div>
        </>
      )}

      {isText && (() => {
        const tx = clip.text || {};
        const live = (patch) => onLiveNested(clip.id, "text", patch);
        const done = (patch) => onCommitNested(clip.id, "text", patch);
        return (
          <div className="mb-3 space-y-2 rounded-lg border border-zinc-800 p-2.5">
            <p className="text-[10px] font-medium text-amber-300">Text style</p>
            <select aria-label="Font" value={tx.font || "Inter"} onChange={(e) => { loadFont(e.target.value); done({ font: e.target.value }); }}
              className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100">
              {["Inter", "Hind Siliguri", "Noto Sans Bengali", "Georgia", "Courier New", "Impact"].map((f) => <option key={f}>{f}</option>)}
            </select>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-300">
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!tx.bold} onChange={(e) => done({ bold: e.target.checked })} /> Bold</label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!tx.italic} onChange={(e) => done({ italic: e.target.checked })} /> Italic</label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!tx.shadow} onChange={(e) => done({ shadow: e.target.checked })} /> Shadow</label>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              Outline
              <input type="color" aria-label="Outline colour" value={tx.outlineColor || "#000000"} onChange={(e) => done({ outlineColor: e.target.value })} />
            </div>
            <Slider label="Outline width" value={tx.outline || 0} min={0} max={12} step={1} onChange={(v) => live({ outline: v })} onCommit={onCommitSnapshot} />
            <Slider label="Letter spacing" value={tx.spacing || 0} min={-2} max={20} step={0.5} onChange={(v) => live({ spacing: v })} onCommit={onCommitSnapshot} />
            <Slider label="Line height" value={tx.lineHeight || 1.3} min={0.8} max={2.4} step={0.05} onChange={(v) => live({ lineHeight: v })} onCommit={onCommitSnapshot} />
          </div>
        );
      })()}

      {(clip.type === "video" || clip.type === "image") && (() => {
        const key = { ...KEY_DEFAULT, ...clip.chroma };
        const set = (patch, last) => {
          onLivePatch(clip.id, { chroma: { ...key, ...patch } });
          if (last) setTimeout(onCommitSnapshot, 30);
        };
        return (
          <div className="mb-3 rounded-lg border border-zinc-800 p-2.5">
            <label className="mb-2 flex cursor-pointer items-center gap-2 text-[11px] font-medium text-zinc-300">
              <input type="checkbox" checked={key.on} onChange={(e) => set({ on: e.target.checked }, true)} />
              Green screen: make a colour see-through
            </label>
            {key.on && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                  Colour
                  <input type="color" aria-label="Key colour" value={key.color} onChange={(e) => set({ color: e.target.value }, true)} />
                  <button type="button" className="rounded bg-zinc-800 px-2 py-0.5" onClick={() => set({ color: "#00ff00" }, true)}>Green</button>
                  <button type="button" className="rounded bg-zinc-800 px-2 py-0.5" onClick={() => set({ color: "#0000ff" }, true)}>Blue</button>
                </div>
                <Slider label="Similarity" value={key.similarity} min={0.05} max={0.8} step={0.01}
                  onChange={(v) => set({ similarity: v })} onCommit={onCommitSnapshot} />
                <Slider label="Smoothness" value={key.smooth} min={0.01} max={0.5} step={0.01}
                  onChange={(v) => set({ smooth: v })} onCommit={onCommitSnapshot} />
                <Slider label="Spill removal" value={key.spill} min={0} max={1} step={0.05}
                  onChange={(v) => set({ spill: v })} onCommit={onCommitSnapshot} />
                <p className="text-[10px] text-zinc-500">Put this clip on a layer above another clip. Raise Similarity until the colour disappears.</p>
              </div>
            )}
          </div>
        );
      })()}

      {(clip.type === "video" || clip.type === "image") && (() => {
        const mask = { ...MASK_DEFAULT, ...clip.mask };
        const set = (patch) => onLivePatch(clip.id, { mask: { ...mask, ...patch } });
        const done = (patch) => { set(patch); setTimeout(onCommitSnapshot, 30); };
        return (
          <div className="mb-3 space-y-2 rounded-lg border border-zinc-800 p-2.5">
            <label className="flex items-center gap-2 text-[11px] font-medium text-zinc-300">
              Mask shape
              <select aria-label="Mask shape" value={mask.shape} onChange={(e) => done({ shape: e.target.value })}
                className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-xs text-zinc-100">
                <option value="none">None</option><option value="rect">Rectangle</option><option value="circle">Circle</option>
              </select>
            </label>
            {mask.shape !== "none" && (
              <>
                <Slider label="Mask width" value={mask.w} min={0.1} max={1.5} step={0.01} onChange={(v) => set({ w: v })} onCommit={onCommitSnapshot} />
                <Slider label="Mask height" value={mask.h} min={0.1} max={1.5} step={0.01} onChange={(v) => set({ h: v })} onCommit={onCommitSnapshot} />
                <Slider label="Mask left / right" value={mask.x} min={-0.5} max={0.5} step={0.01} onChange={(v) => set({ x: v })} onCommit={onCommitSnapshot} />
                <Slider label="Mask up / down" value={mask.y} min={-0.5} max={0.5} step={0.01} onChange={(v) => set({ y: v })} onCommit={onCommitSnapshot} />
                <Slider label="Soft edge" value={mask.feather} min={0} max={0.2} step={0.005} onChange={(v) => set({ feather: v })} onCommit={onCommitSnapshot} />
              </>
            )}
          </div>
        );
      })()}

      {!isText && clip.type !== "audio" && (
        <div className="mb-3 rounded-lg border border-zinc-800 bg-zinc-800/40 p-2">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
            Filter Presets
          </div>
          <div className="grid grid-cols-2 gap-1">
            {FILTER_PRESETS.map((fp) => (
              <button
                key={fp.id}
                type="button"
                onClick={() => onCommitNested(clip.id, "color", fp.color)}
                className="rounded border border-zinc-700/80 bg-zinc-900 px-2 py-1 text-left text-[10px] text-zinc-200 hover:border-emerald-400/60 hover:text-emerald-300"
              >
                {fp.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-3 rounded-lg border border-zinc-800 p-2">
        <div className="mb-1 text-[11px] font-medium text-zinc-400">
          Fade In / Out
        </div>
        <Slider
          label="Fade In"
          value={clip.fadeIn ?? 0}
          min={0}
          max={3}
          step={0.05}
          onChange={(v) => onLivePatch(clip.id, { fadeIn: v })}
          onCommit={onCommitSnapshot}
        />
        <Slider
          label="Fade Out"
          value={clip.fadeOut ?? 0}
          min={0}
          max={3}
          step={0.05}
          onChange={(v) => onLivePatch(clip.id, { fadeOut: v })}
          onCommit={onCommitSnapshot}
        />
      </div>

      {isText && (
        <div className="mb-3 rounded-lg border border-zinc-800 bg-zinc-800/40 p-2">
          <label className="mb-1 block text-[10px] font-medium text-amber-300">
            Text Content
          </label>
          <textarea
            ref={textInputRef}
            rows={2}
            value={clip.text?.content ?? ""}
            placeholder="Type your caption..."
            onChange={(e) =>
              onLiveNested(clip.id, "text", { content: e.target.value })
            }
            onBlur={(e) =>
              onCommitNested(clip.id, "text", { content: e.target.value })
            }
            className="mb-2 w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
          />
          <Slider
            label="Size"
            value={clip.text?.fontSize || 48}
            min={16}
            max={140}
            step={1}
            onChange={(v) => onLiveNested(clip.id, "text", { fontSize: v })}
            onCommit={onCommitSnapshot}
          />
          <div className="mb-2 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onCommitNested(clip.id, "text", {
                    bold: !(clip.text?.bold ?? true),
                  })
                }
                className={`rounded border p-1 ${
                  (clip.text?.bold ?? true)
                    ? "border-emerald-500/50 bg-zinc-700 text-emerald-400"
                    : "border-zinc-700 bg-zinc-900 text-zinc-400"
                }`}
                title="Bold"
              >
                <Bold size={12} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onCommitNested(clip.id, "text", { align: "left" })
                }
                className={`rounded border p-1 ${
                  clip.text?.align === "left"
                    ? "border-emerald-500/50 bg-zinc-700 text-emerald-400"
                    : "border-zinc-700 bg-zinc-900 text-zinc-400"
                }`}
                title="Align Left"
              >
                <AlignLeft size={12} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onCommitNested(clip.id, "text", { align: "center" })
                }
                className={`rounded border p-1 ${
                  (clip.text?.align || "center") === "center"
                    ? "border-emerald-500/50 bg-zinc-700 text-emerald-400"
                    : "border-zinc-700 bg-zinc-900 text-zinc-400"
                }`}
                title="Align Center"
              >
                <AlignCenter size={12} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onCommitNested(clip.id, "text", { align: "right" })
                }
                className={`rounded border p-1 ${
                  clip.text?.align === "right"
                    ? "border-emerald-500/50 bg-zinc-700 text-emerald-400"
                    : "border-zinc-700 bg-zinc-900 text-zinc-400"
                }`}
                title="Align Right"
              >
                <AlignRight size={12} />
              </button>
            </div>
            <label className="flex items-center gap-1 text-[10px] text-zinc-400">
              <input
                type="checkbox"
                checked={clip.text?.hasBg !== false}
                onChange={(e) =>
                  onCommitNested(clip.id, "text", { hasBg: e.target.checked })
                }
                className="accent-emerald-400"
              />
              Pill BG
            </label>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-16 text-[11px] text-zinc-400">Color</span>
            <input
              type="color"
              value={clip.text?.color || "#ffffff"}
              onChange={(e) =>
                onCommitNested(clip.id, "text", { color: e.target.value })
              }
              className="h-7 w-10 cursor-pointer rounded border border-zinc-700 bg-transparent"
            />
          </div>
        </div>
      )}

      {!isText && clip.type !== "audio" && (
        <div className="mb-3 rounded-lg border border-zinc-800 p-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400">Crop</span>
            <button
              type="button"
              className="text-[10px] text-emerald-400 hover:underline"
              onClick={() => onCommitNested(clip.id, "crop", newCrop())}
            >
              Reset
            </button>
          </div>
          <Slider
            label="Left"
            value={clip.crop?.x ?? 0}
            min={0}
            max={0.9}
            step={0.01}
            onChange={(v) =>
              onLiveNested(clip.id, "crop", {
                x: v,
                w: Math.min(clip.crop?.w ?? 1, 1 - v),
              })
            }
            onCommit={onCommitSnapshot}
          />
          <Slider
            label="Top"
            value={clip.crop?.y ?? 0}
            min={0}
            max={0.9}
            step={0.01}
            onChange={(v) =>
              onLiveNested(clip.id, "crop", {
                y: v,
                h: Math.min(clip.crop?.h ?? 1, 1 - v),
              })
            }
            onCommit={onCommitSnapshot}
          />
          <Slider
            label="Width"
            value={clip.crop?.w ?? 1}
            min={0.1}
            max={1}
            step={0.01}
            onChange={(v) =>
              onLiveNested(clip.id, "crop", {
                w: Math.min(v, 1 - (clip.crop?.x ?? 0)),
              })
            }
            onCommit={onCommitSnapshot}
          />
          <Slider
            label="Height"
            value={clip.crop?.h ?? 1}
            min={0.1}
            max={1}
            step={0.01}
            onChange={(v) =>
              onLiveNested(clip.id, "crop", {
                h: Math.min(v, 1 - (clip.crop?.y ?? 0)),
              })
            }
            onCommit={onCommitSnapshot}
          />
        </div>
      )}

      <div className="mb-3">
        <div className="mb-1 text-[11px] font-medium text-zinc-400">
          Transform
        </div>
        <Slider
          label="Scale"
          value={clip.transform.scale}
          min={0.1}
          max={3}
          step={0.05}
          onChange={(v) => onLiveNested(clip.id, "transform", { scale: v })}
          onCommit={onCommitSnapshot}
        />
        <Slider
          label="Rotate"
          value={clip.transform.rotation}
          min={-180}
          max={180}
          step={1}
          onChange={(v) => onLiveNested(clip.id, "transform", { rotation: v })}
          onCommit={onCommitSnapshot}
        />
        <Slider
          label="Opacity"
          value={clip.transform.opacity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => onLiveNested(clip.id, "transform", { opacity: v })}
          onCommit={onCommitSnapshot}
        />
        <Slider
          label="Pos X"
          value={clip.transform.x}
          min={-900}
          max={900}
          step={1}
          onChange={(v) => onLiveNested(clip.id, "transform", { x: v })}
          onCommit={onCommitSnapshot}
        />
        <Slider
          label="Pos Y"
          value={clip.transform.y}
          min={-500}
          max={500}
          step={1}
          onChange={(v) => onLiveNested(clip.id, "transform", { y: v })}
          onCommit={onCommitSnapshot}
        />
      </div>

      {!isText && (
        <>
          <div className="mb-3">
            <div className="mb-1 text-[11px] font-medium text-zinc-400">
              Color
            </div>
            <Slider
              label="Bright"
              value={clip.color.brightness}
              min={-100}
              max={100}
              step={1}
              onChange={(v) =>
                onLiveNested(clip.id, "color", { brightness: v })
              }
              onCommit={onCommitSnapshot}
            />
            <Slider
              label="Contrast"
              value={clip.color.contrast}
              min={-100}
              max={100}
              step={1}
              onChange={(v) => onLiveNested(clip.id, "color", { contrast: v })}
              onCommit={onCommitSnapshot}
            />
            <Slider
              label="Saturate"
              value={clip.color.saturation}
              min={-100}
              max={100}
              step={1}
              onChange={(v) =>
                onLiveNested(clip.id, "color", { saturation: v })
              }
              onCommit={onCommitSnapshot}
            />
          </div>

        </>
      )}
    </div>
  );
}
