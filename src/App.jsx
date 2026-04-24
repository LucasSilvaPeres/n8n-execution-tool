import { useState } from 'react'
import Layout from './components/Layout.jsx'
import SearchForm from './components/SearchForm.jsx'
import ExecutionViewer from './components/ExecutionViewer.jsx'

export default function App() {
  const [execution, setExecution] = useState(null)

  if (execution) {
    return (
      <ExecutionViewer
        execution={execution}
        onBack={() => setExecution(null)}
      />
    )
  }

  return (
    <Layout>
      <SearchForm onExecutionReady={setExecution} />
    </Layout>
  )
}
