import React from 'react';
import { Sparkles } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-butler-border bg-white/70 px-6 py-12 text-center dark:border-stone-800 dark:bg-[#1D1A15]/70">
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-butler-cream text-butler-gold dark:bg-stone-800">
      <Sparkles className="h-6 w-6" />
    </div>
    <h3 className="mt-4 font-serif text-lg font-semibold text-butler-espresso dark:text-[#F5F1E8]">
      {title}
    </h3>
    <p className="mt-1.5 max-w-sm text-sm text-butler-muted dark:text-stone-400">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl bg-butler-gold px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-butler-goldDark"
      >
        {actionLabel}
      </button>
    )}
  </div>
);