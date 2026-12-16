import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { operations, reducer } from './domain'
import { Table } from './Table'

describe('operations dashboard', () => {
  it('rejects malformed and orphaned order data', () => {
    const orders = [{ id: 'o1', customerId: 'missing', total: 2, status: 'processing' }]
    expect(operations.safeParse({ customers: [], orders, activity: [] }).success).toBe(false)
    expect(operations.safeParse({ customers: [], orders: [], activity: [] }).success).toBe(true)
  })
  it('adds a customer and corresponding activity atomically', () => {
    const state = reducer({ status: 'ready', data: { customers: [], orders: [], activity: [] } }, {
      type: 'customerAdded', customer: { id: 'x', name: 'Cedar', email: 'team@example.test' }, activityId: 'y',
    })
    expect(state.status === 'ready' && state.data.activity[0]?.label).toBe('Cedar joined the workspace')
  })
  it('renders table headings and escapes customer labels', () => {
    const html = renderToStaticMarkup(<Table caption="Customers" rows={[{ id: 'c', name: '<Cedar>' }]}
      columns={[{ heading: 'Name', render: row => row.name }]} />)
    expect(html).toContain('scope="col"')
    expect(html).toContain('&lt;Cedar&gt;')
  })
  it('renders the empty state', () => {
    expect(renderToStaticMarkup(<Table caption="Orders" rows={[]} columns={[]} />)).toContain('No orders yet.')
  })
})
