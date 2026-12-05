import type { Habit, HabitCompletion, WeekStartDay } from '../types/habit';
import { addDays, getShortWeekdayLabel, getWeekDates, getWeekday } from '../utils/dateUtils';

export function isHabitScheduledOnDate(
  habit: Habit,
  dateStr: string,
  completedSetForDate?: Set<string>
): boolean {
  if (!habit.is_active) return false;
  if (dateStr < habit.start_date) return false;
  if (habit.end_date && dateStr > habit.end_date) return false;

  if (habit.is_archived) {
    return completedSetForDate ? completedSetForDate.has(`${habit.id}:${dateStr}`) : false;
  }

  if (habit.frequency_type === 'daily') return true;
  if (habit.frequency_type === 'specific_weekdays') {
    return habit.weekdays.includes(getWeekday(dateStr));
  }
  if (habit.weekdays.length > 0) {
    return habit.weekdays.includes(getWeekday(dateStr));
  }
  return true;
}

export function buildCompletionSet(completions: HabitCompletion[]): Set<string> {
  const set = new Set<string>();
  for (const c of completions) {
    set.add(`${c.habit_id}:${c.completion_date}`);
  }
  return set;
}

export function getDayEvaluation(
  habits: Habit[],
  completionSet: Set<string>,
  dateStr: string,
  todayStr: string,
  nowHhmm?: string
) {
  const isFuture = dateStr > todayStr;
  const scheduled = habits.filter((h) => isHabitScheduledOnDate(h, dateStr, completionSet));
  const completed = scheduled.filter((h) => completionSet.has(`${h.id}:${dateStr}`));
  const incomplete = scheduled.filter((h) => !completionSet.has(`${h.id}:${dateStr}`));

  let pendingCount = 0;
  let missedCount = 0;

  if (!isFuture) {
    if (dateStr < todayStr) {
      missedCount = incomplete.length;
    } else {
      for (const h of incomplete) {
        if (h.preferred_time && nowHhmm && nowHhmm > h.preferred_time) {
          missedCount++;
        } else {
          pendingCount++;
        }
      }
    }
  }

  const percentage =
    scheduled.length === 0 ? null : Math.round((completed.length / scheduled.length) * 100);

  return {
    dateStr,
    isFuture,
    scheduled,
    completed,
    incomplete,
    scheduledCount: scheduled.length,
    completedCount: completed.length,
    pendingCount,
    missedCount,
    percentage,
  };
}

export function calculateDailyStreaks(
  habits: Habit[],
  completionSet: Set<string>,
  todayStr: string
): { currentStreak: number; longestStreak: number } {
  const activeHabits = habits.filter((h) => h.is_active && !h.is_archived);
  if (activeHabits.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const earliestStart = activeHabits.reduce(
    (min, h) => (h.start_date < min ? h.start_date : min),
    todayStr
  );

  let currentStreak = 0;
  let cursor = todayStr;
  const todayEval = getDayEvaluation(activeHabits, completionSet, todayStr, todayStr);
  if (todayEval.scheduledCount > 0 && todayEval.completedCount === todayEval.scheduledCount) {
    currentStreak = 1;
    cursor = addDays(todayStr, -1);
  } else {
    cursor = addDays(todayStr, -1);
  }

  while (cursor >= earliestStart) {
    const ev = getDayEvaluation(activeHabits, completionSet, cursor, todayStr);
    if (ev.scheduledCount === 0) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (ev.completedCount === ev.scheduledCount) {
      currentStreak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  let longestStreak = 0;
  let running = 0;
  let scan = earliestStart;
  while (scan <= todayStr) {
    const ev = getDayEvaluation(activeHabits, completionSet, scan, todayStr);
    if (ev.scheduledCount > 0) {
      if (ev.completedCount === ev.scheduledCount) {
        running++;
        if (running > longestStreak) longestStreak = running;
      } else {
        running = 0;
      }
    }
    scan = addDays(scan, 1);
  }

  return { currentStreak, longestStreak };
}

export function calculateHabitStreak(
  habit: Habit,
  completionSet: Set<string>,
  todayStr: string
): { current: number; longest: number; totalCompleted: number; totalScheduled: number } {
  if (habit.start_date > todayStr) {
    return { current: 0, longest: 0, totalCompleted: 0, totalScheduled: 0 };
  }

  let totalCompleted = 0;
  let totalScheduled = 0;
  let longest = 0;
  let running = 0;
  let d = habit.start_date;

  while (d <= todayStr) {
    const scheduled = isHabitScheduledOnDate(habit, d, completionSet);
    const done = completionSet.has(`${habit.id}:${d}`);
    if (scheduled) {
      totalScheduled++;
      if (done) {
        totalCompleted++;
        running++;
        if (running > longest) longest = running;
      } else if (d < todayStr) {
        running = 0;
      }
    }
    d = addDays(d, 1);
  }

  let current = 0;
  let back = completionSet.has(`${habit.id}:${todayStr}`) ? todayStr : addDays(todayStr, -1);
  while (back >= habit.start_date) {
    if (!isHabitScheduledOnDate(habit, back, completionSet)) {
      back = addDays(back, -1);
      continue;
    }
    if (completionSet.has(`${habit.id}:${back}`)) {
      current++;
      back = addDays(back, -1);
    } else {
      break;
    }
  }

  return { current, longest, totalCompleted, totalScheduled };
}

export function calculateWeeklyAnalytics(
  habits: Habit[],
  completionSet: Set<string>,
  anchorDateStr: string,
  todayStr: string,
  weekStartDay: WeekStartDay
) {
  const weekDates = getWeekDates(anchorDateStr, weekStartDay);
  const dailyBreakdown = weekDates.map((dateStr) => {
    const ev = getDayEvaluation(habits, completionSet, dateStr, todayStr);
    return {
      dateStr,
      dayLabel: getShortWeekdayLabel(dateStr),
      scheduled: ev.scheduledCount,
      completed: ev.completedCount,
      missed: dateStr <= todayStr ? ev.incomplete.length : 0,
      percentage: ev.isFuture ? null : (ev.percentage ?? 0),
      isFuture: ev.isFuture,
    };
  });

  const evaluatedDays = dailyBreakdown.filter((d) => !d.isFuture);
  const totalScheduled = evaluatedDays.reduce((s, d) => s + d.scheduled, 0);
  const totalCompleted = evaluatedDays.reduce((s, d) => s + d.completed, 0);
  const totalMissed = evaluatedDays.reduce((s, d) => s + d.missed, 0);
  const overallPercentage =
    totalScheduled === 0 ? 0 : Math.round((totalCompleted / totalScheduled) * 100);

  const habitRows = habits
    .filter((h) => !h.is_archived || weekDates.some((d) => completionSet.has(`${h.id}:${d}`)))
    .map((habit) => {
      let target = 0;
      let completed = 0;

      for (const dateStr of weekDates) {
        if (dateStr > todayStr) continue;
        if (habit.frequency_type === 'days_per_week') {
          if (completionSet.has(`${habit.id}:${dateStr}`)) completed++;
        } else if (isHabitScheduledOnDate(habit, dateStr, completionSet)) {
          target++;
          if (completionSet.has(`${habit.id}:${dateStr}`)) completed++;
        }
      }

      if (habit.frequency_type === 'days_per_week') {
        const activeWeekdaysCount = weekDates.filter(
          (d) => d <= todayStr && d >= habit.start_date && (!habit.end_date || d <= habit.end_date)
        ).length;
        target = activeWeekdaysCount > 0 ? Math.min(habit.daily_target, activeWeekdaysCount) : 0;
      }

      const missed = Math.max(0, target - completed);
      const rate = target === 0 ? null : Math.min(100, Math.round((completed / target) * 100));

      return { habit, target, completed, missed, rate };
    })
    .filter((r) => r.target > 0 || r.completed > 0);

  const ranked = [...habitRows].filter((r) => r.rate !== null);
  const bestHabit =
    ranked.length > 0 ? ranked.sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))[0] : null;
  const mostMissedHabit =
    ranked.filter((r) => r.missed > 0).sort((a, b) => b.missed - a.missed)[0] ?? null;

  const daysWithTasks = evaluatedDays.filter((d) => d.scheduled > 0);
  const bestDay =
    daysWithTasks.length > 0
      ? [...daysWithTasks].sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))[0]
      : null;

  return {
    weekDates,
    dailyBreakdown,
    totalScheduled,
    totalCompleted,
    totalMissed,
    overallPercentage,
    habitRows,
    bestHabit,
    mostMissedHabit,
    bestDay,
  };
}

export function getWindowCompletionRate(
  habits: Habit[],
  completionSet: Set<string>,
  endDateStr: string,
  daysCount: number
): { percentage: number; completed: number; scheduled: number } {
  let scheduled = 0;
  let completed = 0;
  for (let i = 0; i < daysCount; i++) {
    const d = addDays(endDateStr, -i);
    const ev = getDayEvaluation(habits, completionSet, d, endDateStr);
    scheduled += ev.scheduledCount;
    completed += ev.completedCount;
  }
  return {
    scheduled,
    completed,
    percentage: scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100),
  };
}