import type { ReactNode } from 'react'

type PageSectionProps = {
  id: string
  title: string
  children: ReactNode
}

/** A section of an inner page. On wide screens its heading stays in view beside a long section. */
export function PageSection({ id, title, children }: PageSectionProps) {
  return (
    <section aria-labelledby={id} className="page-grid items-baseline gap-y-4">
      <h2
        id={id}
        className="text-balance text-[1.75rem] font-bold leading-tight tracking-[-0.012em] cols:sticky cols:top-8"
      >
        {title}
      </h2>
      <div>{children}</div>
    </section>
  )
}
