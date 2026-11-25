import { expect, test } from '@playwright/test'

// Home (index.html): the facilitator picks a mode.
test('home links to Test mode and Present mode', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Present mode/ }).click()
  await expect(page).toHaveURL(/\/present(\.html)?$/)
  await expect(page.getByRole('button', { name: 'open the notebook' })).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: /Test mode/ }).click()
  await expect(page).toHaveURL(/\/test(\.html)?$/)
})
