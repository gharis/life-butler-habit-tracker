import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAppData } from '../../hooks/useAppData';

interface CategoryModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (categoryId: number) => void;
}

const PRESET_ICONS = ['✨', '🏃', '📖', '🧠', '💧', '🥗', '💼', '💵', '🎨', '🛌'];

export const CategoryModal: React.FC<CategoryModalProps> = ({ open, onClose, onCreated }) => {
  const { createCategory } = useAppData();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✨');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      const cat = await createCategory(name, icon);
      setName('');
      onCreated?.(cat.id);
      onClose();
    } catch (error: any) {
      setErr(error?.message || 'Could not create category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-butler-border bg-white p-6 shadow-xl dark:border-stone-800 dark:bg-[#1D1A15]">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold">New Category</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
              Category Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Creative Writing"
              className="w-full rounded-xl border border-butler-border bg-butler-ivory px-3.5 py-2 text-sm outline-none focus:border-butler-gold dark:border-stone-700 dark:bg-stone-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-butler-muted">
              Icon
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border text-lg ${
                    icon === emoji
                      ? 'border-butler-gold bg-butler-pill dark:bg-amber-950/50'
                      : 'border-butler-border dark:border-stone-700'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {err && <p className="text-xs text-red-600">{err}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-butler-border px-4 py-2 text-sm dark:border-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-butler-gold px-4 py-2 text-sm font-semibold text-white hover:bg-butler-goldDark disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};