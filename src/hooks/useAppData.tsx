import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dbClient } from '../db/dbClient';
import { habitRepository } from '../db/habitRepository';
import {
  buildNotificationContent,
  dispatchPersistentNotification,
  registerPeriodicSyncIfSupported,
} from '../services/notificationService';
import type {
  AppSettings,
  Category,
  DailyNote,
  Habit,
  HabitCompletion,
  HabitInput,
  StorageInfo,
} from '../types/habit';
import { getNowTimeParts } from '../utils/dateUtils';

interface AppDataContextValue {
  loading: boolean;
  error: string | null;
  storageInfo: StorageInfo | null;
  categories: Category[];
  habits: Habit[];
  completions: HabitCompletion[];
  dailyNotes: DailyNote[];
  settings: AppSettings;
  inAppReminderBanner: { title: string; body: string } | null;
  dismissReminderBanner: () => void;
  refreshAll: () => Promise<void>;
  createCategory: (name: string, icon: string) => Promise<Category>;
  createHabit: (input: HabitInput) => Promise<void>;
  updateHabit: (habitId: number, input: HabitInput) => Promise<void>;
  toggleArchiveHabit: (habitId: number, archived: boolean) => Promise<void>;
  toggleActiveHabit: (habitId: number, active: boolean) => Promise<void>;
  deleteHabit: (habitId: number) => Promise<void>;
  toggleCompletion: (habitId: number, dateStr: string, completed: boolean) => Promise<void>;
  updateCompletionNote: (habitId: number, dateStr: string, notes: string) => Promise<void>;
  saveDailyNote: (dateStr: string, notes: string) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  exportSqliteDb: () => Promise<Uint8Array>;
  importSqliteDb: (bytes: Uint8Array) => Promise<void>;
  exportJson: () => Promise<string>;
  importJson: (jsonText: string) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

const FALLBACK_SETTINGS: AppSettings = {
  userName: 'Friend',
  theme: 'light',
  weekStartDay: 'monday',
  timezone: 'Asia/Colombo',
  notificationsEnabled: false,
  reminderTime: '20:30',
  notificationTitle: 'Your Daily Habit Check-in',
  notificationMessage:
    'You completed {completed} of {total} habits today. You still have {remaining} habits to complete. Take a moment to update your progress.',
  notificationSound: true,
  lastNotifiedDate: '',
};

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [dailyNotes, setDailyNotes] = useState<DailyNote[]>([]);
  const [settings, setSettings] = useState<AppSettings>(FALLBACK_SETTINGS);
  const [inAppReminderBanner, setInAppReminderBanner] = useState<{
    title: string;
    body: string;
  } | null>(null);

  const refreshAll = useCallback(async () => {
    const [cats, habs, comps, notes, sett] = await Promise.all([
      habitRepository.getCategories(),
      habitRepository.getHabits(),
      habitRepository.getAllCompletions(),
      habitRepository.getDailyNotes(),
      habitRepository.getSettings(),
    ]);
    setCategories(cats);
    setHabits(habs);
    setCompletions(comps);
    setDailyNotes(notes);
    setSettings(sett);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const info = await dbClient.init();
        if (!active) return;
        setStorageInfo(info);
        await refreshAll();
      } catch (err: any) {
        if (!active) return;
        setError(err?.message || 'Failed to initialize local SQLite database.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAll]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    if (settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    return undefined;
  }, [settings.theme]);

  useEffect(() => {
    if (loading || !settings.notificationsEnabled) return;

    const checkReminder = async () => {
      const { dateStr, hhmm } = getNowTimeParts(settings.timezone);
      if (settings.lastNotifiedDate === dateStr) return;
      if (hhmm < settings.reminderTime) return;

      const { title, body, shouldSend } = buildNotificationContent(settings, habits, completions);
      if (!shouldSend) return;

      await habitRepository.updateSettings({ lastNotifiedDate: dateStr });
      setSettings((prev) => ({ ...prev, lastNotifiedDate: dateStr }));
      setInAppReminderBanner({ title, body });
      await dispatchPersistentNotification(title, body, settings.notificationSound);
      await registerPeriodicSyncIfSupported();
    };

    checkReminder();
    const timer = window.setInterval(checkReminder, 30_000);
    return () => window.clearInterval(timer);
  }, [loading, settings, habits, completions]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      loading,
      error,
      storageInfo,
      categories,
      habits,
      completions,
      dailyNotes,
      settings,
      inAppReminderBanner,
      dismissReminderBanner: () => setInAppReminderBanner(null),
      refreshAll,
      createCategory: async (name, icon) => {
        const created = await habitRepository.createCategory(name, icon);
        await refreshAll();
        return created;
      },
      createHabit: async (input) => {
        await habitRepository.createHabit(input);
        await refreshAll();
      },
      updateHabit: async (habitId, input) => {
        await habitRepository.updateHabit(habitId, input);
        await refreshAll();
      },
      toggleArchiveHabit: async (habitId, archived) => {
        await habitRepository.setHabitArchived(habitId, archived);
        await refreshAll();
      },
      toggleActiveHabit: async (habitId, active) => {
        await habitRepository.setHabitActive(habitId, active);
        await refreshAll();
      },
      deleteHabit: async (habitId) => {
        await habitRepository.deleteHabit(habitId);
        await refreshAll();
      },
      toggleCompletion: async (habitId, dateStr, completed) => {
        if (completed) {
          await habitRepository.markCompleted(habitId, dateStr);
        } else {
          await habitRepository.undoCompletion(habitId, dateStr);
        }
        await refreshAll();
      },
      updateCompletionNote: async (habitId, dateStr, notes) => {
        await habitRepository.updateCompletionNote(habitId, dateStr, notes);
        await refreshAll();
      },
      saveDailyNote: async (dateStr, notes) => {
        await habitRepository.saveDailyNote(dateStr, notes);
        await refreshAll();
      },
      updateSettings: async (partial) => {
        await habitRepository.updateSettings(partial);
        setSettings((prev) => ({ ...prev, ...partial }));
      },
      exportSqliteDb: () => dbClient.exportDb(),
      importSqliteDb: async (bytes) => {
        await dbClient.importDb(bytes);
        await refreshAll();
      },
      exportJson: () => habitRepository.exportJsonBackup(),
      importJson: async (jsonText) => {
        await habitRepository.importJsonBackup(jsonText);
        await refreshAll();
      },
    }),
    [
      loading,
      error,
      storageInfo,
      categories,
      habits,
      completions,
      dailyNotes,
      settings,
      inAppReminderBanner,
      refreshAll,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}