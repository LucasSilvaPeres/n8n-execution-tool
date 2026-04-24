import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getExecutions, getExecution, getWorkflowIdByWebhook } from './n8nApi.js'

const WORKER = 'http://localhost:8787'
const N8N = 'http://n8n.local'
const KEY = 'test-api-key'

beforeEach(() => {
  vi.stubEnv('VITE_WORKER_URL', WORKER)
  vi.stubGlobal('fetch', vi.fn())
})

describe('getExecutions', () => {
  it('calls proxy with correct url and api key header', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], nextCursor: null }),
    })

    await getExecutions(N8N, KEY, 'wf-1', '2024-01-01T00:00:00Z', '2024-01-02T00:00:00Z')

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`url=${encodeURIComponent(N8N + '/api/v1/executions')}`),
      expect.objectContaining({ headers: expect.objectContaining({ 'X-N8N-API-KEY': KEY }) })
    )
  })

  it('throws on non-ok response', async () => {
    fetch.mockResolvedValue({ ok: false, status: 401 })
    await expect(getExecutions(N8N, KEY, 'wf-1')).rejects.toThrow('401')
  })
})

describe('getExecution', () => {
  it('calls proxy with execution id in url', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'exec-42' }),
    })

    await getExecution(N8N, KEY, 'exec-42')

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent('/api/v1/executions/exec-42')),
      expect.anything()
    )
  })
})

describe('getWorkflowIdByWebhook', () => {
  it('returns workflow id when webhook path matches a node', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: 'wf-99',
          nodes: [{ type: 'n8n-nodes-base.webhook', parameters: { path: 'my-hook' } }],
        }],
        nextCursor: null,
      }),
    })

    const id = await getWorkflowIdByWebhook(N8N, KEY, 'http://n8n.local/webhook/my-hook')
    expect(id).toBe('wf-99')
  })

  it('throws when no matching workflow found', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ id: 'wf-1', nodes: [] }], nextCursor: null }),
    })

    await expect(
      getWorkflowIdByWebhook(N8N, KEY, 'http://n8n.local/webhook/no-match')
    ).rejects.toThrow('not found')
  })
})
