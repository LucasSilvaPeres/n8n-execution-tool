const GITHUB_URL = 'https://github.com/LucasSilvaPeres/n8n-execution-tool'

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
