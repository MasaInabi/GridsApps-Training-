import { redirect } from 'next/navigation'
import { account } from '../lib/session'
import { login } from './actions'

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await account()) redirect('/orders')
  const { error } = await searchParams
  return <section><h1>Tenant Operations Portal</h1><form action={login}>
    <label>Workspace access token <input name="token" type="password" required /></label>
    <button>Open workspace</button>
  </form>{error && <p role="alert">Invalid access token.</p>}</section>
}
