import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { decodeRates, integration, loadConfig } from './server.ts'

test('configuration and upstream data reject invalid values', () => {
  assert.throws(() => loadConfig({ PORT: 'oops' }))
  assert.throws(() => decodeRates({ rates: { USD: -2 } }))
  assert.deepEqual(decodeRates({ rates: { USD: 1, EUR: .9 } }), [['EUR', .9], ['USD', 1]])
})

test('rates HTTP, streamed export, health and upstream timeout', async t => {
  const config = loadConfig({ REQUEST_TIMEOUT_MS: '100' })
  let delay = false
  const mock: typeof fetch = async (_, options) => {
    if (delay) await new Promise((_, reject) => options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true }))
    return Response.json({ rates: { EUR: .91, USD: 1 } })
  }
  const app = integration(config, mock, () => {})
  t.after(app.stop)
  app.server.listen(0, '127.0.0.1')
  await once(app.server, 'listening')
  const address = app.server.address()
  assert.ok(address && typeof address !== 'string')
  const request = (path: string) => fetch(`http://127.0.0.1:${address.port}${path}`)
  assert.equal((await request('/health/ready')).status, 200)
  const data = await request('/rates')
  assert.ok(data.headers.get('x-request-id'))
  assert.deepEqual(await data.json(), { rates: { EUR: .91, USD: 1 } })
  const csv = await request('/rates.csv')
  assert.equal(await csv.text(), 'currency,rate\nEUR,0.91\nUSD,1\n')
  delay = true
  assert.equal((await request('/rates')).status, 504)
})
