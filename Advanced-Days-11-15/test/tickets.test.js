import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { openTickets, validateTitle } from '../tickets.js'
import { createApp } from '../server.js'

test('title validation trims text and enforces both boundaries', () => {
  assert.equal(validateTitle({ title: '  printer issue ' }), 'printer issue')
  assert.equal(validateTitle({ title: 'ab' }), null)
  assert.equal(validateTitle({ title: 'a'.repeat(120) }), 'a'.repeat(120))
  assert.equal(validateTitle({ title: 'a'.repeat(121) }), null)
  assert.equal(validateTitle({ title: 10 }), null)
})

test('ticket data survives reopening and mutations are owner scoped', () => {
  const directory = mkdtempSync(join(tmpdir(), 'support-queue-'))
  try {
    const path = join(directory, 'tickets.sqlite')
    const first = openTickets(path)
    const ticket = first.create('alice', 'Printer issue')
    first.dispose()
    const second = openTickets(path)
    try {
      assert.equal(second.list('alice')[0].id, ticket.id)
      assert.equal(second.close('bob', ticket.id), undefined)
      assert.equal(second.close('alice', ticket.id).status, 'closed')
    } finally { second.dispose() }
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('HTTP workflow creates, closes and filters tickets with isolated accounts', async t => {
  const alice = 'alice-test-token-only'
  const bob = 'bob-test-token-only-'
  const server = createApp({ accounts: { alice, bob } })
  t.after(() => new Promise(resolve => server.close(resolve)))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  const request = (path, token, options) => fetch(base + path, {
    ...options, headers: token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : {},
  })
  const page = await request('/')
  assert.match(await page.text(), /Support Queue/)
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal((await request('/app.js')).status, 200)
  assert.equal((await request('/api/tickets')).status, 401)
  assert.equal((await request('/api/tickets', alice, { method: 'POST', body: '{' })).status, 400)
  assert.equal((await request('/api/tickets', alice, { method: 'POST', body: JSON.stringify({ title: 'a' }) })).status, 422)
  assert.equal((await request('/api/tickets', alice, { method: 'POST', body: 'x'.repeat(4097) })).status, 413)
  const response = await request('/api/tickets', alice, { method: 'POST', body: JSON.stringify({ title: 'Printer issue' }) })
  assert.equal(response.status, 201)
  const ticket = await response.json()
  assert.equal(ticket.status, 'open')
  assert.deepEqual(await (await request('/api/tickets', bob)).json(), [])
  assert.equal((await request(`/api/tickets/${ticket.id}`, bob, { method: 'PATCH' })).status, 404)
  const closed = await request(`/api/tickets/${ticket.id}`, alice, { method: 'PATCH' })
  assert.equal((await closed.json()).status, 'closed')
  assert.deepEqual(await (await request('/api/tickets?status=open', alice)).json(), [])
  assert.equal((await (await request('/api/tickets?status=closed', alice)).json())[0].id, ticket.id)
  assert.equal((await request('/api/tickets?status=invalid', alice)).status, 400)
})
