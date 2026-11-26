import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useApp } from '@/app/store'
import { HiveMeter } from '@/app/components/HiveMeter'
import { TabBar } from '@/app/components/TabBar'

beforeEach(() => useApp.getState().reset())
afterEach(() => {
  vi.restoreAllMocks()
  useApp.getState().reset()
})

describe('HiveMeter', () => {
  it('shows the percentage, band word and the rise since the morning', () => {
    render(<HiveMeter health={76} start={68} id="home.meter" />)
    expect(screen.getByText('76%')).toBeInTheDocument()
    expect(screen.getByText('Buzzing')).toBeInTheDocument()
    expect(screen.getByText('▲ 8 since Wed morning')).toBeInTheDocument()
  })

  it('hides the delta chip when nothing has changed', () => {
    render(<HiveMeter health={68} start={68} id="home.meter" />)
    expect(screen.queryByText(/since Wed morning/)).not.toBeInTheDocument()
  })

  it('shows a falling chip when health dropped', () => {
    render(<HiveMeter health={60} start={68} id="hive.meter" />)
    expect(screen.getByText('▼ 8 since Wed morning')).toBeInTheDocument()
  })

  it('shows the bear paw only below 40', () => {
    const { rerender } = render(<HiveMeter health={35} start={68} id="home.meter" />)
    expect(screen.getByTestId('bear-paw')).toBeInTheDocument()
    rerender(<HiveMeter health={40} start={68} id="home.meter" />)
    expect(screen.queryByTestId('bear-paw')).not.toBeInTheDocument()
  })

  it('explains itself in a Queen bubble when tapped', async () => {
    const { container } = render(<HiveMeter health={68} start={68} id="home.meter" />)
    await userEvent.click(container.querySelector('[data-tap="home.meter"]')!)
    expect(screen.getByText("This is the hive's health. Chores done on time fill it up.")).toBeInTheDocument()
  })
})

describe('TabBar', () => {
  it('selects a tab on tap', async () => {
    const selectTab = vi.spyOn(useApp.getState(), 'selectTab')
    render(<TabBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Hive' }))
    expect(selectTab).toHaveBeenCalledWith('hive')
  })

  it('tags every tab with its tap id', () => {
    const { container } = render(<TabBar />)
    const ids = [...container.querySelectorAll('[data-tap]')].map((el) => el.getAttribute('data-tap'))
    expect(ids).toEqual(['tab.home', 'tab.hive', 'tab.calendar', 'tab.logbook', 'tab.buzz'])
  })
})
