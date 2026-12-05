import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import { buildCompletionSet, getDayEvaluation } from '../../services/analyticsService';
import {
  addDays,
  formatReadableDate,
  getMonthCalendarCells,
  getMonthTitle,
  getTodayStr,
  getWeekDates,
  parseDateTuple,
} from '../../utils/dateUtils';

export const CalendarPage: React.FC = () => {
  const { habits, completions, dailyNotes, settings, toggleCompletion, saveDailyNote } =
    useAppData();

  const todayStr = getTodayStr(settings.timezone);
  const [todayYear, todayMonth] = parseDateTuple(todayStr);

  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorYear, setCursorYear] = useState(todayYear);
  const [cursorMonth, setCursorMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [noteInput, setNoteInput] = useState('');
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  const completionSet = useMemo(() => buildCompletionSet(completions), [completions]);

  useEffect(() => {
    const existing = dailyNotes.find((n) => n.note_date === selectedDate);
    setNoteInput(existing?.notes ?? '');
  }, [selectedDate, dailyNotes]);

  const monthCells = useMemo(
    () => getMonthCalendarCells(cursorYear, cursorMonth, settings.weekStartDay),
    [cursorYear, cursorMonth, settings.weekStartDay]
  );

  const weekCells = useMemo(
    () => getWeekDates(selectedDate, settings.weekStartDay),
    [selectedDate, settings.weekStartDay]
  );

  const weekdayHeaders =
    settings.weekStartDay === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const goPrev = () => {
    if (viewMode === 'week') {
      const next = addDays(selectedDate, -7);
      setSelectedDate(next);
      const [y, m] = parseDateTuple(next);
      setCursorYear(y);
      setCursorMonth(m);
      return;
    }
    if (cursorMonth === 1) {
      setCursorYear((y) => y - 1);
      setCursorMonth(12);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (viewMode === 'week') {
      const next = addDays(selectedDate, 7);
      setSelectedDate(next);
      const [y, m] = parseDateTuple(next);
      setCursorYear(y);
      setCursorMonth(m);
      return;
    }
    if (cursorMonth === 12) {
      setCursorYear((y) => y + 1);
      setCursorMonth(1);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const [y, m] = parseDateTuple(todayStr);
    setCursorYear(y);
    setCursorMonth(m);
    setSelectedDate(todayStr);
  };

  const getStatusIndicator = (dateStr: string) => {
    const ev = getDayEvaluation(habits, completionSet, dateStr, todayStr);
    if (ev.isFuture || ev.scheduledCount === 0) {
      return {
        dotClass: 'bg-stone-300 dark:bg-stone-700',
        cellBg: '',
        label: ev.isFuture ? 'Future' : 'No habits scheduled',
        ev,
      };
    }
    const pct = ev.percentage ?? 0;
    if (pct === 100) {
      return {
        dotClass: 'bg-emerald-600',
        cellBg: 'bg-emerald-50/70 dark:bg-emerald-950/30',
        label: 'All completed',
        ev,
      };
    }
    if (pct >= 60) {
      return {
        dotClass: 'bg-emerald-300 dark:bg-emerald-500/70',
        cellBg: 'bg-emerald-50/35 dark:bg-emerald-950/15',
        label: 'Most completed',
        ev,
      };
    }
    if (pct > 0) {
      return {
        dotClass: 'bg-amber-400',
        cellBg: 'bg-amber-50/60 dark:bg-amber-950/20',
        label: 'Partially completed',
        ev,
      };
    }
    return {
      dotClass: 'bg-red-500',
      cellBg: 'bg-red-50/60 dark:bg-red-950/20',
      label: 'None completed',
      ev,
    };
  };

  const selectedEval = useMemo(
    () => getDayEvaluation(habits, completionSet, selectedDate, todayStr),
    [habits, completionSet, selectedDate, todayStr]
  );

  const handleSaveNote = async () => {
    await saveDailyNote(selectedDate, noteInput);
    setNoteSavedToast(true);
    setTimeout(() => setNoteSavedToast(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
            Habit Calendar
          </h1>
          <p className="text-sm text-butler-muted dark:text-stone-400">
            Click any date to inspect scheduled habits, check off completions, or record daily notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-butler-border bg-white p-1 dark:border-stone-800 dark:bg-[#1D1A15]">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                viewMode === 'month'
                  ? 'bg-butler-pill text-butler-espresso dark:bg-stone-800 dark:text-white'
                  : 'text-butler-muted'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                viewMode === 'week'
                  ? 'bg-butler-pill text-butler-espresso dark:bg-stone-800 dark:text-white'
                  : 'text-butler-muted'
              }`}
            >
              Weekly
            </button>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="rounded-xl border border-butler-border bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-butler-cream dark:border-stone-700 dark:bg-[#1D1A15]"
          >
            Today
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-butler-border bg-white p-5 shadow-card lg:col-span-7 dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrev}
              className="rounded-xl border border-butler-border p-2 hover:bg-butler-cream dark:border-stone-700 dark:hover:bg-stone-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="font-serif text-lg font-bold">
              {viewMode === 'month'
                ? getMonthTitle(cursorYear, cursorMonth)
                : `Week of ${formatReadableDate(weekCells[0])}`}
            </h2>
            <button
              type="button"
              onClick={goNext}
              className="rounded-xl border border-butler-border p-2 hover:bg-butler-cream dark:border-stone-700 dark:hover:bg-stone-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center text-xs font-semibold text-butler-muted">
            {weekdayHeaders.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {viewMode === 'month' ? (
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map(({ dateStr, inCurrentMonth }) => {
                const status = getStatusIndicator(dateStr);
                const [, , dayNum] = parseDateTuple(dateStr);
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === todayStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`flex min-h-[58px] flex-col items-center justify-between rounded-xl border p-2 text-xs transition ${
                      isSelected
                        ? 'border-butler-gold ring-2 ring-butler-gold/30'
                        : 'border-butler-border/60 dark:border-stone-800'
                    } ${status.cellBg} ${!inCurrentMonth ? 'opacity-40' : ''}`}
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full font-semibold ${
                        isToday ? 'bg-butler-gold text-white' : ''
                      }`}
                    >
                      {dayNum}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className={`h-2.5 w-2.5 rounded-full ${status.dotClass}`} />
                      {status.ev.scheduledCount > 0 && !status.ev.isFuture && (
                        <span className="hidden text-[10px] font-medium text-butler-muted sm:inline">
                          {status.ev.completedCount}/{status.ev.scheduledCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {weekCells.map((dateStr) => {
                const status = getStatusIndicator(dateStr);
                const [, , dayNum] = parseDateTuple(dateStr);
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === todayStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`flex min-h-[110px] flex-col items-center justify-between rounded-xl border p-3 text-xs transition ${
                      isSelected
                        ? 'border-butler-gold ring-2 ring-butler-gold/30'
                        : 'border-butler-border/70 dark:border-stone-800'
                    } ${status.cellBg}`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                        isToday ? 'bg-butler-gold text-white' : ''
                      }`}
                    >
                      {dayNum}
                    </span>
                    <span className={`h-3 w-3 rounded-full ${status.dotClass}`} />
                    <span className="text-[11px] font-medium text-butler-muted">
                      {status.ev.scheduledCount > 0
                        ? status.ev.isFuture
                          ? `${status.ev.scheduledCount} planned`
                          : `${status.ev.percentage}%`
                        : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-4 border-t border-butler-border/70 pt-3 text-xs text-butler-muted dark:border-stone-800">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> All completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" /> Most completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Partial
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> None completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-700" /> Future / None scheduled
            </span>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-butler-border bg-white p-5 shadow-card lg:col-span-5 dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="flex items-start justify-between border-b border-butler-border pb-3 dark:border-stone-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-butler-muted">
                Selected Date
              </p>
              <h3 className="font-serif text-lg font-bold">{formatReadableDate(selectedDate)}</h3>
            </div>
            {selectedEval.scheduledCount > 0 && !selectedEval.isFuture && (
              <span className="rounded-full bg-butler-pill px-3 py-1 text-xs font-bold text-butler-espresso dark:bg-stone-800 dark:text-amber-300">
                {selectedEval.percentage}% ({selectedEval.completedCount}/{selectedEval.scheduledCount})
              </span>
            )}
          </div>

          {selectedEval.scheduledCount === 0 ? (
            <p className="py-6 text-center text-sm text-butler-muted">
              No habits scheduled for this date.
            </p>
          ) : (
            <div className="space-y-2.5">
              {selectedEval.scheduled.map((h) => {
                const done = completionSet.has(`${h.id}:${selectedDate}`);
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={selectedEval.isFuture}
                    onClick={() => toggleCompletion(h.id, selectedDate, !done)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      done
                        ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-butler-border hover:bg-butler-ivory dark:border-stone-800 dark:hover:bg-stone-900'
                    } ${selectedEval.isFuture ? 'cursor-not-allowed opacity-65' : ''}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-stone-300 dark:border-stone-600'
                        }`}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="text-base">{h.icon}</span>
                      <div>
                        <p className="text-sm font-medium">{h.name}</p>
                        <p className="text-[11px] text-butler-muted">{h.category_name}</p>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        selectedEval.isFuture
                          ? 'text-stone-400'
                          : done
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : selectedDate < todayStr
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {selectedEval.isFuture
                        ? 'Scheduled'
                        : done
                          ? 'Completed'
                          : selectedDate < todayStr
                            ? 'Missed'
                            : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="border-t border-butler-border pt-4 dark:border-stone-800">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
              Notes for {selectedDate}
            </label>
            <textarea
              rows={3}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Reflections, obstacles, or energy level for this day..."
              className="w-full rounded-xl border border-butler-border bg-butler-ivory p-3 text-sm outline-none focus:border-butler-gold dark:border-stone-700 dark:bg-stone-900"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-emerald-600">
                {noteSavedToast ? 'Daily note saved to SQLite.' : ''}
              </span>
              <button
                type="button"
                onClick={handleSaveNote}
                className="inline-flex items-center gap-1.5 rounded-xl bg-butler-gold px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-butler-goldDark"
              >
                <Save className="h-3.5 w-3.5" /> Save Note
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};