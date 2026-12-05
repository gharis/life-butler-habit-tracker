import React, { useMemo, useState } from 'react';
import { Award, ChevronLeft, ChevronRight, AlertCircle, CalendarCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppData } from '../../hooks/useAppData';
import { buildCompletionSet, calculateWeeklyAnalytics } from '../../services/analyticsService';
import { addDays, formatReadableDate, getTodayStr } from '../../utils/dateUtils';

export const WeeklyProgressPage: React.FC = () => {
  const { habits, completions, settings } = useAppData();
  const todayStr = getTodayStr(settings.timezone);
  const [anchorDate, setAnchorDate] = useState(todayStr);

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);
  const weekly = useMemo(
    () =>
      calculateWeeklyAnalytics(
        habits,
        completionSet,
        anchorDate,
        todayStr,
        settings.weekStartDay
      ),
    [habits, completionSet, anchorDate, todayStr, settings.weekStartDay]
  );

  const chartData = weekly.dailyBreakdown.map((d) => ({
    day: d.dayLabel,
    percentage: d.isFuture ? 0 : (d.percentage ?? 0),
    isFuture: d.isFuture,
    label: d.isFuture ? 'Upcoming' : `${d.completed}/${d.scheduled}`,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
            Weekly Progress
          </h1>
          <p className="text-sm text-butler-muted dark:text-stone-400">
            {formatReadableDate(weekly.weekDates[0])} – {formatReadableDate(weekly.weekDates[6])}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, -7))}
            className="rounded-xl border border-butler-border bg-white p-2 hover:bg-butler-cream dark:border-stone-800 dark:bg-[#1D1A15]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(todayStr)}
            className="rounded-xl border border-butler-border bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-butler-cream dark:border-stone-800 dark:bg-[#1D1A15]"
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, 7))}
            className="rounded-xl border border-butler-border bg-white p-2 hover:bg-butler-cream dark:border-stone-800 dark:bg-[#1D1A15]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Weekly Completion</p>
          <p className="mt-2 text-3xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
            {weekly.overallPercentage}%
          </p>
          <p className="mt-1 text-xs text-butler-muted">
            {weekly.totalCompleted} of {weekly.totalScheduled} scheduled so far
          </p>
        </div>

        <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <p className="text-xs font-semibold uppercase text-butler-muted">Missed Occurrences</p>
          <p className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">
            {weekly.totalMissed}
          </p>
          <p className="mt-1 text-xs text-butler-muted">Future days excluded</p>
        </div>

        <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">
            <Award className="h-4 w-4" /> Best Habit
          </div>
          <p className="mt-2 truncate text-lg font-bold">
            {weekly.bestHabit ? `${weekly.bestHabit.habit.icon} ${weekly.bestHabit.habit.name}` : '—'}
          </p>
          <p className="mt-1 text-xs text-butler-muted">
            {weekly.bestHabit ? `${weekly.bestHabit.rate}% completion` : 'No data yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-700 dark:text-amber-400">
            <AlertCircle className="h-4 w-4" /> Needs Attention
          </div>
          <p className="mt-2 truncate text-lg font-bold">
            {weekly.mostMissedHabit
              ? `${weekly.mostMissedHabit.habit.icon} ${weekly.mostMissedHabit.habit.name}`
              : 'None'}
          </p>
          <p className="mt-1 text-xs text-butler-muted">
            {weekly.mostMissedHabit
              ? `${weekly.mostMissedHabit.missed} missed this week`
              : 'All targets on track'}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card lg:col-span-8 dark:border-stone-800 dark:bg-[#1D1A15]">
          <h2 className="mb-4 font-serif text-lg font-bold">Daily Completion (%)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: any, _name: any, props: any) =>
                    props.payload.isFuture
                      ? ['Upcoming', 'Status']
                      : [`${value}% (${props.payload.label})`, 'Completed']
                  }
                />
                <Bar dataKey="percentage" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.isFuture
                          ? '#D6D3D1'
                          : entry.percentage >= 80
                            ? '#16A34A'
                            : entry.percentage >= 40
                              ? '#B4891C'
                              : '#EF4444'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-butler-border bg-white p-5 shadow-card lg:col-span-4 dark:border-stone-800 dark:bg-[#1D1A15]">
          <div>
            <h2 className="font-serif text-lg font-bold">Weekly Summary</h2>
            <ul className="mt-4 space-y-3 text-sm text-butler-muted dark:text-stone-300">
              <li className="flex items-start gap-2">
                <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Best performing day:{' '}
                  <strong className="text-butler-espresso dark:text-white">
                    {weekly.bestDay
                      ? `${weekly.bestDay.dayLabel} (${weekly.bestDay.percentage}%)`
                      : 'No completed days yet'}
                  </strong>
                </span>
              </li>
              <li>
                • You completed <strong>{weekly.totalCompleted}</strong> of{' '}
                <strong>{weekly.totalScheduled}</strong> scheduled occurrences evaluated through{' '}
                {todayStr}.
              </li>
              {weekly.mostMissedHabit && (
                <li>
                  • Focus tip: <strong>{weekly.mostMissedHabit.habit.name}</strong> was missed{' '}
                  {weekly.mostMissedHabit.missed} time(s). Consider lowering friction or adjusting its preferred time.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-butler-border bg-white shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <div className="border-b border-butler-border px-5 py-4 dark:border-stone-800">
          <h2 className="font-serif text-lg font-bold">Habit Performance Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-butler-cream/70 text-xs uppercase text-butler-muted dark:bg-stone-900">
              <tr>
                <th className="px-5 py-3">Habit</th>
                <th className="px-5 py-3">Target</th>
                <th className="px-5 py-3">Completed</th>
                <th className="px-5 py-3">Missed</th>
                <th className="px-5 py-3">Completion %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-butler-border/60 dark:divide-stone-800">
              {weekly.habitRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-butler-muted">
                    No scheduled habit activity for this week.
                  </td>
                </tr>
              ) : (
                weekly.habitRows.map(({ habit, target, completed, missed, rate }) => (
                  <tr key={habit.id}>
                    <td className="px-5 py-3 font-medium">
                      {habit.icon} {habit.name}
                    </td>
                    <td className="px-5 py-3">{target}</td>
                    <td className="px-5 py-3 text-emerald-700 dark:text-emerald-400">{completed}</td>
                    <td className="px-5 py-3 text-red-600 dark:text-red-400">{missed}</td>
                    <td className="px-5 py-3 font-semibold">{rate === null ? '—' : `${rate}%`}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};