"use client"

import * as React from "react"
import {
  ApertureIcon,
  EyeIcon,
  ImageUpIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
  Redo2Icon,
  RotateCcwIcon,
  Undo2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { AdjustPanel } from "@/components/adjust-panel"
import { EditorCanvas } from "@/components/editor-canvas"
import { ExportPanel, type ExportFormat } from "@/components/export-panel"
import { PresetGrid } from "@/components/preset-grid"
import { TransformPanel } from "@/components/transform-panel"
import { UploadDropzone } from "@/components/upload-dropzone"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  ASPECT_RATIOS,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_EDIT,
  FULL_CROP,
  applyPreset,
  clampCrop,
  isFullCrop,
  isNeutral,
  outputSize,
  renderToCanvas,
  rotateCrop,
  type AdjustmentKey,
  type Crop,
  type EditState,
  type Preset,
  type Rotation,
} from "@/lib/editor"

const MAX_HISTORY = 60

export function ImageEditor() {
  const [source, setSource] = React.useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = React.useState("photo")
  const [loading, setLoading] = React.useState(false)

  const [history, setHistory] = React.useState<{ stack: EditState[]; index: number }>({
    stack: [DEFAULT_EDIT],
    index: 0,
  })
  const [live, setLive] = React.useState<EditState | null>(null)
  const liveRef = React.useRef<EditState | null>(null)

  const [cropMode, setCropMode] = React.useState(false)
  const [aspectId, setAspectId] = React.useState("free")
  const [zoom, setZoom] = React.useState(1)
  const [showOriginal, setShowOriginal] = React.useState(false)

  const committed = history.stack[history.index]
  const state = live ?? committed
  const canUndo = history.index > 0
  const canRedo = history.index < history.stack.length - 1
  const aspect = ASPECT_RATIOS.find((ratio) => ratio.id === aspectId)?.value ?? null

  const setLiveState = React.useCallback((next: EditState | null) => {
    liveRef.current = next
    setLive(next)
  }, [])

  const push = React.useCallback((next: EditState) => {
    liveRef.current = null
    setLive(null)
    setHistory((prev) => {
      const stack = [...prev.stack.slice(0, prev.index + 1), next].slice(-MAX_HISTORY)
      return { stack, index: stack.length - 1 }
    })
  }, [])

  const commitLive = React.useCallback(() => {
    if (liveRef.current) push(liveRef.current)
  }, [push])

  // --- image loading -------------------------------------------------------

  const loadSource = React.useCallback((src: string, name: string) => {
    setLoading(true)
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => {
      setSource(image)
      setFileName(name)
      setHistory({ stack: [DEFAULT_EDIT], index: 0 })
      setLiveState(null)
      setCropMode(false)
      setAspectId("free")
      setZoom(1)
      setLoading(false)
    }
    image.onerror = () => {
      setLoading(false)
      toast.error("That image could not be loaded.")
    }
    image.src = src
  }, [setLiveState])

  const handleFile = React.useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("Please choose an image file.")
        return
      }
      loadSource(URL.createObjectURL(file), file.name.replace(/\.[^.]+$/, ""))
    },
    [loadSource],
  )

  // Paste an image straight from the clipboard.
  React.useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((item) =>
        item.type.startsWith("image/"),
      )
      if (file) handleFile(file)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [handleFile])

  // --- editing actions -----------------------------------------------------

  const undo = React.useCallback(() => {
    setLiveState(null)
    setHistory((prev) => ({ ...prev, index: Math.max(0, prev.index - 1) }))
  }, [setLiveState])

  const redo = React.useCallback(() => {
    setLiveState(null)
    setHistory((prev) => ({ ...prev, index: Math.min(prev.stack.length - 1, prev.index + 1) }))
  }, [setLiveState])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [undo, redo])

  const handleAdjustment = (key: AdjustmentKey, value: number) => {
    const adjustments = { ...state.adjustments, [key]: value }
    const neutral = Object.keys(adjustments).every(
      (name) =>
        adjustments[name as AdjustmentKey] === DEFAULT_ADJUSTMENTS[name as AdjustmentKey],
    )
    setLiveState({ ...state, adjustments, presetId: neutral ? "original" : "custom" })
  }

  const handlePreset = (preset: Preset) => {
    push({ ...state, adjustments: applyPreset(preset), presetId: preset.id })
  }

  const handleRotate = (direction: -1 | 1) => {
    const rotation = (((state.rotation + direction * 90) % 360 + 360) % 360) as Rotation
    let crop = state.crop
    if (!isFullCrop(crop)) {
      const turns = direction === 1 ? 1 : 3
      for (let i = 0; i < turns; i += 1) crop = rotateCrop(crop)
    }
    push({ ...state, rotation, crop })
  }

  const handleFlip = (axis: "h" | "v") => {
    push(axis === "h" ? { ...state, flipH: !state.flipH } : { ...state, flipV: !state.flipV })
  }

  const handleCropChange = (crop: Crop) => {
    setLiveState({ ...state, crop: clampCrop(crop) })
  }

  const toggleCropMode = () => {
    commitLive()
    setCropMode((prev) => !prev)
  }

  const handleAspectChange = (id: string) => {
    setAspectId(id)
    const ratio = ASPECT_RATIOS.find((item) => item.id === id)?.value
    setCropMode(true)
    if (!ratio || !source) return
    // Fit the largest centered rect of the requested ratio inside the frame.
    const frame = outputSize(source.naturalWidth, source.naturalHeight, state, true)
    const frameRatio = frame.width / frame.height
    const w = ratio >= frameRatio ? 1 : ratio / frameRatio
    const h = ratio >= frameRatio ? frameRatio / ratio : 1
    push({ ...state, crop: clampCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w, h }) })
  }

  const resetCrop = () => push({ ...state, crop: FULL_CROP })

  const resetAdjustments = () =>
    push({ ...state, adjustments: DEFAULT_ADJUSTMENTS, presetId: "original" })

  const resetAll = () => {
    push(DEFAULT_EDIT)
    setCropMode(false)
    setAspectId("free")
    toast.success("Reverted to the original photo.")
  }

  // --- export --------------------------------------------------------------

  const handleDownload = ({
    format,
    quality,
    scale,
  }: {
    format: ExportFormat
    quality: number
    scale: number
  }) => {
    if (!source) return
    const canvas = document.createElement("canvas")
    renderToCanvas(source, state, canvas, { scale })
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error("Export failed. Try a smaller resolution.")
          return
        }
        const extension = format === "image/png" ? "png" : format === "image/jpeg" ? "jpg" : "webp"
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `${fileName}-edited.${extension}`
        link.click()
        URL.revokeObjectURL(url)
        toast.success(`Saved ${link.download}`)
      },
      format,
      quality,
    )
  }

  const out = source
    ? outputSize(source.naturalWidth, source.naturalHeight, state, cropMode)
    : { width: 0, height: 0 }

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex shrink-0 items-center gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <ApertureIcon className="size-4" />
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-semibold leading-none">Darkroom</span>
            <span className="text-xs text-muted-foreground">Canvas photo editor</span>
          </div>
        </div>

        {source && (
          <Badge variant="secondary" className="hidden max-w-48 md:flex">
            <span className="truncate">{fileName}</span>
          </Badge>
        )}

        <div className="ml-auto flex items-center gap-2">
          {source && (
            <>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Hold to compare with the original"
                      onPointerDown={() => setShowOriginal(true)}
                      onPointerUp={() => setShowOriginal(false)}
                      onPointerLeave={() => setShowOriginal(false)}
                      disabled={isNeutral(state)}
                    />
                  }
                >
                  <EyeIcon />
                </TooltipTrigger>
                <TooltipContent>Hold to see the original</TooltipContent>
              </Tooltip>

              <ButtonGroup>
                <Button variant="outline" size="icon" aria-label="Undo" onClick={undo} disabled={!canUndo}>
                  <Undo2Icon />
                </Button>
                <Button variant="outline" size="icon" aria-label="Redo" onClick={redo} disabled={!canRedo}>
                  <Redo2Icon />
                </Button>
              </ButtonGroup>

              <Button variant="ghost" size="sm" onClick={resetAll} disabled={isNeutral(state)}>
                <RotateCcwIcon data-icon="inline-start" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            </>
          )}
          <Button variant="secondary" size="sm" onClick={() => setSource(null)} disabled={!source}>
            <ImageUpIcon data-icon="inline-start" />
            <span className="hidden sm:inline">New photo</span>
          </Button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {!source ? (
          <UploadDropzone onFile={handleFile} onSample={() => loadSource("/sample-photo.png", "sample-photo")} loading={loading} />
        ) : (
          <>
            <section className="flex min-h-[46vh] flex-1 flex-col bg-muted/30 lg:min-h-0">
              <EditorCanvas
                source={source}
                state={state}
                cropMode={cropMode}
                aspect={aspect}
                showOriginal={showOriginal}
                zoom={zoom}
                onCropChange={handleCropChange}
                className="flex-1"
              />
              <div className="flex shrink-0 items-center gap-2 border-t px-3 py-2">
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {out.width} &times; {out.height}
                </span>
                {showOriginal && <Badge>Original</Badge>}
                {cropMode && <Badge variant="secondary">Cropping</Badge>}
                <div className="ml-auto flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Zoom out"
                    onClick={() => setZoom((value) => Math.max(0.25, value - 0.25))}
                  >
                    <MinusIcon />
                  </Button>
                  <span className="w-12 text-center font-mono text-xs tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Zoom in"
                    onClick={() => setZoom((value) => Math.min(4, value + 0.25))}
                  >
                    <PlusIcon />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Fit to screen" onClick={() => setZoom(1)}>
                    <MaximizeIcon />
                  </Button>
                </div>
              </div>
            </section>

            <Separator orientation="vertical" className="hidden lg:block" />

            <aside className="flex w-full shrink-0 flex-col border-t lg:w-88 lg:border-t-0">
              <Tabs defaultValue="presets" className="flex min-h-0 flex-1 flex-col gap-0">
                <TabsList className="m-3 grid grid-cols-4">
                  <TabsTrigger value="presets">Presets</TabsTrigger>
                  <TabsTrigger value="adjust">Adjust</TabsTrigger>
                  <TabsTrigger value="transform">Frame</TabsTrigger>
                  <TabsTrigger value="export">Export</TabsTrigger>
                </TabsList>
                <ScrollArea className="min-h-0 flex-1">
                  <div className="px-4 pb-8">
                    <TabsContent value="presets">
                      <PresetGrid source={source} state={state} onSelect={handlePreset} />
                    </TabsContent>
                    <TabsContent value="adjust">
                      <AdjustPanel
                        adjustments={state.adjustments}
                        onChange={handleAdjustment}
                        onCommit={commitLive}
                        onReset={resetAdjustments}
                      />
                    </TabsContent>
                    <TabsContent value="transform">
                      <TransformPanel
                        state={state}
                        sourceWidth={source.naturalWidth}
                        sourceHeight={source.naturalHeight}
                        cropMode={cropMode}
                        aspectId={aspectId}
                        onRotate={handleRotate}
                        onFlip={handleFlip}
                        onToggleCrop={toggleCropMode}
                        onAspectChange={handleAspectChange}
                        onResetCrop={resetCrop}
                      />
                    </TabsContent>
                    <TabsContent value="export">
                      <ExportPanel
                        state={state}
                        sourceWidth={source.naturalWidth}
                        sourceHeight={source.naturalHeight}
                        fileName={fileName}
                        onDownload={handleDownload}
                      />
                    </TabsContent>
                  </div>
                </ScrollArea>
              </Tabs>
            </aside>
          </>
        )}
      </main>
    </div>
  )
}
