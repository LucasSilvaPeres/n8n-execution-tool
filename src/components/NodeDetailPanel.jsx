const STATUS_LABELS = { success: 'Success', error: 'Error', pending: 'Not executed' }
const STATUS_COLORS = { success: 'text-green-600', error: 'text-red-600', pending: 'text-gray-500' }

export default function NodeDetailPanel({ node, onClose }) {
  if (!node) return null

  const { label, nodeType, status, runData } = node.data
  const outputItems = runData?.[0]?.data?.main?.[0] || []
  const execTime = runData?.[0]?.executionTime
  const error = runData?.[0]?.error

  return (
    <div className="absolute top-4 right-4 z-10 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div>
          <div className="font-semibold text-gray-900 text-sm">{label}</div>
          <div className="text-xs text-gray-400">{nodeType?.split('.').pop()}</div>
        </div>
        <button
          aria-label="Close"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-lg leading-none"
        >
          ×
        </button>
      </div>

      <div className="px-4 py-3 space-y-3 max-h-[70vh] overflow-y-auto">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500">Status:</span>
          <span className={`font-medium ${STATUS_COLORS[status] || ''}`}>
            {STATUS_LABELS[status] || status}
          </span>
          {execTime !== undefined && (
            <span className="text-gray-400 text-xs ml-auto">{execTime}ms</span>
          )}
        </div>

        {error && (
          <div className="bg-red-50 rounded p-2 text-xs text-red-700 font-mono break-all">
            {error.message || JSON.stringify(error)}
          </div>
        )}

        {outputItems.length > 0 && (
          <div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
              Output ({outputItems.length} item{outputItems.length !== 1 ? 's' : ''})
            </div>
            <pre className="bg-gray-50 rounded p-2 text-xs overflow-x-auto text-gray-700 max-h-60">
              {JSON.stringify(outputItems.map(i => i.json), null, 2)}
            </pre>
          </div>
        )}

        {!error && outputItems.length === 0 && status !== 'pending' && (
          <div className="text-xs text-gray-400">No output data</div>
        )}
      </div>
    </div>
  )
}
