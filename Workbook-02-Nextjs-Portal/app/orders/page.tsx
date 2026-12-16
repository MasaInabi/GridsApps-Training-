import Link from 'next/link'
import { redirect } from 'next/navigation'
import { account } from '../../lib/session'
import { listOrders } from '../../lib/orders'
import { addOrder } from '../actions'

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; error?: string }> }) {
  const user = await account()
  if (!user) redirect('/')
  const { status, q, error } = await searchParams
  const state = status === 'open' || status === 'fulfilled' ? status : ''
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : ''
  const orders = listOrders(user.tenant, state, query)
  return <section><h1>Orders</h1>
    <form><label>Customer search <input name="q" defaultValue={query} /></label>
      <label>Status <select name="status" defaultValue={state}><option value="">All</option><option value="open">Open</option><option value="fulfilled">Fulfilled</option></select></label>
      <button>Filter</button></form>
    {orders.length ? <ul>{orders.map(order => <li key={order.id}><Link href={`/orders/${order.id}`}>{order.customer}</Link> · ${(order.cents / 100).toFixed(2)} USD · {order.status}</li>)}</ul> : <p>No matching orders.</p>}
    {user.role === 'admin' && <form action={addOrder}>
      <label>Customer <input name="customer" required maxLength={100} /></label>
      <label>Amount (USD) <input name="amount" type="number" min=".01" max="999999.99" step=".01" required /></label>
      <button>Create order</button>
    </form>}
    {error && <p role="alert">Enter a customer name and a valid amount.</p>}
  </section>
}
