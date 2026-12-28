import { useSyncExternalStore } from 'react'

import { getTheme, setTheme, subscribeTheme, type Theme } from '@/services/theme'

interface UseThemeReturn {
  theme: Theme
  toggleTheme: () => void
}

const useTheme = (): UseThemeReturn => {
  const theme = useSyncExternalStore(subscribeTheme, getTheme)
  return { theme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}

export default useTheme
