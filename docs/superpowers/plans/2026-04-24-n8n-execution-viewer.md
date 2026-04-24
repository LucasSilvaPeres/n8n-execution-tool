# n8n Execution Viewer — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a browser-based tool that fetches and visually displays n8n workflow executions, deployable on Cloudflare Pages with a Worker proxy to handle HTTP n8n instances.

**Architecture:** Single-page React app (Vite) with two screens — a search/input form and a read-only execution flow viewer built with React Flow. A Cloudflare Worker acts as an HTTPS-to-HTTP proxy, forwarding API requests server-side to avoid browser mixed-content blocking. All user data is session-only; nothing is persisted.

**Tech Stack:** React 18, Vite, Tailwind CSS, React Flow (@xyflow/react), Vitest + React Testing Library, Cloudflare Pages + Workers, Wrangler CLI.

---

## File Map

```
n8n-execution-tool/
├── worker/
│   └── index.js                   # Cloudflare Worker: HTTPS→HTTP proxy
├── src/
│   ├── main.jsx                   # Vite entry point
│   ├── App.jsx                    # Screen router (search ↔ viewer)
│   ├── components/
│   │   ├── Layout.jsx             # Header + footer with GitHub link
│   │   ├── SearchForm.jsx         # Screen 1: input fields + JSON upload
│   │   ├── ExecutionViewer.jsx    # Screen 2: canvas + download button
│   │   ├── FlowCanvas.jsx         # React Flow wrapper (read-only)
│   │   ├── N8nNode.jsx            # Custom React Flow node component
│   │   └── NodeDetailPanel.jsx    # Sidebar showing node run data on click
│   ├── services/
│   │   └── n8nApi.js              # All n8n REST API calls via proxy
│   ├── utils/
│   │   └── executionToFlow.js     # Transform n8n execution → React Flow nodes/edges
│   ├── test/
│   │   └── setup.js               # Vitest + jsdom setup
│   └── index.css                  # Tailwind directives
├── public/
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── wrangler.toml                  # Cloudflare Worker config
├── .env.example                   # Documents VITE_WORKER_URL
├── package.json
├── LICENSE                        # MIT
└── README.md
```

---

## Task 1: Scaffold Project

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Create: `index.html`
- Create: `src/main.jsx`
- Create: `src/index.css`
- Create: `src/test/setup.js`

- [ ] **Step 1: Activate Node 24**

```bash
nvm use node
node --version  # expect v24.x
```

- [ ] **Step 2: Init project and install dependencies**

```bash
cd /home/lucas/pessoal/n8n-execution-tool
npm create vite@latest . -- --template react
npm install
npm install @xyflow/react
npm install -D tailwindcss postcss autoprefixer @tailwindcss/forms
npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
npx tailwindcss init -p
```

- [ ] **Step 3: Configure vite.config.js**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    globals: true,
  },
})
```

- [ ] **Step 4: Configure tailwind.config.js**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {} },
  plugins: [require('@tailwindcss/forms')],
}
```

- [ ] **Step 5: Configure src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Configure src/test/setup.js**

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 7: Write src/main.jsx**

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 8: Write placeholder src/App.jsx**

```jsx
export default function App() {
  return <div className="min-h-screen bg-white p-4">n8n Execution Viewer</div>
}
```

- [ ] **Step 9: Verify scaffold runs**

```bash
nvm use node && npm run dev
```

Open `http://localhost:5173`. Expect: white page with "n8n Execution Viewer" text.

- [ ] **Step 10: Add test script to package.json**

In `package.json`, ensure scripts include:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 11: Run tests (should pass with zero tests)**

```bash
nvm use node && npm test
```

Expected: "No test files found"

- [ ] **Step 12: Commit**

```bash
git init
git add package.json package-lock.json vite.config.js tailwind.config.js postcss.config.js index.html src/
git commit -m "feat: scaffold Vite + React + Tailwind + Vitest"
```

---

## Task 2: Cloudflare Worker Proxy

**Files:**
- Create: `worker/index.js`
- Create: `wrangler.toml`
- Create: `.env.example`

- [ ] **Step 1: Write worker/index.js**

```js
const ALLOWED_HEADERS = ['content-type', 'x-n8n-api-key', 'accept'];

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(),
      });
    }

    const url = new URL(request.url);
    const targetUrl = url.searchParams.get('url');

    if (!targetUrl) {
      return new Response(JSON.stringify({ error: 'Missing url param' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders() },
      });
    }

    let parsedTarget;
    try {
      parsedTarget = new URL(targetUrl);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid url param' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders() },
      });
    }

    const forwardHeaders = new Headers();
    for (const key of ALLOWED_HEADERS) {
      const value = request.headers.get(key);
      if (value) forwardHeaders.set(key, value);
    }

    const response = await fetch(parsedTarget.toString(), {
      method: request.method,
      headers: forwardHeaders,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
    });

    const responseBody = await response.text();

    return new Response(responseBody, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('Content-Type') || 'application/json',
        ...corsHeaders(),
      },
    });
  },
};

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-N8N-API-KEY, Accept',
  };
}
```

- [ ] **Step 2: Write wrangler.toml**

```toml
name = "n8n-exec-viewer-proxy"
main = "worker/index.js"
compatibility_date = "2024-09-23"
```

- [ ] **Step 3: Write .env.example**

```
# URL of your deployed Cloudflare Worker
# For local dev, use: http://localhost:8787
VITE_WORKER_URL=https://n8n-exec-viewer-proxy.<your-subdomain>.workers.dev
```

- [ ] **Step 4: Install wrangler**

```bash
nvm use node && npm install -D wrangler
```

- [ ] **Step 5: Test worker locally**

```bash
nvm use node && npx wrangler dev worker/index.js --port 8787
```

In another terminal:
```bash
# Should return 400 with error JSON
curl "http://localhost:8787"
# Should proxy (replace with real n8n URL if available, else any HTTP URL)
curl "http://localhost:8787?url=http://httpbin.org/get"
```

Expected first curl: `{"error":"Missing url param"}`

- [ ] **Step 6: Commit**

```bash
git add worker/ wrangler.toml .env.example package.json package-lock.json
git commit -m "feat: add Cloudflare Worker HTTPS-to-HTTP proxy"
```

---

## Task 3: Layout Component

**Files:**
- Create: `src/components/Layout.jsx`

- [ ] **Step 1: Write failing test**

Create `src/components/Layout.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import Layout from './Layout.jsx'

describe('Layout', () => {
  it('renders children', () => {
    render(<Layout><p>content</p></Layout>)
    expect(screen.getByText('content')).toBeInTheDocument()
  })

  it('renders GitHub link', () => {
    render(<Layout><p>x</p></Layout>)
    const link = screen.getByRole('link', { name: /github/i })
    expect(link).toHaveAttribute('href', expect.stringContaining('github.com'))
    expect(link).toHaveAttribute('target', '_blank')
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
nvm use node && npm test -- Layout
```

Expected: "Cannot find module './Layout.jsx'"

- [ ] **Step 3: Write src/components/Layout.jsx**

```jsx
const GITHUB_URL = 'https://github.com/lucasperes/n8n-execution-tool'

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <main className="flex-1">
        {children}
      </main>
      <footer className="py-3 px-4 text-center text-sm text-gray-500 border-t border-gray-200">
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-gray-700 underline"
        >
          GitHub
        </a>
      </footer>
    </div>
  )
}
```

- [ ] **Step 4: Run test — expect PASS**

```bash
nvm use node && npm test -- Layout
```

Expected: 2 passed

- [ ] **Step 5: Commit**

```bash
git add src/components/Layout.jsx src/components/Layout.test.jsx
git commit -m "feat: add Layout with footer GitHub link"
```

---

## Task 4: n8n API Service

**Files:**
- Create: `src/services/n8nApi.js`
- Create: `src/services/n8nApi.test.js`

- [ ] **Step 1: Write failing tests**

Create `src/services/n8nApi.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getExecutions, getExecution, getWorkflowIdByWebhook } from './n8nApi.js'

const WORKER = 'http://localhost:8787'
const N8N = 'http://n8n.local'
const KEY = 'test-api-key'

beforeEach(() => {
  vi.stubEnv('VITE_WORKER_URL', WORKER)
  vi.stubGlobal('fetch', vi.fn())
})

describe('getExecutions', () => {
  it('calls proxy with correct url and api key header', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], nextCursor: null }),
    })

    await getExecutions(N8N, KEY, 'wf-1', '2024-01-01T00:00:00Z', '2024-01-02T00:00:00Z')

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`url=${encodeURIComponent(N8N + '/api/v1/executions')}`),
      expect.objectContaining({ headers: expect.objectContaining({ 'X-N8N-API-KEY': KEY }) })
    )
  })

  it('throws on non-ok response', async () => {
    fetch.mockResolvedValue({ ok: false, status: 401 })
    await expect(getExecutions(N8N, KEY, 'wf-1')).rejects.toThrow('401')
  })
})

describe('getExecution', () => {
  it('calls proxy with execution id in url', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'exec-42' }),
    })

    await getExecution(N8N, KEY, 'exec-42')

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent('/api/v1/executions/exec-42')),
      expect.anything()
    )
  })
})

describe('getWorkflowIdByWebhook', () => {
  it('returns workflow id when webhook path matches a node', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: 'wf-99',
          nodes: [{ type: 'n8n-nodes-base.webhook', parameters: { path: 'my-hook' } }],
        }],
        nextCursor: null,
      }),
    })

    const id = await getWorkflowIdByWebhook(N8N, KEY, 'http://n8n.local/webhook/my-hook')
    expect(id).toBe('wf-99')
  })

  it('throws when no matching workflow found', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ id: 'wf-1', nodes: [] }], nextCursor: null }),
    })

    await expect(
      getWorkflowIdByWebhook(N8N, KEY, 'http://n8n.local/webhook/no-match')
    ).rejects.toThrow('not found')
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
nvm use node && npm test -- n8nApi
```

Expected: "Cannot find module './n8nApi.js'"

- [ ] **Step 3: Write src/services/n8nApi.js**

```js
function workerUrl() {
  return import.meta.env.VITE_WORKER_URL || 'http://localhost:8787'
}

function proxyFetch(n8nUrl, path, apiKey, queryParams = {}) {
  const target = new URL(`${n8nUrl}/api/v1${path}`)
  Object.entries(queryParams).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') target.searchParams.set(k, v)
  })
  const proxyTarget = `${workerUrl()}?url=${encodeURIComponent(target.toString())}`
  return fetch(proxyTarget, {
    headers: { 'X-N8N-API-KEY': apiKey, 'Accept': 'application/json' },
  })
}

export async function getExecutions(n8nUrl, apiKey, workflowId, startedAfter, startedBefore) {
  const res = await proxyFetch(n8nUrl, '/executions', apiKey, {
    workflowId,
    startedAfter,
    startedBefore,
    limit: 100,
    includeData: 'true',
  })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  return res.json()
}

export async function getExecution(n8nUrl, apiKey, executionId) {
  const res = await proxyFetch(n8nUrl, `/executions/${executionId}`, apiKey, {
    includeData: 'true',
  })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  return res.json()
}

export async function getWorkflowIdByWebhook(n8nUrl, apiKey, webhookUrl) {
  const webhookPath = new URL(webhookUrl).pathname
  const webhookSegments = webhookPath.split('/').filter(Boolean)
  const hookId = webhookSegments[webhookSegments.length - 1]

  const res = await proxyFetch(n8nUrl, '/workflows', apiKey, { limit: 250 })
  if (!res.ok) throw new Error(`n8n API error: ${res.status}`)
  const { data: workflows } = await res.json()

  for (const workflow of workflows) {
    for (const node of workflow.nodes || []) {
      const nodePath = node.parameters?.path || ''
      if (nodePath && (nodePath === hookId || webhookPath.includes(nodePath))) {
        return workflow.id
      }
    }
  }
  throw new Error(`Workflow not found for webhook URL`)
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
nvm use node && npm test -- n8nApi
```

Expected: 5 passed

- [ ] **Step 5: Commit**

```bash
git add src/services/n8nApi.js src/services/n8nApi.test.js
git commit -m "feat: add n8n API service with Worker proxy support"
```

---

## Task 5: Execution-to-Flow Transformer

**Files:**
- Create: `src/utils/executionToFlow.js`
- Create: `src/utils/executionToFlow.test.js`

- [ ] **Step 1: Write failing tests**

Create `src/utils/executionToFlow.test.js`:

```js
import { describe, it, expect } from 'vitest'
import { executionToFlow } from './executionToFlow.js'

const mockExecution = {
  id: 'exec-1',
  status: 'success',
  workflowData: {
    nodes: [
      { id: 'node-a', name: 'Start', type: 'n8n-nodes-base.start', position: [100, 200] },
      { id: 'node-b', name: 'HTTP Request', type: 'n8n-nodes-base.httpRequest', position: [300, 200] },
    ],
    connections: {
      Start: {
        main: [[{ node: 'HTTP Request', type: 'main', index: 0 }]],
      },
    },
  },
  data: {
    resultData: {
      runData: {
        'HTTP Request': [{ executionTime: 120, data: { main: [[{ json: { ok: true } }]] } }],
      },
    },
  },
}

describe('executionToFlow', () => {
  it('creates a node per workflowData node', () => {
    const { nodes } = executionToFlow(mockExecution)
    expect(nodes).toHaveLength(2)
    expect(nodes[0].id).toBe('node-a')
    expect(nodes[1].id).toBe('node-b')
  })

  it('maps position correctly', () => {
    const { nodes } = executionToFlow(mockExecution)
    expect(nodes[0].position).toEqual({ x: 100, y: 200 })
  })

  it('assigns success status to nodes with run data', () => {
    const { nodes } = executionToFlow(mockExecution)
    const httpNode = nodes.find(n => n.id === 'node-b')
    expect(httpNode.data.status).toBe('success')
  })

  it('assigns pending status to nodes without run data', () => {
    const { nodes } = executionToFlow(mockExecution)
    const startNode = nodes.find(n => n.id === 'node-a')
    expect(startNode.data.status).toBe('pending')
  })

  it('creates edges from connections', () => {
    const { edges } = executionToFlow(mockExecution)
    expect(edges).toHaveLength(1)
    expect(edges[0].source).toBe('node-a')
    expect(edges[0].target).toBe('node-b')
  })

  it('handles execution with no run data', () => {
    const exec = { ...mockExecution, data: null }
    const { nodes } = executionToFlow(exec)
    expect(nodes.every(n => n.data.status === 'pending')).toBe(true)
  })

  it('assigns error status to nodes with error run data', () => {
    const exec = {
      ...mockExecution,
      data: {
        resultData: {
          runData: {
            'HTTP Request': [{ error: { message: 'timeout' } }],
          },
        },
      },
    }
    const { nodes } = executionToFlow(exec)
    const httpNode = nodes.find(n => n.id === 'node-b')
    expect(httpNode.data.status).toBe('error')
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
nvm use node && npm test -- executionToFlow
```

Expected: "Cannot find module './executionToFlow.js'"

- [ ] **Step 3: Write src/utils/executionToFlow.js**

```js
export function executionToFlow(execution) {
  const workflowData = execution.workflowData || {}
  const rawNodes = workflowData.nodes || []
  const rawConnections = workflowData.connections || {}
  const runData = execution.data?.resultData?.runData || {}

  const nodes = rawNodes.map(node => ({
    id: node.id || node.name,
    position: { x: node.position[0], y: node.position[1] },
    type: 'n8nNode',
    data: {
      label: node.name,
      nodeType: node.type,
      status: getNodeStatus(runData[node.name]),
      runData: runData[node.name] || null,
    },
  }))

  const nameToId = Object.fromEntries(rawNodes.map(n => [n.name, n.id || n.name]))

  const edges = []
  for (const [sourceName, connGroups] of Object.entries(rawConnections)) {
    const sourceId = nameToId[sourceName]
    if (!sourceId) continue
    for (const group of connGroups.main || []) {
      for (const conn of group) {
        const targetId = nameToId[conn.node]
        if (!targetId) continue
        edges.push({
          id: `${sourceId}-${targetId}`,
          source: sourceId,
          target: targetId,
          type: 'smoothstep',
        })
      }
    }
  }

  return { nodes, edges }
}

function getNodeStatus(nodeRunData) {
  if (!nodeRunData || nodeRunData.length === 0) return 'pending'
  if (nodeRunData.some(d => d.error)) return 'error'
  return 'success'
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
nvm use node && npm test -- executionToFlow
```

Expected: 7 passed

- [ ] **Step 5: Commit**

```bash
git add src/utils/executionToFlow.js src/utils/executionToFlow.test.js
git commit -m "feat: add execution-to-ReactFlow transformer utility"
```

---

## Task 6: N8nNode Custom Component

**Files:**
- Create: `src/components/N8nNode.jsx`

- [ ] **Step 1: Write failing test**

Create `src/components/N8nNode.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import { ReactFlowProvider } from '@xyflow/react'
import N8nNode from './N8nNode.jsx'

const wrap = (ui) => render(<ReactFlowProvider>{ui}</ReactFlowProvider>)

describe('N8nNode', () => {
  it('renders node label', () => {
    wrap(<N8nNode data={{ label: 'HTTP Request', nodeType: 'n8n-nodes-base.httpRequest', status: 'success', runData: null }} />)
    expect(screen.getByText('HTTP Request')).toBeInTheDocument()
  })

  it('shows success indicator for success status', () => {
    wrap(<N8nNode data={{ label: 'A', nodeType: 'n8n-nodes-base.start', status: 'success', runData: null }} />)
    expect(screen.getByTestId('status-indicator')).toHaveClass('bg-green-500')
  })

  it('shows error indicator for error status', () => {
    wrap(<N8nNode data={{ label: 'A', nodeType: 'n8n-nodes-base.start', status: 'error', runData: null }} />)
    expect(screen.getByTestId('status-indicator')).toHaveClass('bg-red-500')
  })

  it('shows pending indicator for pending status', () => {
    wrap(<N8nNode data={{ label: 'A', nodeType: 'n8n-nodes-base.start', status: 'pending', runData: null }} />)
    expect(screen.getByTestId('status-indicator')).toHaveClass('bg-gray-300')
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
nvm use node && npm test -- N8nNode
```

Expected: "Cannot find module './N8nNode.jsx'"

- [ ] **Step 3: Write src/components/N8nNode.jsx**

```jsx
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
```

- [ ] **Step 4: Run test — expect PASS**

```bash
nvm use node && npm test -- N8nNode
```

Expected: 4 passed

- [ ] **Step 5: Commit**

```bash
git add src/components/N8nNode.jsx src/components/N8nNode.test.jsx
git commit -m "feat: add custom N8nNode component with status indicator"
```

---

## Task 7: NodeDetailPanel Component

**Files:**
- Create: `src/components/NodeDetailPanel.jsx`

- [ ] **Step 1: Write failing test**

Create `src/components/NodeDetailPanel.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import NodeDetailPanel from './NodeDetailPanel.jsx'

const runData = [
  { data: { main: [[{ json: { key: 'value', count: 42 } }]] }, executionTime: 55 },
]

describe('NodeDetailPanel', () => {
  it('returns null when no node selected', () => {
    const { container } = render(<NodeDetailPanel node={null} onClose={() => {}} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders node label', () => {
    const node = { data: { label: 'HTTP Request', nodeType: 'n8n-nodes-base.httpRequest', status: 'success', runData } }
    render(<NodeDetailPanel node={node} onClose={() => {}} />)
    expect(screen.getByText('HTTP Request')).toBeInTheDocument()
  })

  it('calls onClose when close button clicked', () => {
    const onClose = vi.fn()
    const node = { data: { label: 'X', nodeType: 'n8n-nodes-base.start', status: 'success', runData: null } }
    render(<NodeDetailPanel node={node} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
nvm use node && npm test -- NodeDetailPanel
```

Expected: "Cannot find module './NodeDetailPanel.jsx'"

- [ ] **Step 3: Write src/components/NodeDetailPanel.jsx**

```jsx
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
```

- [ ] **Step 4: Run test — expect PASS**

```bash
nvm use node && npm test -- NodeDetailPanel
```

Expected: 3 passed

- [ ] **Step 5: Commit**

```bash
git add src/components/NodeDetailPanel.jsx src/components/NodeDetailPanel.test.jsx
git commit -m "feat: add NodeDetailPanel sidebar for node run data"
```

---

## Task 8: FlowCanvas Component

**Files:**
- Create: `src/components/FlowCanvas.jsx`

- [ ] **Step 1: Write src/components/FlowCanvas.jsx**

No unit test for this component — React Flow requires a browser-like canvas environment that is impractical to test with jsdom. Manual verification in browser is the acceptance test.

```jsx
import { useCallback, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import N8nNode from './N8nNode.jsx'
import NodeDetailPanel from './NodeDetailPanel.jsx'

const nodeTypes = { n8nNode: N8nNode }

export default function FlowCanvas({ nodes: initialNodes, edges: initialEdges }) {
  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)
  const [selectedNode, setSelectedNode] = useState(null)

  const onNodeClick = useCallback((_, node) => {
    setSelectedNode(prev => prev?.id === node.id ? null : node)
  }, [])

  return (
    <div className="w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        fitView
        fitViewOptions={{ padding: 0.2 }}
      >
        <Background color="#e5e7eb" gap={16} />
        <Controls showInteractive={false} />
        <MiniMap nodeColor={n => {
          const s = n.data?.status
          return s === 'success' ? '#22c55e' : s === 'error' ? '#ef4444' : '#d1d5db'
        }} />
      </ReactFlow>
      <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/FlowCanvas.jsx
git commit -m "feat: add read-only FlowCanvas with node click detail panel"
```

---

## Task 9: ExecutionViewer Screen (Screen 2)

**Files:**
- Create: `src/components/ExecutionViewer.jsx`

- [ ] **Step 1: Write src/components/ExecutionViewer.jsx**

```jsx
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
      </div>

      {/* Canvas */}
      <div className="flex-1 bg-gray-50">
        <FlowCanvas nodes={nodes} edges={edges} />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/ExecutionViewer.jsx
git commit -m "feat: add ExecutionViewer screen with toolbar and flow canvas"
```

---

## Task 10: SearchForm Screen (Screen 1)

**Files:**
- Create: `src/components/SearchForm.jsx`

- [ ] **Step 1: Write failing test**

Create `src/components/SearchForm.test.jsx`:

```jsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import SearchForm from './SearchForm.jsx'

describe('SearchForm', () => {
  it('renders all required fields', () => {
    render(<SearchForm onExecutionReady={() => {}} />)
    expect(screen.getByLabelText(/n8n url/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/api key/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/workflow id/i)).toBeInTheDocument()
  })

  it('shows error when submitting without required fields', async () => {
    render(<SearchForm onExecutionReady={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() => {
      expect(screen.getByText(/url.*required|required.*url/i)).toBeInTheDocument()
    })
  })

  it('calls onExecutionReady with parsed JSON when file provided', async () => {
    const onReady = vi.fn()
    render(<SearchForm onExecutionReady={onReady} />)
    const file = new File([JSON.stringify({ id: 'local-1', workflowData: { nodes: [], connections: {} } })], 'exec.json', { type: 'application/json' })
    const input = screen.getByLabelText(/json/i)
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(onReady).toHaveBeenCalledWith(expect.objectContaining({ id: 'local-1' })))
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
nvm use node && npm test -- SearchForm
```

Expected: "Cannot find module './SearchForm.jsx'"

- [ ] **Step 3: Write src/components/SearchForm.jsx**

```jsx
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
        startedAfter = new Date(specificDate + 'T00:00:00').toISOString()
        startedBefore = new Date(specificDate + 'T23:59:59').toISOString()
      } else {
        startedAfter = new Date(rangeStart + 'T00:00:00').toISOString()
        startedBefore = new Date(rangeEnd + 'T23:59:59').toISOString()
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
      setError(err.message)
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

          <Field label="Webhook URL (if no Workflow ID)" id="webhookUrl">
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
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
nvm use node && npm test -- SearchForm
```

Expected: 3 passed

- [ ] **Step 5: Commit**

```bash
git add src/components/SearchForm.jsx src/components/SearchForm.test.jsx
git commit -m "feat: add SearchForm screen with API search and JSON file upload"
```

---

## Task 11: App Router — Wire Screens Together

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Write src/App.jsx**

```jsx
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
```

- [ ] **Step 2: Run all tests**

```bash
nvm use node && npm test
```

Expected: all existing tests pass

- [ ] **Step 3: Run dev server and verify manually**

```bash
nvm use node && npm run dev
```

In another terminal, start the worker:
```bash
nvm use node && npx wrangler dev worker/index.js --port 8787
```

Create `.env.local`:
```
VITE_WORKER_URL=http://localhost:8787
```

Restart dev server. Open `http://localhost:5173`.

Verify:
- Title visible, tooltip shows on hover
- All form fields render
- JSON file upload loads a local execution JSON and shows the viewer
- Back button returns to form

- [ ] **Step 4: Commit**

```bash
git add src/App.jsx .env.local
git commit -m "feat: wire SearchForm and ExecutionViewer with App router"
```

---

## Task 12: README and LICENSE

**Files:**
- Create: `README.md`
- Create: `LICENSE`

- [ ] **Step 1: Write LICENSE (MIT)**

```
MIT License

Copyright (c) 2026 Lucas Peres

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 2: Write README.md**

```markdown
# n8n Exec Viewer

A browser-based tool for finding and visualizing [n8n](https://n8n.io) workflow executions. No data is stored — everything stays in your browser session.

## Features

- Search executions by workflow ID or webhook URL within a date range
- Read-only visual flow viewer styled like n8n's canvas
- Click any node to inspect its input/output data
- Download execution as JSON
- Load a local execution JSON file directly (no n8n API needed)
- Works with HTTP n8n instances via a Cloudflare Worker proxy

## Requirements

- Node.js 18+
- A running n8n instance with API enabled
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (for local Worker dev or deployment)

## Running Locally

### 1. Install dependencies

```bash
npm install
```

### 2. Start the Cloudflare Worker proxy

```bash
npx wrangler dev worker/index.js --port 8787
```

### 3. Configure environment

Create `.env.local`:

```
VITE_WORKER_URL=http://localhost:8787
```

### 4. Start the dev server

```bash
npm run dev
```

Open `http://localhost:5173`.

## Deployment (Cloudflare Pages + Workers)

### Deploy the Worker

```bash
npx wrangler deploy
```

Note the Worker URL (e.g. `https://n8n-exec-viewer-proxy.<your-subdomain>.workers.dev`).

### Deploy the App

1. Push this repo to GitHub
2. In Cloudflare Pages, connect the GitHub repo
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add environment variable: `VITE_WORKER_URL=https://n8n-exec-viewer-proxy.<your-subdomain>.workers.dev`

## License

MIT
```

- [ ] **Step 3: Commit**

```bash
git add README.md LICENSE
git commit -m "docs: add README and MIT license"
```

---

## Task 13: Final Build Verification

- [ ] **Step 1: Run full test suite**

```bash
nvm use node && npm test
```

Expected: all tests pass

- [ ] **Step 2: Run production build**

```bash
nvm use node && npm run build
```

Expected: `dist/` created with no errors

- [ ] **Step 3: Preview production build**

```bash
nvm use node && npm run preview
```

Open `http://localhost:4173`. Verify the app loads correctly.

- [ ] **Step 4: Final commit**

```bash
git add dist/
git commit -m "build: verified production build"
```

---

## Self-Review

**Spec coverage check:**

| Requirement | Covered in |
|---|---|
| n8n URL, API key fields | Task 10 SearchForm |
| Workflow ID / webhook URL (priority to workflow ID) | Task 10, Task 4 `getWorkflowIdByWebhook` |
| Date specific / date range (priority to specific) | Task 10 SearchForm |
| JSON file upload bypasses form | Task 10 SearchForm |
| Whiteboard-style read-only viewer | Task 8 FlowCanvas, Task 6 N8nNode |
| All execution data visible | Task 7 NodeDetailPanel |
| Download JSON button | Task 9 ExecutionViewer |
| GitHub link in header/footer | Task 3 Layout |
| Responsividade | Tailwind responsive classes throughout |
| No data stored | Session state only in React `useState` |
| Cloudflare Pages + Worker deploy | Task 2 Worker, Task 12 README |
| OSS license | Task 12 LICENSE (MIT) |
| README | Task 12 README |
| JavaScript (React) | Task 1 scaffold |
