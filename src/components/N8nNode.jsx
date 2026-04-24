import { Handle, Position } from '@xyflow/react'
import { getNodeIcon } from '../utils/nodeIcon.js'

const STATUS_RING = {
  success: 'ring-2 ring-green-400',
  error:   'ring-2 ring-red-400',
  pending: '',
}

const STATUS_DOT = {
  success: 'bg-green-400',
  error:   'bg-red-500',
  pending: 'bg-gray-300',
}

export default function N8nNode({ data, selected }) {
  const { Icon, bg } = getNodeIcon(data.nodeType)
  const ring = STATUS_RING[data.status] || ''
  const dot  = STATUS_DOT[data.status]  || STATUS_DOT.pending
  const border = selected ? 'border-blue-500 shadow-md' : 'border-gray-200'

  return (
    <div className={`bg-white rounded-xl border ${border} ${ring} px-3 py-2.5 min-w-[150px] max-w-[210px] cursor-pointer shadow-sm`}>
      <Handle type="target" position={Position.Left} className="!bg-gray-300 !w-2 !h-2" />

      <div className="flex items-center gap-2.5">
        {/* Icon badge */}
        <div className={`${bg} rounded-lg p-1.5 flex-shrink-0`}>
          <Icon size={14} className="text-white" strokeWidth={2} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-gray-800 truncate leading-tight">{data.label}</div>
          <div className="text-[10px] text-gray-400 truncate leading-tight mt-0.5">
            {data.nodeType?.split('.').pop() || ''}
          </div>
        </div>

        {/* Status dot */}
        <span
          data-testid="status-indicator"
          className={`w-2 h-2 rounded-full flex-shrink-0 ${dot}`}
        />
      </div>

      <Handle type="source" position={Position.Right} className="!bg-gray-300 !w-2 !h-2" />
    </div>
  )
}
