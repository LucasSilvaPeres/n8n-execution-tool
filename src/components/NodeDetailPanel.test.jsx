import { render, screen, fireEvent } from '@testing-library/react'
import NodeDetailPanel from './NodeDetailPanel.jsx'

const runData = [
  { data: { main: [[{ json: { key: 'value', count: 42 } }]] }, executionTime: 55 },
]

describe('NodeDetailPanel', () => {
  it('returns null when no node selected', () => {
    const { container } = render(<NodeDetailPanel node={null} onClose={() => {}} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders node label', () => {
    const node = { data: { label: 'HTTP Request', nodeType: 'n8n-nodes-base.httpRequest', status: 'success', runData } }
    render(<NodeDetailPanel node={node} onClose={() => {}} />)
    expect(screen.getByText('HTTP Request')).toBeInTheDocument()
  })

  it('calls onClose when close button clicked', () => {
    const onClose = vi.fn()
    const node = { data: { label: 'X', nodeType: 'n8n-nodes-base.start', status: 'success', runData: null } }
    render(<NodeDetailPanel node={node} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })
})
