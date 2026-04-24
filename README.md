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
