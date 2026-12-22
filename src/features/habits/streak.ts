import { toLocalDateKey, shiftLocalDateKey } from '@/src/utils/date';

export function calculateDailyStreak(completedDates: Iterable<string>, today = new Date()): number {
  const completed = new Set(completedDates);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!completed.has(toLocalDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (completed.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * Computes current and longest streaks for habits scheduled on specific weekdays (0=Sun..6=Sat).
 * An unfinished scheduled "today" does not break an active streak from the previous scheduled day.
 */
export function calculateScheduledStreak(
  completedDates: Iterable<string>,
  scheduleDays: number[],
  today = new Date()
): { current: number; longest: number } {
  const validDays = [...new Set(scheduleDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  if (validDays.length === 0) return { current: 0, longest: 0 };
  const scheduleSet = new Set(validDays);
  const completedSet = new Set(completedDates);

  const isScheduled = (dateKey: string) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    if (!y || !m || !d) return false;
    return scheduleSet.has(new Date(y, m - 1, d).getDay());
  };

  // Current streak: walk back to the most recent scheduled day that's completed (allowing today to be unfinished).
  let anchor = toLocalDateKey(today);
  for (let i = 0; i < 7 && !isScheduled(anchor); i += 1) {
    anchor = shiftLocalDateKey(anchor, -1);
  }
  if (isScheduled(anchor) && !completedSet.has(anchor)) {
    anchor = shiftLocalDateKey(anchor, -1);
    for (let i = 0; i < 7 && !isScheduled(anchor); i += 1) {
      anchor = shiftLocalDateKey(anchor, -1);
    }
  }

  let current = 0;
  let cursor = anchor;
  for (let i = 0; i < 366; i += 1) {
    if (isScheduled(cursor)) {
      if (completedSet.has(cursor)) {
        current += 1;
      } else {
        break;
      }
    }
    cursor = shiftLocalDateKey(cursor, -1);
  }

  // Longest streak across recorded completed dates.
  const sortedScheduledCompleted = [...completedSet].filter(isScheduled).sort();
  let longest = 0;
  let running = 0;
  let prev: string | null = null;
  for (const key of sortedScheduledCompleted) {
    if (!prev) {
      running = 1;
    } else {
      let expectedNext = shiftLocalDateKey(prev, 1);
      for (let i = 0; i < 7 && !isScheduled(expectedNext); i += 1) {
        expectedNext = shiftLocalDateKey(expectedNext, 1);
      }
      running = expectedNext === key ? running + 1 : 1;
    }
    if (running > longest) longest = running;
    prev = key;
  }

  return { current, longest };
}
