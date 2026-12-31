import { useEffect, useState } from 'react'

import { useDarkMode } from '~/hooks/useDarkMode'

const SUN =
  'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z'
const MOON = 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z'

const buttonClass =
  'grid size-11 cursor-pointer place-items-center text-muted transition-colors hover:text-text'

export function ThemeToggle() {
  const [mounted, setMounted] = useState(false)
  const { isDarkMode, toggleDarkMode } = useDarkMode()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <button className={buttonClass} aria-label="Toggle theme">
        <div className="size-5" />
      </button>
    )
  }

  return (
    <button
      onClick={toggleDarkMode}
      aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
      className={buttonClass}
    >
      <svg
        className="size-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        aria-hidden="true"
        focusable="false"
      >
        <path d={isDarkMode ? SUN : MOON} />
      </svg>
    </button>
  )
}
