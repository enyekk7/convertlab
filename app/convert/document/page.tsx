import type { Metadata } from 'next'
import { DocumentConverter } from '@/components/document-converter'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'

export const metadata: Metadata = {
  title: 'Document Converter — ConvertLab',
  description:
    'Convert Word, PDF, Excel, PowerPoint, EPUB, Markdown and more directly in your browser. Private and instant — no uploads.',
}

export default function DocumentConverterPage() {
  return (
    <>
      <SiteNav />

      <main className="bg-blueprint flex min-h-dvh flex-col">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-widest text-primary uppercase">
              / tool 02 — document
            </span>
            <h1 className="text-3xl font-black tracking-tight text-balance sm:text-5xl">
              Document Converter
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty sm:text-base">
              Word, PDF, Excel, PowerPoint, EPUB and more — converted on your device, never
              uploaded.
            </p>
          </div>

          <DocumentConverter />
        </div>
        <SiteFooter />
      </main>
    </>
  )
}
