import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StatusBar } from '@/shell/phone/StatusBar'

describe('StatusBar', () => {
  it('shows the story clock in 12 h time', () => {
    render(<StatusBar clock={{ day: 'Wed', time: '18:40' }} />)
    expect(screen.getByText('6:40')).toBeInTheDocument()
  })

  it('leaves morning times as they are', () => {
    render(<StatusBar clock={{ day: 'Wed', time: '8:15' }} />)
    expect(screen.getByText('8:15')).toBeInTheDocument()
  })
})
