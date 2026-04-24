import { Handle, Position } from '@xyflow/react'

const STATUS_COLORS = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  pending: 'bg-gray-300',
}

export default function N8nNode({ data, selected }) {
  const color = STATUS_COLORS[data.status] || STATUS_COLORS.pending
  const border = selected ? 'border-blue-500 shadow-md' : 'border-gray-300'

  return (
    <div className={`bg-white rounded-lg border-2 ${border} px-4 py-3 min-w-[140px] max-w-[200px] cursor-pointer`}>
      <Handle type="target" position={Position.Left} className="!bg-gray-400" />
      <div className="flex items-center gap-2">
        <span
          data-testid="status-indicator"
          className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${color}`}
        />
        <span className="text-sm font-medium text-gray-800 truncate">{data.label}</span>
      </div>
      <div className="text-xs text-gray-400 mt-1 truncate">
        {data.nodeType?.split('.').pop() || ''}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-gray-400" />
    </div>
  )
}
