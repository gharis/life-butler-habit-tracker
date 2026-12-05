import React from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Home,
  Settings,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import type { NavTab } from '../../types/habit';
import { useAppData } from '../../hooks/useAppData';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOffline: boolean;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'habits', label: 'My Habits', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'weekly', label: 'Weekly Progress', icon: TrendingUp },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelectTab, isOffline }) => {
  const { settings, storageInfo } = useAppData();

  return (
    <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-butler-border bg-butler-cream px-4 py-6 md:flex dark:border-stone-800 dark:bg-[#181612]">
      <div>
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-butler-goldDark font-serif text-lg font-bold text-white shadow-sm">
            {settings.userName.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="font-serif text-sm font-bold tracking-wide text-butler-espresso dark:text-[#F5F1E8]">
              LIFE BUTLER
            </p>
            <p className="text-xs text-butler-muted dark:text-stone-400">
              {settings.userName} • Personal Growth
            </p>
          </div>
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-butler-pill text-butler-espresso shadow-sm dark:bg-stone-800 dark:text-[#F5F1E8]'
                    : 'text-butler-muted hover:bg-butler-pill/50 hover:text-butler-espresso dark:text-stone-400 dark:hover:bg-stone-800/50 dark:hover:text-stone-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? 'text-butler-goldDark dark:text-amber-400' : 'opacity-75'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 rounded-xl border border-butler-border/80 bg-white/60 p-3 text-xs text-butler-muted dark:border-stone-800 dark:bg-stone-900/50 dark:text-stone-400">
        {isOffline && (
          <div className="flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline Mode Active</span>
          </div>
        )}
        <p className="font-medium text-butler-espresso dark:text-stone-300">Local SQLite Engine</p>
        <p>
          Storage:{' '}
          <span className="font-mono uppercase">{storageInfo?.backend ?? 'initializing'}</span>
        </p>
      </div>
    </aside>
  );
};