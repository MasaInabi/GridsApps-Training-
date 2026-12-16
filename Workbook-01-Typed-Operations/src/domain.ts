import { z } from 'zod'

export const customerInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase(),
})

const customer = customerInput.extend({ id: z.string().min(1) })
const order = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  total: z.number().nonnegative(),
  status: z.enum(['processing', 'fulfilled']),
})

export const operations = z.object({
  customers: z.array(customer),
  orders: z.array(order),
  activity: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })),
}).refine(data => data.orders.every(row => data.customers.some(entry => entry.id === row.customerId)),
  { message: 'Every order must reference a customer.' })

export type Operations = z.infer<typeof operations>
export type Customer = z.infer<typeof customer>

export async function loadOperations(signal: AbortSignal): Promise<Operations> {
  const response = await fetch(`${import.meta.env.BASE_URL}operations.json`, { signal })
  if (!response.ok) throw new Error('The operations data could not be loaded.')
  const raw: unknown = await response.json()
  const result = operations.safeParse(raw)
  if (!result.success) throw new Error('The operations data has an unexpected format.')
  return result.data
}

export type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: Operations }

export type Action =
  | { type: 'load' }
  | { type: 'loaded'; data: Operations }
  | { type: 'failed'; message: string }
  | { type: 'customerAdded'; customer: Customer; activityId: string }

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'load': return { status: 'loading' }
    case 'loaded': return { status: 'ready', data: action.data }
    case 'failed': return { status: 'error', message: action.message }
    case 'customerAdded': {
      if (state.status !== 'ready') return state
      const { customer, activityId } = action
      return { status: 'ready', data: {
        ...state.data,
        customers: [...state.data.customers, customer],
        activity: [{ id: activityId, label: `${customer.name} joined the workspace` }, ...state.data.activity],
      } }
    }
  }
}
