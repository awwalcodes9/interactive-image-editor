export type Adjustments = {
  brightness: number
  contrast: number
  saturation: number
  exposure: number
  hue: number
  blur: number
  grayscale: number
  sepia: number
  invert: number
}

export type Crop = { x: number; y: number; w: number; h: number }

export type Rotation = 0 | 90 | 180 | 270

export type EditState = {
  adjustments: Adjustments
  rotation: Rotation
  flipH: boolean
  flipV: boolean
  crop: Crop
  presetId: string
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  exposure: 100,
  hue: 0,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  invert: 0,
}

export const FULL_CROP: Crop = { x: 0, y: 0, w: 1, h: 1 }

export const DEFAULT_EDIT: EditState = {
  adjustments: DEFAULT_ADJUSTMENTS,
  rotation: 0,
  flipH: false,
  flipV: false,
  crop: FULL_CROP,
  presetId: "original",
}

export type AdjustmentKey = keyof Adjustments

export const ADJUSTMENT_CONTROLS: {
  key: AdjustmentKey
  label: string
  min: number
  max: number
  step: number
  neutral: number
  unit: string
}[] = [
  { key: "exposure", label: "Exposure", min: 20, max: 200, step: 1, neutral: 100, unit: "%" },
  { key: "brightness", label: "Brightness", min: 20, max: 200, step: 1, neutral: 100, unit: "%" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, step: 1, neutral: 100, unit: "%" },
  { key: "saturation", label: "Saturation", min: 0, max: 250, step: 1, neutral: 100, unit: "%" },
  { key: "hue", label: "Hue shift", min: -180, max: 180, step: 1, neutral: 0, unit: "°" },
  { key: "sepia", label: "Warmth", min: 0, max: 100, step: 1, neutral: 0, unit: "%" },
  { key: "grayscale", label: "Desaturate", min: 0, max: 100, step: 1, neutral: 0, unit: "%" },
  { key: "blur", label: "Blur", min: 0, max: 20, step: 0.1, neutral: 0, unit: "px" },
  { key: "invert", label: "Invert", min: 0, max: 100, step: 1, neutral: 0, unit: "%" },
]

export type Preset = {
  id: string
  name: string
  adjustments: Partial<Adjustments>
}

export const PRESETS: Preset[] = [
  { id: "original", name: "Original", adjustments: {} },
  { id: "punch", name: "Punch", adjustments: { contrast: 125, saturation: 140, exposure: 104 } },
  { id: "faded", name: "Faded", adjustments: { contrast: 82, saturation: 72, brightness: 112 } },
  { id: "mono", name: "Mono", adjustments: { grayscale: 100, contrast: 118 } },
  { id: "noir", name: "Noir", adjustments: { grayscale: 100, contrast: 155, brightness: 92 } },
  { id: "sunset", name: "Sunset", adjustments: { sepia: 42, saturation: 128, exposure: 106 } },
  { id: "vintage", name: "Vintage", adjustments: { sepia: 62, contrast: 92, saturation: 88, brightness: 105 } },
  { id: "cool", name: "Cool", adjustments: { hue: -14, saturation: 112, contrast: 108 } },
  { id: "arctic", name: "Arctic", adjustments: { hue: -28, saturation: 84, brightness: 114, contrast: 96 } },
  { id: "dreamy", name: "Dreamy", adjustments: { blur: 1.4, brightness: 110, saturation: 118, contrast: 92 } },
  { id: "xray", name: "X-Ray", adjustments: { invert: 100, grayscale: 100, contrast: 120 } },
  { id: "acid", name: "Acid", adjustments: { hue: 120, saturation: 190, contrast: 118 } },
]

export function applyPreset(preset: Preset): Adjustments {
  return { ...DEFAULT_ADJUSTMENTS, ...preset.adjustments }
}

export function filterString(a: Adjustments): string {
  const parts = [
    `brightness(${(a.brightness / 100) * (a.exposure / 100)})`,
    `contrast(${a.contrast / 100})`,
    `saturate(${a.saturation / 100})`,
  ]
  if (a.hue) parts.push(`hue-rotate(${a.hue}deg)`)
  if (a.sepia) parts.push(`sepia(${a.sepia / 100})`)
  if (a.grayscale) parts.push(`grayscale(${a.grayscale / 100})`)
  if (a.blur) parts.push(`blur(${a.blur}px)`)
  if (a.invert) parts.push(`invert(${a.invert / 100})`)
  return parts.join(" ")
}

export function isNeutral(state: EditState): boolean {
  return (
    ADJUSTMENT_CONTROLS.every((c) => state.adjustments[c.key] === DEFAULT_ADJUSTMENTS[c.key]) &&
    state.rotation === 0 &&
    !state.flipH &&
    !state.flipV &&
    isFullCrop(state.crop)
  )
}

export function isFullCrop(crop: Crop): boolean {
  return crop.x === 0 && crop.y === 0 && crop.w === 1 && crop.h === 1
}

/** Source dimensions after rotation is applied. */
export function rotatedSize(sw: number, sh: number, rotation: Rotation) {
  const swap = rotation === 90 || rotation === 270
  return { width: swap ? sh : sw, height: swap ? sw : sh }
}

/** Final pixel dimensions of the edited image. */
export function outputSize(
  sw: number,
  sh: number,
  state: EditState,
  ignoreCrop = false,
) {
  const { width, height } = rotatedSize(sw, sh, state.rotation)
  const crop = ignoreCrop ? FULL_CROP : state.crop
  return {
    width: Math.max(1, Math.round(width * crop.w)),
    height: Math.max(1, Math.round(height * crop.h)),
  }
}

/** Rotate a normalized crop rect 90° clockwise so it follows the image. */
export function rotateCrop(crop: Crop): Crop {
  return { x: 1 - crop.y - crop.h, y: crop.x, w: crop.h, h: crop.w }
}

export function clampCrop(crop: Crop): Crop {
  const w = Math.min(1, Math.max(0.02, crop.w))
  const h = Math.min(1, Math.max(0.02, crop.h))
  return {
    w,
    h,
    x: Math.min(1 - w, Math.max(0, crop.x)),
    y: Math.min(1 - h, Math.max(0, crop.y)),
  }
}

type RenderOptions = {
  /** Cap the longest side, used to keep live previews fast. */
  maxSize?: number
  /** Draw the untransformed source (before/after compare). */
  original?: boolean
  /** Skip cropping, used while the crop overlay is active. */
  ignoreCrop?: boolean
  /** Multiply the output resolution (export only). */
  scale?: number
}

/**
 * Pipeline: source -> rotate + flip -> crop -> color filters -> target canvas.
 */
export function renderToCanvas(
  source: HTMLImageElement,
  state: EditState,
  target: HTMLCanvasElement,
  options: RenderOptions = {},
) {
  const sw = source.naturalWidth
  const sh = source.naturalHeight
  if (!sw || !sh) return

  const edit: EditState = options.original ? DEFAULT_EDIT : state
  const crop = options.ignoreCrop || options.original ? FULL_CROP : edit.crop
  const rotated = rotatedSize(sw, sh, edit.rotation)

  const stage = document.createElement("canvas")
  stage.width = rotated.width
  stage.height = rotated.height
  const sctx = stage.getContext("2d")
  if (!sctx) return
  sctx.translate(rotated.width / 2, rotated.height / 2)
  sctx.rotate((edit.rotation * Math.PI) / 180)
  sctx.scale(edit.flipH ? -1 : 1, edit.flipV ? -1 : 1)
  sctx.drawImage(source, -sw / 2, -sh / 2, sw, sh)

  const sx = Math.round(crop.x * rotated.width)
  const sy = Math.round(crop.y * rotated.height)
  const cw = Math.max(1, Math.round(crop.w * rotated.width))
  const ch = Math.max(1, Math.round(crop.h * rotated.height))

  let outW = cw * (options.scale ?? 1)
  let outH = ch * (options.scale ?? 1)
  if (options.maxSize) {
    const ratio = Math.min(1, options.maxSize / Math.max(outW, outH))
    outW *= ratio
    outH *= ratio
  }
  outW = Math.max(1, Math.round(outW))
  outH = Math.max(1, Math.round(outH))

  target.width = outW
  target.height = outH
  const tctx = target.getContext("2d")
  if (!tctx) return
  tctx.clearRect(0, 0, outW, outH)
  tctx.imageSmoothingQuality = "high"
  tctx.filter = filterString(edit.adjustments)
  tctx.drawImage(stage, sx, sy, cw, ch, 0, 0, outW, outH)
  tctx.filter = "none"
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const ASPECT_RATIOS: { id: string; label: string; value: number | null }[] = [
  { id: "free", label: "Free", value: null },
  { id: "1:1", label: "1:1", value: 1 },
  { id: "4:5", label: "4:5", value: 4 / 5 },
  { id: "3:2", label: "3:2", value: 3 / 2 },
  { id: "16:9", label: "16:9", value: 16 / 9 },
]
