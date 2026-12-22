import { createContext, useContext } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export type ActualTheme = 'light' | 'dark'

export interface ThemeContextType {
  theme: Theme
  actualTheme: ActualTheme
  setTheme: (theme: Theme) => void
  cycleTheme: () => void
}

export const STORAGE_KEY = 'ht-theme'
const DEFAULT: Theme = 'dark'

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export const readStored = (): Theme => {
  if (typeof window === 'undefined') return DEFAULT
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : DEFAULT
}

export const readSystem = (): ActualTheme =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark' : 'light'

export const resolveTheme = (theme: Theme): ActualTheme => theme === 'system' ? readSystem() : theme

/** Apply theme to documentElement: `data-theme` for SCSS gating, `color-scheme`
 *  for browser canvas/form/scrollbar colors. Exposed for early synchronous use
 *  in main.tsx so first paint matches the persisted/default theme. */
export function applyTheme(actual: ActualTheme): void {
  const root = document.documentElement
  root.setAttribute('data-theme', actual)
  root.style.colorScheme = actual
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider')
  return ctx
}
