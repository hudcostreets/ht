import { HotkeysProvider } from 'use-kbd'
import 'use-kbd/styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { applyTheme, ThemeProvider } from './ThemeContext'
import './theme.scss'
import './index.css'

// Synchronously apply persisted/default theme before React's first paint so
// the page doesn't flash the wrong theme. ThemeProvider re-applies on mount.
{
  const stored = (localStorage.getItem('ht-theme') ?? 'dark') as 'light' | 'dark' | 'system'
  const actual: 'light' | 'dark' = stored === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : stored
  applyTheme(actual)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <HotkeysProvider>
        <App />
      </HotkeysProvider>
    </ThemeProvider>
  </StrictMode>,
)
