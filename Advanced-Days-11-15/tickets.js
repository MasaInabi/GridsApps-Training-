import { DatabaseSync } from 'node:sqlite'

export function validateTitle(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : ''
  return title.length >= 3 && title.length <= 120 ? title : null
}

export function openTickets(path) {
  const db = new DatabaseSync(path)
  db.exec(`CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY,
    owner TEXT NOT NULL,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 120),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed'))
  );
  CREATE INDEX IF NOT EXISTS tickets_owner_id ON tickets(owner, id DESC);`)
  const list = db.prepare('SELECT id, title, status FROM tickets WHERE owner = ? ORDER BY id DESC')
  const insert = db.prepare('INSERT INTO tickets(owner, title) VALUES (?, ?) RETURNING id, title, status')
  const close = db.prepare("UPDATE tickets SET status = 'closed' WHERE id = ? AND owner = ? RETURNING id, title, status")
  return {
    list: owner => list.all(owner),
    create: (owner, title) => insert.get(owner, title),
    close: (owner, id) => close.get(id, owner),
    dispose: () => db.close(),
  }
}
