import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  children?: ReactNode
}

/** The title of an inner page, with its opening lines in the reading column beside it. */
export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="page-grid items-baseline gap-y-5">
      <h1 className="text-balance text-[clamp(2.6rem,5vw,3.5rem)] font-bold leading-none tracking-[-0.018em]">
        {title}
      </h1>
      <div className="space-y-5 text-pretty text-xl leading-normal">{children}</div>
    </header>
  )
}
