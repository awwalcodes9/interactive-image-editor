"use client"

import {
  CropIcon,
  FlipHorizontalIcon,
  FlipVerticalIcon,
  RotateCcwIcon,
  RotateCwIcon,
  XIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Separator } from "@/components/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ASPECT_RATIOS, isFullCrop, outputSize, type EditState } from "@/lib/editor"

type Props = {
  state: EditState
  sourceWidth: number
  sourceHeight: number
  cropMode: boolean
  aspectId: string
  onRotate: (direction: -1 | 1) => void
  onFlip: (axis: "h" | "v") => void
  onToggleCrop: () => void
  onAspectChange: (id: string) => void
  onResetCrop: () => void
}

export function TransformPanel({
  state,
  sourceWidth,
  sourceHeight,
  cropMode,
  aspectId,
  onRotate,
  onFlip,
  onToggleCrop,
  onAspectChange,
  onResetCrop,
}: Props) {
  const out = outputSize(sourceWidth, sourceHeight, state)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Rotate &amp; flip</span>
        <ButtonGroup className="w-full">
          <Button variant="outline" className="flex-1" onClick={() => onRotate(-1)}>
            <RotateCcwIcon data-icon="inline-start" />
            90°
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => onRotate(1)}>
            <RotateCwIcon data-icon="inline-start" />
            90°
          </Button>
        </ButtonGroup>
        <ButtonGroup className="w-full">
          <Button
            variant={state.flipH ? "default" : "outline"}
            className="flex-1"
            onClick={() => onFlip("h")}
          >
            <FlipHorizontalIcon data-icon="inline-start" />
            Flip X
          </Button>
          <Button
            variant={state.flipV ? "default" : "outline"}
            className="flex-1"
            onClick={() => onFlip("v")}
          >
            <FlipVerticalIcon data-icon="inline-start" />
            Flip Y
          </Button>
        </ButtonGroup>
      </div>

      <Separator />

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Crop</span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {out.width} &times; {out.height}
          </span>
        </div>
        <ToggleGroup
          value={[aspectId]}
          onValueChange={(value) => {
            const next = Array.isArray(value) ? value[0] : value
            if (next) onAspectChange(next as string)
          }}
          variant="outline"
          size="sm"
          className="flex-wrap"
        >
          {ASPECT_RATIOS.map((ratio) => (
            <ToggleGroupItem key={ratio.id} value={ratio.id}>
              {ratio.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button variant={cropMode ? "default" : "outline"} onClick={onToggleCrop}>
          {cropMode ? <XIcon data-icon="inline-start" /> : <CropIcon data-icon="inline-start" />}
          {cropMode ? "Finish cropping" : "Crop image"}
        </Button>
        {!isFullCrop(state.crop) && (
          <Button variant="ghost" size="sm" onClick={onResetCrop}>
            Reset crop to full frame
          </Button>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          In crop mode, drag on the photo to draw a new selection, drag inside it to reposition, or
          pull a corner handle to resize.
        </p>
      </div>
    </div>
  )
}
