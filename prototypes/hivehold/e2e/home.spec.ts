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

test('home links to Saved results, which starts empty', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Saved results' }).click()
  await expect(page).toHaveURL(/\/results(\.html)?$/)
  await expect(page.getByRole('heading', { name: 'Saved results' })).toBeVisible()
  await expect(page.getByText('No saved results yet.')).toBeVisible()
  await page.getByRole('link', { name: '← Home' }).click()
  await expect(page.getByRole('heading', { name: 'Hivehold' })).toBeVisible()
})
