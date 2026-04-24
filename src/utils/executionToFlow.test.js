import { describe, it, expect } from 'vitest'
import { executionToFlow } from './executionToFlow.js'

const mockExecution = {
  id: 'exec-1',
  status: 'success',
  workflowData: {
    nodes: [
      { id: 'node-a', name: 'Start', type: 'n8n-nodes-base.start', position: [100, 200] },
      { id: 'node-b', name: 'HTTP Request', type: 'n8n-nodes-base.httpRequest', position: [300, 200] },
    ],
    connections: {
      Start: {
        main: [[{ node: 'HTTP Request', type: 'main', index: 0 }]],
      },
    },
  },
  data: {
    resultData: {
      runData: {
        'HTTP Request': [{ executionTime: 120, data: { main: [[{ json: { ok: true } }]] } }],
      },
    },
  },
}

describe('executionToFlow', () => {
  it('creates a node per workflowData node', () => {
    const { nodes } = executionToFlow(mockExecution)
    expect(nodes).toHaveLength(2)
    expect(nodes[0].id).toBe('node-a')
    expect(nodes[1].id).toBe('node-b')
  })

  it('maps position correctly', () => {
    const { nodes } = executionToFlow(mockExecution)
    expect(nodes[0].position).toEqual({ x: 100, y: 200 })
  })

  it('assigns success status to nodes with run data', () => {
    const { nodes } = executionToFlow(mockExecution)
    const httpNode = nodes.find(n => n.id === 'node-b')
    expect(httpNode.data.status).toBe('success')
  })

  it('assigns pending status to nodes without run data', () => {
    const { nodes } = executionToFlow(mockExecution)
    const startNode = nodes.find(n => n.id === 'node-a')
    expect(startNode.data.status).toBe('pending')
  })

  it('creates edges from connections', () => {
    const { edges } = executionToFlow(mockExecution)
    expect(edges).toHaveLength(1)
    expect(edges[0].source).toBe('node-a')
    expect(edges[0].target).toBe('node-b')
  })

  it('handles execution with no run data', () => {
    const exec = { ...mockExecution, data: null }
    const { nodes } = executionToFlow(exec)
    expect(nodes.every(n => n.data.status === 'pending')).toBe(true)
  })

  it('assigns error status to nodes with error run data', () => {
    const exec = {
      ...mockExecution,
      data: {
        resultData: {
          runData: {
            'HTTP Request': [{ error: { message: 'timeout' } }],
          },
        },
      },
    }
    const { nodes } = executionToFlow(exec)
    const httpNode = nodes.find(n => n.id === 'node-b')
    expect(httpNode.data.status).toBe('error')
  })
})
