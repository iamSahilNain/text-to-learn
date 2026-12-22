// The active theme lives on <html data-theme>. With no saved choice the page
// follows the system setting. index.html repeats the read before first paint.
const THEME_KEY = 'ttl:theme'

export function systemThemeQuery() {
  return window.matchMedia?.('(prefers-color-scheme: dark)') ?? null
}

export function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    // Storage can be blocked; the system setting still applies.
    return null
  }
}

export function currentTheme() {
  return savedTheme() ?? (systemThemeQuery()?.matches ? 'dark' : 'light')
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c0e12' : '#ffffff')
}

export function chooseTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Still applies for this visit.
  }
  applyTheme(theme)
}
