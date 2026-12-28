import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import { enableCrossOriginIsolation } from './services/crossOriginIsolation'
import { loadFonts } from './services/fonts'
import './styles/global.css'

enableCrossOriginIsolation()
loadFonts()

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
