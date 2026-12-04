import { startTrashReminder } from '@/app/reminders'
import type { AppState } from '@/app/store'
import type { BusEvent } from '@/events/types'
import type { Chapter } from './types'

const openedChore = (choreId: string) => (e: BusEvent) =>
  e.type === 'screen.opened' && e.screen === 'chore' && e.choreId === choreId

const choreById = (app: AppState, id: string) => app.chores.find((c) => c.id === id)
// Logging the trash before the banner ever drops stops the reminder, so it reveals too.
const reminderArrived = (e: BusEvent) =>
  (e.type === 'notification.shown' && e.id === 'trash') || (e.type === 'chore.logged' && e.choreId === 'trash')
const vacuumIsJordans = (app: AppState) => choreById(app, 'vacuum')?.owner === 'jordan'

// The four notepad pages (spec §6.2). Copy stays label-free: no app button names.
export const CHAPTERS: Chapter[] = [
  {
    id: 'ch1',
    taskIds: ['T1'],
    title: 'Wednesday, 8:15 am',
    situation: 'First coffee. Get a feel for the hive.',
    clock: { day: 'Wed', time: '8:15' },
    // Read-only: anything here would cross a later chapter's item early.
    locks: ['*.add', '*.chore.*.check', 'chore.*.log', 'chore.*.swap'],
    items: [
      {
        kind: 'quiz',
        id: 'c1-late',
        text: 'which household chore is overdue?',
        taskId: 'T1',
        quizId: 'late-what',
        presentAlt: { done: openedChore('bathroom'), hint: "Find the chore that's marked late and open it." },
      },
      {
        kind: 'quiz',
        id: 'c1-whose',
        text: 'whose chore is overdue?',
        taskId: 'T1',
        quizId: 'late-whose',
        presentAlt: {
          done: (e) => e.type === 'screen.opened' && e.screen === 'hive',
          hint: "The hexagon tab lists every bee's chores — find whose one is marked late.",
        },
      },
      {
        kind: 'quiz',
        id: 'c1-today',
        text: 'which of your chores is due today?',
        taskId: 'T1',
        quizId: 'today-mine',
        presentAlt: { done: openedChore('trash'), hint: "Your own chores sit at the top — open tonight's one." },
      },
      {
        kind: 'quiz',
        id: 'c1-overall',
        text: "how's the house doing overall?",
        taskId: 'T1',
        quizId: 'hive-overall',
        presentAlt: {
          done: (e) => e.type === 'ui.tap' && (e.target === 'home.meter' || e.target === 'hive.meter'),
          hint: "The big honeycomb number is the house's health — give it a tap.",
        },
      },
    ],
  },
  {
    id: 'ch2',
    taskIds: ['A1', 'T2'],
    title: 'Wednesday, 6:40 pm',
    situation: "Priya texted — the plants are thirsty and she's still away.",
    clock: { day: 'Wed', time: '18:40' },
    // Present mode drops the banner only from the desk's "send the bins reminder" control.
    enter: (mode) => startTrashReminder({ timed: mode === 'test' }),
    // Logging the vacuum hides its swap; swapping the trash loses the bins; the vacuum swap is ch3's.
    locks: ['*.chore.vacuum.check', 'chore.vacuum.log', 'chore.*.swap'],
    items: [
      {
        kind: 'action',
        id: 'c2-plants',
        text: "put the plants on someone's list for tomorrow",
        taskId: 'A1',
        hint: 'Look for the plus to add something new, then pick tomorrow.',
        done: (e) => e.type === 'chore.added' && /plant/i.test(e.name) && e.day === 'Thu',
        satisfied: (app) => app.chores.some((c) => /plant/i.test(c.name) && c.day === 'Thu'),
      },
      // T2 asks about the reminder first, then has Maya log it. The quiz waits
      // for the banner; the log line waits for the quiz so it can't give the
      // answer away. Logging early still counts once the quiz is done.
      {
        kind: 'quiz',
        id: 'c2-chore',
        text: 'what chore does the notification want you to do?',
        taskId: 'T2',
        quizId: 'reminder-meaning',
        hiddenUntil: reminderArrived,
      },
      {
        kind: 'action',
        id: 'c2-bins',
        text: "you've just taken the trash out. log it",
        taskId: 'T2',
        hint: 'Answer the reminder, or tick the trash off on the first screen.',
        done: (e) => e.type === 'chore.logged' && e.choreId === 'trash',
        hiddenUntil: reminderArrived,
        after: 'c2-chore',
        hiddenWhileBlocked: true,
        satisfied: (app) => !!choreById(app, 'trash')?.doneAt,
      },
    ],
  },
  {
    id: 'ch3',
    taskIds: ['T3'],
    title: 'Wednesday, 9:05 pm',
    situation: "Exams Thursday and Friday. You won't have time to vacuum.",
    clock: { day: 'Wed', time: '21:05' },
    // Logging the vacuum instead of swapping it would make this page impossible.
    locks: ['*.chore.vacuum.check', 'chore.vacuum.log'],
    items: [
      {
        kind: 'action',
        id: 'c3-cover',
        text: "get someone to cover friday's vacuuming",
        taskId: 'T3',
        hint: "Open the vacuuming and ask a housemate who's free on Friday.",
        done: (e) => e.type === 'swap.requested' && e.choreId === 'vacuum',
        satisfied: (app) => vacuumIsJordans(app) || app.pendingSwap?.choreId === 'vacuum',
      },
      {
        kind: 'action',
        id: 'c3-through',
        text: 'make sure it actually went through',
        taskId: 'T3',
        hint: 'Hang on a moment — an answer is on its way.',
        done: (e) => e.type === 'swap.accepted' && e.choreId === 'vacuum',
        satisfied: vacuumIsJordans,
      },
      {
        kind: 'quiz',
        id: 'c3-who',
        text: "who's vacuuming friday now?",
        taskId: 'T3',
        quizId: 'vacuum-who',
        after: 'c3-through',
      },
    ],
  },
  {
    id: 'ch4',
    taskIds: ['T4'],
    title: 'Thursday, 7:30 pm',
    situation: "Priya's back and asks how the house is doing.",
    clock: { day: 'Thu', time: '19:30' },
    items: [
      {
        kind: 'action',
        id: 'c4-catchup',
        text: "catch up on who's doing what",
        taskId: 'T4',
        hint: 'The honeycomb along the bottom shows the whole household.',
        done: (e) => e.type === 'tab.selected' && e.tab === 'hive',
      },
      {
        kind: 'quiz',
        id: 'c4-priya',
        text: "what's on priya's list this week?",
        taskId: 'T4',
        quizId: 'priya-list',
        presentAlt: { done: openedChore('fridge'), hint: "Priya's chores are on the hive tab — open her fridge one." },
      },
      {
        kind: 'quiz',
        id: 'c4-streak',
        text: 'whose streak is the longest right now?',
        taskId: 'T4',
        quizId: 'longest-streak',
      },
      {
        kind: 'quiz',
        id: 'c4-trend',
        text: "how's the hive now compared to wednesday morning?",
        taskId: 'T4',
        quizId: 'hive-trend',
      },
    ],
  },
]
