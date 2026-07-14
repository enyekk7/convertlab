'use client'

import { ArrowRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { detectFormat } from '@/lib/doc-convert'
import { setPendingFile } from '@/lib/pending-file'

export function UploadCard() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = (file: File | undefined | null) => {
    if (!file) return
    if (file.type.startsWith('image/')) {
      setError(null)
      setPendingFile(file)
      router.push('/convert/image')
      return
    }
    if (file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name)) {
      setError(null)
      setPendingFile(file)
      router.push('/convert/audio')
      return
    }
    if (file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi|m4v|ogv)$/i.test(file.name)) {
      setError(null)
      setPendingFile(file)
      router.push('/convert/video')
      return
    }
    if (/\.zip$/i.test(file.name)) {
      setError(null)
      setPendingFile(file)
      router.push('/convert/archive')
      return
    }
    if (detectFormat(file.name)) {
      setError(null)
      setPendingFile(file)
      router.push('/convert/document')
      return
    }
    setError('Unsupported file type. Images, documents, audio, video and ZIP all work.')
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop a file here or browse to convert"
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
          handleFile(e.dataTransfer.files?.[0])
        }}
        className={`group relative flex cursor-pointer flex-col items-stretch border-2 border-dashed transition-colors ${
          dragging
            ? 'border-primary-foreground bg-primary-foreground/10'
            : 'border-primary-foreground/40 hover:border-primary-foreground'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*,audio/*,video/*,.zip,.pdf,.docx,.doc,.xlsx,.xls,.csv,.ods,.pptx,.txt,.html,.htm,.md,.markdown,.epub,.rtf"
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <div className="flex items-center justify-between border-b border-dashed border-primary-foreground/30 px-4 py-2">
          <span className="font-mono text-[10px] tracking-widest uppercase">input / file</span>
          <span className="font-mono text-[10px] tracking-widest uppercase">img · doc · audio · video</span>
        </div>

        <div className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:py-12">
          <p className="text-xl font-bold text-balance sm:text-2xl">Drop a file here</p>
          <span className="flex items-center gap-2 border border-primary-foreground bg-primary-foreground px-5 py-2.5 font-mono text-xs font-semibold tracking-wide text-primary uppercase transition-colors group-hover:bg-transparent group-hover:text-primary-foreground">
            Browse files
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="border border-primary-foreground/40 px-4 py-2 text-left font-mono text-xs">
          {error}
        </p>
      )}
    </div>
  )
}
