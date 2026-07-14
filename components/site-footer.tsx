import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-baseline gap-2">
          <span className="font-sans text-sm font-black tracking-tight lowercase">
            convert<span className="text-primary">lab</span>
          </span>
          <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            no cloud. no logs. no accounts.
          </span>
        </div>
        <nav aria-label="Footer" className="flex items-center gap-5">
          <Link
            href="/convert/image"
            className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            Image tool
          </Link>
          <Link
            href="/#tools"
            className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            All tools
          </Link>
        </nav>
      </div>
    </footer>
  )
}
