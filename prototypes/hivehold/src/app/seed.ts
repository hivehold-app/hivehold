import { HEALTH_START } from './rules'
import type { Chore, Clock, LogbookRow, Person } from './types'

// The usability study's starting state (spec §6.1): Maya, Wednesday morning,
// trash due tonight, Sam's bathroom a day late. Built fresh on every call so a
// reset never sees mutations from the previous run.
export function seed(): { people: Person[]; chores: Chore[]; health: number; clock: Clock; logbook: LogbookRow[] } {
  const people: Person[] = [
    { id: 'maya', name: 'Maya', initial: 'M', color: '#F2705B', streak: 6, availability: {} },
    { id: 'jordan', name: 'Jordan', initial: 'J', color: '#1FA39A', streak: 3, availability: { Thu: 'busy', Fri: 'free' } },
    { id: 'sam', name: 'Sam', initial: 'S', color: '#8C6BE0', streak: 0, availability: { Thu: 'free', Fri: 'busy' } },
    {
      id: 'priya',
      name: 'Priya',
      initial: 'P',
      color: '#3D8BFD',
      streak: 4,
      availability: { Mon: 'away', Tue: 'away', Wed: 'away', Thu: 'away', Fri: 'away' },
    },
  ]

  const chores: Chore[] = [
    { id: 'trash', name: 'Take out trash & recycling', owner: 'maya', day: 'Wed', dueTime: '21:00' },
    { id: 'bathroom', name: 'Clean bathroom', owner: 'sam', day: 'Tue' },
    { id: 'vacuum', name: 'Vacuum living room', owner: 'maya', day: 'Fri' },
    { id: 'counters', name: 'Wipe kitchen counters', owner: 'jordan', day: 'Wed', doneAt: { day: 'Wed', time: '7:50' } },
    { id: 'dishes', name: 'Dishes (weeknights)', owner: 'jordan', day: 'Thu' },
    { id: 'fridge', name: 'Clean out fridge', owner: 'priya', day: 'Sat' },
    { id: 'mop', name: 'Mop kitchen floor', owner: 'sam', day: 'Sun' },
    { id: 'recycling', name: 'Recycling sort', owner: 'priya', day: 'Sun' },
  ]

  // Newest first, as the Logbook tab lists them.
  const logbook: LogbookRow[] = [
    { id: 'l10', who: 'jordan', what: 'Wiped kitchen counters', when: 'Wed 7:50 am' },
    { id: 'l9', who: 'jordan', what: 'Did the dishes', when: 'Tue 9:40 pm' },
    { id: 'l8', who: 'maya', what: 'Swept the entryway', when: 'Tue 8:15 pm' },
    { id: 'l7', who: 'sam', what: 'Restocked toilet paper & hand soap', when: 'Tue 6:30 pm' },
    { id: 'l6', who: 'sam', what: 'Changed the hallway lightbulb', when: 'Tue 7:45 am' },
    { id: 'l5', who: 'maya', what: 'Emptied the compost bin', when: 'Mon 9:20 pm', onBehalfOf: 'priya' },
    { id: 'l4', who: 'jordan', what: 'Did the dishes', when: 'Mon 7:10 pm' },
    { id: 'l3', who: 'sam', what: 'Cleaned the stovetop', when: 'Mon 6:05 pm' },
    { id: 'l2', who: 'maya', what: 'Wiped down the microwave', when: 'Mon 8:30 am' },
    { id: 'l1', who: 'priya', what: 'Unloaded the dishwasher', when: 'Mon 7:05 am' },
  ]

  return { people, chores, health: HEALTH_START, clock: { day: 'Wed', time: '8:15' }, logbook }
}
