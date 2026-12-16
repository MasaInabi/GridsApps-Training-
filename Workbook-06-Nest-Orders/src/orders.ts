import { Inject, Injectable, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Pool } from 'pg'

export type Order = { id: number; description: string; status: 'open' | 'fulfilled' }
export interface OrderRepository {
  list(): Promise<Order[]>
  add(description: string): Promise<Order>
  fulfill(id: number): Promise<Order | null>
}
export const REPOSITORY = Symbol('orders.repository')

@Injectable()
export class PostgreSqlOrders implements OrderRepository, OnModuleInit, OnModuleDestroy {
  private readonly pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 })

  async onModuleInit() {
    await this.pool.query(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      description TEXT NOT NULL CHECK (length(description) BETWEEN 3 AND 140),
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled'))
    )`)
  }

  async onModuleDestroy() { await this.pool.end() }

  async list() {
    const result = await this.pool.query<Order>('SELECT id,description,status FROM orders ORDER BY id DESC LIMIT 100')
    return result.rows
  }

  async add(description: string) {
    const result = await this.pool.query<Order>('INSERT INTO orders(description) VALUES ($1) RETURNING id,description,status', [description])
    return result.rows[0]
  }

  async fulfill(id: number) {
    const result = await this.pool.query<Order>("UPDATE orders SET status='fulfilled' WHERE id=$1 RETURNING id,description,status", [id])
    return result.rows[0] ?? null
  }
}

@Injectable()
export class OrdersService {
  constructor(@Inject(REPOSITORY) private readonly repository: OrderRepository) {}
  list() { return this.repository.list() }
  add(description: string) { return this.repository.add(description) }
  async markFulfilled(id: number) {
    const order = await this.repository.fulfill(id)
    if (!order) throw new NotFoundException('Order not found.')
    return order
  }
}
