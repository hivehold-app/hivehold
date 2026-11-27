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
    question: "what's running late?",
    kind: 'short',
    keywords: ['bathroom', 'washroom', 'restroom', 'toilet', 'shower', 'bath', 'tub'],
    correctLabel: 'clean bathroom',
  },
  'late-whose': {
    id: 'late-whose',
    taskId: 'T1',
    question: 'whose chore is running late?',
    kind: 'mc',
    options: ['Maya', 'Jordan', 'Sam', 'Priya'],
    correct: 'Sam',
  },
  'today-mine': {
    id: 'today-mine',
    taskId: 'T1',
    question: "what's on your plate today?",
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
    question: 'what did the reminder want from you?',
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
  'still-late': {
    id: 'still-late',
    taskId: 'T4',
    question: 'anything still late? whose?',
    kind: 'mc',
    options: ['Sam · bathroom', 'Jordan · vacuum', 'Maya · trash', 'nothing late'],
    correct: 'Sam · bathroom',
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
