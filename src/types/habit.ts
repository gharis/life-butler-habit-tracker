export type NavTab =
  | 'dashboard'
  | 'habits'
  | 'calendar'
  | 'weekly'
  | 'statistics'
  | 'settings';

export type FrequencyType = 'daily' | 'specific_weekdays' | 'days_per_week';

export interface Category {
  id: number;
  name: string;
  icon: string;
  created_at: string;
}

export interface Habit {
  id: number;
  name: string;
  description: string;
  category_id: number;
  category_name: string;
  category_icon: string;
  icon: string;
  frequency_type: FrequencyType;
  start_date: string;
  end_date: string | null;
  preferred_time: string | null;
  daily_target: number;
  is_active: boolean;
  is_archived: boolean;
  weekdays: number[];
  created_at: string;
  updated_at: string;
}

export interface HabitInput {
  name: string;
  description: string;
  category_id: number;
  icon: string;
  frequency_type: FrequencyType;
  weekdays: number[];
  start_date: string;
  end_date: string | null;
  preferred_time: string | null;
  daily_target: number;
  is_active: boolean;
}

export interface HabitCompletion {
  id: number;
  habit_id: number;
  completion_date: string;
  completed_at: string;
  notes: string;
}

export interface DailyNote {
  id: number;
  note_date: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type WeekStartDay = 'monday' | 'sunday';

export interface AppSettings {
  userName: string;
  theme: ThemeMode;
  weekStartDay: WeekStartDay;
  timezone: string;
  notificationsEnabled: boolean;
  reminderTime: string;
  notificationTitle: string;
  notificationMessage: string;
  notificationSound: boolean;
  lastNotifiedDate: string;
}

export interface StorageInfo {
  backend: 'opfs-sahpool' | 'opfs' | 'indexeddb-fallback';
  sqliteVersion: string;
}