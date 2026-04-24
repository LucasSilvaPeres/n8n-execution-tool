import { useMemo } from 'react'
import { executionToFlow } from '../utils/executionToFlow.js'
import FlowCanvas from './FlowCanvas.jsx'

const STATUS_BADGE = {
  success: 'bg-green-100 text-green-700',
  error: 'bg-red-100 text-red-700',
  running: 'bg-blue-100 text-blue-700',
  waiting: 'bg-yellow-100 text-yellow-700',
}

const STATUS_DOT = {
  success: 'bg-green-400',
  error: 'bg-red-400',
  running: 'bg-blue-400',
  waiting: 'bg-yellow-400',
}

export default function ExecutionViewer({
  execution,
  executions = [],
  loadingExecution = false,
  downloadingAll = false,
  onSelectExecution,
  onDownloadAll,
  onBack,
}) {
  const { nodes, edges, error: flowError } = useMemo(() => {
    try {
      return executionToFlow(execution)
    } catch (err) {
      console.error('executionToFlow failed:', err, execution)
      return { nodes: [], edges: [], error: err.message }
    }
  }, [execution])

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
  const hasSidebar = executions.length > 1

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      {hasSidebar && (
        <div className="w-60 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col">
          <div className="px-3 py-2.5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
            <span className="text-xs font-medium text-gray-500">{executions.length} executions</span>
            <button
              onClick={onDownloadAll}
              disabled={downloadingAll}
              className="text-xs text-gray-500 hover:text-gray-800 disabled:opacity-50"
            >
              {downloadingAll ? 'Downloading…' : 'Download all'}
            </button>
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {executions.map(exec => {
              const isActive = String(execution.id) === String(exec.id)
              const dotClass = STATUS_DOT[exec.status] || 'bg-gray-300'
              return (
                <li key={exec.id}>
                  <button
                    onClick={() => onSelectExecution(exec.id)}
                    disabled={loadingExecution}
                    className={`w-full text-left px-3 py-2.5 hover:bg-gray-50 disabled:opacity-50 transition-colors ${isActive ? 'bg-gray-100' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotClass}`} />
                      <span className="text-xs font-medium text-gray-800 truncate">#{exec.id}</span>
                    </div>
                    <div className="text-xs text-gray-400 pl-3">
                      {exec.startedAt ? new Date(exec.startedAt).toLocaleString() : ''}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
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
            href="https://github.com/LucasSilvaPeres/n8n-execution-tool"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-gray-400 hover:text-gray-600 hidden sm:block"
          >
            GitHub
          </a>
        </div>

        {/* Canvas */}
        <div className="flex-1 bg-gray-50 relative">
          {loadingExecution && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10">
              <span className="text-sm text-gray-500">Loading…</span>
            </div>
          )}
          {flowError ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-md px-4">
                <p className="text-sm font-medium text-red-600 mb-1">Failed to parse execution data</p>
                <p className="text-xs text-gray-400">{flowError}</p>
              </div>
            </div>
          ) : nodes.length === 0 && !loadingExecution ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-sm px-4">
                <p className="text-sm font-medium text-gray-600 mb-1">Workflow structure not available</p>
                <p className="text-xs text-gray-400">
                  {execution.workflowId
                    ? 'This JSON does not include the workflow definition. Search for the execution directly from n8n to visualize it.'
                    : 'No workflow nodes found in this execution.'}
                </p>
              </div>
            </div>
          ) : (
            <FlowCanvas key={execution.id} nodes={nodes} edges={edges} />
          )}
        </div>
      </div>
    </div>
  )
}
