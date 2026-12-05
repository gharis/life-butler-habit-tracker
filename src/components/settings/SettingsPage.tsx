import React, { useRef, useState } from 'react';
import {
  Bell,
  Database,
  Download,
  Info,
  Moon,
  Send,
  Sun,
  Upload,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';
import {
  buildNotificationContent,
  dispatchPersistentNotification,
  registerPeriodicSyncIfSupported,
} from '../../services/notificationService';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { ThemeMode, WeekStartDay } from '../../types/habit';

const COMMON_TIMEZONES = [
  'Asia/Colombo',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
  'UTC',
];

export const SettingsPage: React.FC = () => {
  const {
    settings,
    habits,
    completions,
    storageInfo,
    updateSettings,
    exportSqliteDb,
    importSqliteDb,
    exportJson,
    importJson,
  } = useAppData();

  const [permState, setPermState] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied'
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pendingRestore, setPendingRestore] = useState<
    { type: 'db'; bytes: Uint8Array; name: string } | { type: 'json'; text: string; name: string } | null
  >(null);

  const dbFileRef = useRef<HTMLInputElement>(null);
  const jsonFileRef = useRef<HTMLInputElement>(null);

  const handleEnableNotifications = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!('Notification' in window)) {
      setErrorMsg('Browser Notifications API is not supported in this browser.');
      return;
    }
    const result = await Notification.requestPermission();
    setPermState(result);
    if (result === 'granted') {
      await updateSettings({ notificationsEnabled: true });
      await registerPeriodicSyncIfSupported();
      setStatusMsg('Notifications enabled! In-app and Service Worker alerts are ready.');
    } else {
      setErrorMsg('Notification permission was denied. Enable it in your browser site settings.');
    }
  };

  const handleTestNotification = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      setErrorMsg('Click "Enable Browser Notifications" first before testing.');
      return;
    }

    const preview = buildNotificationContent(settings, habits, completions);
    const title = preview.shouldSend ? preview.title : settings.notificationTitle;
    const body = preview.shouldSend
      ? preview.body
      : 'Test reminder: You have no habits scheduled today, or add a habit to see live counts.';

    const ok = await dispatchPersistentNotification(title, body, settings.notificationSound);
    if (ok) setStatusMsg('Test notification dispatched via Service Worker.');
    else setErrorMsg('Could not dispatch notification.');
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDb = async () => {
    const bytes = await exportSqliteDb();
    downloadBlob(
      new Blob([bytes.slice().buffer], { type: 'application/x-sqlite3' }),
      `life-butler-${Date.now()}.db`
    );
    setStatusMsg('SQLite .db backup downloaded.');
  };

  const handleExportJson = async () => {
    const json = await exportJson();
    downloadBlob(new Blob([json], { type: 'application/json' }), `life-butler-${Date.now()}.json`);
    setStatusMsg('JSON backup downloaded.');
  };

  const onSelectDbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const buf = await file.arrayBuffer();
    setPendingRestore({ type: 'db', bytes: new Uint8Array(buf), name: file.name });
  };

  const onSelectJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setPendingRestore({ type: 'json', text, name: file.name });
  };

  const executeRestore = async () => {
    if (!pendingRestore) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (pendingRestore.type === 'db') {
        await importSqliteDb(pendingRestore.bytes);
      } else {
        await importJson(pendingRestore.text);
      }
      setStatusMsg(`Successfully restored data from ${pendingRestore.name}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Restore failed.');
    } finally {
      setPendingRestore(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-butler-espresso dark:text-[#F5F1E8]">
          Settings &amp; Data
        </h1>
        <p className="text-sm text-butler-muted dark:text-stone-400">
          Customize your evening reminder, appearance, timezone, and local SQLite backups.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <div className="rounded-2xl border border-butler-border bg-white p-6 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <h2 className="font-serif text-lg font-bold">General Preferences</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
              Display Name
            </label>
            <input
              type="text"
              value={settings.userName}
              onChange={(e) => updateSettings({ userName: e.target.value })}
              className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
              Time Zone
            </label>
            <select
              value={settings.timezone}
              onChange={(e) => updateSettings({ timezone: e.target.value })}
              className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
              Theme
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateSettings({ theme: mode })}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold capitalize ${
                    settings.theme === mode
                      ? 'border-butler-gold bg-butler-pill dark:bg-amber-950/50'
                      : 'border-butler-border dark:border-stone-700'
                  }`}
                >
                  {mode === 'light' && <Sun className="h-3.5 w-3.5" />}
                  {mode === 'dark' && <Moon className="h-3.5 w-3.5" />}
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
              Week Starts On
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['monday', 'sunday'] as WeekStartDay[]).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => updateSettings({ weekStartDay: day })}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize ${
                    settings.weekStartDay === day
                      ? 'border-butler-gold bg-butler-pill dark:bg-amber-950/50'
                      : 'border-butler-border dark:border-stone-700'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-butler-border bg-white p-6 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-butler-gold" />
            <h2 className="font-serif text-lg font-bold">Evening Reminder Notifications</h2>
          </div>
          <span className="rounded-full bg-butler-cream px-3 py-1 text-xs font-semibold dark:bg-stone-800">
            Permission: {permState}
          </span>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="rounded-xl bg-butler-gold px-4 py-2 text-xs font-semibold text-white hover:bg-butler-goldDark"
            >
              Enable Browser Notifications
            </button>
            <button
              type="button"
              onClick={handleTestNotification}
              className="inline-flex items-center gap-1.5 rounded-xl border border-butler-border px-4 py-2 text-xs font-semibold hover:bg-butler-cream dark:border-stone-700"
            >
              <Send className="h-3.5 w-3.5" /> Test Notification
            </button>
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
                className="h-4 w-4 accent-emerald-600"
              />
              Daily reminder active
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
                Reminder Time (24h)
              </label>
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => updateSettings({ reminderTime: e.target.value })}
                className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
                Notification Title
              </label>
              <input
                type="text"
                value={settings.notificationTitle}
                onChange={(e) => updateSettings({ notificationTitle: e.target.value })}
                className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-butler-muted">
              Message Template (supports {'{completed}'}, {'{total}'}, {'{remaining}'})
            </label>
            <textarea
              rows={2}
              value={settings.notificationMessage}
              onChange={(e) => updateSettings({ notificationMessage: e.target.value })}
              className="w-full rounded-xl border border-butler-border bg-butler-ivory p-3 text-sm dark:border-stone-700 dark:bg-stone-900"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.notificationSound}
              onChange={(e) => updateSettings({ notificationSound: e.target.checked })}
              className="h-4 w-4 accent-emerald-600"
            />
            Play subtle chime sound when in-app reminder fires
          </label>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
            <p className="flex items-center gap-1.5 font-bold">
              <Info className="h-4 w-4" /> Notification Limitations &amp; Troubleshooting
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>
                Because this app runs 100% locally with no cloud push server, exact-minute delivery
                is guaranteed when the app is open or running in a browser tab.
              </li>
              <li>
                Browsers do not guarantee exact-time local alarms when the browser or device is
                completely closed; Periodic Background Sync is registered opportunistically where
                supported (Chrome/Edge Android &amp; Desktop) but runs on browser-chosen intervals.
              </li>
              <li>
                If test notifications fail: ensure site notifications are set to <strong>Allow</strong>,
                disable Windows Focus Assist / Android Do Not Disturb, and reload once to activate the
                Service Worker.
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-butler-border bg-white p-6 shadow-card dark:border-stone-800 dark:bg-[#1D1A15]">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-butler-gold" />
          <h2 className="font-serif text-lg font-bold">SQLite Database &amp; Backups</h2>
        </div>
        <p className="mt-1 text-xs text-butler-muted">
          Engine: SQLite {storageInfo?.sqliteVersion} • Persistence:{' '}
          <span className="font-mono uppercase">{storageInfo?.backend}</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportDb}
            className="inline-flex items-center gap-1.5 rounded-xl bg-butler-gold px-4 py-2 text-xs font-semibold text-white hover:bg-butler-goldDark"
          >
            <Download className="h-4 w-4" /> Export SQLite (.db)
          </button>

          <button
            type="button"
            onClick={() => dbFileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-butler-border px-4 py-2 text-xs font-semibold hover:bg-butler-cream dark:border-stone-700"
          >
            <Upload className="h-4 w-4" /> Restore SQLite (.db)
          </button>
          <input
            ref={dbFileRef}
            type="file"
            accept=".db,.sqlite,.sqlite3"
            className="hidden"
            onChange={onSelectDbFile}
          />

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-butler-border px-4 py-2 text-xs font-semibold hover:bg-butler-cream dark:border-stone-700"
          >
            <Download className="h-4 w-4" /> Export JSON
          </button>

          <button
            type="button"
            onClick={() => jsonFileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-butler-border px-4 py-2 text-xs font-semibold hover:bg-butler-cream dark:border-stone-700"
          >
            <Upload className="h-4 w-4" /> Import JSON
          </button>
          <input
            ref={jsonFileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={onSelectJsonFile}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        title="Overwrite Current Database?"
        message={`Restoring "${pendingRestore?.name}" will replace your existing habits, completion logs, and settings. Export a backup first if you want to keep current data.`}
        confirmLabel="Yes, Restore Backup"
        destructive
        onCancel={() => setPendingRestore(null)}
        onConfirm={executeRestore}
      />
    </div>
  );
};