import React, { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { AppDataProvider, useAppData } from './hooks/useAppData';
import type { NavTab } from './types/habit';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { InstallBanner } from './components/layout/InstallBanner';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { HabitsPage } from './components/habits/HabitsPage';
import { CalendarPage } from './components/calendar/CalendarPage';
import { WeeklyProgressPage } from './components/weekly/WeeklyProgressPage';
import { StatisticsPage } from './components/stats/StatisticsPage';
import { SettingsPage } from './components/settings/SettingsPage';

const AppShell: React.FC = () => {
  const { loading, error, inAppReminderBanner, dismissReminderBanner } = useAppData();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-butler-ivory dark:bg-[#12100E]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-butler-pill border-t-butler-gold" />
        <p className="mt-4 font-serif text-sm text-butler-muted">
          Initializing local SQLite database...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-card dark:border-red-900 dark:bg-[#1D1A15]">
          <h2 className="font-serif text-lg font-bold text-red-700 dark:text-red-400">
            Database Initialization Error
          </h2>
          <p className="mt-2 text-sm text-butler-muted">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-butler-ivory text-butler-espresso dark:bg-[#12100E] dark:text-[#F5F1E8]">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} isOffline={isOffline} />

      <main className="flex-1 overflow-y-auto px-4 pb-24 pt-6 sm:px-8 md:pb-10">
        <div className="mx-auto max-w-6xl">
          <InstallBanner />

          {inAppReminderBanner && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex items-start gap-2.5">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <div>
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    {inAppReminderBanner.title}
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300">
                    {inAppReminderBanner.body}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissReminderBanner}
                className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
          {activeTab === 'habits' && <HabitsPage />}
          {activeTab === 'calendar' && <CalendarPage />}
          {activeTab === 'weekly' && <WeeklyProgressPage />}
          {activeTab === 'statistics' && <StatisticsPage />}
          {activeTab === 'settings' && <SettingsPage />}
        </div>
      </main>

      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
};

export function App() {
  return (
    <AppDataProvider>
      <AppShell />
    </AppDataProvider>
  );
}

export default App;