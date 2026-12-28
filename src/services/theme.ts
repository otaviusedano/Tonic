export type Theme = 'light' | 'dark'

/** Also read by the inline script in index.html, which runs before the first paint. */
const THEME_KEY = 'tonic.theme'

const listeners = new Set<() => void>()

export const getTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

export const setTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Storage unavailable: the choice lasts until the page closes
  }
  listeners.forEach((listener) => listener())
}

export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
