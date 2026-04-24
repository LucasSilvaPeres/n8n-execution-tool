import { useState } from 'react'
import Layout from './components/Layout.jsx'
import SearchForm from './components/SearchForm.jsx'
import ExecutionViewer from './components/ExecutionViewer.jsx'
import { strToU8, zipSync } from 'fflate'
import { getExecution, getWorkflow } from './services/n8nApi.js'

export default function App() {
  const [execution, setExecution] = useState(null)
  const [executions, setExecutions] = useState([])
  const [credentials, setCredentials] = useState(null)
  const [loadingExecution, setLoadingExecution] = useState(false)
  const [downloadingAll, setDownloadingAll] = useState(false)

  async function fetchAndSetExecution(id, creds) {
    setLoadingExecution(true)
    try {
      const full = await getExecution(creds.n8nUrl, creds.apiKey, id)
      setExecution(full)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingExecution(false)
    }
  }

  async function handleExecutionReady(exec) {
    if (!exec.workflowData && exec.workflowId && credentials) {
      try {
        exec = { ...exec, workflowData: await getWorkflow(credentials.n8nUrl, credentials.apiKey, exec.workflowId) }
      } catch { /* proceed without workflowData */ }
    }
    setExecution(exec)
    setExecutions([])
  }

  function handleExecutionsReady(execList, creds) {
    setCredentials(creds)
    setExecutions(execList)
    fetchAndSetExecution(execList[0].id, creds)
  }

  function handleSelectExecution(id) {
    if (credentials) fetchAndSetExecution(id, credentials)
  }

  async function handleDownloadAll() {
    if (!credentials || !executions.length) return
    setDownloadingAll(true)
    try {
      const all = await Promise.all(
        executions.map(e => getExecution(credentials.n8nUrl, credentials.apiKey, e.id))
      )
      const files = {}
      for (const exec of all) {
        files[`execution-${exec.id}.json`] = strToU8(JSON.stringify(exec, null, 2))
      }
      const zip = zipSync(files)
      const blob = new Blob([zip], { type: 'application/zip' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `executions-${Date.now()}.zip`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error(err)
    } finally {
      setDownloadingAll(false)
    }
  }

  function handleBack() {
    setExecution(null)
    setExecutions([])
    setCredentials(null)
  }

  if (execution) {
    return (
      <ExecutionViewer
        execution={execution}
        executions={executions}
        loadingExecution={loadingExecution}
        downloadingAll={downloadingAll}
        onSelectExecution={handleSelectExecution}
        onDownloadAll={handleDownloadAll}
        onBack={handleBack}
      />
    )
  }

  return (
    <Layout>
      <SearchForm
        onExecutionReady={handleExecutionReady}
        onExecutionsReady={handleExecutionsReady}
      />
    </Layout>
  )
}
