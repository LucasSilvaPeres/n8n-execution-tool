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
