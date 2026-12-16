const get = selector => document.querySelector(selector)
const login = get('#login')
const queue = get('#queue')
const title = get('#title')
const filter = get('#filter')
const list = get('#tickets')
const message = get('#message')
let token = ''
let busy = false

async function api(path, options = {}) {
  const response = await fetch(`/api/tickets${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

async function refresh() {
  const tickets = await api(`?status=${encodeURIComponent(filter.value)}`)
  list.replaceChildren(...tickets.map(ticket => {
    const row = document.createElement('li')
    const label = document.createElement('span')
    label.textContent = ticket.title
    const status = document.createElement('span')
    status.textContent = ticket.status
    row.append(label, status)
    if (ticket.status === 'open') {
      const close = document.createElement('button')
      close.type = 'button'
      close.textContent = 'Close ticket'
      close.addEventListener('click', () => perform(async () => {
        await api(`/${ticket.id}`, { method: 'PATCH' })
        await refresh()
        filter.focus()
      }))
      row.append(close)
    }
    return row
  }))
  message.textContent = tickets.length ? `${tickets.length} ticket(s)` : 'No tickets to show.'
}

async function perform(action) {
  if (busy) return
  busy = true
  const controls = [...document.querySelectorAll('button, select')]
  controls.forEach(control => { control.disabled = true })
  message.textContent = 'Loading…'
  try { await action() }
  catch (error) { message.textContent = error.message }
  finally {
    controls.forEach(control => { control.disabled = false })
    busy = false
  }
}

login.addEventListener('submit', event => {
  event.preventDefault()
  perform(async () => {
    token = get('#token').value
    try { await refresh() }
    catch (error) { token = ''; throw error }
    login.reset()
    login.hidden = true
    queue.hidden = false
    title.focus()
  })
})

get('#new-ticket').addEventListener('submit', event => {
  event.preventDefault()
  perform(async () => {
    await api('', { method: 'POST', body: JSON.stringify({ title: title.value }) })
    title.value = ''
    filter.value = 'all'
    await refresh()
    title.focus()
  })
})
filter.addEventListener('change', () => perform(refresh))
