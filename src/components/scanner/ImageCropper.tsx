"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  clampNormalizedCrop,
  computeContainedRect,
  FULL_CROP,
  screenRectToNormalizedCrop,
  type Dimensions,
  type NormalizedCropRect,
} from "@/lib/scanner";

interface ImageCropperProps {
  readonly imageUrl: string;
  readonly imageDimensions: Dimensions;
  readonly initialCrop: NormalizedCropRect;
  readonly onApply: (crop: NormalizedCropRect) => void;
  readonly onCancel: () => void;
}

type DragHandle = "move" | "nw" | "ne" | "sw" | "se";

interface DragState {
  readonly handle: DragHandle;
  readonly startX: number;
  readonly startY: number;
  readonly startCrop: NormalizedCropRect;
}

export function ImageCropper({
  imageUrl,
  imageDimensions,
  initialCrop,
  onApply,
  onCancel,
}: ImageCropperProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<Dimensions>({ width: 640, height: 400 });
  const [draftCrop, setDraftCrop] = useState<NormalizedCropRect>(initialCrop);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = (w: number, h: number) => {
      if (w > 0 && h > 0) {
        setBoxSize({ width: w, height: h });
      }
    };

    const rect = el.getBoundingClientRect();
    update(rect.width, rect.height);

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) update(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const contained = useMemo(
    () =>
      computeContainedRect(
        boxSize.width,
        boxSize.height,
        imageDimensions.width,
        imageDimensions.height
      ),
    [boxSize.width, boxSize.height, imageDimensions.width, imageDimensions.height]
  );

  const cropPx = useMemo(
    () => ({
      x: contained.x + draftCrop.x * contained.width,
      y: contained.y + draftCrop.y * contained.height,
      width: draftCrop.width * contained.width,
      height: draftCrop.height * contained.height,
    }),
    [contained, draftCrop]
  );

  const startDrag = (handle: DragHandle, e: ReactPointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: draftCrop,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || contained.width <= 0 || contained.height <= 0) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const startPx = {
      x: contained.x + drag.startCrop.x * contained.width,
      y: contained.y + drag.startCrop.y * contained.height,
      width: drag.startCrop.width * contained.width,
      height: drag.startCrop.height * contained.height,
    };

    const nextPx = { ...startPx };

    if (drag.handle === "move") {
      nextPx.x = startPx.x + dx;
      nextPx.y = startPx.y + dy;
    } else {
      if (drag.handle.includes("w")) {
        nextPx.x = startPx.x + dx;
        nextPx.width = startPx.width - dx;
      }
      if (drag.handle.includes("e")) {
        nextPx.width = startPx.width + dx;
      }
      if (drag.handle.includes("n")) {
        nextPx.y = startPx.y + dy;
        nextPx.height = startPx.height - dy;
      }
      if (drag.handle.includes("s")) {
        nextPx.height = startPx.height + dy;
      }
    }

    setDraftCrop(screenRectToNormalizedCrop(nextPx, contained));
  };

  const endDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Capture may already be released.
    }
    dragRef.current = null;
  };

  const updateNumericBound = (key: keyof NormalizedCropRect, percentValue: number) => {
    if (!Number.isFinite(percentValue)) return;
    setDraftCrop((prev) =>
      clampNormalizedCrop({
        ...prev,
        [key]: percentValue / 100,
      })
    );
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-[12px] border border-[#1E2D45] bg-[#0B1220] select-none sm:aspect-[16/10]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt="Diagram being cropped"
          className="pointer-events-none h-full w-full object-contain opacity-45"
          draggable={false}
        />

        {/* Selected bright window clipped to exact crop bounds */}
        <div
          className="absolute overflow-hidden border-2 border-sky-400 shadow-[0_0_0_9999px_rgba(11,18,32,0.52)]"
          style={{
            left: `${cropPx.x}px`,
            top: `${cropPx.y}px`,
            width: `${cropPx.width}px`,
            height: `${cropPx.height}px`,
            touchAction: "none",
            cursor: "move",
          }}
          onPointerDown={(e) => startDrag("move", e)}
          onPointerMove={handleDragMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* Subtle rule-of-thirds guides */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
            <div className="border-b border-r border-white/60" />
            <div className="border-b border-r border-white/60" />
            <div className="border-b border-white/60" />
            <div className="border-b border-r border-white/60" />
            <div className="border-b border-r border-white/60" />
            <div className="border-b border-white/60" />
            <div className="border-r border-white/60" />
            <div className="border-r border-white/60" />
            <div />
          </div>

          {/* Corner resize handles */}
          {(
            [
              { id: "nw", cls: "left-0 top-0 cursor-nwse-resize" },
              { id: "ne", cls: "right-0 top-0 cursor-nesw-resize" },
              { id: "sw", cls: "left-0 bottom-0 cursor-nesw-resize" },
              { id: "se", cls: "right-0 bottom-0 cursor-nwse-resize" },
            ] as const
          ).map((corner) => (
            <button
              key={corner.id}
              type="button"
              aria-label={`Resize crop ${corner.id.toUpperCase()} corner`}
              onPointerDown={(e) => startDrag(corner.id, e)}
              onPointerMove={handleDragMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              style={{ touchAction: "none" }}
              className={`absolute h-6 w-6 ${corner.cls} flex items-center justify-center`}
            >
              <span className="h-3.5 w-3.5 rounded-sm border-2 border-white bg-[var(--accent)] shadow" />
            </button>
          ))}
        </div>
      </div>

      {/* Accessible numeric crop bounds (%) */}
      <div className="grid grid-cols-4 gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs">
        {(
          [
            { key: "x", label: "Left %" },
            { key: "y", label: "Top %" },
            { key: "width", label: "Width %" },
            { key: "height", label: "Height %" },
          ] as const
        ).map((item) => (
          <label key={item.key} className="flex flex-col gap-1">
            <span className="text-[11px] text-[var(--text-secondary)]">{item.label}</span>
            <input
              type="number"
              min={item.key === "width" || item.key === "height" ? 8 : 0}
              max={100}
              step={1}
              value={Math.round(draftCrop[item.key] * 100)}
              onChange={(e) => updateNumericBound(item.key, Number(e.target.value))}
              className="h-7 rounded border border-[var(--border)] bg-white px-2 font-[family-name:var(--font-mono)] text-xs tabular-nums text-[var(--text-primary)]"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setDraftCrop(FULL_CROP)}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Full frame
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={() => onApply(draftCrop)}>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Apply crop
          </Button>
        </div>
      </div>
    </div>
  );
}
