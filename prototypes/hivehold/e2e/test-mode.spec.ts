import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

// Copied from src/test/export.ts: that module pulls in the app store through
// the `@/` alias, which neither Playwright nor tsconfig.node resolves.
const CSV_COLUMNS = [
  'participantId',
  'taskId',
  'rq',
  'requirement',
  'timeMs',
  'lostIncidents',
  'optimalTaps',
  'observedTaps',
  'onPathTaps',
  'offPathTaps',
  'deadTaps',
  'lockedTaps',
  'offPathScreens',
  'quizFirstTryCorrect',
  'quizWrongAttempts',
  'outcome',
  'notes',
  'findEase',
  'logEase',
  'swapEase',
]

const NOTE = 'P99 found the swap straight away.'

const tap = (page: Page, id: string) => page.locator(`[data-tap="${id}"]`).click()

// Answers the sticky whose question matches, then waits for it to peel off.
async function answer(page: Page, question: string, reply: { pick: string } | { type: string }) {
  const sticky = page.getByTestId('sticky').filter({ hasText: question })
  if ('pick' in reply) await sticky.getByRole('radio', { name: reply.pick, exact: true }).click()
  else await sticky.getByRole('textbox').fill(reply.type)
  await sticky.getByRole('button', { name: "that's it" }).click()
  await expect(sticky).toHaveCount(0)
}

async function rate(page: Page, question: string, value: number) {
  const group = page.getByRole('radiogroup', { name: question })
  await group.getByRole('radio', { name: new RegExp(`^${value}\\b`) }).click()
}

type Task = {
  id: string
  outcome: string
  offPathTaps: number
  quizzes: { id: string; firstTryCorrect: boolean }[]
  extras?: { logSource: string | null }
}

// Test mode (test.html): a full study session on the optimal path, then the export.
test('test mode: optimal session exports a clean log', async ({ page }) => {
  await page.goto('/test.html')
  await page.getByLabel('Participant ID').fill('P99')
  await page.getByRole('button', { name: 'Start session' }).click()
  await page.getByRole('button', { name: 'open the notebook' }).click()

  // Chapter 1 (T1): four quizzes.
  await answer(page, 'which household chore is overdue', { type: 'bathroom' })
  await answer(page, 'whose chore is overdue', { pick: 'Sam' })
  await answer(page, 'which of your chores is due today', { pick: 'take out trash' })
  await answer(page, "how's the house doing overall", { pick: 'doing okay' })

  // Chapter 2 (A1, T2): plants on Thursday, then the reminder quiz and the banner log.
  await expect(page.getByText('Wednesday, 6:40 pm')).toBeVisible()
  await tap(page, 'home.add')
  await tap(page, 'add.suggest.water-plants')
  await tap(page, 'add.day.Thu')
  await tap(page, 'add.save')
  // The reminder quiz comes up with the banner (up to 20 s), before the log line.
  await expect(page.getByTestId('sticky')).toHaveCount(1, { timeout: 25_000 })
  await answer(page, 'what chore does the notification want you to do', { type: 'trash' })
  // By now the banner may have collapsed to its pill; open it if so.
  const pill = page.locator('[data-tap="banner.trash.open"]')
  if (await pill.isVisible()) await pill.click()
  await page.locator('[data-tap="banner.trash.log"]').click()

  // Chapter 3 (T3): Jordan covers the vacuuming.
  await expect(page.getByText('Wednesday, 9:05 pm')).toBeVisible()
  await tap(page, 'home.chore.vacuum.open')
  await tap(page, 'chore.vacuum.swap')
  await tap(page, 'swap.person.jordan')
  await tap(page, 'swap.send')
  await answer(page, "who's vacuuming friday now", { pick: 'Jordan' })

  // Chapter 4 (T4): the hive tab, then three quizzes. Health rose from 68, so "better".
  await expect(page.getByText('Thursday, 7:30 pm')).toBeVisible()
  await tap(page, 'tab.hive')
  await answer(page, "what's on priya's list", { pick: 'clean out fridge' })
  await answer(page, 'whose streak is the longest', { pick: 'Maya' })
  await answer(page, "how's the hive now compared to wednesday morning", { pick: 'better' })

  // Survey, thank-you, wrap-up.
  await expect(page.getByText('a few quick ones')).toBeVisible({ timeout: 10_000 })
  await rate(page, 'How easy was it to tell what you could do in the app?', 2)
  await rate(page, 'How easy was it to log the chore as done?', 1)
  await rate(page, 'How easy was it to swap the chore with Jordan?', 3)
  await page.getByRole('textbox').fill('cute')
  await page.getByRole('button', { name: 'done' }).click()
  await page.getByRole('button', { name: 'continue (facilitator)' }).click()
  await page.getByLabel('Facilitator notes').fill(NOTE)

  const jsonDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON' }).click()
  const json = JSON.parse(await readFile(await (await jsonDownload).path(), 'utf8'))

  expect(json.session.participantId).toBe('P99')
  const tasks: Task[] = json.tasks
  expect(tasks.map((t) => t.id)).toEqual(['T1', 'A1', 'T2', 'T3', 'T4'])
  for (const t of tasks) {
    expect(t.outcome, t.id).toBe('completed')
    expect(t.offPathTaps, t.id).toBe(0)
    for (const q of t.quizzes) expect(q.firstTryCorrect, q.id).toBe(true)
  }
  expect(tasks.flatMap((t) => t.quizzes)).toHaveLength(9)
  expect(tasks.find((t) => t.id === 'T2')?.extras?.logSource).toBe('banner')
  expect(json.survey.findEase).toBe(2)
  expect(json.facilitatorNotes).toContain(NOTE)

  const csvDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download CSV' }).click()
  const csv = await readFile(await (await csvDownload).path(), 'utf8')
  expect(csv.split('\r\n')[0]).toBe(CSV_COLUMNS.join(','))

  // A missed download can be had later from the Saved results page, linked from home.
  await page.goto('/')
  await page.getByRole('link', { name: 'Saved results' }).click()
  await expect(page).toHaveURL(/\/results(\.html)?$/)
  await expect(page.getByRole('heading', { name: 'Saved results' })).toBeVisible()
  const savedDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Get JSON for P99' }).click()
  const saved = JSON.parse(await readFile(await (await savedDownload).path(), 'utf8'))
  expect(saved.session.participantId).toBe('P99')
  expect(saved.facilitatorNotes).toContain(NOTE)
})
