import { CategoryCards } from '@/components/category-cards'
import { SiteFooter } from '@/components/site-footer'
import { SiteNav } from '@/components/site-nav'
import { UploadCard } from '@/components/upload-card'

const tickerItems = [
  'Files never leave your device',
  'No upload wait',
  'No sign-up',
  'No file size limits',
  'Works offline',
  'Zero telemetry',
]

export default function HomePage() {
  return (
    <>
      <SiteNav />

      <main className="flex min-h-dvh flex-col">
        {/* Hero — solid brand block */}
        <section
          aria-labelledby="hero-heading"
          className="w-full bg-primary text-primary-foreground"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-14 sm:px-6 sm:py-20">
            <div className="flex flex-col gap-5">
              <span className="font-mono text-[11px] tracking-widest uppercase">
                / on-device file conversion
              </span>
              <h1
                id="hero-heading"
                className="max-w-4xl text-[2.6rem] leading-[1.05] font-black tracking-tight text-balance sm:text-6xl lg:text-7xl"
              >
                Convert files.
                <br />
                No cloud. No limits.
              </h1>
              <p className="max-w-md text-base leading-relaxed text-pretty sm:text-lg">
                Image, video, audio and document conversion that runs entirely in your browser.
                Your files never touch a server.
              </p>
            </div>

            <UploadCard />
          </div>
        </section>

        {/* Marquee ticker */}
        <div
          aria-hidden="true"
          className="w-full overflow-hidden border-b border-border bg-background py-3"
        >
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span
                key={i}
                className="flex items-center gap-8 font-mono text-[11px] tracking-widest text-muted-foreground uppercase"
              >
                {item}
                <span className="text-primary">•</span>
              </span>
            ))}
          </div>
        </div>
        <ul className="sr-only">
          {tickerItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <CategoryCards />
        <SiteFooter />
      </main>
    </>
  )
}
