import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

export type Account = { tenant: string; role: 'admin' | 'viewer' }
const cookieName = 'grids_portal_session'

function equal(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function signature(payload: string) {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('Set SESSION_SECRET to at least 32 characters.')
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

function isAccount(value: unknown): value is Account {
  return typeof value === 'object' && value !== null && 'tenant' in value &&
    typeof value.tenant === 'string' && /^[a-z0-9-]{1,50}$/.test(value.tenant) &&
    'role' in value && (value.role === 'admin' || value.role === 'viewer')
}

export async function signIn(token: string) {
  const configuration: unknown = JSON.parse(process.env.PORTAL_ACCOUNTS ?? '{}')
  if (!configuration || typeof configuration !== 'object' || token.length < 20 || token.length > 256) return false
  const entry = Object.entries(configuration).find(([key]) => equal(key, token))
  if (!entry || !isAccount(entry[1])) return false
  const encoded = Buffer.from(JSON.stringify({ account: entry[1], expires: Date.now() + 3_600_000 })).toString('base64url')
  const jar = await cookies()
  jar.set(cookieName, `${encoded}.${signature(encoded)}`, {
    httpOnly: true, secure: process.env.COOKIE_SECURE !== 'false' && process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: 3600,
  })
  return true
}

export async function account(): Promise<Account | null> {
  const token = (await cookies()).get(cookieName)?.value
  if (!token) return null
  const [payload, mac, extra] = token.split('.')
  if (!payload || !mac || extra || !equal(mac, signature(payload))) return null
  try {
    const session: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (!session || typeof session !== 'object' || !('account' in session) || !('expires' in session) ||
      typeof session.expires !== 'number' || session.expires <= Date.now() || !isAccount(session.account)) return null
    return session.account
  } catch { return null }
}

export async function signOut() { (await cookies()).delete(cookieName) }
