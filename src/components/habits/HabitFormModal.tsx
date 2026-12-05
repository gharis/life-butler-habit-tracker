import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import type { FrequencyType, Habit, HabitInput } from '../../types/habit';
import { getTodayStr, WEEKDAY_NAMES_SHORT } from '../../utils/dateUtils';
import { CategoryModal } from './CategoryModal';

interface HabitFormModalProps {
  open: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
}

const HABIT_EMOJIS = ['✅', '🏃', '📚', '🧘', '💧', '💪', '✍️', '🎯', '🥗', '🛌', '💼', '💰'];

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  open,
  editingHabit,
  onClose,
}) => {
  const { categories, settings, createHabit, updateHabit } = useAppData();
  const todayStr = getTodayStr(settings.timezone);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const [icon, setIcon] = useState('✅');
  const [frequencyType, setFrequencyType] = useState<FrequencyType>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [dailyTarget, setDailyTarget] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description);
      setCategoryId(editingHabit.category_id);
      setIcon(editingHabit.icon);
      setFrequencyType(editingHabit.frequency_type);
      setWeekdays(editingHabit.weekdays.length > 0 ? editingHabit.weekdays : [1, 2, 3, 4, 5]);
      setStartDate(editingHabit.start_date);
      setEndDate(editingHabit.end_date ?? '');
      setPreferredTime(editingHabit.preferred_time ?? '');
      setDailyTarget(editingHabit.daily_target || 1);
      setIsActive(editingHabit.is_active);
    } else {
      setName('');
      setDescription('');
      setCategoryId(categories[0]?.id ?? 1);
      setIcon('✅');
      setFrequencyType('daily');
      setWeekdays([1, 2, 3, 4, 5]);
      setStartDate(todayStr);
      setEndDate('');
      setPreferredTime('');
      setDailyTarget(1);
      setIsActive(true);
    }
  }, [open, editingHabit, categories, todayStr]);

  if (!open) return null;

  const toggleWeekday = (wd: number) => {
    setWeekdays((prev) =>
      prev.includes(wd) ? prev.filter((d) => d !== wd) : [...prev, wd].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter a habit name.');
      return;
    }
    if (frequencyType === 'specific_weekdays' && weekdays.length === 0) {
      setError('Select at least one weekday.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    const payload: HabitInput = {
      name,
      description,
      category_id: categoryId,
      icon,
      frequency_type: frequencyType,
      weekdays: frequencyType === 'daily' ? [] : weekdays,
      start_date: startDate,
      end_date: endDate || null,
      preferred_time: preferredTime || null,
      daily_target:
        frequencyType === 'days_per_week'
          ? Math.max(1, Math.min(7, dailyTarget))
          : Math.max(1, dailyTarget),
      is_active: isActive,
    };

    setSaving(true);
    try {
      if (editingHabit) {
        await updateHabit(editingHabit.id, payload);
      } else {
        await createHabit(payload);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save habit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-butler-border bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-[#1D1A15]">
          <div className="flex items-center justify-between border-b border-butler-border pb-4 dark:border-stone-800">
            <h2 className="font-serif text-xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
              {editingHabit ? 'Edit Habit' : 'Create New Habit'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                  Habit Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Morning Workout"
                  className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2.5 text-sm outline-none focus:border-butler-gold dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                  Icon
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {HABIT_EMOJIS.slice(0, 6).map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setIcon(em)}
                      className={`h-9 w-9 rounded-lg border text-base ${
                        icon === em
                          ? 'border-butler-gold bg-butler-pill dark:bg-amber-950/50'
                          : 'border-butler-border dark:border-stone-700'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {HABIT_EMOJIS.slice(6).map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setIcon(em)}
                      className={`h-9 w-9 rounded-lg border text-base ${
                        icon === em
                          ? 'border-butler-gold bg-butler-pill dark:bg-amber-950/50'
                          : 'border-butler-border dark:border-stone-700'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                Description (optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why this habit matters or minimum standard..."
                className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2 text-sm outline-none focus:border-butler-gold dark:border-stone-700 dark:bg-stone-900"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-butler-muted">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setCatModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-butler-goldDark hover:underline dark:text-amber-400"
                >
                  <Plus className="h-3.5 w-3.5" /> New Category
                </button>
              </div>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2.5 text-sm outline-none focus:border-butler-gold dark:border-stone-700 dark:bg-stone-900"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                Frequency
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['daily', 'Every day'],
                    ['specific_weekdays', 'Specific weekdays'],
                    ['days_per_week', 'Days per week'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setFrequencyType(val);
                      if (val === 'days_per_week' && dailyTarget > 7) setDailyTarget(3);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      frequencyType === val
                        ? 'border-butler-gold bg-butler-pill text-butler-espresso dark:bg-amber-950/50 dark:text-amber-200'
                        : 'border-butler-border text-butler-muted dark:border-stone-700'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {(frequencyType === 'specific_weekdays' || frequencyType === 'days_per_week') && (
              <div className="space-y-3 rounded-xl border border-butler-border bg-butler-ivory/60 p-3.5 dark:border-stone-800 dark:bg-stone-900/40">
                {frequencyType === 'days_per_week' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-butler-muted">
                      Target Days per Week (1–7)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={7}
                      value={dailyTarget}
                      onChange={(e) => setDailyTarget(Number(e.target.value))}
                      className="w-28 rounded-lg border border-butler-border bg-white px-3 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-900"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-butler-muted">
                    {frequencyType === 'specific_weekdays'
                      ? 'Scheduled Weekdays *'
                      : 'Preferred Weekdays (optional — leave empty for flexible days)'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAY_NAMES_SHORT.map((lbl, idx) => {
                      const selected = weekdays.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => toggleWeekday(idx)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? 'bg-emerald-600 text-white'
                              : 'border border-butler-border bg-white text-butler-muted dark:border-stone-700 dark:bg-stone-900'
                          }`}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                  Start Date *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                  End Date (optional)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                  Preferred Time
                </label>
                <input
                  type="time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
            </div>

            {frequencyType !== 'days_per_week' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
                    Daily Target (optional units)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={dailyTarget}
                    onChange={(e) => setDailyTarget(Number(e.target.value))}
                    className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    Habit is currently active
                  </label>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2.5 border-t border-butler-border pt-4 dark:border-stone-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-butler-border px-4 py-2 text-sm font-medium dark:border-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-butler-gold px-5 py-2 text-sm font-semibold text-white hover:bg-butler-goldDark disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingHabit ? 'Save Changes' : 'Create Habit'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <CategoryModal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        onCreated={(id) => setCategoryId(id)}
      />
    </>
  );
};