'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, FileAudio, Loader2, RefreshCw, UploadCloud } from 'lucide-react'
import Link from 'next/link'
import { type AudioTarget, convertAudio, formatBytes, formatDuration } from '@/lib/audio-convert'
import { takePendingFile } from '@/lib/pending-file'

const AUDIO_TARGETS: { id: AudioTarget; label: string; note: string }[] = [
  { id: 'mp3', label: 'MP3', note: 'Small files, plays everywhere. 192 kbps.' },
  { id: 'wav', label: 'WAV', note: 'Lossless PCM. Large but perfect quality.' },
]

type Status = 'empty' | 'ready' | 'working' | 'done' | 'error'

type Result = {
  blob: Blob
  url: string
  name: string
}

export function AudioConverter() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [duration, setDuration] = useState<number | null>(null)
  const [target, setTarget] = useState<AudioTarget>('mp3')
  const [status, setStatus] = useState<Status>('empty')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [dragging, setDragging] = useState(false)

  const loadFile = useCallback((f: File | undefined | null) => {
    if (!f) return
    if (!f.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i.test(f.name)) {
      setError('That does not look like an audio file.')
      return
    }
    setError(null)
    setResult(null)
    setDuration(null)
    setFile(f)
    setStatus('ready')
    const probe = document.createElement('audio')
    const url = URL.createObjectURL(f)
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => {
      setDuration(Number.isFinite(probe.duration) ? probe.duration : null)
      URL.revokeObjectURL(url)
    }
    probe.onerror = () => URL.revokeObjectURL(url)
    probe.src = url
  }, [])

  useEffect(() => {
    const pending = takePendingFile()
    if (pending) loadFile(pending)
  }, [loadFile])

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url)
    }
  }, [result])

  const run = async () => {
    if (!file) return
    setStatus('working')
    setError(null)
    try {
      const out = await convertAudio(file, { target })
      setResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url)
        return { blob: out.blob, url: URL.createObjectURL(out.blob), name: out.filename }
      })
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.')
      setStatus('error')
    }
  }

  const reset = () => {
    setFile(null)
    setDuration(null)
    setResult(null)
    setError(null)
    setStatus('empty')
  }

  return (
    <div className="flex flex-col gap-px border border-border bg-border">
      {/* Panel 01 — source */}
      <section className="relative bg-card p-4 sm:p-6">
        <span className="absolute top-0 left-0 border-r border-b border-border bg-secondary px-2 py-1 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
          01 / source
        </span>

        {file ? (
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <FileAudio className="size-8 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-sans text-sm font-semibold text-foreground">{file.name}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {formatBytes(file.size)}
                  {duration !== null ? ` · ${formatDuration(duration)}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={reset}
              className="flex w-fit cursor-pointer items-center gap-2 border border-border px-3 py-2 font-mono text-[11px] tracking-widest text-muted-foreground uppercase transition-colors hover:border-primary hover:text-primary"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              change file
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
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
            className={`mt-6 flex w-full cursor-pointer flex-col items-center gap-3 border border-dashed px-4 py-10 transition-colors ${
              dragging ? 'border-primary bg-secondary' : 'border-border hover:border-primary'
            }`}
          >
            <UploadCloud className="size-8 text-primary" aria-hidden="true" />
            <span className="font-sans text-sm font-semibold text-foreground">
              Drop an audio file or click to browse
            </span>
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              mp3 wav ogg m4a aac flac
            </span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus"
          className="sr-only"
          onChange={(e) => loadFile(e.target.files?.[0])}
        />
      </section>

      {/* Panel 02 — output format */}
      <section className="relative bg-card p-4 pt-10 sm:p-6 sm:pt-12">
        <span className="absolute top-0 left-0 border-r border-b border-border bg-secondary px-2 py-1 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
          02 / output format
        </span>
        <div role="radiogroup" aria-label="Output format" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {AUDIO_TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={target === t.id}
              onClick={() => {
                setTarget(t.id)
                if (status === 'done') setStatus('ready')
              }}
              className={`cursor-pointer border px-3 py-3 text-left transition-colors ${
                target === t.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:border-primary'
              }`}
            >
              <span className="block font-mono text-xs font-bold tracking-widest uppercase">{t.label}</span>
              <span
                className={`mt-1 block font-mono text-[10px] leading-relaxed ${
                  target === t.id ? 'text-primary-foreground/80' : 'text-muted-foreground'
                }`}
              >
                {t.note}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Panel 03 — run */}
      <section className="relative bg-card p-4 pt-10 sm:p-6 sm:pt-12">
        <span className="absolute top-0 left-0 border-r border-b border-border bg-secondary px-2 py-1 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
          03 / run
        </span>

        {error && (
          <p role="alert" className="mb-4 border border-primary bg-secondary px-3 py-2 font-mono text-xs text-primary">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={run}
            disabled={!file || status === 'working'}
            className="flex cursor-pointer items-center justify-center gap-2 bg-primary px-6 py-3 font-mono text-xs font-bold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {status === 'working' ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                converting…
              </>
            ) : (
              'convert now'
            )}
          </button>

          {status === 'done' && result && (
            <a
              href={result.url}
              download={result.name}
              className="flex items-center justify-center gap-2 border border-primary px-6 py-3 font-mono text-xs font-bold tracking-widest text-primary uppercase transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <Download className="size-4" aria-hidden="true" />
              download {target} ({formatBytes(result.blob.size)})
            </a>
          )}
        </div>

        {status === 'done' && result && (
          <div className="mt-4">
            <p className="mb-2 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              ready / preview
            </p>
            {/* biome-ignore lint/a11y/useMediaCaption: user-generated conversion output has no caption track */}
            <audio controls src={result.url} className="w-full" />
          </div>
        )}

        <p className="mt-4 font-mono text-[10px] leading-relaxed text-muted-foreground">
          Decoding and encoding run entirely in your browser via the Web Audio API. Nothing is uploaded.
        </p>
      </section>

      <div className="flex items-center justify-between bg-card px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-muted-foreground uppercase transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          back to tools
        </Link>
        <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">100% local</span>
      </div>
    </div>
  )
}
