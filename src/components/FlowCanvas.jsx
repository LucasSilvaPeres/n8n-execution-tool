import { useCallback, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import N8nNode from './N8nNode.jsx'
import StickyNote from './StickyNote.jsx'
import NodeDetailPanel from './NodeDetailPanel.jsx'

const nodeTypes = { n8nNode: N8nNode, stickyNote: StickyNote }

export default function FlowCanvas({ nodes: initialNodes, edges: initialEdges }) {
  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)
  const [selectedNode, setSelectedNode] = useState(null)

  const onNodeClick = useCallback((_, node) => {
    if (node.type === 'stickyNote') return
    setSelectedNode(prev => prev?.id === node.id ? null : node)
  }, [])

  return (
    <div className="w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        fitView
        fitViewOptions={{ padding: 0.2 }}
      >
        <Background color="#e5e7eb" gap={16} />
        <Controls showInteractive={false} />
        <MiniMap nodeColor={n => {
          const s = n.data?.status
          return s === 'success' ? '#22c55e' : s === 'error' ? '#ef4444' : '#d1d5db'
        }} />
      </ReactFlow>
      <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
    </div>
  )
}
