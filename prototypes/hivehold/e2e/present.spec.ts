import { expect, test, type Page } from '@playwright/test'

const tap = (page: Page, id: string) => page.locator(`[data-tap="${id}"]`).click()

// Present mode (present.html): the booth demo's optimal path, cover to ending.
test('present mode: the optimal path ends with a happy hive', async ({ page }) => {
  await page.goto('/present.html')
  await page.getByRole('button', { name: 'open the notebook' }).click()

  // Chapter 1: look around.
  await expect(page.getByText('Wednesday, 8:15 am')).toBeVisible()
  await tap(page, 'home.late.bathroom.open')
  await tap(page, 'chore.back')
  await tap(page, 'tab.hive')
  await tap(page, 'tab.home')
  await tap(page, 'home.chore.trash.open')
  await tap(page, 'chore.back')
  await tap(page, 'home.meter')

  // Chapter 2: plants on Thursday, then send the bins reminder from the desk and answer it.
  await expect(page.getByText('Wednesday, 6:40 pm')).toBeVisible()
  await tap(page, 'home.add')
  await tap(page, 'add.suggest.water-plants')
  await tap(page, 'add.day.Thu')
  await tap(page, 'add.save')
  await page.getByRole('button', { name: '🔔 send the bins reminder' }).click()
  await tap(page, 'banner.trash.log')

  // Chapter 3: ask Jordan to cover the vacuuming; the page turns once Jordan says yes.
  await expect(page.getByText('Wednesday, 9:05 pm')).toBeVisible()
  await tap(page, 'home.chore.vacuum.open')
  await tap(page, 'chore.vacuum.swap')
  await tap(page, 'swap.person.jordan')
  await tap(page, 'swap.send')

  // Chapter 4: the hive tab, then Priya's fridge chore.
  await expect(page.getByText('Thursday, 7:30 pm')).toBeVisible({ timeout: 15_000 })
  await tap(page, 'tab.hive')
  await tap(page, 'hive.chore.fridge.open')

  await expect(page.getByText('the hive is happy')).toBeVisible({ timeout: 10_000 })
})
