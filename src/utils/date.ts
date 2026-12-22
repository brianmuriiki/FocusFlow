const pad2 = (n: number) => String(n).padStart(2, '0');

export function toLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function startOfLocalDay(date: Date = new Date()): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function localDayBounds(date: Date = new Date()): readonly [string, string] {
  const start = startOfLocalDay(date);
  const end = addDays(start, 1);
  return [start.toISOString(), end.toISOString()] as const;
}

/**
 * Parses a YYYY-MM-DD string in local time without UTC midnight rollover bugs.
 */
export function parseLocalDateInput(input: string, hour = 23, minute = 59): Date | null {
  const trimmed = input.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function formatShortDate(date: Date | string): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function shiftLocalDateKey(localDate: string, delta: number): string {
  const parsed = parseLocalDateInput(localDate, 12, 0);
  if (!parsed) return localDate;
  return toLocalDateKey(addDays(parsed, delta));
}

export function getDaysInMonth(year: number, monthIndex: number): Date[] {
  const days: Date[] = [];
  const total = new Date(year, monthIndex + 1, 0).getDate();
  for (let day = 1; day <= total; day += 1) {
    days.push(new Date(year, monthIndex, day, 0, 0, 0, 0));
  }
  return days;
}
