import { account } from '../../../lib/session'

export async function GET() {
  if (!(await account())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const source = process.env.CURRENCY_API_URL ?? 'https://api.frankfurter.dev/v1/latest?base=USD'
    const response = await fetch(source, { signal: AbortSignal.timeout(5000), next: { revalidate: 900 } })
    if (!response.ok) throw Error('Upstream request failed')
    const data: unknown = await response.json()
    if (!data || typeof data !== 'object' || !('rates' in data) || !data.rates || typeof data.rates !== 'object') throw Error('Invalid response')
    return Response.json({ rates: data.rates })
  } catch {
    return Response.json({ error: 'Exchange rates unavailable' }, { status: 502 })
  }
}
