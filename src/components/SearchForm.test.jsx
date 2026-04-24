import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import SearchForm from './SearchForm.jsx'

describe('SearchForm', () => {
  it('renders all required fields', () => {
    render(<SearchForm onExecutionReady={() => {}} />)
    expect(screen.getByLabelText(/n8n url/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/api key/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/workflow id/i)).toBeInTheDocument()
  })

  it('shows error when submitting without required fields', async () => {
    render(<SearchForm onExecutionReady={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() => {
      expect(screen.getByText(/url.*required|required.*url/i)).toBeInTheDocument()
    })
  })

  it('calls onExecutionReady with parsed JSON when file provided', async () => {
    const onReady = vi.fn()
    render(<SearchForm onExecutionReady={onReady} />)
    const file = new File([JSON.stringify({ id: 'local-1', workflowData: { nodes: [], connections: {} } })], 'exec.json', { type: 'application/json' })
    const input = screen.getByLabelText(/json/i)
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(onReady).toHaveBeenCalledWith(expect.objectContaining({ id: 'local-1' })))
  })
})
