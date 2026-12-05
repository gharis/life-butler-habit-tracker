import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppData } from '../../hooks/useAppData';
import {
  buildCompletionSet,
  calculateDailyStreaks,
  calculateHabitStreak,
  getDayEvaluation,
  getWindowCompletionRate,
  isHabitScheduledOnDate,
} from '../../services/analyticsService';
import { addDays, getTodayStr } from '../../utils/dateUtils';

export const StatisticsPage: React.FC = () => {
  const { habits, completions, settings } = useAppData();
  const todayStr = getTodayStr(settings.timezone);
  const [selectedHabitId, setSelectedHabitId] = useState<number | 'all'>('all');

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);
  const { currentStreak, longestStreak } = useMemo(
    () => calculateDailyStreaks(habits, completionSet, todayStr),
    [habits, completionSet, todayStr]
  );

  const last7 = useMemo(
    () => getWindowCompletionRate(habits, completionSet, todayStr, 7),
    [habits, completionSet, todayStr]
  );
  const last30 = useMemo(
    () => getWindowCompletionRate(habits, completionSet, todayStr, 30),
    [habits, completionSet, todayStr]
  );

  const overallRate = useMemo(() => {
    if (habits.length === 0) return 0;
    const earliest = habits.reduce(
      (min, h) => (h.start_date < min ? h.start_date : min),
      todayStr
    );
    let scheduled = 0;
    let completed = 0;
    let d = earliest;
    while (d <= todayStr) {
      const ev = getDayEvaluation(habits, completionSet, d, todayStr);
      scheduled += ev.scheduledCount;
      completed += ev.completedCount;
      d = addDays(d, 1);
    }
    return scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
  }, [habits, completionSet, todayStr]);

  const trendData = useMemo(() => {
    const selectedHabit =
      selectedHabitId === 'all' ? null : habits.find((h) => h.id === selectedHabitId) ?? null;
    const points: Array<{ date: string; rate: number }> = [];
    for (let i = 29; i >= 0; i--) {
      const d = addDays(todayStr, -i);
      if (selectedHabit) {
        const scheduled = isHabitScheduledOnDate(selectedHabit, d, completionSet);
        const done = completionSet.has(`${selectedHabit.id}:${d}`);
        points.push({
          date: d.slice(5),
          rate: scheduled ? (done ? 100 : 0) : 0,
        });
      } else {
        const ev = getDayEvaluation(habits, completionSet, d, todayStr);
        points.push({
          date: d.slice(5),
          rate: ev.percentage ?? 0,
        });
      }
    }
    return points;
  }, [habits, completionSet, todayStr, selectedHabitId]);

  const perHabitStats = useMemo(
    () =>
      habits.map((h) => ({
        habit: h,
        ...calculateHabitStreak(h, completionSet, todayStr),
      })),
    [habits, completionSet, todayStr]
  );

  const selectedHabitDetail =
    selectedHabitId === 'all'
      ? null
      : perHabitStats.find((s) => s.habit.id === selectedHabitId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
            Habit Statistics &amp; Trends
          </h1>
          <p className="text-sm text-butler-muted dark:text-stone-400">
            Long-term consistency, streaks, and per-habit performance calculated from SQLite history.
          </p>
        </div>

        <select
          value={selectedHabitId}
          onChange={(e) =>
            setSelectedHabitId(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="rounded-xl border border-butler-border bg-white px-3.5 py-2 text-sm font-medium dark:border-stone-800 dark:bg-[#1D1A15]"
        >
          <option value="all">All Habits Combined</option>
          {habits.map((h) => (
            <option key={h.id} value={h.id}>
              {h.icon} {h.name} {h.is_archived ? '(Archived)' : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-butler-border bg-white p-4 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Overall Rate</p>
          <p className="mt-1.5 text-2xl font-bold">{overallRate}%</p>
        </div>
        <div className="rounded-2xl border border-butler-border bg-white p-4 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Last 7 Days</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-600">{last7.percentage}%</p>
        </div>
        <div className="rounded-2xl border border-butler-border bg-white p-4 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Last 30 Days</p>
          <p className="mt-1.5 text-2xl font-bold text-butler-goldDark dark:text-amber-400">
            {last30.percentage}%
          </p>
        </div>
        <div className="rounded-2xl border border-butler-border bg-white p-4 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Current Streak</p>
          <p className="mt-1.5 text-2xl font-bold">
            {selectedHabitDetail ? selectedHabitDetail.current : currentStreak}d
          </p>
        </div>
        <div className="rounded-2xl border border-butler-border bg-white p-4 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Longest Streak</p>
          <p className="mt-1.5 text-2xl font-bold">
            {selectedHabitDetail ? selectedHabitDetail.longest : longestStreak}d
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <h2 className="mb-4 font-serif text-lg font-bold">
          30-Day Consistency Trend{' '}
          {selectedHabitDetail ? `— ${selectedHabitDetail.habit.name}` : ''}
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val: any) => [`${val}%`, 'Completion']} />
              <Line
                type="monotone"
                dataKey="rate"
                stroke="#B4891C"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-butler-border bg-white shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <div className="border-b border-butler-border px-5 py-4 dark:border-stone-800">
          <h2 className="font-serif text-lg font-bold">Individual Habit Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-butler-cream/70 text-xs uppercase text-butler-muted dark:bg-stone-900">
              <tr>
                <th className="px-5 py-3">Habit</th>
                <th className="px-5 py-3">Completed / Scheduled</th>
                <th className="px-5 py-3">Rate</th>
                <th className="px-5 py-3">Current Streak</th>
                <th className="px-5 py-3">Best Streak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-butler-border/60 dark:divide-stone-800">
              {perHabitStats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-butler-muted">
                    No habits tracked yet.
                  </td>
                </tr>
              ) : (
                perHabitStats.map(({ habit, totalCompleted, totalScheduled, current, longest }) => {
                  const pct =
                    totalScheduled === 0 ? 0 : Math.round((totalCompleted / totalScheduled) * 100);
                  return (
                    <tr
                      key={habit.id}
                      onClick={() => setSelectedHabitId(habit.id)}
                      className="cursor-pointer hover:bg-butler-ivory dark:hover:bg-stone-900/50"
                    >
                      <td className="px-5 py-3 font-medium">
                        {habit.icon} {habit.name}
                      </td>
                      <td className="px-5 py-3">
                        {totalCompleted} / {totalScheduled}
                      </td>
                      <td className="px-5 py-3 font-semibold text-emerald-700 dark:text-emerald-400">
                        {pct}%
                      </td>
                      <td className="px-5 py-3">{current} days</td>
                      <td className="px-5 py-3">{longest} days</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};