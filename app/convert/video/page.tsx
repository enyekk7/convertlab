import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'
import { VideoConverter } from '@/components/video-converter'

export const metadata: Metadata = {
  title: 'Video Converter — ConvertLab',
  description:
    'Convert, resize and mute videos entirely in your browser. Fast, free and private — files never leave your device.',
}

export default function VideoConvertPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pt-24 pb-16 sm:px-6">
        <p className="font-mono text-[11px] tracking-widest text-primary uppercase">tool / 04</p>
        <h1 className="mt-2 font-sans text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl">
          Video Converter
        </h1>
        <p className="mt-3 max-w-lg font-mono text-xs leading-relaxed text-muted-foreground">
          Convert to WebM or MP4, scale resolution down, strip audio, or extract the soundtrack. Everything
          runs locally in your browser.
        </p>
        <div className="mt-8">
          <VideoConverter />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
