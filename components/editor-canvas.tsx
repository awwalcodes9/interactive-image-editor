"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { clampCrop, outputSize, renderToCanvas, type Crop, type EditState } from "@/lib/editor"

type DragMode = "new" | "move" | "nw" | "ne" | "sw" | "se"

type Props = {
  source: HTMLImageElement
  state: EditState
  cropMode: boolean
  aspect: number | null
  showOriginal: boolean
  zoom: number
  onCropChange: (crop: Crop) => void
  className?: string
}

const HANDLES: { id: DragMode; className: string; cursor: string }[] = [
  { id: "nw", className: "-top-1.5 -left-1.5", cursor: "nwse-resize" },
  { id: "ne", className: "-top-1.5 -right-1.5", cursor: "nesw-resize" },
  { id: "sw", className: "-bottom-1.5 -left-1.5", cursor: "nesw-resize" },
  { id: "se", className: "-bottom-1.5 -right-1.5", cursor: "nwse-resize" },
]

export function EditorCanvas({
  source,
  state,
  cropMode,
  aspect,
  showOriginal,
  zoom,
  onCropChange,
  className,
}: Props) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const overlayRef = React.useRef<HTMLDivElement>(null)
  const frameRef = React.useRef(0)
  const [box, setBox] = React.useState({ width: 0, height: 0 })
  const [drag, setDrag] = React.useState<DragMode | null>(null)

  // Track the available viewport so the canvas can be laid out at exact pixel size.
  React.useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setBox({ width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const ignoreCrop = cropMode || showOriginal
  const out = outputSize(source.naturalWidth, source.naturalHeight, state, ignoreCrop)

  const fit = box.width && box.height ? Math.min(box.width / out.width, box.height / out.height, 1) : 0
  const displayWidth = Math.max(1, Math.round(out.width * fit * zoom))
  const displayHeight = Math.max(1, Math.round(out.height * fit * zoom))

  // Repaint on every state change, coalesced into a single animation frame.
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(() => {
      renderToCanvas(source, state, canvas, {
        maxSize: 1800,
        ignoreCrop,
        original: showOriginal,
      })
    })
    return () => cancelAnimationFrame(frameRef.current)
  }, [source, state, ignoreCrop, showOriginal])

  const pointerFraction = (event: React.PointerEvent | PointerEvent) => {
    const rect = overlayRef.current?.getBoundingClientRect()
    if (!rect) return { fx: 0, fy: 0 }
    return {
      fx: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      fy: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    }
  }

  // Convert a width fraction to the matching height fraction for a locked ratio.
  const heightForAspect = (widthFraction: number) => {
    if (!aspect) return null
    return (widthFraction * out.width) / aspect / out.height
  }

  const startDrag = (event: React.PointerEvent, mode: DragMode) => {
    event.preventDefault()
    event.stopPropagation()
    const start = pointerFraction(event)
    const origin = state.crop
    setDrag(mode)
    ;(event.target as HTMLElement).setPointerCapture?.(event.pointerId)

    const onMove = (moveEvent: PointerEvent) => {
      const { fx, fy } = pointerFraction(moveEvent)
      let next: Crop = origin

      if (mode === "new") {
        const x = Math.min(start.fx, fx)
        const y = Math.min(start.fy, fy)
        let w = Math.abs(fx - start.fx)
        let h = Math.abs(fy - start.fy)
        const locked = heightForAspect(w)
        if (locked !== null) h = locked
        next = { x, y: fy < start.fy && locked !== null ? Math.max(0, start.fy - h) : y, w, h }
      } else if (mode === "move") {
        next = {
          ...origin,
          x: origin.x + (fx - start.fx),
          y: origin.y + (fy - start.fy),
        }
      } else {
        const right = origin.x + origin.w
        const bottom = origin.y + origin.h
        const anchorX = mode === "nw" || mode === "sw" ? right : origin.x
        const anchorY = mode === "nw" || mode === "ne" ? bottom : origin.y
        let w = Math.abs(fx - anchorX)
        let h = Math.abs(fy - anchorY)
        const locked = heightForAspect(w)
        if (locked !== null) h = locked
        next = {
          x: mode === "nw" || mode === "sw" ? anchorX - w : anchorX,
          y: mode === "nw" || mode === "ne" ? anchorY - h : anchorY,
          w,
          h,
        }
      }
      onCropChange(clampCrop(next))
    }

    const onUp = () => {
      setDrag(null)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
  }

  const crop = state.crop

  return (
    <div
      ref={containerRef}
      className={cn("relative grid min-h-0 place-items-center overflow-auto p-4 sm:p-8", className)}
    >
      <div
        className="relative shrink-0"
        style={{ width: displayWidth, height: displayHeight }}
      >
        <canvas
          ref={canvasRef}
          aria-label="Edited photo preview"
          className="block size-full rounded-sm shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)]"
        />

        {cropMode && (
          <div
            ref={overlayRef}
            onPointerDown={(event) => startDrag(event, "new")}
            className="absolute inset-0 cursor-crosshair touch-none"
          >
            {/* Dim everything outside the selection using four masks. */}
            <div className="absolute inset-x-0 top-0 bg-background/70" style={{ height: `${crop.y * 100}%` }} />
            <div
              className="absolute inset-x-0 bottom-0 bg-background/70"
              style={{ height: `${(1 - crop.y - crop.h) * 100}%` }}
            />
            <div
              className="absolute left-0 bg-background/70"
              style={{ top: `${crop.y * 100}%`, height: `${crop.h * 100}%`, width: `${crop.x * 100}%` }}
            />
            <div
              className="absolute right-0 bg-background/70"
              style={{
                top: `${crop.y * 100}%`,
                height: `${crop.h * 100}%`,
                width: `${(1 - crop.x - crop.w) * 100}%`,
              }}
            />

            <div
              onPointerDown={(event) => startDrag(event, "move")}
              className={cn(
                "absolute cursor-move outline outline-2 outline-primary",
                drag && "outline-ring",
              )}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
            >
              {/* Rule-of-thirds guides */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, index) => (
                  <div key={index} className="border border-primary/25" />
                ))}
              </div>
              {HANDLES.map((handle) => (
                <button
                  key={handle.id}
                  type="button"
                  aria-label={`Resize crop ${handle.id}`}
                  onPointerDown={(event) => startDrag(event, handle.id)}
                  style={{ cursor: handle.cursor }}
                  className={cn(
                    "absolute size-3.5 rounded-full border-2 border-primary bg-background",
                    handle.className,
                  )}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
