import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export type Order = { id: number; customer: string; cents: number; status: 'open' | 'fulfilled' }
let connection: DatabaseSync | undefined

function db() {
  if (connection) return connection
  const path = process.env.DATABASE_PATH ?? './data/portal.sqlite'
  mkdirSync(dirname(path), { recursive: true })
  const opened = new DatabaseSync(path)
  opened.exec(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY, tenant TEXT NOT NULL, customer TEXT NOT NULL,
    cents INTEGER NOT NULL CHECK(cents > 0),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','fulfilled'))
  );
  CREATE INDEX IF NOT EXISTS orders_tenant_status ON orders(tenant, status, id DESC);`)
  connection = opened
  return opened
}

export function listOrders(tenant: string, status: string, search: string) {
  return db().prepare(`SELECT id, customer, cents, status FROM orders
    WHERE tenant = ? AND (? = '' OR status = ?)
    AND instr(lower(customer), lower(?)) > 0 ORDER BY id DESC LIMIT 100`)
    .all(tenant, status, status, search) as Order[]
}

export function findOrder(tenant: string, id: number) {
  return db().prepare('SELECT id, customer, cents, status FROM orders WHERE id = ? AND tenant = ?')
    .get(id, tenant) as Order | undefined
}

export function createOrder(tenant: string, customer: string, cents: number) {
  db().prepare('INSERT INTO orders(tenant, customer, cents) VALUES (?, ?, ?)').run(tenant, customer, cents)
}

export function fulfill(tenant: string, id: number) {
  db().prepare("UPDATE orders SET status = 'fulfilled' WHERE id = ? AND tenant = ?").run(id, tenant)
}
