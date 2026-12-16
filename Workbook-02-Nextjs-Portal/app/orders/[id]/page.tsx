import { notFound, redirect } from 'next/navigation'
import { account } from '../../../lib/session'
import { findOrder } from '../../../lib/orders'
import { fulfillOrder } from '../../actions'

export default async function Details({ params }: { params: Promise<{ id: string }> }) {
  const user = await account()
  if (!user) redirect('/')
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id < 1) notFound()
  const order = findOrder(user.tenant, id)
  if (!order) notFound()
  return <section><h1>Order #{order.id}</h1><p>{order.customer} · ${(order.cents / 100).toFixed(2)} USD · {order.status}</p>
    {user.role === 'admin' && order.status === 'open' && <form action={fulfillOrder}><input type="hidden" name="id" value={id} /><button>Mark fulfilled</button></form>}
  </section>
}
