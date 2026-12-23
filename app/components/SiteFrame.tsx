import type { ReactNode } from 'react'

import { Footer } from './Footer'
import { Navigation } from './Navigation'

/** What surrounds every page, including the error page: skip link, navigation and footer. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Navigation />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}
