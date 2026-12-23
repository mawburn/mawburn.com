import { useEffect, useState } from 'react'

import { formatPortlandTime } from '~/utils/portland-time'

/**
 * Portland's current time, formatted in the visitor's locale (12/24h etc.).
 * Rendered after mount so SSR and hydration markup match.
 */
export function PortlandTime() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(id)
  }, [])

  return (
    <span className="tabular-nums whitespace-nowrap">
      {now ? formatPortlandTime(now) : '\u00a0'}
    </span>
  )
}
