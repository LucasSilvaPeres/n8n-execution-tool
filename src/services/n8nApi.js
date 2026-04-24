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

export async function findExecutionsInRange(n8nUrl, apiKey, workflowId, startedAfter, startedBefore) {
  const after = new Date(startedAfter)
  const before = new Date(startedBefore)
  const found = []
  let cursor = undefined

  while (true) {
    const params = { workflowId, includeData: 'false', limit: 100 }
    if (cursor) params.cursor = cursor

    const res = await proxyFetch(n8nUrl, '/executions', apiKey, params)
    if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
    const result = await res.json()
    const list = result.data || []

    if (list.length === 0) break

    for (const exec of list) {
      const startedAt = new Date(exec.startedAt)
      if (startedAt >= after && startedAt <= before) {
        found.push(exec)
      }
    }

    // Executions ordered desc — stop when oldest page entry is before range
    const oldest = list[list.length - 1]
    if (oldest && new Date(oldest.startedAt) < after) break

    if (!result.nextCursor) break
    cursor = result.nextCursor
  }

  return found
}

export async function getWorkflow(n8nUrl, apiKey, workflowId) {
  const res = await proxyFetch(n8nUrl, `/workflows/${workflowId}`, apiKey)
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  return res.json()
}

export async function getExecution(n8nUrl, apiKey, executionId) {
  const res = await proxyFetch(n8nUrl, `/executions/${executionId}`, apiKey, {
    includeData: 'true',
  })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  const execution = await res.json()
  if (!execution.workflowData && execution.workflowId) {
    execution.workflowData = await getWorkflow(n8nUrl, apiKey, execution.workflowId)
  }
  return execution
}

export async function getWorkflowIdByWebhook(n8nUrl, apiKey, webhookUrl) {
  const webhookPath = new URL(webhookUrl).pathname
  const webhookSegments = webhookPath.split('/').filter(Boolean)
  const hookId = webhookSegments[webhookSegments.length - 1]

  function matchesWebhook(nodes) {
    for (const node of nodes) {
      const nodePath = node.parameters?.path || ''
      if (nodePath && (nodePath === hookId || webhookPath.endsWith('/' + nodePath))) {
        return true
      }
    }
    return false
  }

  let cursor = undefined
  while (true) {
    const params = { limit: 250 }
    if (cursor) params.cursor = cursor

    const res = await proxyFetch(n8nUrl, '/workflows', apiKey, params)
    if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
    const result = await res.json()
    const workflows = result.data || []

    for (const workflow of workflows) {
      const nodes = workflow.nodes?.length ? workflow.nodes : await getWorkflowNodes(n8nUrl, apiKey, workflow.id)
      if (matchesWebhook(nodes)) return workflow.id
    }

    if (!result.nextCursor) break
    cursor = result.nextCursor
  }

  throw new Error(`Workflow not found for webhook URL`)
}

async function getWorkflowNodes(n8nUrl, apiKey, workflowId) {
  const res = await proxyFetch(n8nUrl, `/workflows/${workflowId}`, apiKey)
  if (!res.ok) return []
  const wf = await res.json()
  return wf.nodes || []
}
