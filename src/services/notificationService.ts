import type { AppSettings, Habit, HabitCompletion } from '../types/habit';
import { getNowTimeParts } from '../utils/dateUtils';
import { buildCompletionSet, getDayEvaluation } from './analyticsService';

export interface PushSubscriptionAdapter {
  isSupported(): boolean;
  subscribe(vapidPublicKey: string): Promise<PushSubscription | null>;
}

export const webPushAdapter: PushSubscriptionAdapter = {
  isSupported: () => 'serviceWorker' in navigator && 'PushManager' in window,
  async subscribe(vapidPublicKey: string) {
    if (!this.isSupported()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidPublicKey,
    });
  },
};

export function playChimeSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore autoplay restriction errors
  }
}

export function buildNotificationContent(
  settings: AppSettings,
  habits: Habit[],
  completions: HabitCompletion[]
): { title: string; body: string; shouldSend: boolean } {
  const { dateStr } = getNowTimeParts(settings.timezone);
  const completionSet = buildCompletionSet(completions);
  const todayEval = getDayEvaluation(habits, completionSet, dateStr, dateStr);

  if (todayEval.scheduledCount === 0) {
    return { title: settings.notificationTitle, body: '', shouldSend: false };
  }

  const remaining = todayEval.scheduledCount - todayEval.completedCount;
  if (remaining === 0) {
    return {
      title: 'All Habits Completed!',
      body: `Great discipline! You completed all ${todayEval.scheduledCount} scheduled habits today.`,
      shouldSend: true,
    };
  }

  const body = settings.notificationMessage
    .replaceAll('{completed}', String(todayEval.completedCount))
    .replaceAll('{total}', String(todayEval.scheduledCount))
    .replaceAll('{remaining}', String(remaining));

  return {
    title: settings.notificationTitle || 'Your Daily Habit Check-in',
    body,
    shouldSend: true,
  };
}

export async function dispatchPersistentNotification(
  title: string,
  body: string,
  playSound: boolean
): Promise<boolean> {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }

  if (playSound) playChimeSound();

  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, {
      body,
      icon: '/icons/pwa-192x192.png',
      badge: '/icons/pwa-192x192.png',
      tag: 'life-butler-daily-checkin',
      renotify: true,
      data: { url: '/' },
    } as NotificationOptions);
    return true;
  }

  new Notification(title, { body, icon: '/icons/pwa-192x192.png' });
  return true;
}

export async function registerPeriodicSyncIfSupported(): Promise<boolean> {
  try {
    if (!('serviceWorker' in navigator)) return false;
    const reg = (await navigator.serviceWorker.ready) as any;
    if (!('periodicSync' in reg)) return false;

    const status = await navigator.permissions.query({
      name: 'periodic-background-sync' as PermissionName,
    });
    if (status.state !== 'granted') return false;

    await reg.periodicSync.register('habit-evening-check', {
      minInterval: 12 * 60 * 60 * 1000,
    });
    return true;
  } catch {
    return false;
  }
}