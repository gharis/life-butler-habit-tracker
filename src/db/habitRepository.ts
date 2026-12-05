import { dbClient } from './dbClient';
import { DEFAULT_SETTINGS_MAP } from './migrations';
import type {
  AppSettings,
  Category,
  DailyNote,
  Habit,
  HabitCompletion,
  HabitInput,
  ThemeMode,
  WeekStartDay,
} from '../types/habit';

export const habitRepository = {
  async getCategories(): Promise<Category[]> {
    return dbClient.exec<Category>('SELECT * FROM categories ORDER BY id ASC;');
  },

  async createCategory(name: string, icon: string): Promise<Category> {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Category name is required.');
    const now = new Date().toISOString();
    const rows = await dbClient.exec<Category>(
      'INSERT INTO categories (name, icon, created_at) VALUES (?, ?, ?) RETURNING *;',
      [trimmed, icon || '✨', now]
    );
    return rows[0];
  },

  async getHabits(): Promise<Habit[]> {
    const rows = await dbClient.exec<any>(`
      SELECT
        h.*,
        c.name AS category_name,
        c.icon AS category_icon
      FROM habits h
      JOIN categories c ON c.id = h.category_id
      ORDER BY h.is_archived ASC, h.is_active DESC, COALESCE(h.preferred_time, '23:59') ASC, h.id ASC;
    `);

    const scheduleRows = await dbClient.exec<{ habit_id: number; weekday: number }>(
      'SELECT habit_id, weekday FROM habit_schedule ORDER BY weekday ASC;'
    );
    const scheduleMap = new Map<number, number[]>();
    for (const s of scheduleRows) {
      const list = scheduleMap.get(s.habit_id) ?? [];
      list.push(s.weekday);
      scheduleMap.set(s.habit_id, list);
    }

    return rows.map((r) => ({
      ...r,
      is_active: Boolean(r.is_active),
      is_archived: Boolean(r.is_archived),
      weekdays: scheduleMap.get(r.id) ?? [],
    }));
  },

  async createHabit(input: HabitInput): Promise<number> {
    const now = new Date().toISOString();
    const inserted = await dbClient.exec<{ id: number }>(
      `INSERT INTO habits (
        name, description, category_id, icon, frequency_type,
        start_date, end_date, preferred_time, daily_target,
        is_active, is_archived, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
      RETURNING id;`,
      [
        input.name.trim(),
        input.description.trim(),
        input.category_id,
        input.icon || '✅',
        input.frequency_type,
        input.start_date,
        input.end_date || null,
        input.preferred_time || null,
        Math.max(1, input.daily_target || 1),
        input.is_active ? 1 : 0,
        now,
        now,
      ]
    );

    const habitId = inserted[0].id;
    if (input.weekdays.length > 0) {
      await dbClient.transaction(
        input.weekdays.map((wd) => ({
          sql: 'INSERT OR IGNORE INTO habit_schedule (habit_id, weekday) VALUES (?, ?);',
          bind: [habitId, wd],
        }))
      );
    }
    return habitId;
  },

  async updateHabit(habitId: number, input: HabitInput): Promise<void> {
    const now = new Date().toISOString();
    const statements: Array<{ sql: string; bind?: unknown[] }> = [
      {
        sql: `UPDATE habits SET
          name = ?, description = ?, category_id = ?, icon = ?,
          frequency_type = ?, start_date = ?, end_date = ?,
          preferred_time = ?, daily_target = ?, is_active = ?, updated_at = ?
          WHERE id = ?;`,
        bind: [
          input.name.trim(),
          input.description.trim(),
          input.category_id,
          input.icon || '✅',
          input.frequency_type,
          input.start_date,
          input.end_date || null,
          input.preferred_time || null,
          Math.max(1, input.daily_target || 1),
          input.is_active ? 1 : 0,
          now,
          habitId,
        ],
      },
      {
        sql: 'DELETE FROM habit_schedule WHERE habit_id = ?;',
        bind: [habitId],
      },
      ...input.weekdays.map((wd) => ({
        sql: 'INSERT OR IGNORE INTO habit_schedule (habit_id, weekday) VALUES (?, ?);',
        bind: [habitId, wd],
      })),
    ];
    await dbClient.transaction(statements);
  },

  async setHabitArchived(habitId: number, archived: boolean): Promise<void> {
    await dbClient.exec('UPDATE habits SET is_archived = ?, updated_at = ? WHERE id = ?;', [
      archived ? 1 : 0,
      new Date().toISOString(),
      habitId,
    ]);
  },

  async setHabitActive(habitId: number, active: boolean): Promise<void> {
    await dbClient.exec('UPDATE habits SET is_active = ?, updated_at = ? WHERE id = ?;', [
      active ? 1 : 0,
      new Date().toISOString(),
      habitId,
    ]);
  },

  async deleteHabit(habitId: number): Promise<void> {
    await dbClient.exec('DELETE FROM habits WHERE id = ?;', [habitId]);
  },

  async getAllCompletions(): Promise<HabitCompletion[]> {
    return dbClient.exec<HabitCompletion>(
      'SELECT * FROM habit_completions ORDER BY completion_date DESC, id DESC;'
    );
  },

  async markCompleted(habitId: number, dateStr: string, notes = ''): Promise<void> {
    const now = new Date().toISOString();
    await dbClient.exec(
      `INSERT INTO habit_completions (habit_id, completion_date, completed_at, notes)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(habit_id, completion_date)
       DO UPDATE SET completed_at = excluded.completed_at, notes = CASE WHEN excluded.notes <> '' THEN excluded.notes ELSE habit_completions.notes END;`,
      [habitId, dateStr, now, notes]
    );
  },

  async undoCompletion(habitId: number, dateStr: string): Promise<void> {
    await dbClient.exec(
      'DELETE FROM habit_completions WHERE habit_id = ? AND completion_date = ?;',
      [habitId, dateStr]
    );
  },

  async updateCompletionNote(habitId: number, dateStr: string, notes: string): Promise<void> {
    await dbClient.exec(
      'UPDATE habit_completions SET notes = ? WHERE habit_id = ? AND completion_date = ?;',
      [notes, habitId, dateStr]
    );
  },

  async getDailyNotes(): Promise<DailyNote[]> {
    return dbClient.exec<DailyNote>('SELECT * FROM daily_notes ORDER BY note_date DESC;');
  },

  async saveDailyNote(dateStr: string, notes: string): Promise<void> {
    const now = new Date().toISOString();
    await dbClient.exec(
      `INSERT INTO daily_notes (note_date, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(note_date)
       DO UPDATE SET notes = excluded.notes, updated_at = excluded.updated_at;`,
      [dateStr, notes, now, now]
    );
  },

  async getSettings(): Promise<AppSettings> {
    const rows = await dbClient.exec<{ setting_key: string; setting_value: string }>(
      'SELECT setting_key, setting_value FROM app_settings;'
    );
    const map: Record<string, string> = { ...DEFAULT_SETTINGS_MAP };
    for (const row of rows) {
      map[row.setting_key] = row.setting_value;
    }

    return {
      userName: map.userName || 'Friend',
      theme: (map.theme as ThemeMode) || 'light',
      weekStartDay: (map.weekStartDay as WeekStartDay) || 'monday',
      timezone: map.timezone || 'Asia/Colombo',
      notificationsEnabled: map.notificationsEnabled === 'true',
      reminderTime: map.reminderTime || '20:30',
      notificationTitle: map.notificationTitle || DEFAULT_SETTINGS_MAP.notificationTitle,
      notificationMessage: map.notificationMessage || DEFAULT_SETTINGS_MAP.notificationMessage,
      notificationSound: map.notificationSound !== 'false',
      lastNotifiedDate: map.lastNotifiedDate || '',
    };
  },

  async updateSettings(partial: Partial<AppSettings>): Promise<void> {
    const statements: Array<{ sql: string; bind: unknown[] }> = [];
    for (const [k, v] of Object.entries(partial)) {
      if (v === undefined) continue;
      statements.push({
        sql: `INSERT INTO app_settings (setting_key, setting_value)
              VALUES (?, ?)
              ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value;`,
        bind: [k, String(v)],
      });
    }
    if (statements.length > 0) {
      await dbClient.transaction(statements);
    }
  },

  async exportJsonBackup(): Promise<string> {
    const [categories, habits, schedule, completions, dailyNotes, settings] = await Promise.all([
      dbClient.exec('SELECT * FROM categories ORDER BY id ASC;'),
      dbClient.exec('SELECT * FROM habits ORDER BY id ASC;'),
      dbClient.exec('SELECT * FROM habit_schedule ORDER BY id ASC;'),
      dbClient.exec('SELECT * FROM habit_completions ORDER BY id ASC;'),
      dbClient.exec('SELECT * FROM daily_notes ORDER BY id ASC;'),
      dbClient.exec('SELECT * FROM app_settings ORDER BY id ASC;'),
    ]);

    return JSON.stringify(
      {
        app: 'Life Butler Habit Tracker',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        data: { categories, habits, habit_schedule: schedule, habit_completions: completions, daily_notes: dailyNotes, app_settings: settings },
      },
      null,
      2
    );
  },

  async importJsonBackup(jsonText: string): Promise<void> {
    const parsed = JSON.parse(jsonText);
    const data = parsed?.data;
    if (!data || !Array.isArray(data.categories) || !Array.isArray(data.habits)) {
      throw new Error('Invalid JSON backup structure.');
    }

    const statements: Array<{ sql: string; bind?: unknown[] }> = [
      { sql: 'PRAGMA foreign_keys = OFF;' },
      { sql: 'DELETE FROM habit_completions;' },
      { sql: 'DELETE FROM habit_schedule;' },
      { sql: 'DELETE FROM habits;' },
      { sql: 'DELETE FROM categories;' },
      { sql: 'DELETE FROM daily_notes;' },
      { sql: 'DELETE FROM app_settings;' },
    ];

    for (const c of data.categories) {
      statements.push({
        sql: 'INSERT INTO categories (id, name, icon, created_at) VALUES (?, ?, ?, ?);',
        bind: [c.id, c.name, c.icon ?? '✨', c.created_at ?? new Date().toISOString()],
      });
    }

    for (const h of data.habits) {
      statements.push({
        sql: `INSERT INTO habits (
          id, name, description, category_id, icon, frequency_type,
          start_date, end_date, preferred_time, daily_target,
          is_active, is_archived, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        bind: [
          h.id,
          h.name,
          h.description ?? '',
          h.category_id,
          h.icon ?? '✅',
          h.frequency_type,
          h.start_date,
          h.end_date ?? null,
          h.preferred_time ?? null,
          h.daily_target ?? 1,
          h.is_active ? 1 : 0,
          h.is_archived ? 1 : 0,
          h.created_at ?? new Date().toISOString(),
          h.updated_at ?? new Date().toISOString(),
        ],
      });
    }

    for (const s of data.habit_schedule ?? []) {
      statements.push({
        sql: 'INSERT OR IGNORE INTO habit_schedule (id, habit_id, weekday) VALUES (?, ?, ?);',
        bind: [s.id, s.habit_id, s.weekday],
      });
    }

    for (const comp of data.habit_completions ?? []) {
      statements.push({
        sql: 'INSERT OR IGNORE INTO habit_completions (id, habit_id, completion_date, completed_at, notes) VALUES (?, ?, ?, ?, ?);',
        bind: [comp.id, comp.habit_id, comp.completion_date, comp.completed_at, comp.notes ?? ''],
      });
    }

    for (const dn of data.daily_notes ?? []) {
      statements.push({
        sql: 'INSERT OR IGNORE INTO daily_notes (id, note_date, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?);',
        bind: [dn.id, dn.note_date, dn.notes ?? '', dn.created_at, dn.updated_at],
      });
    }

    for (const st of data.app_settings ?? []) {
      statements.push({
        sql: 'INSERT OR IGNORE INTO app_settings (setting_key, setting_value) VALUES (?, ?);',
        bind: [st.setting_key, st.setting_value],
      });
    }

    statements.push({ sql: 'PRAGMA foreign_keys = ON;' });
    await dbClient.transaction(statements);
  },
};