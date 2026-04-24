function parsePosition(pos) {
  if (!pos) return { x: 0, y: 0 }
  if (Array.isArray(pos)) return { x: pos[0] ?? 0, y: pos[1] ?? 0 }
  return { x: pos.x ?? 0, y: pos.y ?? 0 }
}

// n8n JSON exports store execution.data as a compressed string.
// The array holds all values; dicts/arrays reference other indices via numeric strings.
// A string sitting AT an index in the array is a final value — not a further reference.
function decompressN8nData(raw) {
  if (typeof raw !== 'string') return raw
  let arr
  try { arr = JSON.parse(raw) } catch { return null }
  if (!Array.isArray(arr)) return arr

  function resolveIndex(idx) {
    const v = arr[idx]
    if (Array.isArray(v)) return v.map(item => resolveRef(item))
    if (v && typeof v === 'object') {
      const out = {}
      for (const [k, item] of Object.entries(v)) out[k] = resolveRef(item)
      return out
    }
    return v // string/number/bool/null at this index → final value
  }

  function resolveRef(val) {
    if (typeof val === 'string' && /^\d+$/.test(val)) return resolveIndex(parseInt(val, 10))
    if (Array.isArray(val)) return val.map(item => resolveRef(item))
    if (val && typeof val === 'object') {
      const out = {}
      for (const [k, item] of Object.entries(val)) out[k] = resolveRef(item)
      return out
    }
    return val
  }

  return resolveIndex(0)
}

export function executionToFlow(execution) {
  if (!execution) return { nodes: [], edges: [] }
  const workflowData = execution.workflowData || {}
  const rawNodes = workflowData.nodes || []
  const rawConnections = workflowData.connections || {}

  const execData = typeof execution.data === 'string'
    ? decompressN8nData(execution.data)
    : execution.data

  const runData = execData?.resultData?.runData || {}

  const allNodes = rawNodes.map(node => {
    const isSticky = node.type === 'n8n-nodes-base.stickyNote'
    const base = {
      id: node.id || node.name,
      position: parsePosition(node.position),
    }
    if (isSticky) {
      return {
        ...base,
        type: 'stickyNote',
        zIndex: -1,
        style: {
          width: node.parameters?.width ?? 240,
          height: node.parameters?.height ?? 160,
        },
        selectable: false,
        draggable: false,
        data: { content: node.parameters?.content ?? '' },
      }
    }
    return {
      ...base,
      type: 'n8nNode',
      zIndex: 1,
      data: {
        label: node.name,
        nodeType: node.type,
        status: getNodeStatus(runData[node.name]),
        runData: runData[node.name] || null,
      },
    }
  })

  // Sticky notes first so regular nodes render on top
  const nodes = [
    ...allNodes.filter(n => n.type === 'stickyNote'),
    ...allNodes.filter(n => n.type !== 'stickyNote'),
  ]

  const nameToId = Object.fromEntries(rawNodes.map(n => [n.name, n.id || n.name]))

  const edges = []
  for (const [sourceName, connGroups] of Object.entries(rawConnections)) {
    const sourceId = nameToId[sourceName]
    if (!sourceId) continue
    for (const group of connGroups.main || []) {
      for (const conn of group) {
        const targetId = nameToId[conn.node]
        if (!targetId) continue
        edges.push({
          id: `${sourceId}-${targetId}`,
          source: sourceId,
          target: targetId,
          type: 'smoothstep',
        })
      }
    }
  }

  return { nodes, edges }
}

function getNodeStatus(nodeRunData) {
  if (!nodeRunData || nodeRunData.length === 0) return 'pending'
  if (nodeRunData.some(d => d.error)) return 'error'
  return 'success'
}
