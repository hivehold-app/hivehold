import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <h1 className="font-display text-ink">Hivehold · Study</h1>
  </StrictMode>,
)
