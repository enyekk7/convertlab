'use client'

import { Download, FileText, Loader2, RefreshCw, UploadCloud } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FORMATS,
  TARGETS,
  convertDocument,
  detectFormat,
  type DocFormat,
} from '@/lib/doc-convert'
import { takePendingFile } from '@/lib/pending-file'

const ACCEPT = '.pdf,.docx,.doc,.xlsx,.xls,.csv,.ods,.pptx,.txt,.html,.htm,.md,.markdown,.epub,.rtf'

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function DocumentConverter() {
  const inputRef = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [source, setSource] = useState<DocFormat | null>(null)
  const [target, setTarget] = useState<DocFormat | null>(null)
  const [output, setOutput] = useState<{ blob: Blob; url: string; filename: string } | null>(null)
  const [converting, setConverting] = useState(false)
  const [step, setStep] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadFile = useCallback((next: File | undefined | null) => {
    if (!next) return
    const fmt = detectFormat(next.name)
    if (!fmt) {
      setError('Unsupported file. Try PDF, DOCX, XLSX, CSV, ODS, PPTX, TXT, HTML, MD, EPUB or RTF.')
      return
    }
    setError(null)
    setFile(next)
    setSource(fmt)
    setTarget(TARGETS[fmt][0] ?? null)
    setOutput((prev) => {
      if (prev) URL.revokeObjectURL(prev.url)
      return null
    })
  }, [])

  // Pick up a file dropped on the landing page.
  useEffect(() => {
    const pending = takePendingFile()
    if (pending) loadFile(pending)
  }, [loadFile])

  const runConvert = useCallback(async () => {
    if (!file || !source || !target) return
    setConverting(true)
    setError(null)
    setOutput((prev) => {
      if (prev) URL.revokeObjectURL(prev.url)
      return null
    })
    try {
      const result = await convertDocument(file, source, target, setStep)
      setOutput({
        blob: result.blob,
        url: URL.createObjectURL(result.blob),
        filename: result.filename,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed. The file may be corrupted.')
    } finally {
      setConverting(false)
      setStep(null)
    }
  }, [file, source, target])

  if (!file || !source) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a document to convert"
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
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => loadFile(e.target.files?.[0])}
        />
        <div className="flex items-center justify-between border-b border-dashed border-border px-4 py-2">
          <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            input / document
          </span>
          <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            pdf docx xlsx pptx +7
          </span>
        </div>
        <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
          <UploadCloud className="size-8 text-primary" aria-hidden="true" />
          <p className="text-lg font-bold sm:text-xl">Drop a document here</p>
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

  const targets = TARGETS[source]

  return (
    <div className="grid w-full grid-cols-1 gap-px border border-border bg-border lg:grid-cols-[340px_1fr]">
      {/* Left panel: source info + target selection */}
      <div className="flex flex-col gap-px bg-border">
        <section aria-labelledby="source-heading" className="flex flex-col gap-4 bg-card p-5">
          <h2
            id="source-heading"
            className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase"
          >
            01 / source
          </h2>
          <div className="flex items-center gap-3 border border-border bg-background px-4 py-3">
            <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-mono text-sm font-semibold" title={file.name}>
                {file.name}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {FORMATS[source].label} · {formatBytes(file.size)}
              </span>
            </div>
          </div>
        </section>

        <section aria-labelledby="target-heading" className="flex flex-1 flex-col gap-4 bg-card p-5">
          <h2
            id="target-heading"
            className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase"
          >
            02 / convert to
          </h2>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Target format">
            {targets.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={target === t}
                onClick={() => {
                  setTarget(t)
                  setOutput((prev) => {
                    if (prev) URL.revokeObjectURL(prev.url)
                    return null
                  })
                }}
                className={`cursor-pointer border px-3 py-3 font-mono text-xs font-semibold tracking-wide uppercase transition-colors ${
                  target === t
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground'
                }`}
              >
                {FORMATS[t].label}
              </button>
            ))}
          </div>
          <p className="font-mono text-[11px] leading-relaxed text-muted-foreground">
            conversion is text-based — complex layouts, images and charts are simplified
          </p>
        </section>

        <button
          type="button"
          onClick={() => {
            if (output) URL.revokeObjectURL(output.url)
            setOutput(null)
            setFile(null)
            setSource(null)
            setTarget(null)
            setError(null)
          }}
          className="flex cursor-pointer items-center justify-center gap-2 bg-card px-5 py-4 font-mono text-xs font-semibold tracking-wide text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Change document
        </button>
      </div>

      {/* Right panel: run + result */}
      <div className="flex flex-col gap-px bg-border">
        <section
          aria-label="Conversion"
          className="relative flex min-h-[280px] flex-1 flex-col items-center justify-center gap-6 overflow-hidden bg-card px-4 pt-10 pb-4 sm:min-h-[380px]"
        >
          <span className="absolute top-3 left-4 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            03 / run
          </span>

          {converting ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
              <p aria-live="polite" className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
                {step ?? 'converting'}…
              </p>
            </div>
          ) : output ? (
            <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
              <div className="flex size-16 items-center justify-center border-2 border-primary">
                <FileText className="size-7 text-primary" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-mono text-sm font-semibold break-all">{output.filename}</p>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatBytes(output.blob.size)} — ready
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5 text-center">
              <p className="max-w-xs font-mono text-xs leading-relaxed text-muted-foreground">
                {FORMATS[source].label} → {target ? FORMATS[target].label : '—'}
              </p>
              <button
                type="button"
                onClick={runConvert}
                disabled={!target}
                className="cursor-pointer border border-primary bg-primary px-8 py-4 font-mono text-sm font-semibold tracking-wide text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary disabled:pointer-events-none disabled:opacity-40"
              >
                Convert now
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="max-w-sm text-center font-mono text-xs text-destructive">
              {error}
            </p>
          )}
        </section>

        <section aria-label="Result" className="flex flex-col gap-5 bg-card p-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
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
              <dd className="font-mono text-sm font-semibold tabular-nums">
                {output ? formatBytes(output.blob.size) : '—'}
              </dd>
            </div>
            <div className="flex flex-col gap-1 overflow-hidden">
              <dt className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                target
              </dt>
              <dd className="truncate font-mono text-sm font-semibold">
                {target ? FORMATS[target].label : '—'}
              </dd>
            </div>
          </dl>

          <a
            href={output?.url}
            download={output?.filename}
            aria-disabled={!output || converting}
            className={`flex items-center justify-center gap-2 border px-6 py-4 font-mono text-sm font-semibold tracking-wide uppercase transition-colors ${
              output && !converting
                ? 'border-primary bg-primary text-primary-foreground hover:bg-transparent hover:text-primary'
                : 'pointer-events-none border-border bg-secondary text-muted-foreground'
            }`}
          >
            <Download className="size-4" aria-hidden="true" />
            Download {target ? FORMATS[target].label : ''}
          </a>
        </section>
      </div>
    </div>
  )
}
