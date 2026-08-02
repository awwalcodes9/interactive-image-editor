"use client"

import * as React from "react"
import { CheckIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { PRESETS, applyPreset, renderToCanvas, type EditState, type Preset } from "@/lib/editor"

type Props = {
  source: HTMLImageElement
  state: EditState
  onSelect: (preset: Preset) => void
}

function PresetThumbnail({
  source,
  state,
  preset,
}: {
  source: HTMLImageElement
  state: EditState
  preset: Preset
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderToCanvas(source, { ...state, adjustments: applyPreset(preset) }, canvas, { maxSize: 220 })
  }, [source, state.rotation, state.flipH, state.flipV, state.crop, preset])

  return <canvas ref={canvasRef} aria-hidden="true" className="size-full object-cover" />
}

export function PresetGrid({ source, state, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {PRESETS.map((preset) => {
        const active = state.presetId === preset.id
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset)}
            aria-pressed={active}
            className={cn(
              "group relative flex flex-col gap-1.5 overflow-hidden rounded-md border bg-card p-1.5 text-left transition-colors",
              active ? "border-primary ring-2 ring-ring/40" : "hover:border-muted-foreground/40",
            )}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-muted">
              <PresetThumbnail source={source} state={state} preset={preset} />
              {active && (
                <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon className="size-3" />
                </span>
              )}
            </div>
            <span className="truncate px-0.5 text-xs font-medium">{preset.name}</span>
          </button>
        )
      })}
    </div>
  )
}
