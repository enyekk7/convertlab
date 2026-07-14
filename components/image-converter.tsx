'use client'

import { Download, ImageIcon, Loader2, RefreshCw, UploadCloud } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { takePendingFile } from '@/lib/pending-file'

type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp'

const formats: { value: OutputFormat; label: string; ext: string; hasQuality: boolean }[] = [
  { value: 'image/jpeg', label: 'JPG', ext: 'jpg', hasQuality: true },
  { value: 'image/png', label: 'PNG', ext: 'png', hasQuality: false },
  { value: 'image/webp', label: 'WebP', ext: 'webp', hasQuality: true },
]

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ImageConverter() {
  const inputRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const [file, setFile] = useState<File | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)
  const [format, setFormat] = useState<OutputFormat>('image/webp')
  const [quality, setQuality] = useState(85)
  const [scale, setScale] = useState(100)
  const [output, setOutput] = useState<{ blob: Blob; url: string } | null>(null)
  const [converting, setConverting] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadFile = useCallback((next: File | undefined | null) => {
    if (!next) return
    if (!next.type.startsWith('image/')) {
      setError('That file is not an image. Try JPG, PNG, WebP, GIF or BMP.')
      return
    }
    setError(null)
    const url = URL.createObjectURL(next)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      imageRef.current = img
      setDims({ w: img.naturalWidth, h: img.naturalHeight })
      setFile(next)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setError('Could not read this image. It may be corrupted or an unsupported format.')
    }
    img.src = url
  }, [])

  // Pick up a file dropped on the landing page.
  useEffect(() => {
    const pending = takePendingFile()
    if (pending) loadFile(pending)
  }, [loadFile])

  // Re-convert whenever inputs change (debounced for slider drags).
  useEffect(() => {
    const img = imageRef.current
    if (!img || !dims) return
    setConverting(true)
    const timer = setTimeout(() => {
      const targetW = Math.max(1, Math.round(dims.w * (scale / 100)))
      const targetH = Math.max(1, Math.round(dims.h * (scale / 100)))
      const canvas = document.createElement('canvas')
      canvas.width = targetW
      canvas.height = targetH
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setConverting(false)
        return
      }
      if (format === 'image/jpeg') {
        // JPEG has no alpha channel; flatten onto white.
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, targetW, targetH)
      }
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, targetW, targetH)
      canvas.toBlob(
        (blob) => {
          if (blob) {
            setOutput((prev) => {
              if (prev) URL.revokeObjectURL(prev.url)
              return { blob, url: URL.createObjectURL(blob) }
            })
          }
          setConverting(false)
        },
        format,
        quality / 100,
      )
    }, 250)
    return () => clearTimeout(timer)
  }, [dims, format, quality, scale])

  const activeFormat = formats.find((f) => f.value === format)!
  const outputName = file ? `${file.name.replace(/\.[^.]+$/, '')}.${activeFormat.ext}` : ''
  const sizeDelta =
    file && output ? Math.round(((output.blob.size - file.size) / file.size) * 100) : null

  if (!file) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload an image to convert"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          loadFile(e.dataTransfer.files?.[0])
        }}
        className={`group flex w-full max-w-2xl cursor-pointer flex-col items-stretch border-2 border-dashed bg-card transition-colors ${
          dragging ? 'border-primary' : 'border-border hover:border-primary'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => loadFile(e.target.files?.[0])}
        />
        <div className="flex items-center justify-between border-b border-dashed border-border px-4 py-2">
          <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            input / image
          </span>
          <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            jpg png webp gif bmp
          </span>
        </div>
        <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
          <UploadCloud className="size-8 text-primary" aria-hidden="true" />
          <p className="text-lg font-bold sm:text-xl">Drop an image here</p>
          <span className="border border-primary bg-primary px-5 py-2.5 font-mono text-xs font-semibold tracking-wide text-primary-foreground uppercase transition-colors group-hover:bg-transparent group-hover:text-primary">
            Browse files
          </span>
          {error && (
            <p role="alert" className="font-mono text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="grid w-full grid-cols-1 gap-px border border-border bg-border lg:grid-cols-[340px_1fr]">
      {/* Left panel: options */}
      <div className="flex flex-col gap-px bg-border">
        <section aria-labelledby="format-heading" className="flex flex-col gap-4 bg-card p-5">
          <h2
            id="format-heading"
            className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase"
          >
            01 / output format
          </h2>
          <div className="flex border border-border" role="radiogroup" aria-label="Output format">
            {formats.map((f, i) => (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={format === f.value}
                onClick={() => setFormat(f.value)}
                className={`flex-1 cursor-pointer px-4 py-3 font-mono text-xs font-semibold tracking-wide uppercase transition-colors ${
                  i > 0 ? 'border-l border-border' : ''
                } ${
                  format === f.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="options-heading" className="flex flex-1 flex-col gap-6 bg-card p-5">
          <h2
            id="options-heading"
            className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase"
          >
            02 / parameters
          </h2>

          <div className={`flex flex-col gap-3 ${activeFormat.hasQuality ? '' : 'opacity-40'}`}>
            <div className="flex items-center justify-between">
              <label htmlFor="quality" className="text-sm font-semibold">
                Quality
              </label>
              <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                {quality}
              </span>
            </div>
            <input
              id="quality"
              type="range"
              min={10}
              max={100}
              value={quality}
              disabled={!activeFormat.hasQuality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="slider-technical w-full"
            />
            <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
              {activeFormat.hasQuality
                ? 'lower = smaller file'
                : 'png is lossless — quality n/a'}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label htmlFor="scale" className="text-sm font-semibold">
                Resize
              </label>
              <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                {scale}%
              </span>
            </div>
            <input
              id="scale"
              type="range"
              min={10}
              max={100}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="slider-technical w-full"
            />
            {dims && (
              <p className="font-mono text-[11px] leading-relaxed text-muted-foreground tabular-nums">
                {Math.round(dims.w * (scale / 100))} × {Math.round(dims.h * (scale / 100))} px
              </p>
            )}
          </div>
        </section>

        <button
          type="button"
          onClick={() => {
            if (output) URL.revokeObjectURL(output.url)
            setOutput(null)
            setFile(null)
            setDims(null)
            imageRef.current = null
            setScale(100)
          }}
          className="flex cursor-pointer items-center justify-center gap-2 bg-card px-5 py-4 font-mono text-xs font-semibold tracking-wide text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Change image
        </button>
      </div>

      {/* Right panel: preview + download */}
      <div className="flex flex-col gap-px bg-border">
        <section
          aria-label="Preview"
          className="relative flex min-h-[280px] flex-1 items-center justify-center overflow-hidden bg-card px-4 pt-10 pb-4 sm:min-h-[380px]"
        >
          <span className="absolute top-3 left-4 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            03 / preview
          </span>
          {output ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={output.url}
              alt={`Preview of ${outputName}`}
              className="max-h-[420px] w-auto max-w-full border border-border object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <ImageIcon className="size-8" aria-hidden="true" />
              <p className="font-mono text-xs uppercase">generating preview…</p>
            </div>
          )}
        </section>

        <section aria-label="File information" className="flex flex-col gap-5 bg-card p-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
            <div className="flex flex-col gap-1">
              <dt className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                original
              </dt>
              <dd className="font-mono text-sm font-semibold tabular-nums">
                {formatBytes(file.size)}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                output
              </dt>
              <dd className="flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums">
                {converting ? (
                  <Loader2 className="size-3.5 animate-spin text-primary" aria-label="Converting" />
                ) : output ? (
                  formatBytes(output.blob.size)
                ) : (
                  '—'
                )}
                {!converting && sizeDelta !== null && (
                  <span
                    className={`text-xs font-medium ${sizeDelta <= 0 ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    {sizeDelta > 0 ? `+${sizeDelta}%` : `${sizeDelta}%`}
                  </span>
                )}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                dimensions
              </dt>
              <dd className="font-mono text-sm font-semibold tabular-nums">
                {dims ? `${dims.w} × ${dims.h}` : '—'}
              </dd>
            </div>
            <div className="flex flex-col gap-1 overflow-hidden">
              <dt className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                file
              </dt>
              <dd className="truncate font-mono text-sm font-semibold" title={file.name}>
                {file.name}
              </dd>
            </div>
          </dl>

          <a
            href={output?.url}
            download={outputName}
            aria-disabled={!output || converting}
            className={`flex items-center justify-center gap-2 border px-6 py-4 font-mono text-sm font-semibold tracking-wide uppercase transition-colors ${
              output && !converting
                ? 'border-primary bg-primary text-primary-foreground hover:bg-transparent hover:text-primary'
                : 'pointer-events-none border-border bg-secondary text-muted-foreground'
            }`}
          >
            <Download className="size-4" aria-hidden="true" />
            Download {activeFormat.label}
          </a>
        </section>
      </div>
    </div>
  )
}
