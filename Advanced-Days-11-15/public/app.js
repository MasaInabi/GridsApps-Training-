const get = selector => document.querySelector(selector)
const login = get('#login')
const queue = get('#queue')
const title = get('#title')
const filter = get('#filter')
const search = get('#search')
const list = get('#tickets')
const message = get('#message')
let token = ''
let busy = false
let tickets = []

async function api(path, options = {}) {
  const response = await fetch(`/api/tickets${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

function renderTickets() {
  const query = search.value.trim().toLowerCase()
  const visible = tickets.filter(ticket => ticket.title.toLowerCase().includes(query))
  list.replaceChildren(...visible.map(ticket => {
    const row = document.createElement('li')
    const label = document.createElement('span')
    label.className = 'ticket-title'
    label.textContent = ticket.title
    const status = document.createElement('span')
    status.className = 'ticket-state'
    status.dataset.state = ticket.status
    status.textContent = ticket.status
    row.append(label, status)
    if (ticket.status === 'open') {
      const close = document.createElement('button')
      close.type = 'button'
      close.className = 'button-secondary'
      close.textContent = 'Close ticket'
      close.addEventListener('click', async () => {
        const updated = await perform(async () => {
          await api(`/${ticket.id}`, { method: 'PATCH' })
          await refresh()
        })
        if (updated) filter.focus()
      })
      row.append(close)
    }
    return row
  }))
  message.textContent = visible.length ? `${visible.length} ${visible.length === 1 ? 'ticket' : 'tickets'} shown` : 'No tickets to show.'
}

async function refresh() {
  tickets = await api(`?status=${encodeURIComponent(filter.value)}`)
  renderTickets()
}

async function perform(action) {
  if (busy) return
  busy = true
  const controls = [...document.querySelectorAll('button, select')]
  controls.forEach(control => { control.disabled = true })
  message.textContent = 'Loading…'
  try {
    await action()
    return true
  } catch (error) {
    message.textContent = error.message
    return false
  }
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
    search.value = ''
    await refresh()
    title.focus()
  })
})
filter.addEventListener('change', () => perform(refresh))
search.addEventListener('input', renderTickets)
