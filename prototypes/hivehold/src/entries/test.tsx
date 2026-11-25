import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { TestApp } from '@/test/TestApp'
import '@/styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <TestApp />
    </MotionConfig>
  </StrictMode>,
)
