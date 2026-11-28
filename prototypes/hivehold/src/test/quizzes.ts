import { HEALTH_START } from '@/app/rules'
import { useApp } from '@/app/store'
import type { TaskId } from './tasks'

// Test-mode comprehension checks (spec §6.2, §7.2), keyed by QuizItem.quizId.
// Each question is the quiz's notepad line.

export type Quiz = { id: string; taskId: TaskId; question: string } & (
  | { kind: 'mc'; options: string[]; correct: string | (() => string) } // a function is resolved at each check
  | { kind: 'short'; keywords: string[]; correctLabel: string }
)

// Neutral, hint-free lines for the red-pencil margin note, used in turn.
export const RETRY_LINES = ['not quite — have another look', 'hmm, try again', 'not that one — look again']

// Chapter 4: has the hive got better since Wednesday? Follows health, so
// the key stays right whatever the tester did earlier.
const hiveTrend = (): string => {
  const health = useApp.getState().health
  return health > HEALTH_START ? 'better' : health === HEALTH_START ? 'same' : 'worse'
}

export const QUIZZES: Record<string, Quiz> = {
  'late-what': {
    id: 'late-what',
    taskId: 'T1',
    question: 'which household chore is overdue?',
    kind: 'short',
    keywords: ['bathroom', 'washroom', 'restroom', 'toilet', 'shower', 'bath', 'tub'],
    correctLabel: 'clean bathroom',
  },
  'late-whose': {
    id: 'late-whose',
    taskId: 'T1',
    question: 'whose chore is overdue?',
    kind: 'mc',
    options: ['Maya', 'Jordan', 'Sam', 'Priya'],
    correct: 'Sam',
  },
  'today-mine': {
    id: 'today-mine',
    taskId: 'T1',
    question: 'which of your chores is due today?',
    kind: 'mc',
    options: ['take out trash', 'vacuum', 'clean bathroom', 'nothing'],
    correct: 'take out trash',
  },
  'hive-overall': {
    id: 'hive-overall',
    taskId: 'T1',
    question: "how's the house doing overall?",
    kind: 'mc',
    options: ['thriving', 'doing okay', 'struggling', "can't tell"],
    correct: 'doing okay',
  },
  'reminder-meaning': {
    id: 'reminder-meaning',
    taskId: 'T2',
    question: 'what chore does the notification want you to do?',
    kind: 'short',
    keywords: ['trash', 'bins', 'bin', 'garbage', 'recycling', 'rubbish'],
    correctLabel: 'take out the trash',
  },
  'vacuum-who': {
    id: 'vacuum-who',
    taskId: 'T3',
    question: "who's vacuuming friday now?",
    kind: 'mc',
    options: ['Maya', 'Jordan', 'Sam', 'nobody yet'],
    correct: 'Jordan',
  },
  // Only the Hive view lists Priya's chores. No earlier chapter can move one onto
  // or off her list (a swap to Priya is always declined), so the answer is fixed.
  'priya-list': {
    id: 'priya-list',
    taskId: 'T4',
    question: "what's on priya's list this week?",
    kind: 'mc',
    options: ['clean out fridge', 'vacuum living room', 'mop kitchen floor', "nothing, she's been away"],
    correct: 'clean out fridge',
  },
  'longest-streak': {
    id: 'longest-streak',
    taskId: 'T4',
    question: 'whose streak is the longest right now?',
    kind: 'mc',
    options: ['Maya', 'Jordan', 'Sam', 'Priya'],
    correct: 'Maya',
  },
  'hive-trend': {
    id: 'hive-trend',
    taskId: 'T4',
    question: "how's the hive now compared to wednesday morning?",
    kind: 'mc',
    options: ['better', 'same', 'worse'],
    correct: hiveTrend,
  },
}
