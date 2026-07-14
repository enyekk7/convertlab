import { Archive, ArrowUpRight, FileText, Image as ImageIcon, Music, Video } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'

export const metadata: Metadata = {
  title: 'All Tools — ConvertLab',
  description:
    'Every ConvertLab tool in one place: document, audio, video, archive and image conversion. 100% on-device, no uploads.',
}

const tools = [
  {
    id: '01',
    title: 'Document Converter',
    icon: FileText,
    href: '/convert/document',
    tagline: 'Word, PDF, Excel, PowerPoint, EPUB, Markdown and more.',
    description:
      'Text-based document conversion running entirely in your browser. Layout-heavy files are simplified: text, headings, tables and lists are preserved.',
    features: [
      'Word (DOCX) → PDF',
      'PDF → Word (DOCX)',
      'Excel (XLSX) → PDF',
      'PDF → Excel (XLSX)',
      'PowerPoint (PPTX) → PDF',
      'PDF → PowerPoint (PPTX)',
      'TXT → PDF',
      'PDF → TXT',
      'EPUB → PDF',
      'PDF → EPUB',
      'HTML → PDF',
      'PDF → HTML',
      'Markdown → PDF',
      'PDF → Markdown',
      'CSV → Excel (XLSX)',
      'Excel (XLSX) → CSV',
      'ODS ↔ XLSX',
      'RTF ↔ DOCX',
    ],
    engine: 'jsPDF · pdf.js · mammoth · SheetJS · JSZip',
  },
  {
    id: '02',
    title: 'Audio Converter',
    icon: Music,
    href: '/convert/audio',
    tagline: 'Decode anything your browser plays, encode to MP3 or WAV.',
    description:
      'Uses the Web Audio API to decode your file, then re-encodes it on-device. MP3 output is 192 kbps stereo; WAV is lossless 16-bit PCM.',
    features: [
      'MP3 → WAV',
      'WAV → MP3',
      'OGG → MP3 / WAV',
      'M4A / AAC → MP3 / WAV',
      'FLAC → MP3 / WAV',
      'Opus → MP3 / WAV',
    ],
    engine: 'Web Audio API · lamejs MP3 encoder',
  },
  {
    id: '03',
    title: 'Video Converter',
    icon: Video,
    href: '/convert/video',
    tagline: 'Re-encode video to WebM or MP4, scale, mute, or rip the audio.',
    description:
      'Plays your video through a canvas + MediaRecorder pipeline and records a new file. Conversion runs in real time (a 1-minute clip takes about a minute).',
    features: [
      'MP4 / MOV / MKV / AVI → WebM',
      'WebM → MP4 (when your browser supports H.264 recording)',
      'Scale resolution: 100% / 75% / 50%',
      'Mute: strip the audio track',
      'Extract soundtrack → MP3',
    ],
    engine: 'Canvas · MediaRecorder · Web Audio API',
  },
  {
    id: '04',
    title: 'Archive Tool',
    icon: Archive,
    href: '/convert/archive',
    tagline: 'Create ZIP archives and extract them — fully offline.',
    description:
      'Bundle multiple files into a compressed ZIP, or open an existing ZIP and pull out exactly the files you need. Nothing is ever uploaded.',
    features: [
      'Create ZIP from multiple files',
      'DEFLATE compression (adjustable level)',
      'Extract ZIP: list all entries',
      'Download individual files from an archive',
      'Download all extracted files at once',
    ],
    engine: 'JSZip',
  },
  {
    id: '05',
    title: 'Image Converter',
    icon: ImageIcon,
    href: '/convert/image',
    tagline: 'Convert, compress and resize images with the Canvas API.',
    description:
      'The original ConvertLab tool. Re-encodes images on a canvas with live preview, quality slider and proportional resize.',
    features: [
      'JPG ↔ PNG ↔ WebP',
      'GIF / BMP → JPG / PNG / WebP',
      'Compress: quality slider 10–100%',
      'Resize: proportional scale 10–100%',
      'Live before/after size comparison',
    ],
    engine: 'Canvas API',
  },
]

export default function ToolsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main className="flex-1">
        <div className="bg-blueprint w-full border-b border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <span className="font-mono text-[11px] tracking-widest text-primary uppercase">
              / all tools
            </span>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-balance sm:text-6xl">
              The full toolbox.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty sm:text-base">
              Five converters, one rule: your files never leave your machine. Every engine below
              runs 100% inside your browser — no servers, no uploads, no accounts.
            </p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-8">
            {tools.map((tool) => {
              const Icon = tool.icon
              return (
                <article
                  key={tool.id}
                  className="border border-border bg-card"
                  aria-labelledby={`tool-${tool.id}`}
                >
                  <div className="flex items-center justify-between border-b border-dashed border-border px-5 py-2.5">
                    <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                      {tool.id} / {tool.title}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-primary uppercase">
                      <span className="size-1.5 bg-primary" aria-hidden="true" />
                      live
                    </span>
                  </div>

                  <div className="flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:gap-12">
                    <div className="flex flex-col gap-4 lg:w-2/5">
                      <Icon className="size-8 text-primary" aria-hidden="true" />
                      <div>
                        <h2 id={`tool-${tool.id}`} className="text-2xl font-black tracking-tight">
                          {tool.title}
                        </h2>
                        <p className="mt-1 text-sm font-bold text-primary text-pretty">{tool.tagline}</p>
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                        {tool.description}
                      </p>
                      <p className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                        engine: {tool.engine}
                      </p>
                      <Link
                        href={tool.href}
                        className="mt-2 inline-flex h-11 w-fit items-center gap-2 border border-primary bg-primary px-5 font-mono text-xs font-semibold tracking-wide text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary"
                      >
                        Open {tool.title}
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="flex-1">
                      <p className="mb-3 font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                        supported operations
                      </p>
                      <ul className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2">
                        {tool.features.map((f) => (
                          <li
                            key={f}
                            className="flex items-center gap-2 bg-card px-3 py-2.5 font-mono text-xs"
                          >
                            <span className="size-1 shrink-0 bg-primary" aria-hidden="true" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
