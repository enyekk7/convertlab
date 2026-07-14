'use client'

import { Moon, Sun } from 'lucide-react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

export function SiteNav() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6"
      >
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-sans text-lg font-black tracking-tight lowercase">
            convert<span className="text-primary">lab</span>
          </span>
          <span className="hidden font-mono text-[10px] tracking-widest text-muted-foreground uppercase sm:inline">
            v1.0
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 font-mono text-[10px] tracking-widest text-muted-foreground uppercase sm:flex">
            <span className="size-1.5 bg-primary" aria-hidden="true" />
            on-device
          </span>

          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex size-9 cursor-pointer items-center justify-center border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              {resolvedTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          )}

          <Link
            href="/tools"
            className="flex h-9 items-center border border-primary bg-primary px-4 font-mono text-xs font-semibold tracking-wide text-primary-foreground uppercase transition-colors hover:bg-transparent hover:text-primary"
          >
            Open Tool
          </Link>
        </div>
      </nav>
    </header>
  )
}
