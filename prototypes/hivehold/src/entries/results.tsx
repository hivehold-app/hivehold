import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ResultsPage } from '@/home/ResultsPage'
import '@/styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ResultsPage />
  </StrictMode>,
)
