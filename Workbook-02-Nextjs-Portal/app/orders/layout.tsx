import type { ReactNode } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { account } from '../../lib/session'
import { logout } from '../actions'

export default async function Workspace({ children }: { children: ReactNode }) {
  const user = await account()
  if (!user) redirect('/')
  return <><header><Link href="/orders">{user.tenant} · Orders</Link><form action={logout}><button>Sign out</button></form></header>{children}</>
}
