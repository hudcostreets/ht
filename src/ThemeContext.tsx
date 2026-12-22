import { type ReactNode, useEffect, useState } from 'react'
import { type ActualTheme, applyTheme, readStored, readSystem, STORAGE_KEY, type Theme, ThemeContext } from './theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readStored)
  const [systemTheme, setSystemTheme] = useState<ActualTheme>(readSystem)
  const actualTheme: ActualTheme = theme === 'system' ? systemTheme : theme

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light')
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) setThemeState(e.newValue as Theme)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, theme)
    applyTheme(actualTheme)
  }, [theme, actualTheme])

  const setTheme = (t: Theme) => setThemeState(t)
  const cycleTheme = () => setThemeState(prev =>
    prev === 'dark' ? 'light' : prev === 'light' ? 'system' : 'dark',
  )

  return (
    <ThemeContext.Provider value={{ theme, actualTheme, setTheme, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
