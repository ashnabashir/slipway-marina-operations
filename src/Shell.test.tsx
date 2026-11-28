import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import Shell from './Shell'
import { StoreProvider } from './store'

function renderApp(route = '/') {
  return render(<MemoryRouter initialEntries={[route]}><StoreProvider><Shell /></StoreProvider></MemoryRouter>)
}

describe('application shell', () => {
  beforeEach(() => localStorage.clear())

  it('renders dashboard metrics after local repository loads', async () => {
    renderApp()
    expect(await screen.findByText('Occupancy today')).toBeInTheDocument()
    expect(screen.getByText('Open work orders')).toBeInTheDocument()
    expect(screen.getAllByText('Fictional demo data')).toHaveLength(1)
  })

  it('routes to slip inventory', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('link', { name: 'Slips' }))
    expect(screen.getByRole('heading', { name: 'Slips' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dock A' })).toBeInTheDocument()
  })

  it('filters customer cards by vessel name', async () => {
    const user = userEvent.setup()
    renderApp('/customers')
    await user.type(screen.getByRole('searchbox'), 'Lantern')
    expect(screen.getByText('Jonas Pike')).toBeInTheDocument()
    expect(screen.queryByText('Mara Vell')).not.toBeInTheDocument()
  })

  it('opens an accessible reservation dialog', async () => {
    const user = userEvent.setup()
    renderApp('/reservations')
    await user.click(screen.getByRole('button', { name: 'New reservation' }))
    expect(screen.getByRole('dialog', { name: 'Create reservation' })).toBeInTheDocument()
    expect(screen.getByLabelText('Boat')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows invoice details and a payment action', async () => {
    const user = userEvent.setup()
    renderApp('/billing')
    await user.click(screen.getByRole('button', { name: /INV-2026-0501/ }))
    expect(screen.getByText('Transient slip — 6 nights')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Record payment' })).toBeInTheDocument()
  })
})
