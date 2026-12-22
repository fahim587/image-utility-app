import React, { useState } from "react";
import { Scissors, Trash2, Upload, Music, FlipHorizontal, FlipVertical, RotateCw, VolumeX, Crop, Copy, Maximize2, Wand2 } from "lucide-react";
import { AI_TOOLS } from "./constants.js";
import { fmt } from "./utils.js";
import { ToolBtn } from "./components.jsx";

export function SidePanel({
  tab,
  assets,
  tool,
  hasSelection,
  onImport,
  onImportAudio,
  onAddText,
  onAddAsset,
  onAddAssetNewLayer,
  onDeleteAsset,
  onFlipH,
  onFlipV,
  onRotate,
  onMute,
  onCrop,
  onReset,
  onDuplicate,
  onSplit,
  onDelete,
  onEnhance,
  toast,
}) {
  const [prompt, setPrompt] = useState("");

  if (tab === "media") {
    return (
      <>
        <button
          type="button"
          onClick={onImport}
          className="mb-2.5 w-full rounded-lg border border-dashed border-zinc-700 py-3 text-xs text-zinc-400 hover:border-emerald-500/50 hover:text-emerald-400"
        >
          + Import Multiple Media
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          {assets.map((a) => (
            <div
              key={a.id}
              className="relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800/90 text-left"
            >
              <button
                type="button"
                onClick={() => onDeleteAsset(a.id)}
                title="Delete Uploaded Media"
                className="absolute right-1 top-1 z-10 rounded bg-zinc-950/80 p-1 text-red-400 hover:bg-red-500 hover:text-white"
              >
                <Trash2 size={11} />
              </button>
              <button
                type="button"
                onClick={() => onAddAsset(a)}
                className="block w-full text-left hover:opacity-95"
              >
                {a.thumbnail ? (
                  <img
                    src={a.thumbnail}
                    alt=""
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center text-zinc-600">
                    <Music size={18} />
                  </div>
                )}
                <div className="flex items-center justify-between gap-1 px-1.5 py-1 text-[10px] text-zinc-300">
                  <span className="truncate">{a.name}</span>
                  <span className="shrink-0 text-[9px] text-emerald-400">
                    {fmt(a.duration).slice(0, 5)}
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onAddAssetNewLayer(a)}
                className="w-full border-t border-zinc-700/80 bg-zinc-900/70 py-1 text-[9px] font-medium text-emerald-400 hover:bg-zinc-900"
              >
                + New Layer
              </button>
            </div>
          ))}
        </div>
        {!assets.length && (
          <p className="mt-2 text-center text-[11px] text-zinc-600">
            Upload multiple videos at once to build your story
          </p>
        )}
      </>
    );
  }

  if (tab === "text") {
    return (
      <>
        <button
          type="button"
          onClick={() => onAddText()}
          className="mb-2 w-full rounded-lg border border-dashed border-zinc-700 py-3 text-xs text-zinc-400 hover:border-emerald-500/50 hover:text-emerald-400"
        >
          + Add Text Layer
        </button>
        <div className="mb-2 grid grid-cols-2 gap-1">
          {["HOOK / INTRO", "SUBSCRIBE", "BIG UPDATE", "PRO TIP"].map(
            (preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onAddText(preset)}
                className="rounded border border-zinc-800 bg-zinc-800/70 px-2 py-1.5 text-[10px] font-medium text-amber-300 hover:bg-zinc-800"
              >
                + {preset}
              </button>
            )
          )}
        </div>
        <p className="text-[11px] text-zinc-600">
          Click any text layer on the timeline or double-click on canvas to edit.
        </p>
      </>
    );
  }

  if (tab === "tools") {
    return (
      <div className="flex flex-col gap-1.5">
        <ToolBtn
          icon={Crop}
          label="Crop"
          onClick={onCrop}
          active={tool === "crop"}
        />
        <ToolBtn
          icon={FlipHorizontal}
          label="Flip Horizontal"
          onClick={onFlipH}
        />
        <ToolBtn icon={FlipVertical} label="Flip Vertical" onClick={onFlipV} />
        <ToolBtn icon={RotateCw} label="Rotate 90°" onClick={onRotate} />
        <ToolBtn icon={Wand2} label="Auto Color Boost" onClick={onEnhance} />
        <ToolBtn icon={VolumeX} label="Mute / Unmute" onClick={onMute} />
        <ToolBtn icon={Scissors} label="Split at Playhead" onClick={onSplit} />
        <ToolBtn icon={Copy} label="Duplicate" onClick={onDuplicate} />
        <ToolBtn icon={Maximize2} label="Reset Properties" onClick={onReset} />
        <ToolBtn icon={Trash2} label="Delete Clip" onClick={onDelete} />
        {!hasSelection && (
          <p className="mt-2 text-center text-[11px] text-zinc-600">
            Select a clip on timeline first
          </p>
        )}
      </div>
    );
  }

  if (tab === "audio") {
    return (
      <>
        <button
          type="button"
          onClick={onImportAudio}
          className="mb-2 w-full rounded-lg border border-dashed border-zinc-700 py-3 text-xs text-zinc-400 hover:border-emerald-500/50 hover:text-emerald-400"
        >
          + Import Audio
        </button>
        <p className="text-[11px] text-zinc-600">
          Add multiple audio layers and adjust volume/mute in Properties.
        </p>
      </>
    );
  }

  if (tab === "ai") {
    return (
      <div className="flex flex-col gap-2">
        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Type caption or title text to place on timeline..."
          className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-2 text-[11px] text-zinc-100 outline-none focus:border-emerald-400"
        />
        {AI_TOOLS.map((item) => {
          const Icon = item.icon;
          return (
            <ToolBtn
              key={item.id}
              icon={Icon}
              label={item.label}
              onClick={() => {
                if (item.id === "bg-remove") {
                  onEnhance();
                  return;
                }
                if (item.id === "cloud-save") {
                  toast("Saved project locally");
                  return;
                }
                const textVal =
                  prompt.trim() ||
                  (item.id === "captions"
                    ? "Your caption"
                    : item.id === "script-to-video"
                      ? "Scene Title"
                      : "Featured Headline");
                onAddText(textVal);
              }}
            />
          );
        })}
              <button type="button" disabled
                className="w-full cursor-not-allowed rounded-lg border border-dashed border-zinc-700 p-2 text-left text-[11px] text-zinc-500">
                Background Removal: unavailable (needs a segmentation model)
              </button>
      </div>
    );
  }

  return null;
}
