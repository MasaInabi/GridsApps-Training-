import 'reflect-metadata'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { NestFactory } from '@nestjs/core'
import { OrdersService, type OrderRepository } from './orders'
import { OrdersModule } from './http'

test('service maps missing orders to the appropriate exception', async () => {
  const store: OrderRepository = {
    list: async () => [], add: async description => ({ id: 1, description, status: 'open' }), fulfill: async () => null,
  }
  await assert.rejects(new OrdersService(store).markFulfilled(17), /Order not found/)
})

test('Nest HTTP workflow with real PostgreSQL', { skip: !process.env.DATABASE_URL }, async t => {
  process.env.OPERATIONS_TOKEN = 'fixture-operations-token-1'
  process.env.WEBHOOK_SECRET = 'fixture-webhook-secret-001'
  const app = await NestFactory.create(OrdersModule, { rawBody: true, logger: false })
  t.after(() => app.close())
  await app.listen(0, '127.0.0.1')
  const base = await app.getUrl()
  const send = (route: string, body: string, headers: Record<string, string>) => fetch(base + route, {
    method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers },
  })
  assert.equal((await fetch(base + '/orders')).status, 401)
  const authorization = { Authorization: `Bearer ${process.env.OPERATIONS_TOKEN}` }
  assert.equal((await send('/orders', '{}', authorization)).status, 400)
  const created = await send('/orders', '{"description":"Cedar purchase"}', authorization)
  assert.equal(created.status, 201)
  const order = await created.json()
  const body = JSON.stringify({ orderId: order.id })
  assert.equal((await send('/events/order-fulfilled', body, {})).status, 401)
  const signature = createHmac('sha256', process.env.WEBHOOK_SECRET).update(body).digest('hex')
  const updated = await send('/events/order-fulfilled', body, { 'X-Signature': signature })
  assert.equal((await updated.json()).status, 'fulfilled')
})
