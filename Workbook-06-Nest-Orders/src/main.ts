import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { OrdersModule } from './http'

async function main() {
  if (!process.env.DATABASE_URL || (process.env.OPERATIONS_TOKEN?.length ?? 0) < 24 ||
    (process.env.WEBHOOK_SECRET?.length ?? 0) < 24 || process.env.OPERATIONS_TOKEN === process.env.WEBHOOK_SECRET) {
    throw new Error('Configure a database URL and distinct tokens of at least 24 characters.')
  }
  const app = await NestFactory.create(OrdersModule, { rawBody: true })
  app.enableShutdownHooks()
  await app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
