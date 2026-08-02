"use client"

import * as React from "react"
import { ImageIcon, SparklesIcon, UploadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

type Props = {
  onFile: (file: File) => void
  onSample: () => void
  loading?: boolean
}

export function UploadDropzone({ onFile, onSample, loading }: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className="grid min-h-0 flex-1 place-items-center p-4 sm:p-8"
    >
      <Empty
        className={cn(
          "max-w-xl border-2 bg-card/40 transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border",
        )}
      >
        <EmptyHeader>
          <EmptyMedia variant="icon" className="size-12 rounded-xl">
            <ImageIcon className="size-6" />
          </EmptyMedia>
          <EmptyTitle className="text-lg">Drop a photo to start editing</EmptyTitle>
          <EmptyDescription className="leading-relaxed">
            Everything runs locally in your browser on a canvas — crop, retouch and export without
            uploading a thing.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button onClick={() => inputRef.current?.click()} disabled={loading}>
                <UploadIcon data-icon="inline-start" />
                Choose a photo
              </Button>
              <Button variant="outline" onClick={onSample} disabled={loading}>
                <SparklesIcon data-icon="inline-start" />
                Try a sample
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              or paste from your clipboard with <Kbd>⌘</Kbd> <Kbd>V</Kbd>
            </p>
          </div>
        </EmptyContent>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onFile(file)
            event.target.value = ""
          }}
        />
      </Empty>
    </div>
  )
}
