"use client"

import * as React from "react"
import { DownloadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { outputSize, type EditState } from "@/lib/editor"

export type ExportFormat = "image/png" | "image/jpeg" | "image/webp"

type Props = {
  state: EditState
  sourceWidth: number
  sourceHeight: number
  fileName: string
  onDownload: (options: { format: ExportFormat; quality: number; scale: number }) => void
}

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: "image/png", label: "PNG · lossless" },
  { value: "image/jpeg", label: "JPEG · smaller" },
  { value: "image/webp", label: "WebP · modern" },
]

const SCALES = [
  { value: "0.5", label: "50%" },
  { value: "1", label: "100%" },
  { value: "2", label: "200%" },
]

export function ExportPanel({ state, sourceWidth, sourceHeight, fileName, onDownload }: Props) {
  const [format, setFormat] = React.useState<ExportFormat>("image/png")
  const [quality, setQuality] = React.useState(92)
  const [scale, setScale] = React.useState("1")

  const out = outputSize(sourceWidth, sourceHeight, state)
  const scaleValue = Number(scale)
  const lossy = format !== "image/png"

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Format</span>
        <Select
          items={FORMATS}
          value={format}
          onValueChange={(value) => setFormat(value as ExportFormat)}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose a format" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {FORMATS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Resolution</span>
        <Select items={SCALES} value={scale} onValueChange={(value) => setScale(value as string)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose a size" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {SCALES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {lossy && (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium">Quality</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">{quality}%</span>
          </div>
          <Slider
            min={40}
            max={100}
            step={1}
            value={quality}
            onValueChange={(value) => setQuality(Array.isArray(value) ? value[0] : value)}
          />
        </div>
      )}

      <Separator />

      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Source</dt>
          <dd className="font-mono text-xs tabular-nums">
            {sourceWidth} &times; {sourceHeight}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted-foreground">Export</dt>
          <dd className="font-mono text-xs tabular-nums">
            {Math.round(out.width * scaleValue)} &times; {Math.round(out.height * scaleValue)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2 overflow-hidden">
          <dt className="text-muted-foreground">File</dt>
          <dd className="truncate font-mono text-xs">{fileName}</dd>
        </div>
      </dl>

      <Button onClick={() => onDownload({ format, quality: quality / 100, scale: scaleValue })}>
        <DownloadIcon data-icon="inline-start" />
        Download image
      </Button>
    </div>
  )
}
