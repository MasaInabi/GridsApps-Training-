'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { account, signIn, signOut } from '../lib/session'
import { createOrder, fulfill } from '../lib/orders'

export async function login(form: FormData) {
  if (!(await signIn(String(form.get('token') ?? '')))) redirect('/?error=credentials')
  redirect('/orders')
}

export async function logout() { await signOut(); redirect('/') }

export async function addOrder(form: FormData) {
  const current = await account()
  if (current?.role !== 'admin') redirect('/')
  const customer = String(form.get('customer') ?? '').trim()
  const amount = String(form.get('amount') ?? '').trim()
  const cents = Math.round(Number(amount) * 100)
  if (customer.length < 2 || customer.length > 100 || !/^\d{1,6}(\.\d{1,2})?$/.test(amount) || cents < 1) {
    redirect('/orders?error=validation')
  }
  createOrder(current.tenant, customer, cents)
  revalidatePath('/orders')
  redirect('/orders')
}

export async function fulfillOrder(form: FormData) {
  const current = await account()
  if (current?.role !== 'admin') redirect('/')
  const id = Number(form.get('id'))
  if (!Number.isSafeInteger(id) || id < 1) redirect('/orders')
  fulfill(current.tenant, id)
  revalidatePath('/orders')
  revalidatePath(`/orders/${id}`)
}
