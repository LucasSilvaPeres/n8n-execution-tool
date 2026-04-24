export default function StickyNote({ data }) {
  return (
    <div
      className="rounded-md border border-yellow-300 bg-yellow-50 p-3 overflow-hidden h-full w-full box-border"
      style={{ fontSize: 12 }}
    >
      <p className="text-yellow-900 whitespace-pre-wrap break-words leading-relaxed m-0">
        {data.content}
      </p>
    </div>
  )
}
