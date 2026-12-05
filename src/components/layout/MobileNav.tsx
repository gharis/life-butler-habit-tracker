import React from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Home,
  Settings,
  TrendingUp,
} from 'lucide-react';
import type { NavTab } from '../../types/habit';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const MOBILE_ITEMS: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'habits', label: 'Habits', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'weekly', label: 'Weekly', icon: TrendingUp },
  { id: 'statistics', label: 'Stats', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, onSelectTab }) => (
  <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-butler-border bg-butler-cream/95 px-1 py-1.5 backdrop-blur-md md:hidden dark:border-stone-800 dark:bg-[#181612]/95">
    {MOBILE_ITEMS.map(({ id, label, icon: Icon }) => {
      const active = activeTab === id;
      return (
        <button
          key={id}
          type="button"
          onClick={() => onSelectTab(id)}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-medium ${
            active
              ? 'text-butler-goldDark dark:text-amber-400'
              : 'text-butler-muted dark:text-stone-400'
          }`}
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
        </button>
      );
    })}
  </nav>
);