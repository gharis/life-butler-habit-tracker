import type { WeekStartDay } from '../types/habit';

export const DEFAULT_TIMEZONE = 'Asia/Colombo';

export function formatDateInTimezone(date: Date, timeZone = DEFAULT_TIMEZONE): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }
}

export function getTodayStr(timeZone = DEFAULT_TIMEZONE): string {
  return formatDateInTimezone(new Date(), timeZone);
}

export function getNowTimeParts(timeZone = DEFAULT_TIMEZONE): {
  dateStr: string;
  hours: number;
  minutes: number;
  hhmm: string;
  greeting: string;
  displayDate: string;
} {
  const now = new Date();
  const tz = isValidTimezone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const dateStr = formatDateInTimezone(now, tz);

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hours = Number(timeParts.find((p) => p.type === 'hour')?.value ?? '12');
  const minutes = Number(timeParts.find((p) => p.type === 'minute')?.value ?? '0');
  const hhmm = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  let greeting = 'Good evening';
  if (hours < 12) greeting = 'Good morning';
  else if (hours < 17) greeting = 'Good afternoon';

  const displayDate = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(now);

  return { dateStr, hours, minutes, hhmm, greeting, displayDate };
}

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function parseDateTuple(dateStr: string): [number, number, number] {
  const [y, m, d] = dateStr.split('-').map(Number);
  return [y, m, d];
}

export function toUTCDateFromTuple(dateStr: string): Date {
  const [y, m, d] = parseDateTuple(dateStr);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatTuple(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function addDays(dateStr: string, delta: number): string {
  const dt = toUTCDateFromTuple(dateStr);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatTuple(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getWeekday(dateStr: string): number {
  return toUTCDateFromTuple(dateStr).getUTCDay();
}

export function getWeekDates(anchorDateStr: string, weekStartDay: WeekStartDay): string[] {
  const wd = getWeekday(anchorDateStr);
  const startIndex = weekStartDay === 'monday' ? 1 : 0;
  const diff = (wd - startIndex + 7) % 7;
  const weekStart = addDays(anchorDateStr, -diff);
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function getMonthCalendarCells(
  year: number,
  month1Based: number,
  weekStartDay: WeekStartDay
): Array<{ dateStr: string; inCurrentMonth: boolean }> {
  const firstDayStr = formatTuple(year, month1Based, 1);
  const firstWd = getWeekday(firstDayStr);
  const startWd = weekStartDay === 'monday' ? 1 : 0;
  const leading = (firstWd - startWd + 7) % 7;

  const daysInMonth = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7;

  const gridStart = addDays(firstDayStr, -leading);
  const cells: Array<{ dateStr: string; inCurrentMonth: boolean }> = [];
  for (let i = 0; i < totalCells; i++) {
    const dateStr = addDays(gridStart, i);
    const [, m] = parseDateTuple(dateStr);
    cells.push({ dateStr, inCurrentMonth: m === month1Based });
  }
  return cells;
}

export function formatReadableDate(dateStr: string): string {
  const dt = toUTCDateFromTuple(dateStr);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt);
}

export function getShortWeekdayLabel(dateStr: string): string {
  const dt = toUTCDateFromTuple(dateStr);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
  }).format(dt);
}

export function getMonthTitle(year: number, month1Based: number): string {
  const dt = new Date(Date.UTC(year, month1Based - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];