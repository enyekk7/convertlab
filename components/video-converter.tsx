'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, FileVideo, Loader2, RefreshCw, UploadCloud } from 'lucide-react'
import Link from 'next/link'
import { convertAudio, formatBytes, formatDuration } from '@/lib/audio-convert'
import { convertVideo, probeVideo, type VideoProbe } from '@/lib/video-convert'
import { takePendingFile } from '@/lib/pending-file'

type VideoTargetFormat = 'webm' | 'mp4' | 'audio'

const VIDEO_TARGETS: { id: VideoTargetFormat; label: string; note: string }[] = [
  { id: 'webm', label: 'WEBM', note: 'VP9 + Opus. Best support for in-browser encoding.' },
  { id: 'mp4', label: 'MP4', note: 'H.264 when your browser can record it.' },
  { id: 'audio', label: 'AUDIO (MP3)', note: 'Throw away the picture, keep the soundtrack.' },
]

type Status = 'empty' | 'ready' | 'working' | 'done' | 'error'

type Result = {
  blob: Blob
  url: string
  name: string
  isAudioOnly: boolean
}

const SCALES = [
  { id: 1, label: '100%' },
  { id: 0.75, label: '75%' },
  { id: 0.5, label: '50%' },
] as const

export function VideoConverter() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [info, setInfo] = useState<VideoProbe | null>(null)
  const [target, setTarget] = useState<VideoTargetFormat>('webm')
  const [scale, setScale] = useState<number>(1)
  const [mute, setMute] = useState(false)
  const [status, setStatus] = useState<Status>('empty')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [dragging, setDragging] = useState(false)

  const loadFile = useCallback(async (f: File | undefined | null) => {
    if (!f) return
    if (!f.type.startsWith('video/') && !/\.(mp4|webm|mov|mkv|avi|m4v|ogv)$/i.test(f.name)) {
      setError('That does not look like a video file.')
      return
    }
    setError(null)
    setResult(null)
    setInfo(null)
    setFile(f)
    setStatus('ready')
    try {
      setInfo(await probeVideo(f))
    } catch {
      setError('This video format cannot be decoded by your browser.')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    const pending = takePendingFile()
    if (pending) void loadFile(pending)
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
    setProgress(0)
    try {
      let blob: Blob
      let name: string
      let isAudioOnly = false

      if (target === 'audio') {
        // Extract the soundtrack: decodeAudioData handles the audio track of
        // mp4/webm containers directly.
        const out = await convertAudio(file, { target: 'mp3' })
        blob = out.blob
        name = out.filename
        isAudioOnly = true
        setProgress(1)
      } else {
        const out = await convertVideo(
          file,
          {
            target,
            maxHeight: info && scale < 1 ? Math.round(info.height * scale) : 0,
            mute,
          },
          (pct) => setProgress(pct / 100),
        )
        blob = out.blob
        name = out.filename
      }

      setResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url)
        return { blob, url: URL.createObjectURL(blob), name, isAudioOnly }
      })
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.')
      setStatus('error')
    }
  }

  const reset = () => {
    setFile(null)
    setInfo(null)
    setResult(null)
    setError(null)
    setProgress(0)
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
              <FileVideo className="size-8 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-sans text-sm font-semibold text-foreground">{file.name}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {formatBytes(file.size)}
                  {info ? ` · ${info.width}×${info.height} · ${formatDuration(info.durationSec)}` : ''}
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
              void loadFile(e.dataTransfer.files?.[0])
            }}
            className={`mt-6 flex w-full cursor-pointer flex-col items-center gap-3 border border-dashed px-4 py-10 transition-colors ${
              dragging ? 'border-primary bg-secondary' : 'border-border hover:border-primary'
            }`}
          >
            <UploadCloud className="size-8 text-primary" aria-hidden="true" />
            <span className="font-sans text-sm font-semibold text-foreground">
              Drop a video file or click to browse
            </span>
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              mp4 webm mov mkv
            </span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v"
          className="sr-only"
          onChange={(e) => void loadFile(e.target.files?.[0])}
        />
      </section>

      {/* Panel 02 — output + parameters */}
      <section className="relative bg-card p-4 pt-10 sm:p-6 sm:pt-12">
        <span className="absolute top-0 left-0 border-r border-b border-border bg-secondary px-2 py-1 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
          02 / output + parameters
        </span>

        <div role="radiogroup" aria-label="Output format" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {VIDEO_TARGETS.map((t) => (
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

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
          <fieldset className="flex items-center gap-2">
            <legend className="sr-only">Resolution scale</legend>
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">scale</span>
            {SCALES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={scale === s.id}
                onClick={() => setScale(s.id)}
                disabled={target === 'audio'}
                className={`cursor-pointer border px-3 py-1.5 font-mono text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  scale === s.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-foreground hover:border-primary'
                }`}
              >
                {s.label}
              </button>
            ))}
          </fieldset>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={mute}
              onChange={(e) => setMute(e.target.checked)}
              disabled={target === 'audio'}
              className="size-4 cursor-pointer accent-primary"
            />
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              remove audio
            </span>
          </label>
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
            disabled={!file || !info || status === 'working'}
            className="flex cursor-pointer items-center justify-center gap-2 bg-primary px-6 py-3 font-mono text-xs font-bold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {status === 'working' ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {Math.round(progress * 100)}%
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
              download ({formatBytes(result.blob.size)})
            </a>
          )}
        </div>

        {status === 'working' && (
          <div className="mt-4 h-2 w-full border border-border" aria-hidden="true">
            <div
              className="h-full bg-primary transition-[width] duration-300"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        )}

        {status === 'done' && result && (
          <div className="mt-4">
            <p className="mb-2 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
              ready / preview
            </p>
            {result.isAudioOnly ? (
              // biome-ignore lint/a11y/useMediaCaption: user-generated conversion output has no caption track
              <audio controls src={result.url} className="w-full" />
            ) : (
              // biome-ignore lint/a11y/useMediaCaption: user-generated conversion output has no caption track
              <video controls src={result.url} className="max-h-72 w-full border border-border bg-secondary" />
            )}
          </div>
        )}

        <p className="mt-4 font-mono text-[10px] leading-relaxed text-muted-foreground">
          Conversion replays the video through a canvas + MediaRecorder pipeline, entirely in your browser.
          Processing takes about as long as the clip itself. Nothing is uploaded.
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
