import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Flame,
  Plus,
  Sparkles,
  StickyNote,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import {
  buildCompletionSet,
  calculateDailyStreaks,
  calculateWeeklyAnalytics,
  getDayEvaluation,
} from '../../services/analyticsService';
import { getNowTimeParts } from '../../utils/dateUtils';
import { ProgressRing } from '../common/ProgressRing';
import { EmptyState } from '../common/EmptyState';
import { HabitFormModal } from '../habits/HabitFormModal';
import type { NavTab } from '../../types/habit';

interface DashboardPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    habits,
    completions,
    settings,
    toggleCompletion,
    updateCompletionNote,
  } = useAppData();

  const [formOpen, setFormOpen] = useState(false);
  const [editingNoteHabitId, setEditingNoteHabitId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const { dateStr: todayStr, hhmm, greeting, displayDate } = getNowTimeParts(settings.timezone);

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);
  const completionMapForToday = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of completions) {
      if (c.completion_date === todayStr) map.set(c.habit_id, c.notes);
    }
    return map;
  }, [completions, todayStr]);

  const todayEval = useMemo(
    () => getDayEvaluation(habits, completionSet, todayStr, todayStr, hhmm),
    [habits, completionSet, todayStr, hhmm]
  );

  const { currentStreak } = useMemo(
    () => calculateDailyStreaks(habits, completionSet, todayStr),
    [habits, completionSet, todayStr]
  );

  const weekly = useMemo(
    () => calculateWeeklyAnalytics(habits, completionSet, todayStr, todayStr, settings.weekStartDay),
    [habits, completionSet, todayStr, settings.weekStartDay]
  );

  const dailyPct = todayEval.percentage ?? 0;

  const motivationalMessage = useMemo(() => {
    if (todayEval.scheduledCount === 0) {
      return 'No habits scheduled today. Use this space to plan tomorrow or add a new habit.';
    }
    if (dailyPct === 100) return 'Every scheduled habit completed today. Exceptional consistency.';
    if (dailyPct >= 75) return 'Strong momentum today — just a little left to close out the day.';
    if (dailyPct >= 40) return 'Steady progress. One completed habit at a time builds lasting discipline.';
    if (todayEval.completedCount > 0) return 'You have started today. Keep building on that first win.';
    return 'A fresh slate today. Check off your first habit to build momentum.';
  }, [todayEval.scheduledCount, todayEval.completedCount, dailyPct]);

  const openNoteEditor = (habitId: number) => {
    setEditingNoteHabitId(habitId);
    setNoteDraft(completionMapForToday.get(habitId) ?? '');
  };

  const saveNote = async (habitId: number) => {
    await updateCompletionNote(habitId, todayStr, noteDraft);
    setEditingNoteHabitId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-butler-muted dark:text-stone-400">{greeting},</p>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-butler-espresso dark:text-[#F5F1E8]">
            {settings.userName.toUpperCase()}
          </h1>
          <p className="mt-1 text-sm text-butler-muted dark:text-stone-400">{displayDate}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-butler-border bg-butler-cream px-3.5 py-1.5 text-xs font-semibold text-butler-espresso shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200">
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            <span>{currentStreak}-day streak</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-butler-border bg-butler-cream px-3.5 py-1.5 text-xs font-semibold text-butler-espresso shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            <span>{weekly.overallPercentage}% this week</span>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-butler-gold px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-butler-goldDark"
          >
            <Plus className="h-4 w-4" />
            Add Habit
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-butler-border bg-white p-6 shadow-card lg:col-span-7 dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="flex flex-wrap items-center gap-6">
            <ProgressRing percentage={dailyPct} size={108} strokeWidth={9} />
            <div className="min-w-[200px] flex-1">
              <p className="font-serif text-sm font-bold uppercase tracking-wider text-butler-muted dark:text-stone-400">
                Today&apos;s Progress
              </p>
              <h2 className="mt-1 text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
                {todayEval.completedCount} of {todayEval.scheduledCount} habits completed
              </h2>
              <p className="mt-2 flex items-start gap-2 text-sm text-butler-muted dark:text-stone-400">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-butler-gold" />
                <span>{motivationalMessage}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 rounded-2xl border border-butler-border bg-white p-5 shadow-card sm:grid-cols-4 lg:col-span-5 lg:grid-cols-2 dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="rounded-xl bg-emerald-50/80 p-3.5 dark:bg-emerald-950/30">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              Completed
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {todayEval.completedCount}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/80 p-3.5 dark:bg-amber-950/30">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-400">
              Pending
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-800 dark:text-amber-300">
              {todayEval.pendingCount}
            </p>
          </div>
          <div className="rounded-xl bg-red-50/80 p-3.5 dark:bg-red-950/30">
            <p className="text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-400">
              Missed / Past Time
            </p>
            <p className="mt-1 text-2xl font-bold text-red-700 dark:text-red-300">
              {todayEval.missedCount}
            </p>
          </div>
          <div className="rounded-xl bg-butler-cream p-3.5 dark:bg-stone-900">
            <p className="text-xs font-semibold uppercase tracking-wide text-butler-muted dark:text-stone-400">
              Weekly Rate
            </p>
            <p className="mt-1 text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
              {weekly.overallPercentage}%
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-butler-border bg-white p-6 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold tracking-wide text-butler-espresso dark:text-[#F5F1E8]">
              TODAY&apos;S HABITS
            </h2>
            <p className="text-xs text-butler-muted dark:text-stone-400">
              Tap a habit to record completion immediately in local SQLite.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="text-xs font-semibold text-butler-goldDark hover:underline dark:text-amber-400"
          >
            View Calendar →
          </button>
        </div>

        {habits.filter((h) => !h.is_archived).length === 0 ? (
          <EmptyState
            title="Start Your Personal Growth Routine"
            description="Create your first daily or weekday habit to start tracking streaks, calendar history, and weekly consistency."
            actionLabel="Create First Habit"
            onAction={() => setFormOpen(true)}
          />
        ) : todayEval.scheduled.length === 0 ? (
          <EmptyState
            title="No Habits Scheduled Today"
            description="None of your active habits are scheduled for today. Check your habit schedules or add a new one."
            actionLabel="Manage Habits"
            onAction={() => onNavigate('habits')}
          />
        ) : (
          <div className="divide-y divide-butler-border/70 dark:divide-stone-800">
            {todayEval.scheduled.map((habit) => {
              const isDone = completionSet.has(`${habit.id}:${todayStr}`);
              const isOverdue =
                !isDone && Boolean(habit.preferred_time && hhmm > habit.preferred_time);
              const note = completionMapForToday.get(habit.id) ?? '';

              return (
                <div key={habit.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCompletion(habit.id, todayStr, !isDone)}
                      className="flex flex-1 items-center gap-3.5 text-left"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          isDone
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : isOverdue
                              ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
                              : 'border-stone-300 bg-white dark:border-stone-600 dark:bg-stone-900'
                        }`}
                      >
                        {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>

                      <span className="text-xl">{habit.icon}</span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-semibold ${
                            isDone
                              ? 'text-stone-400 line-through dark:text-stone-500'
                              : 'text-butler-espresso dark:text-[#F5F1E8]'
                          }`}
                        >
                          {habit.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-butler-muted dark:text-stone-400">
                          <span>
                            {habit.category_icon} {habit.category_name}
                          </span>
                          {habit.preferred_time && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {habit.preferred_time}
                            </span>
                          )}
                        </div>
                        {note && (
                          <p className="mt-1 text-xs italic text-emerald-700 dark:text-emerald-400">
                            Note: {note}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      {isDone && (
                        <button
                          type="button"
                          onClick={() => openNoteEditor(habit.id)}
                          title="Add or edit completion note"
                          className="rounded-lg p-1.5 text-butler-muted hover:bg-butler-cream dark:hover:bg-stone-800"
                        >
                          <StickyNote className="h-4 w-4" />
                        </button>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isDone
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : isOverdue
                              ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                              : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                        }`}
                      >
                        {isDone ? 'Completed' : isOverdue ? 'Missed Time' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  {editingNoteHabitId === habit.id && (
                    <div className="mt-2.5 flex gap-2 pl-10">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add optional reflection or note..."
                        className="flex-1 rounded-xl border border-butler-border bg-butler-ivory px-3 py-1.5 text-xs outline-none focus:border-butler-gold dark:border-stone-700 dark:bg-stone-900"
                      />
                      <button
                        type="button"
                        onClick={() => saveNote(habit.id)}
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNoteHabitId(null)}
                        className="rounded-xl border border-butler-border px-3 py-1.5 text-xs dark:border-stone-700"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <HabitFormModal open={formOpen} editingHabit={null} onClose={() => setFormOpen(false)} />
    </div>
  );
};