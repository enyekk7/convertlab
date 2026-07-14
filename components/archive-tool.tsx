'use client'

import { Archive, Download, FileUp, FolderOpen, RotateCcw, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createZip,
  extractZip,
  type ExtractedFile,
  formatBytes,
  isZipFile,
} from '@/lib/archive-convert'
import { takePendingFile } from '@/lib/pending-file'

type Mode = 'create' | 'extract'
type Status = 'idle' | 'working' | 'done' | 'error'

export function ArchiveTool() {
  const [mode, setMode] = useState<Mode>('create')
  const [files, setFiles] = useState<File[]>([])
  const [zipFile, setZipFile] = useState<File | null>(null)
  const [extracted, setExtracted] = useState<ExtractedFile[]>([])
  const [result, setResult] = useState<{ url: string; name: string; size: number } | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const acceptFiles = useCallback((list: File[]) => {
    if (list.length === 0) return
    setError(null)
    setResult(null)
    setExtracted([])
    setStatus('idle')
    setProgress(0)
    if (list.length === 1 && isZipFile(list[0].name)) {
      setMode('extract')
      setZipFile(list[0])
      setFiles([])
    } else {
      setMode('create')
      setFiles((prev) => [...prev, ...list])
      setZipFile(null)
    }
  }, [])

  useEffect(() => {
    const pending = takePendingFile()
    if (pending) acceptFiles([pending])
  }, [acceptFiles])

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const run = async () => {
    setStatus('working')
    setError(null)
    setProgress(0)
    try {
      if (mode === 'create') {
        const out = await createZip(files, (p) => setProgress(p))
        setResult((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url)
          return { url: URL.createObjectURL(out.blob), name: out.filename, size: out.blob.size }
        })
      } else if (zipFile) {
        const out = await extractZip(zipFile, (p) => setProgress(p))
        setExtracted(out)
      }
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.')
      setStatus('error')
    }
  }

  const reset = () => {
    if (result?.url) URL.revokeObjectURL(result.url)
    setFiles([])
    setZipFile(null)
    setExtracted([])
    setResult(null)
    setStatus('idle')
    setProgress(0)
    setError(null)
  }

  const downloadExtracted = (f: ExtractedFile) => {
    const url = URL.createObjectURL(f.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = f.path.split('/').pop() ?? f.path
    a.click()
    URL.revokeObjectURL(url)
  }

  const downloadAll = () => {
    for (const f of extracted) downloadExtracted(f)
  }

  const hasInput = mode === 'create' ? files.length > 0 : zipFile !== null
  const totalSize = files.reduce((s, f) => s + f.size, 0)

  return (
    <div className="flex flex-col gap-6">
      {/* drop zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Add files: drop files here to zip them, or drop a ZIP to extract it"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          acceptFiles(Array.from(e.dataTransfer.files))
        }}
        className={`flex cursor-pointer flex-col items-center gap-3 border border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? 'border-primary bg-secondary' : 'border-border bg-card hover:border-primary'
        }`}
      >
        <FileUp className="size-7 text-primary" aria-hidden="true" />
        <div>
          <p className="font-bold">Drop files to zip — or a .zip to extract</p>
          <p className="mt-1 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            multiple files supported · everything stays on-device
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            acceptFiles(Array.from(e.target.files ?? []))
            e.target.value = ''
          }}
        />
      </div>

      {hasInput && (
        <>
          {/* 01 / input */}
          <section aria-label="Selected files" className="border border-border bg-card">
            <div className="flex items-center justify-between border-b border-dashed border-border px-4 py-2">
              <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                01 / input
              </span>
              <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                {mode === 'create' ? `${files.length} file(s) · ${formatBytes(totalSize)}` : 'zip archive'}
              </span>
            </div>
            <ul className="max-h-56 divide-y divide-border overflow-y-auto">
              {mode === 'create'
                ? files.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="truncate font-mono text-xs">{f.name}</span>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-[10px] text-muted-foreground">{formatBytes(f.size)}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${f.name}`}
                          onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                          className="cursor-pointer text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <X className="size-3.5" />
                        </button>
                      </span>
                    </li>
                  ))
                : zipFile && (
                    <li className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="truncate font-mono text-xs">{zipFile.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{formatBytes(zipFile.size)}</span>
                    </li>
                  )}
            </ul>
          </section>

          {/* 02 / action */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={run}
              disabled={status === 'working'}
              className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 border border-primary bg-primary font-mono text-sm font-semibold tracking-wide text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mode === 'create' ? <Archive className="size-4" /> : <FolderOpen className="size-4" />}
              {status === 'working'
                ? `working ${Math.round(progress)}%`
                : mode === 'create'
                  ? 'create zip'
                  : 'extract zip'}
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex h-12 cursor-pointer items-center justify-center gap-2 border border-border px-5 font-mono text-sm tracking-wide text-muted-foreground uppercase transition-colors hover:border-foreground hover:text-foreground"
            >
              <RotateCcw className="size-4" />
              reset
            </button>
          </div>

          {error && (
            <p role="alert" className="border border-destructive bg-destructive/10 px-4 py-3 font-mono text-xs text-destructive">
              {error}
            </p>
          )}

          {/* 03 / output — created zip */}
          {result && (
            <section aria-label="Result" className="border border-primary bg-card">
              <div className="flex items-center justify-between border-b border-dashed border-primary/40 px-4 py-2">
                <span className="font-mono text-[10px] tracking-widest text-primary uppercase">03 / output</span>
                <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                  {formatBytes(result.size)}
                </span>
              </div>
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="truncate font-mono text-xs">{result.name}</span>
                <a
                  href={result.url}
                  download={result.name}
                  className="flex h-11 items-center justify-center gap-2 border border-primary bg-primary px-5 font-mono text-xs font-semibold tracking-wide text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary"
                >
                  <Download className="size-4" />
                  download zip
                </a>
              </div>
            </section>
          )}

          {/* 03 / output — extracted files */}
          {extracted.length > 0 && (
            <section aria-label="Extracted files" className="border border-primary bg-card">
              <div className="flex items-center justify-between border-b border-dashed border-primary/40 px-4 py-2">
                <span className="font-mono text-[10px] tracking-widest text-primary uppercase">
                  03 / extracted · {extracted.length} file(s)
                </span>
                <button
                  type="button"
                  onClick={downloadAll}
                  className="cursor-pointer font-mono text-[10px] tracking-widest text-primary uppercase underline-offset-2 hover:underline"
                >
                  download all
                </button>
              </div>
              <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                {extracted.map((f) => (
                  <li key={f.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="truncate font-mono text-xs">{f.path}</span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="font-mono text-[10px] text-muted-foreground">{formatBytes(f.size)}</span>
                      <button
                        type="button"
                        aria-label={`Download ${f.path}`}
                        onClick={() => downloadExtracted(f)}
                        className="cursor-pointer text-primary transition-colors hover:text-foreground"
                      >
                        <Download className="size-4" />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
