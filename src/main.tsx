import { HotkeysProvider } from 'use-kbd'
import 'use-kbd/styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { applyTheme, readStored, resolveTheme } from './theme'
import { ThemeProvider } from './ThemeContext'
import './theme.scss'
import './index.css'

// Apply the persisted/default theme before React's first paint, so the page doesn't flash the wrong one.
applyTheme(resolveTheme(readStored()))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <HotkeysProvider>
        <App />
      </HotkeysProvider>
    </ThemeProvider>
  </StrictMode>,
)
