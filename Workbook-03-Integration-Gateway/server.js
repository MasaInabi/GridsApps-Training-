import { createHmac, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'

export function sign(secret, raw) {
  return createHmac('sha256', secret).update(raw).digest('hex')
}
function same(a, b) {
  const left = Buffer.from(a), right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function gateway({ reader, writer, secret, filename = ':memory:', beforeProcess = () => {} }) {
  if ([reader, writer, secret].some(value => typeof value !== 'string' || value.length < 20) || new Set([reader, writer, secret]).size !== 3) {
    throw new Error('Configure three distinct credentials of at least 20 characters.')
  }
  const db = new DatabaseSync(filename)
  db.exec(`PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id),
      status TEXT NOT NULL DEFAULT 'pending', cents INTEGER NOT NULL CHECK(cents > 0), idem TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, payload TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending');`)

  const pending = db.prepare("SELECT id, payload FROM events WHERE state='pending' ORDER BY rowid LIMIT 20")
  function processEvents() {
    for (const row of pending.all()) {
      const event = JSON.parse(row.payload)
      db.exec('BEGIN IMMEDIATE')
      try {
        beforeProcess(event)
        db.prepare("UPDATE orders SET status='paid' WHERE id=?").run(event.orderId)
        db.prepare("UPDATE events SET state='done' WHERE id=?").run(row.id)
        db.exec('COMMIT')
      } catch {
        db.exec('ROLLBACK')
      }
    }
  }

  const server = createServer({ requestTimeout: 10_000 }, async (req, res) => {
    const send = (code, data) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    const fail = (status, code, message) => send(status, { error: { code, message } })
    const route = new URL(req.url, 'http://localhost').pathname
    const eventRoute = route === '/webhooks/payment' && req.method === 'POST'
    const auth = req.headers.authorization ?? ''
    const canWrite = same(auth, `Bearer ${writer}`)
    if (!eventRoute && !canWrite && !same(auth, `Bearer ${reader}`)) return fail(401, 'UNAUTHORIZED', 'A valid bearer token is required.')
    try {
      if (req.method === 'GET' && route === '/customers') return send(200, db.prepare('SELECT id,email FROM customers LIMIT 100').all())
      if (req.method === 'GET' && route === '/orders') return send(200, db.prepare('SELECT id,customer_id,cents,status FROM orders LIMIT 100').all())
      if (req.method !== 'POST' || (!eventRoute && !['/customers', '/orders'].includes(route))) return fail(404, 'NOT_FOUND', 'Route not found.')
      if (!eventRoute && !canWrite) return fail(403, 'FORBIDDEN', 'Write access required.')
      if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return fail(415, 'MEDIA_TYPE', 'Send application/json.')
      const parts = []
      let size = 0
      for await (const part of req) {
        size += part.length
        if (size <= 8192) parts.push(part)
      }
      if (size > 8192) return fail(413, 'TOO_LARGE', 'Body must be at most 8 KB.')
      const raw = Buffer.concat(parts)
      if (eventRoute && !same(String(req.headers['x-signature'] ?? ''), sign(secret, raw))) {
        return fail(401, 'INVALID_SIGNATURE', 'Webhook signature could not be verified.')
      }
      let input
      try { input = JSON.parse(raw) } catch { return fail(400, 'BAD_JSON', 'Invalid JSON.') }
      if (eventRoute) {
        if (!input || !/^[\w-]{1,100}$/.test(input.id ?? '') || typeof input.id !== 'string' ||
            input.type !== 'payment.paid' || !Number.isSafeInteger(input.orderId) || input.orderId < 1) {
          return fail(422, 'INVALID_EVENT', 'Invalid payment event.')
        }
        if (!db.prepare('SELECT 1 FROM orders WHERE id=?').get(input.orderId)) return fail(404, 'ORDER_NOT_FOUND', 'Order not found.')
        const payload = JSON.stringify({ id: input.id, type: input.type, orderId: input.orderId })
        const result = db.prepare('INSERT OR IGNORE INTO events (id,payload) VALUES (?,?)').run(input.id, payload)
        if (!result.changes && db.prepare('SELECT payload FROM events WHERE id=?').get(input.id).payload !== payload) {
          return fail(409, 'EVENT_CONFLICT', 'Event ID already has a different payload.')
        }
        return send(202, { accepted: true, duplicate: !result.changes })
      }
      if (route === '/customers') {
        const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(422, 'INVALID_EMAIL', 'Enter a valid email.')
        const customer = db.prepare('INSERT OR IGNORE INTO customers(email) VALUES (?) RETURNING id,email').get(email)
        return customer ? send(201, customer) : fail(409, 'DUPLICATE_EMAIL', 'Customer already exists.')
      }
      const key = req.headers['idempotency-key']
      if (typeof key !== 'string' || !/^[\w-]{1,100}$/.test(key) || !Number.isSafeInteger(input?.customerId) ||
        !Number.isSafeInteger(input?.cents) || input.cents < 1) return fail(422, 'INVALID_ORDER', 'Provide customerId, cents and an Idempotency-Key.')
      const previous = db.prepare('SELECT id,customer_id,cents,status FROM orders WHERE idem=?').get(key)
      if (previous) {
        return previous.customer_id === input.customerId && previous.cents === input.cents
          ? send(200, previous) : fail(409, 'KEY_CONFLICT', 'The idempotency key has different input.')
      }
      if (!db.prepare('SELECT 1 FROM customers WHERE id=?').get(input.customerId)) return fail(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.')
      return send(201, db.prepare('INSERT INTO orders(customer_id,cents,idem) VALUES (?,?,?) RETURNING id,customer_id,cents,status')
        .get(input.customerId, input.cents, key))
    } catch {
      return fail(500, 'INTERNAL_ERROR', 'Unable to process the request.')
    }
  })
  server.on('close', () => db.close())
  return { server, processEvents }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const instance = gateway({
    reader: process.env.READER_TOKEN, writer: process.env.WRITER_TOKEN, secret: process.env.WEBHOOK_SECRET,
    filename: process.env.DATABASE_PATH ?? 'gateway.sqlite',
  })
  const worker = setInterval(instance.processEvents, 2000)
  instance.server.on('close', () => clearInterval(worker))
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => instance.server.close())
  instance.server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1')
}
