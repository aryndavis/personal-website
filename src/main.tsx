import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource/pixelify-sans/latin-400.css'
import '@fontsource/pixelify-sans/latin-500.css'
import '@fontsource/pixelify-sans/latin-600.css'
import '@fontsource/vt323/latin-400.css'
import App from './App.tsx'
import { loadPage, moduleFor, preloadOtherPages } from './pageModules'
import { adoptHashLink, currentRoute } from './router'
import './styles.css'

adoptHashLink()

// The prerendered text stays up until the opening page's code is here too, so the app replaces it with the
// finished page instead of an empty one. If it can't load, the app still starts (and shows the page when it can).
const opening = loadPage(moduleFor(currentRoute())).catch(() => {})
opening.then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
  preloadOtherPages()
})
