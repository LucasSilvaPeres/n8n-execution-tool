import { useState } from 'react'

const STATUS_LABELS = { success: 'Success', error: 'Error', pending: 'Not executed' }
const STATUS_COLORS = { success: 'text-green-600', error: 'text-red-600', pending: 'text-gray-500' }

function PanelContent({ label, nodeType, status, execTime, error, outputItems }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 text-sm flex-shrink-0">
        <span className="text-gray-500">Status:</span>
        <span className={`font-medium ${STATUS_COLORS[status] || ''}`}>
          {STATUS_LABELS[status] || status}
        </span>
        {execTime !== undefined && (
          <span className="text-gray-400 text-xs ml-auto">{execTime}ms</span>
        )}
      </div>

      {error && (
        <div className="bg-red-50 rounded p-2 text-xs text-red-700 font-mono break-all flex-shrink-0 mt-3">
          {error.message || JSON.stringify(error)}
        </div>
      )}

      {outputItems.length > 0 && (
        <div className="flex flex-col flex-1 min-h-0 mt-3">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 flex-shrink-0">
            Output ({outputItems.length} item{outputItems.length !== 1 ? 's' : ''})
          </div>
          <pre className="bg-gray-50 rounded p-2 text-xs overflow-auto text-gray-700 flex-1">
            {JSON.stringify(outputItems.map(i => i.json), null, 2)}
          </pre>
        </div>
      )}

      {!error && outputItems.length === 0 && status !== 'pending' && (
        <div className="text-xs text-gray-400 mt-3">No output data</div>
      )}
    </div>
  )
}

export default function NodeDetailPanel({ node, onClose }) {
  const [expanded, setExpanded] = useState(false)

  if (!node) return null

  const { label, nodeType, status, runData } = node.data
  const outputItems = runData?.[0]?.data?.main?.[0] || []
  const execTime = runData?.[0]?.executionTime
  const error = runData?.[0]?.error

  const header = (modal = false) => (
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
      <div>
        <div className="font-semibold text-gray-900 text-sm">{label}</div>
        <div className="text-xs text-gray-400">{nodeType?.split('.').pop()}</div>
      </div>
      <div className="flex items-center gap-2">
        <button
          aria-label={modal ? 'Collapse' : 'Expand'}
          onClick={() => setExpanded(v => !v)}
          className="text-gray-400 hover:text-gray-600"
          title={modal ? 'Collapse' : 'Expand'}
        >
          {modal ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0h5m-5 0v5M15 9l5-5m0 0h-5m5 0v5M9 15l-5 5m0 0h5m-5 0v-5M15 15l5 5m0 0h-5m5 0v-5" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5M20 8V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5M20 16v4m0 0h-4m4 0l-5-5" />
            </svg>
          )}
        </button>
        <button
          aria-label="Close"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-lg leading-none"
        >
          ×
        </button>
      </div>
    </div>
  )

  const content = <PanelContent label={label} nodeType={nodeType} status={status} execTime={execTime} error={error} outputItems={outputItems} />

  return (
    <>
      {/* Side panel */}
      {!expanded && (
        <div className="absolute top-4 right-4 z-10 w-96 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden flex flex-col max-h-[75vh]">
          {header(false)}
          <div className="px-4 py-3 flex-1 overflow-y-auto min-h-0">
            {content}
          </div>
        </div>
      )}

      {/* Modal overlay */}
      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/40" onClick={() => setExpanded(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-4xl flex flex-col overflow-hidden" style={{ height: '80vh' }}>
            {header(true)}
            <div className="px-6 py-4 flex-1 overflow-y-auto min-h-0">
              {content}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
