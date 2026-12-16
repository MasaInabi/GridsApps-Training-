import { expect, test } from '@playwright/test'

test('sign in, create a ticket, close it and filter the queue', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Access token').fill('test-only-playwright-account')
  await page.getByRole('button', { name: 'Open queue' }).click()
  await expect(page.getByRole('region', { name: 'Ticket queue' })).toBeVisible()

  const title = 'Check status filters'
  await page.getByLabel('Ticket title').fill(title)
  await page.getByRole('button', { name: 'Create ticket' }).click()
  const row = page.getByRole('listitem').filter({ hasText: title })
  await expect(row).toHaveText(/Check status filters.*open/i)

  await row.getByRole('button', { name: 'Close ticket' }).click()
  await expect(row).toHaveText(/Check status filters.*closed/i)
  await page.getByLabel('Status').selectOption('open')
  await expect(page.getByRole('status')).toHaveText('No tickets to show.')
  await page.getByLabel('Status').selectOption('closed')
  await expect(row).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search' }).fill('unmatched')
  await expect(page.getByRole('status')).toHaveText('No tickets to show.')
  await page.getByRole('searchbox', { name: 'Search' }).fill(' CHECK STATUS ')
  await expect(row).toBeVisible()
})
