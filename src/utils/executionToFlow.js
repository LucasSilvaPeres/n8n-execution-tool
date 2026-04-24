export function executionToFlow(execution) {
  const workflowData = execution.workflowData || {}
  const rawNodes = workflowData.nodes || []
  const rawConnections = workflowData.connections || {}
  const runData = execution.data?.resultData?.runData || {}

  const nodes = rawNodes.map(node => ({
    id: node.id || node.name,
    position: { x: (node.position ?? [0, 0])[0], y: (node.position ?? [0, 0])[1] },
    type: 'n8nNode',
    data: {
      label: node.name,
      nodeType: node.type,
      status: getNodeStatus(runData[node.name]),
      runData: runData[node.name] || null,
    },
  }))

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
