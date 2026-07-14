import type { Metadata } from 'next'
import { ArchiveTool } from '@/components/archive-tool'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'

export const metadata: Metadata = {
  title: 'Archive Tool — ConvertLab',
  description:
    'Create and extract ZIP archives entirely in your browser. No uploads, no servers — your files stay on your device.',
}

export default function ArchivePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main className="flex-1">
        <div className="bg-blueprint w-full border-b border-border">
          <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
            <span className="font-mono text-[11px] tracking-widest text-primary uppercase">
              / tool 04 — archive
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-balance sm:text-5xl">
              Zip &amp; unzip.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground text-pretty">
              Bundle files into a compressed ZIP or open one up and pull out what you need. 100%
              on-device via JSZip.
            </p>
          </div>
        </div>
        <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          <ArchiveTool />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
