import React, { useMemo, useState } from 'react';
import { Archive, ArchiveRestore, Edit3, PauseCircle, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import type { Habit } from '../../types/habit';
import { WEEKDAY_NAMES_SHORT } from '../../utils/dateUtils';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { EmptyState } from '../common/EmptyState';
import { HabitFormModal } from './HabitFormModal';

export const HabitsPage: React.FC = () => {
  const { habits, categories, toggleArchiveHabit, toggleActiveHabit, deleteHabit } = useAppData();

  const [viewMode, setViewMode] = useState<'active' | 'archived'>('active');
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);

  const filtered = useMemo(() => {
    return habits.filter((h) => {
      if (viewMode === 'active' && h.is_archived) return false;
      if (viewMode === 'archived' && !h.is_archived) return false;
      if (categoryFilter !== 'all' && h.category_id !== categoryFilter) return false;
      return true;
    });
  }, [habits, viewMode, categoryFilter]);

  const formatSchedule = (h: Habit) => {
    if (h.frequency_type === 'daily') return 'Every day';
    if (h.frequency_type === 'specific_weekdays') {
      return h.weekdays.map((d) => WEEKDAY_NAMES_SHORT[d]).join(', ');
    }
    const pref = h.weekdays.length
      ? ` (${h.weekdays.map((d) => WEEKDAY_NAMES_SHORT[d]).join(', ')})`
      : '';
    return `${h.daily_target} days / week${pref}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
            My Habits
          </h1>
          <p className="text-sm text-butler-muted dark:text-stone-400">
            Create, edit, pause, archive, or remove habits without losing historical records when archived.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-butler-gold px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-butler-goldDark"
        >
          <Plus className="h-4 w-4" /> New Habit
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-butler-border bg-white p-1 dark:border-stone-800 dark:bg-[#1D1A15]">
          <button
            type="button"
            onClick={() => setViewMode('active')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              viewMode === 'active'
                ? 'bg-butler-pill text-butler-espresso dark:bg-stone-800 dark:text-white'
                : 'text-butler-muted'
            }`}
          >
            Active &amp; Paused ({habits.filter((h) => !h.is_archived).length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('archived')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              viewMode === 'archived'
                ? 'bg-butler-pill text-butler-espresso dark:bg-stone-800 dark:text-white'
                : 'text-butler-muted'
            }`}
          >
            Archived ({habits.filter((h) => h.is_archived).length})
          </button>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="rounded-xl border border-butler-border bg-white px-3.5 py-2 text-xs font-medium dark:border-stone-800 dark:bg-[#1D1A15]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={viewMode === 'archived' ? 'No Archived Habits' : 'No Habits Found'}
          description={
            viewMode === 'archived'
              ? 'Archived habits retain all historical completions while leaving your active dashboard clean.'
              : 'Create a habit in just a few seconds to begin tracking daily consistency.'
          }
          actionLabel={viewMode === 'active' ? 'Create Habit' : undefined}
          onAction={
            viewMode === 'active'
              ? () => {
                  setEditingHabit(null);
                  setModalOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((h) => (
            <div
              key={h.id}
              className="flex flex-col justify-between rounded-2xl border border-butler-border bg-white p-5 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-butler-cream text-2xl dark:bg-stone-800">
                      {h.icon}
                    </span>
                    <div>
                      <h3 className="font-semibold text-butler-espresso dark:text-[#F5F1E8]">
                        {h.name}
                      </h3>
                      <p className="text-xs text-butler-muted dark:text-stone-400">
                        {h.category_icon} {h.category_name}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      h.is_archived
                        ? 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                        : h.is_active
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {h.is_archived ? 'Archived' : h.is_active ? 'Active' : 'Paused'}
                  </span>
                </div>

                {h.description && (
                  <p className="mt-3 text-xs leading-relaxed text-butler-muted dark:text-stone-400">
                    {h.description}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-butler-muted dark:text-stone-400">
                  <span className="rounded-lg bg-butler-ivory px-2.5 py-1 dark:bg-stone-900">
                    📅 {formatSchedule(h)}
                  </span>
                  {h.preferred_time && (
                    <span className="rounded-lg bg-butler-ivory px-2.5 py-1 dark:bg-stone-900">
                      ⏰ {h.preferred_time}
                    </span>
                  )}
                  <span className="rounded-lg bg-butler-ivory px-2.5 py-1 dark:bg-stone-900">
                    Start: {h.start_date}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-butler-border/70 pt-3 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingHabit(h);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-butler-espresso hover:bg-butler-cream dark:text-stone-200 dark:hover:bg-stone-800"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>

                {!h.is_archived && (
                  <button
                    type="button"
                    onClick={() => toggleActiveHabit(h.id, !h.is_active)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-stone-800"
                  >
                    {h.is_active ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" /> Resume
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleArchiveHabit(h.id, !h.is_archived)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  {h.is_archived ? (
                    <>
                      <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5" /> Archive
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(h)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <HabitFormModal
        open={modalOpen}
        editingHabit={editingHabit}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently Delete Habit?"
        message={`Deleting "${deleteTarget?.name}" removes the habit and all its historical completion logs permanently. Consider Archiving instead to preserve history.`}
        confirmLabel="Delete Permanently"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteHabit(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};