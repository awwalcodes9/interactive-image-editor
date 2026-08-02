"use client"

import { RotateCcwIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import {
  ADJUSTMENT_CONTROLS,
  DEFAULT_ADJUSTMENTS,
  type Adjustments,
  type AdjustmentKey,
} from "@/lib/editor"

type Props = {
  adjustments: Adjustments
  onChange: (key: AdjustmentKey, value: number) => void
  onCommit: () => void
  onReset: () => void
}

export function AdjustPanel({ adjustments, onChange, onCommit, onReset }: Props) {
  const dirty = ADJUSTMENT_CONTROLS.some((c) => adjustments[c.key] !== DEFAULT_ADJUSTMENTS[c.key])

  return (
    <div className="flex flex-col gap-5">
      {ADJUSTMENT_CONTROLS.map((control) => {
        const value = adjustments[control.key]
        const changed = value !== DEFAULT_ADJUSTMENTS[control.key]
        return (
          <div key={control.key} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={`adj-${control.key}`} className="text-sm font-medium">
                {control.label}
              </label>
              <span
                className={
                  changed
                    ? "font-mono text-xs tabular-nums text-foreground"
                    : "font-mono text-xs tabular-nums text-muted-foreground"
                }
              >
                {control.step < 1 ? value.toFixed(1) : Math.round(value)}
                {control.unit}
              </span>
            </div>
            <Slider
              id={`adj-${control.key}`}
              min={control.min}
              max={control.max}
              step={control.step}
              value={value}
              onValueChange={(next) => onChange(control.key, Array.isArray(next) ? next[0] : next)}
              onValueCommitted={onCommit}
            />
          </div>
        )
      })}

      <Button variant="outline" size="sm" onClick={onReset} disabled={!dirty} className="mt-1">
        <RotateCcwIcon data-icon="inline-start" />
        Reset adjustments
      </Button>
    </div>
  )
}
