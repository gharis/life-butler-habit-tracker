export interface Migration {
  version: number;
  name: string;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    statements: [
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        icon TEXT NOT NULL DEFAULT '✨',
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category_id INTEGER NOT NULL,
        icon TEXT NOT NULL DEFAULT '✅',
        frequency_type TEXT NOT NULL CHECK(frequency_type IN ('daily', 'specific_weekdays', 'days_per_week')),
        start_date TEXT NOT NULL,
        end_date TEXT,
        preferred_time TEXT,
        daily_target INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        is_archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
      );`,
      `CREATE TABLE IF NOT EXISTS habit_schedule (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        habit_id INTEGER NOT NULL,
        weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
        UNIQUE(habit_id, weekday),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );`,
      `CREATE TABLE IF NOT EXISTS habit_completions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        habit_id INTEGER NOT NULL,
        completion_date TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        UNIQUE(habit_id, completion_date),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );`,
      `CREATE TABLE IF NOT EXISTS daily_notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        note_date TEXT NOT NULL UNIQUE,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS app_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        setting_key TEXT NOT NULL UNIQUE,
        setting_value TEXT NOT NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_habit_completions_date ON habit_completions(completion_date);`,
      `CREATE INDEX IF NOT EXISTS idx_habit_completions_habit ON habit_completions(habit_id);`,
      `CREATE INDEX IF NOT EXISTS idx_habit_schedule_habit ON habit_schedule(habit_id);`,
      `CREATE INDEX IF NOT EXISTS idx_habits_active_archived ON habits(is_active, is_archived);`,
      `CREATE INDEX IF NOT EXISTS idx_daily_notes_date ON daily_notes(note_date);`,
    ],
  },
];

export const DEFAULT_CATEGORIES: Array<{ name: string; icon: string }> = [
  { name: 'Health & Fitness', icon: '💪' },
  { name: 'Learning & Education', icon: '📚' },
  { name: 'Career & Professional Growth', icon: '💼' },
  { name: 'Finance', icon: '💰' },
  { name: 'Mental Wellbeing', icon: '🧘' },
  { name: 'Relationships', icon: '🤝' },
  { name: 'Personal Discipline', icon: '🎯' },
];

export const DEFAULT_SETTINGS_MAP: Record<string, string> = {
  userName: 'Friend',
  theme: 'light',
  weekStartDay: 'monday',
  timezone: 'Asia/Colombo',
  notificationsEnabled: 'false',
  reminderTime: '20:30',
  notificationTitle: 'Your Daily Habit Check-in',
  notificationMessage:
    'You completed {completed} of {total} habits today. You still have {remaining} habits to complete. Take a moment to update your progress.',
  notificationSound: 'true',
  lastNotifiedDate: '',
};