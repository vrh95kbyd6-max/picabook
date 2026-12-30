export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'picabook.theme'

export function loadTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // Fall back to white mode when nothing is saved.
  }
  return 'light'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f5f5f7' : '#000000')
  localStorage.setItem(STORAGE_KEY, theme)
}
