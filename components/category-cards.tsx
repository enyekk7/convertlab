import { Archive, ArrowUpRight, FileText, Image as ImageIcon, Music, Video } from 'lucide-react'
import Link from 'next/link'

const categories = [
  {
    id: '01',
    title: 'Image',
    description: 'Convert, compress and resize JPG, PNG, WebP, GIF and BMP. Runs on Canvas API.',
    icon: ImageIcon,
    href: '/convert/image',
    available: true,
  },
  {
    id: '02',
    title: 'Document',
    description: 'Word, PDF, Excel, PowerPoint, EPUB, Markdown, CSV and more — 20+ conversions.',
    icon: FileText,
    href: '/convert/document',
    available: true,
  },
  {
    id: '03',
    title: 'Audio',
    description: 'Convert MP3, WAV, OGG, M4A and FLAC with the Web Audio API.',
    icon: Music,
    href: '/convert/audio',
    available: true,
  },
  {
    id: '04',
    title: 'Video',
    description: 'Convert to WebM or MP4, scale resolution, mute or extract audio.',
    icon: Video,
    href: '/convert/video',
    available: true,
  },
  {
    id: '05',
    title: 'Archive',
    description: 'Create compressed ZIP archives from multiple files, or extract existing ones.',
    icon: Archive,
    href: '/convert/archive',
    available: true,
  },
]

export function CategoryCards() {
  return (
    <section id="tools" aria-labelledby="tools-heading" className="bg-blueprint w-full border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mb-10 flex flex-col gap-3">
          <span className="font-mono text-[11px] tracking-widest text-primary uppercase">/ toolbox</span>
          <h2 id="tools-heading" className="text-3xl font-black tracking-tight text-balance sm:text-5xl">
            Every format.
            <br />
            Zero uploads.
          </h2>
        </div>

        <div className="grid grid-cols-1 border-t border-l border-border sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = cat.icon
            const inner = (
              <>
                <div className="flex items-start justify-between">
                  <Icon className="size-6" aria-hidden="true" />
                  <span className="font-mono text-[11px] tracking-widest text-muted-foreground">
                    {cat.id}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 pt-10">
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    {cat.title}
                    {cat.available ? (
                      <ArrowUpRight
                        className="size-4 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-widest text-muted-foreground uppercase">
                        soon
                      </span>
                    )}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    {cat.description}
                  </p>
                </div>
              </>
            )
            const cellClass =
              'flex flex-col justify-between border-r border-b border-border p-6 min-h-[180px]'

            return cat.available ? (
              <Link
                key={cat.id}
                href={cat.href}
                className={`${cellClass} group bg-card transition-colors hover:bg-secondary`}
              >
                {inner}
              </Link>
            ) : (
              <div key={cat.id} className={`${cellClass} opacity-60`}>
                {inner}
              </div>
            )
          })}

          <div className="flex min-h-[180px] flex-col justify-between border-r border-b border-border bg-primary p-6 text-primary-foreground">
            <span className="font-mono text-[11px] tracking-widest uppercase">the rule</span>
            <p className="text-lg leading-snug font-bold text-balance">
              If it touches a server, it&apos;s not private. Everything here runs on your machine.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
