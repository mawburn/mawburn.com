import type { ReactNode } from 'react'

import { RSSIcon } from './icons'
import { ThemeToggle } from './ThemeToggle'

/**
 * Runs before first paint (it sits at the top of the wrapper, so it executes during HTML
 * parsing). Applies the saved/system theme to this wrapper; app.css turns the page light while a
 * wrapper without `dark` is on it, so the rest of the site stays dark.
 */
const themeScript = `(function(){var el=document.currentScript&&document.currentScript.parentElement;if(!el)return;var t=null;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}el.classList.toggle('dark',t==='dark');el.style.colorScheme=t})();`

export function BlogShell({ children }: { children: ReactNode }) {
  return (
    <div
      data-blog-theme
      suppressHydrationWarning
      className="dark wrap pb-12 pt-top"
      style={{ colorScheme: 'dark' }}
    >
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      {children}
    </div>
  )
}

/** A row for blog pages: optional content on the left, RSS and theme toggle on the right. */
export function BlogToolbar({ left }: { left?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 text-base font-medium">
      <div>{left}</div>
      <div className="-mr-3 flex items-center gap-2">
        <a
          href="/rss.xml"
          className="plain-link flex min-h-11 items-center gap-2 text-muted transition-colors hover:text-text"
          title="RSS Feed"
        >
          <RSSIcon size={18} />
          <span>RSS</span>
        </a>
        <ThemeToggle />
      </div>
    </div>
  )
}
