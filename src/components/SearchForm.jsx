import { useState } from 'react'
import { getExecutions, getExecution, getWorkflowIdByWebhook } from '../services/n8nApi.js'

function Field({ label, id, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

export default function SearchForm({ onExecutionReady }) {
  const [n8nUrl, setN8nUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [workflowId, setWorkflowId] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [dateMode, setDateMode] = useState('specific') // 'specific' | 'range'
  const [specificDate, setSpecificDate] = useState('')
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [executions, setExecutions] = useState(null)

  async function handleJsonFile(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      onExecutionReady(parsed)
    } catch {
      setError('Invalid JSON file')
    }
  }

  function validate() {
    if (!n8nUrl.trim()) return 'n8n URL is required'
    if (!apiKey.trim()) return 'API Key is required'
    if (!workflowId.trim() && !webhookUrl.trim()) return 'Workflow ID or Webhook URL is required'
    if (dateMode === 'specific' && !specificDate) return 'Date is required'
    if (dateMode === 'range' && (!rangeStart || !rangeEnd)) return 'Date range start and end are required'
    return null
  }

  async function handleSearch(e) {
    e.preventDefault()
    setError('')
    const validationError = validate()
    if (validationError) { setError(validationError); return }

    setLoading(true)
    try {
      let wfId = workflowId.trim()
      if (!wfId && webhookUrl.trim()) {
        wfId = await getWorkflowIdByWebhook(n8nUrl.trim(), apiKey.trim(), webhookUrl.trim())
      }

      let startedAfter, startedBefore
      if (dateMode === 'specific') {
        startedAfter = new Date(specificDate + 'T00:00:00Z').toISOString()
        startedBefore = new Date(specificDate + 'T23:59:59Z').toISOString()
      } else {
        startedAfter = new Date(rangeStart + 'T00:00:00Z').toISOString()
        startedBefore = new Date(rangeEnd + 'T23:59:59Z').toISOString()
      }

      const result = await getExecutions(n8nUrl.trim(), apiKey.trim(), wfId, startedAfter, startedBefore)
      const list = result.data || []
      if (list.length === 0) { setError('No executions found for the given criteria'); return }
      if (list.length === 1) {
        const full = await getExecution(n8nUrl.trim(), apiKey.trim(), list[0].id)
        onExecutionReady(full)
      } else {
        setExecutions(list)
      }
    } catch (err) {
      setError(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  async function selectExecution(execId) {
    setLoading(true)
    setError('')
    try {
      const full = await getExecution(n8nUrl.trim(), apiKey.trim(), execId)
      onExecutionReady(full)
    } catch (err) {
      setError(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent'

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-gray-50">
      <div className="w-full max-w-lg">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-3xl font-bold text-gray-900">n8n Exec Viewer</h1>
            <div className="group relative">
              <button
                type="button"
                aria-label="How to use"
                className="w-6 h-6 rounded-full bg-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-300 flex items-center justify-center"
              >
                ?
              </button>
              <div className="invisible group-hover:visible absolute left-1/2 -translate-x-1/2 top-8 w-72 bg-gray-900 text-white text-xs rounded-lg p-3 z-20 shadow-lg">
                Fill in your n8n URL and API key to search for executions. You can also load a local execution JSON file directly.
                <br /><br />
                <strong>No data is stored.</strong> Everything is used only during this browser session.
              </div>
            </div>
          </div>
          <p className="text-gray-500 text-sm mt-1">Find and visualize your n8n workflow executions</p>
        </div>

        <form onSubmit={handleSearch} noValidate className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-4">
          <Field label="n8n URL" id="n8nUrl" required>
            <input id="n8nUrl" type="url" value={n8nUrl} onChange={e => setN8nUrl(e.target.value)}
              placeholder="http://your-n8n-instance.com" className={inputClass} />
          </Field>

          <Field label="API Key" id="apiKey" required>
            <input id="apiKey" type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
              placeholder="Your n8n API key" className={inputClass} />
          </Field>

          <Field label="Workflow ID" id="workflowId">
            <input id="workflowId" type="text" value={workflowId} onChange={e => setWorkflowId(e.target.value)}
              placeholder="e.g. 123 (takes priority over Webhook URL)" className={inputClass} />
          </Field>

          <Field label="Webhook URL (optional)" id="webhookUrl">
            <input id="webhookUrl" type="url" value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)}
              placeholder="http://n8n.local/webhook/my-hook" className={inputClass} />
          </Field>

          {/* Date mode toggle */}
          <div>
            <div className="flex rounded-lg border border-gray-200 overflow-hidden mb-2">
              <button type="button"
                className={`flex-1 py-1.5 text-sm ${dateMode === 'specific' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                onClick={() => setDateMode('specific')}>Specific date</button>
              <button type="button"
                className={`flex-1 py-1.5 text-sm ${dateMode === 'range' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                onClick={() => setDateMode('range')}>Date range</button>
            </div>
            {dateMode === 'specific' ? (
              <Field label="Date" id="specificDate" required>
                <input id="specificDate" type="date" value={specificDate} onChange={e => setSpecificDate(e.target.value)} className={inputClass} />
              </Field>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Field label="From" id="rangeStart" required>
                  <input id="rangeStart" type="date" value={rangeStart} onChange={e => setRangeStart(e.target.value)} className={inputClass} />
                </Field>
                <Field label="To" id="rangeEnd" required>
                  <input id="rangeEnd" type="date" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} className={inputClass} />
                </Field>
              </div>
            )}
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>
          )}

          <button type="submit" disabled={loading}
            className="w-full bg-gray-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {/* Execution list when multiple results */}
        {executions && executions.length > 1 && (
          <div className="mt-4 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 text-sm font-medium text-gray-700">
              {executions.length} executions found — select one:
            </div>
            <ul className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
              {executions.map(exec => (
                <li key={exec.id}>
                  <button onClick={() => selectExecution(exec.id)} disabled={loading}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-between">
                    <span className="text-sm text-gray-800">#{exec.id}</span>
                    <span className="text-xs text-gray-400">
                      {exec.startedAt ? new Date(exec.startedAt).toLocaleString() : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* JSON file upload */}
        <div className="mt-4 bg-white rounded-2xl border border-dashed border-gray-300 p-4 text-center">
          <label htmlFor="jsonFile" className="cursor-pointer">
            <span className="text-sm text-gray-500">Or load a local execution </span>
            <span className="text-sm text-gray-900 font-medium underline">.json file</span>
            <input id="jsonFile" aria-label="JSON execution file" type="file" accept=".json,application/json"
              className="hidden" onChange={handleJsonFile} />
          </label>
        </div>
      </div>
    </div>
  )
}
