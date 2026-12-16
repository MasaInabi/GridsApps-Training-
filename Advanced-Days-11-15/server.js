import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname } from 'node:path'
import { openTickets, validateTitle } from './tickets.js'

const hash = value => createHash('sha256').update(value).digest()
const assets = new Map([
  ['/', ['text/html; charset=utf-8', 'index.html']],
  ['/app.js', ['text/javascript; charset=utf-8', 'app.js']],
  ['/style.css', ['text/css; charset=utf-8', 'style.css']],
].map(([route, [type, name]]) => [route, [type, readFileSync(new URL(`./public/${name}`, import.meta.url))]]))

async function readBody(request) {
  let received = 0
  const parts = []
  for await (const part of request) {
    received += part.length
    if (received <= 4096) parts.push(part)
  }
  if (received > 4096) return { error: 413 }
  try { return { data: JSON.parse(Buffer.concat(parts)) } }
  catch { return { error: 400 } }
}

export function createApp({ database = ':memory:', accounts }) {
  const entries = Object.entries(accounts)
  if (!entries.length || entries.some(([owner, token]) => !owner || typeof token !== 'string' || token.length < 16) ||
    new Set(entries.map(([, token]) => token)).size !== entries.length) {
    throw new Error('Configure distinct account tokens of at least 16 characters.')
  }
  const credentials = entries.map(([owner, token]) => [owner, hash(token)])
  const store = openTickets(database)
  const server = createServer({ requestTimeout: 10_000 }, async (request, response) => {
    response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Referrer-Policy', 'no-referrer')
    response.setHeader('Cache-Control', 'no-store')
    const send = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify(body))
    }
    try {
      const { pathname, searchParams } = new URL(request.url, 'http://localhost')
      const asset = assets.get(pathname)
      if (asset && request.method === 'GET') {
        response.writeHead(200, { 'Content-Type': asset[0] })
        return response.end(asset[1])
      }
      const item = pathname.match(/^\/api\/tickets\/(\d+)$/)
      if (pathname !== '/api/tickets' && !item) return send(404, { error: 'Not found.' })
      const header = request.headers.authorization ?? ''
      const digest = hash(header.startsWith('Bearer ') ? header.slice(7) : '')
      const account = credentials.find(([, saved]) => timingSafeEqual(digest, saved))
      if (!account) {
        response.setHeader('WWW-Authenticate', 'Bearer')
        return send(401, { error: 'Enter a valid access token.' })
      }
      const [owner] = account
      if (pathname === '/api/tickets' && request.method === 'GET') {
        const status = searchParams.get('status') ?? 'all'
        if (!['all', 'open', 'closed'].includes(status)) return send(400, { error: 'Invalid status.' })
        const tickets = store.list(owner)
        return send(200, status === 'all' ? tickets : tickets.filter(ticket => ticket.status === status))
      }
      if (pathname === '/api/tickets' && request.method === 'POST') {
        if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
          return send(415, { error: 'Send JSON.' })
        }
        const body = await readBody(request)
        if (body.error) return send(body.error, { error: 'Invalid request body.' })
        const title = validateTitle(body.data)
        if (!title) return send(422, { error: 'Enter a title between 3 and 120 characters.' })
        return send(201, store.create(owner, title))
      }
      if (item && request.method === 'PATCH') {
        const id = Number(item[1])
        const ticket = Number.isSafeInteger(id) && store.close(owner, id)
        return ticket ? send(200, ticket) : send(404, { error: 'Ticket not found.' })
      }
      response.setHeader('Allow', item ? 'PATCH' : 'GET, POST')
      return send(405, { error: 'Method not allowed.' })
    } catch {
      return send(500, { error: 'Something went wrong.' })
    }
  })
  server.on('close', store.dispose)
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const database = process.env.DATABASE_PATH ?? fileURLToPath(new URL('./data/tickets.sqlite', import.meta.url))
  const accounts = JSON.parse(process.env.TICKET_ACCOUNTS ?? '{}')
  mkdirSync(dirname(database), { recursive: true })
  const port = Number(process.env.PORT ?? 3000)
  createApp({ database, accounts }).listen(port, process.env.HOST ?? '127.0.0.1', () => {
    console.log(`Support Queue listening on port ${port}`)
  })
}
