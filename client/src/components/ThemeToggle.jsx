import { useEffect, useState } from 'react'
import { applyTheme, chooseTheme, currentTheme, savedTheme, systemThemeQuery } from '../lib/theme'
import { MoonIcon, SunIcon } from './Icons'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme)

  // Keep following the system until the reader picks a side.
  useEffect(() => {
    applyTheme(theme)
    const query = systemThemeQuery()
    if (!query) return undefined
    const follow = () => {
      if (!savedTheme()) setTheme(query.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [theme])

  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      onClick={() => {
        chooseTheme(next)
        setTheme(next)
      }}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="grid size-10 flex-none cursor-pointer place-items-center rounded-sign hover:bg-zone"
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
