import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const InstallBanner: React.FC = () => {
  const { canInstall, promptInstall } = usePWAInstall();
  if (!canInstall) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
      <div>
        <span className="font-semibold text-butler-espresso dark:text-[#F5F1E8]">
          Install Life Butler as an App
        </span>
        <span className="ml-2 text-butler-muted dark:text-stone-300">
          Launch offline directly from your desktop or home screen.
        </span>
      </div>
      <button
        type="button"
        onClick={() => promptInstall()}
        className="inline-flex items-center gap-1.5 rounded-xl bg-butler-gold px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-butler-goldDark"
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>
    </div>
  );
};