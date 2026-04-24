import { render, screen } from '@testing-library/react'
import { ReactFlowProvider } from '@xyflow/react'
import N8nNode from './N8nNode.jsx'

const wrap = (ui) => render(<ReactFlowProvider>{ui}</ReactFlowProvider>)

describe('N8nNode', () => {
  it('renders node label', () => {
    wrap(<N8nNode data={{ label: 'HTTP Request', nodeType: 'n8n-nodes-base.httpRequest', status: 'success', runData: null }} />)
    expect(screen.getByText('HTTP Request')).toBeInTheDocument()
  })

  it('shows success indicator for success status', () => {
    wrap(<N8nNode data={{ label: 'A', nodeType: 'n8n-nodes-base.start', status: 'success', runData: null }} />)
    expect(screen.getByTestId('status-indicator')).toHaveClass('bg-green-400')
  })

  it('shows error indicator for error status', () => {
    wrap(<N8nNode data={{ label: 'A', nodeType: 'n8n-nodes-base.start', status: 'error', runData: null }} />)
    expect(screen.getByTestId('status-indicator')).toHaveClass('bg-red-500')
  })

  it('shows pending indicator for pending status', () => {
    wrap(<N8nNode data={{ label: 'A', nodeType: 'n8n-nodes-base.start', status: 'pending', runData: null }} />)
    expect(screen.getByTestId('status-indicator')).toHaveClass('bg-gray-300')
  })
})
