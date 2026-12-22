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

try {
  adoptHashLink()
} catch (error) {
  // An old link the browser won't swap in: the page still starts, at the address as typed.
  console.error('old #/ link not adopted', error)
}

/** The page's code didn't load (twice: it reloads once first). Its prerendered text stays readable, with a way to retry. */
function showLoadFailure() {
  const note = document.createElement('p')
  note.className = 'load-failed'
  note.setAttribute('role', 'alert')
  note.append('This page couldn’t finish loading, so links and filters won’t work yet. ')
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.textContent = 'Try again'
  retry.addEventListener('click', () => window.location.reload())
  note.append(retry)
  document.getElementById('root')?.prepend(note)
}

// The prerendered text stays up until the opening page's code is here too, so the app replaces it with the
// finished page instead of an empty one. If it can't load, the prerendered text stays, rather than an empty page.
loadPage(moduleFor(currentRoute())).then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
  preloadOtherPages()
}, showLoadFailure)
