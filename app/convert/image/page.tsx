import type { Metadata } from 'next'
import { ImageConverter } from '@/components/image-converter'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'

export const metadata: Metadata = {
  title: 'Image Converter — ConvertLab',
  description:
    'Convert, compress and resize images to JPG, PNG or WebP directly in your browser. Private and instant — no uploads.',
}

export default function ImageConverterPage() {
  return (
    <>
      <SiteNav />

      <main className="bg-blueprint flex min-h-dvh flex-col">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-widest text-primary uppercase">
              / tool 01 — image
            </span>
            <h1 className="text-3xl font-black tracking-tight text-balance sm:text-5xl">
              Image Converter
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty sm:text-base">
              Convert, compress and resize — processed on your device, never uploaded.
            </p>
          </div>

          <ImageConverter />
        </div>
        <SiteFooter />
      </main>
    </>
  )
}
