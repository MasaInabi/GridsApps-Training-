import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './portal.css'

export const metadata: Metadata = { title: 'Tenant Operations Portal', description: 'Manage orders by workspace.' }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><main>{children}</main></body></html>
}
