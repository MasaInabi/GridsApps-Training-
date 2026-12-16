import {
  BadRequestException, Body, CanActivate, Controller, ExecutionContext, Get, HttpCode, Injectable,
  Logger, Module, Post, Req, UnauthorizedException, UseGuards,
} from '@nestjs/common'
import type { RawBodyRequest } from '@nestjs/common'
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { OrdersService, PostgreSqlOrders, REPOSITORY } from './orders'

function same(a: string, b: string) {
  const left = Buffer.from(a), right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

@Injectable()
class AccessGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<IncomingMessage>()
    const token = process.env.OPERATIONS_TOKEN ?? ''
    if (token.length < 24 || !same(request.headers.authorization ?? '', `Bearer ${token}`)) {
      throw new UnauthorizedException('A valid operations token is required.')
    }
    return true
  }
}

@Controller('orders')
@UseGuards(AccessGuard)
class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list() { return this.orders.list() }

  @Post()
  add(@Body() body: unknown) {
    const description = body && typeof body === 'object' && 'description' in body &&
      typeof body.description === 'string' ? body.description.trim() : ''
    if (description.length < 3 || description.length > 140) throw new BadRequestException('Enter 3–140 characters.')
    return this.orders.add(description)
  }
}

@Controller('events')
class EventsController {
  private readonly logger = new Logger(EventsController.name)
  constructor(private readonly orders: OrdersService) {}

  @Post('order-fulfilled')
  @HttpCode(200)
  async fulfilled(@Req() req: RawBodyRequest<IncomingMessage>, @Body() body: unknown) {
    const secret = process.env.WEBHOOK_SECRET ?? ''
    const supplied = req.headers['x-signature']
    if (!req.rawBody || secret.length < 24 || typeof supplied !== 'string' ||
      !same(supplied, createHmac('sha256', secret).update(req.rawBody).digest('hex'))) {
      throw new UnauthorizedException('Invalid event signature.')
    }
    if (!body || typeof body !== 'object' || !('orderId' in body) || typeof body.orderId !== 'number' ||
      !Number.isSafeInteger(body.orderId) || body.orderId < 1) throw new BadRequestException('Invalid order ID.')
    const result = await this.orders.markFulfilled(body.orderId)
    this.logger.log({ event: 'order.fulfilled', orderId: result.id })
    return result
  }
}

const order = { id: 1, description: 'Cedar purchase', status: 'open' }
const json = (example: object) => ({ 'application/json': { example } })
@Controller('openapi.json')
class Documentation {
  @Get()
  specification() {
    return {
      openapi: '3.1.0',
      info: { title: 'Orders Service', version: '1.0.0' },
      components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
      paths: {
        '/orders': {
          get: { security: [{ bearer: [] }], responses: { 200: { description: 'Order list', content: json([order]) } } },
          post: { security: [{ bearer: [] }], requestBody: { required: true, content: json({ description: order.description }) },
            responses: { 201: { description: 'Order created', content: json(order) }, 400: { description: 'Invalid description' } } },
        },
        '/events/order-fulfilled': {
          post: { parameters: [{ in: 'header', name: 'X-Signature', required: true, schema: { type: 'string' } }],
            requestBody: { required: true, content: json({ orderId: 1 }) },
            responses: { 200: { description: 'Order fulfilled', content: json({ ...order, status: 'fulfilled' }) },
              401: { description: 'Invalid signature' }, 404: { description: 'Order not found' } } },
        },
      },
    }
  }
}

@Module({
  controllers: [OrdersController, EventsController, Documentation],
  providers: [OrdersService, { provide: REPOSITORY, useClass: PostgreSqlOrders }],
})
export class OrdersModule {}
