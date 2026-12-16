import { useEffect, useReducer, useState } from 'react'
import type { FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { customerInput, loadOperations, reducer } from './domain'
import { Table } from './Table'
import './style.css'

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' })

function App() {
  const [state, dispatch] = useReducer(reducer, { status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    loadOperations(controller.signal).then(
      data => dispatch({ type: 'loaded', data }),
      reason => {
        if (controller.signal.aborted) return
        dispatch({ type: 'failed', message: reason instanceof Error ? reason.message : 'Unable to load data.' })
      },
    )
    return () => controller.abort()
  }, [attempt])

  function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const result = customerInput.safeParse({ name: values.get('name'), email: values.get('email') })
    if (!result.success) {
      setError('Enter a customer name and a valid email address.')
      return
    }
    if (state.status !== 'ready') return
    if (state.data.customers.some(customer => customer.email.toLowerCase() === result.data.email)) {
      setError('A customer with this email already exists.')
      return
    }
    setError('')
    dispatch({
      type: 'customerAdded',
      customer: { ...result.data, id: crypto.randomUUID() },
      activityId: crypto.randomUUID(),
    })
    form.reset()
  }

  return <main>
    <header><span>GRIDS APPS</span><h1>Operations Dashboard</h1></header>
    {state.status === 'loading' && <p role="status">Loading operations…</p>}
    {state.status === 'error' && <section><p role="alert">{state.message}</p>
      <button onClick={() => { dispatch({ type: 'load' }); setAttempt(value => value + 1) }}>Retry</button></section>}
    {state.status === 'ready' && <>
      <div className="summary">
        <div><span>Customers</span><strong>{state.data.customers.length}</strong></div>
        <div><span>Orders</span><strong>{state.data.orders.length}</strong></div>
        <div><span>Order value</span><strong>{money.format(state.data.orders.reduce((sum, order) => sum + order.total, 0))}</strong></div>
      </div>
      <section><h2>Customers</h2>
        <form onSubmit={addCustomer} aria-describedby={error ? 'customer-error' : undefined} noValidate>
          <label>Name<input name="name" required maxLength={80} /></label>
          <label>Email<input name="email" type="email" required /></label>
          <button>Add customer</button>
        </form>
        {error && <p id="customer-error" role="alert">{error}</p>}
        <Table caption="Customers" rows={state.data.customers} columns={[
          { heading: 'Name', render: row => row.name },
          { heading: 'Email', render: row => row.email },
        ]} />
      </section>
      <section><h2>Orders</h2><Table caption="Orders" rows={state.data.orders} columns={[
        { heading: 'Order', render: row => row.id.toUpperCase() },
        { heading: 'Customer', render: row => state.data.customers.find(customer => customer.id === row.customerId)?.name },
        { heading: 'Amount', render: row => money.format(row.total) },
        { heading: 'Status', render: row => row.status },
      ]} /></section>
      <section><h2>Activity</h2>{state.data.activity.length
        ? <ol>{state.data.activity.map(entry => <li key={entry.id}>{entry.label}</li>)}</ol>
        : <p className="muted">No activity yet.</p>}</section>
    </>}
  </main>
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
