function workerUrl() {
  return import.meta.env.VITE_WORKER_URL || 'http://localhost:8787'
}

function proxyFetch(n8nUrl, path, apiKey, queryParams = {}) {
  const target = new URL(`${n8nUrl}/api/v1${path}`)
  Object.entries(queryParams).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') target.searchParams.set(k, v)
  })
  const proxyTarget = `${workerUrl()}?url=${encodeURIComponent(target.toString())}`
  return fetch(proxyTarget, {
    headers: { 'X-N8N-API-KEY': apiKey, 'Accept': 'application/json' },
  })
}

export async function getExecutions(n8nUrl, apiKey, workflowId, startedAfter, startedBefore) {
  const res = await proxyFetch(n8nUrl, '/executions', apiKey, {
    workflowId,
    startedAfter,
    startedBefore,
    limit: 100,
    includeData: 'true',
  })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  return res.json()
}

export async function getExecution(n8nUrl, apiKey, executionId) {
  const res = await proxyFetch(n8nUrl, `/executions/${executionId}`, apiKey, {
    includeData: 'true',
  })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  return res.json()
}

export async function getWorkflowIdByWebhook(n8nUrl, apiKey, webhookUrl) {
  const webhookPath = new URL(webhookUrl).pathname
  const webhookSegments = webhookPath.split('/').filter(Boolean)
  const hookId = webhookSegments[webhookSegments.length - 1]

  const res = await proxyFetch(n8nUrl, '/workflows', apiKey, { limit: 250 })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  const { data: workflows } = await res.json()

  for (const workflow of workflows) {
    for (const node of workflow.nodes || []) {
      const nodePath = node.parameters?.path || ''
      if (nodePath && (nodePath === hookId || webhookPath.endsWith('/' + nodePath))) {
        return workflow.id
      }
    }
  }
  throw new Error(`Workflow not found for webhook URL`)
}
