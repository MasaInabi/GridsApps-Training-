import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'

type Config = { upstream: URL; timeout: number; port: number }
type Logger = (event: Record<string, string | number>) => void

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const upstream = new URL(env.RATES_URL ?? 'https://api.frankfurter.dev/v1/latest?base=USD')
  const timeout = Number(env.REQUEST_TIMEOUT_MS ?? 5000)
  const port = Number(env.PORT ?? 3000)
  if (!['http:', 'https:'].includes(upstream.protocol) || !Number.isSafeInteger(timeout) ||
    timeout < 50 || timeout > 30_000 || !Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid upstream URL, timeout or port.')
  }
  return { upstream, timeout, port }
}

export function decodeRates(value: unknown): Array<[string, number]> {
  if (!value || typeof value !== 'object' || !('rates' in value) || !value.rates ||
    typeof value.rates !== 'object' || Array.isArray(value.rates)) throw new Error('Invalid rates payload.')
  const entries: Array<[string, number]> = []
  for (const [code, rate] of Object.entries(value.rates)) {
    if (!/^[A-Z]{3}$/.test(code) || typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
      throw new Error('Invalid currency rate.')
    }
    entries.push([code, rate])
  }
  if (!entries.length) throw new Error('No rates returned.')
  return entries.sort(([a], [b]) => a.localeCompare(b))
}

export function integration(config: Config, request = fetch, log: Logger = data => console.log(JSON.stringify(data))) {
  let ready = true
  const server = createServer(async (req, res) => {
    const requestId = randomUUID()
    const started = Date.now()
    const route = new URL(req.url ?? '/', 'http://localhost').pathname
    const cancel = new AbortController()
    const timeout = AbortSignal.timeout(config.timeout)
    const signal = AbortSignal.any([cancel.signal, timeout])
    res.setHeader('X-Request-Id', requestId)
    res.on('close', () => { if (!res.writableFinished) cancel.abort() })
    res.on('finish', () => log({ requestId, route, status: res.statusCode, durationMs: Date.now() - started }))
    function json(status: number, result: unknown) {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(result))
    }
    if (req.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED', requestId } })
    if (route === '/health/live') return json(200, { status: 'up' })
    if (route === '/health/ready') return json(ready ? 200 : 503, { ready })
    if (route !== '/rates' && route !== '/rates.csv') return json(404, { error: { code: 'NOT_FOUND', requestId } })
    try {
      const response = await request(config.upstream, { signal, redirect: 'error' })
      if (!response.ok) throw new Error('Upstream returned an error.')
      const rates = decodeRates(await response.json())
      if (route === '/rates') return json(200, { rates: Object.fromEntries(rates) })
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="rates.csv"' })
      function* rows() {
        yield 'currency,rate\n'
        for (const [code, rate] of rates) yield `${code},${rate}\n`
      }
      await pipeline(Readable.from(rows()), res, { signal })
    } catch {
      if (cancel.signal.aborted || res.destroyed) return
      if (res.headersSent) { res.destroy(); return }
      return json(timeout.aborted ? 504 : 502, { error: { code: timeout.aborted ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_ERROR', requestId } })
    }
  })
  return {
    server,
    stop() { ready = false; return new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())) },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig(process.env)
  const app = integration(config)
  app.server.listen(config.port, '127.0.0.1')
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => {
    const deadline = setTimeout(() => app.server.closeAllConnections(), config.timeout + 1000)
    deadline.unref()
    app.stop().finally(() => clearTimeout(deadline)).catch(error => { console.error(error); process.exitCode = 1 })
  })
}
