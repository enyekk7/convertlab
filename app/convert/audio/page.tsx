import type { Metadata } from 'next'
import { AudioConverter } from '@/components/audio-converter'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'

export const metadata: Metadata = {
  title: 'Audio Converter — ConvertLab',
  description:
    'Convert MP3, WAV, OGG, M4A and FLAC entirely in your browser. Fast, free and private — files never leave your device.',
}

export default function AudioConvertPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pt-24 pb-16 sm:px-6">
        <p className="font-mono text-[11px] tracking-widest text-primary uppercase">tool / 03</p>
        <h1 className="mt-2 font-sans text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl">
          Audio Converter
        </h1>
        <p className="mt-3 max-w-lg font-mono text-xs leading-relaxed text-muted-foreground">
          Convert between MP3, WAV and OGG. Decoded and re-encoded locally with the Web Audio API — nothing
          is uploaded, ever.
        </p>
        <div className="mt-8">
          <AudioConverter />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
