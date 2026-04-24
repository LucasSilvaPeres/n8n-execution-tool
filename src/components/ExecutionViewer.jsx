import { useMemo } from 'react'
import { executionToFlow } from '../utils/executionToFlow.js'
import FlowCanvas from './FlowCanvas.jsx'

const STATUS_BADGE = {
  success: 'bg-green-100 text-green-700',
  error: 'bg-red-100 text-red-700',
  running: 'bg-blue-100 text-blue-700',
  waiting: 'bg-yellow-100 text-yellow-700',
}

export default function ExecutionViewer({ execution, onBack }) {
  const { nodes, edges } = useMemo(() => executionToFlow(execution), [execution])

  function downloadJson() {
    const blob = new Blob([JSON.stringify(execution, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `execution-${execution.id || 'data'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const status = execution.status || 'unknown'
  const badgeClass = STATUS_BADGE[status] || 'bg-gray-100 text-gray-700'
  const startedAt = execution.startedAt ? new Date(execution.startedAt).toLocaleString() : '—'
  const workflowName = execution.workflowData?.name || execution.workflowId || '—'

  return (
    <div className="flex flex-col h-screen">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 flex-shrink-0">
        <button
          onClick={onBack}
          className="text-sm text-gray-500 hover:text-gray-800 flex items-center gap-1"
        >
          ← Back
        </button>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-gray-900 text-sm truncate">{workflowName}</span>
          <span className="ml-2 text-xs text-gray-400">#{execution.id}</span>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${badgeClass}`}>
          {status}
        </span>
        <span className="text-xs text-gray-400 hidden sm:block">{startedAt}</span>
        <button
          onClick={downloadJson}
          className="text-sm bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 flex-shrink-0"
        >
          Download JSON
        </button>
        <a
          href="https://github.com/lucasperes/n8n-execution-tool"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-gray-600 hidden sm:block"
        >
          GitHub
        </a>
      </div>

      {/* Canvas */}
      <div className="flex-1 bg-gray-50">
        <FlowCanvas nodes={nodes} edges={edges} />
      </div>
    </div>
  )
}
