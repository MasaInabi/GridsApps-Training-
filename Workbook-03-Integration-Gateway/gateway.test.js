import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { gateway, sign } from './server.js'

test('customer and order API, signed webhook, duplicate and retry processing', async t => {
  const reader = 'reader-test-credential'
  const writer = 'writer-test-credential'
  const secret = 'webhook-test-credential'
  let failures = 1
  const { server, processEvents } = gateway({ reader, writer, secret, beforeProcess() {
    if (failures > 0) { failures -= 1; throw Error('Temporary worker failure') }
  } })
  t.after(() => new Promise(resolve => server.close(resolve)))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  const request = (route, method = 'GET', body, headers = {}) => fetch(base + route, {
    method, body, headers: { Authorization: `Bearer ${writer}`, 'Content-Type': 'application/json', ...headers },
  })

  const customer = await (await request('/customers', 'POST', '{"email":"test@example.test"}')).json()
  const orderBody = JSON.stringify({ customerId: customer.id, cents: 1900 })
  const headers = { 'Idempotency-Key': 'order-key' }
  const orderResponse = await request('/orders', 'POST', orderBody, headers)
  assert.equal(orderResponse.status, 201)
  const order = await orderResponse.json()
  assert.equal((await request('/orders', 'POST', orderBody, headers)).status, 200)
  assert.equal((await request('/orders', 'POST', orderBody, { ...headers, Authorization: `Bearer ${reader}` })).status, 403)

  const event = JSON.stringify({ id: 'event-1', type: 'payment.paid', orderId: order.id })
  const signed = { 'X-Signature': sign(secret, event) }
  assert.equal((await request('/webhooks/payment', 'POST', event, { 'X-Signature': 'bad' })).status, 401)
  assert.equal((await request('/webhooks/payment', 'POST', event, signed)).status, 202)
  assert.equal((await (await request('/webhooks/payment', 'POST', event, signed)).json()).duplicate, true)

  processEvents()
  assert.equal((await (await request('/orders')).json())[0].status, 'pending')
  processEvents()
  assert.equal((await (await request('/orders')).json())[0].status, 'paid')
})
