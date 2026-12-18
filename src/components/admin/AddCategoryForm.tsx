'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Plus, Tag } from 'lucide-react';

const CATEGORY_TYPES = [
  { value: 'MARKETPLACE', label: 'Marketplace — product listings' },
  { value: 'SERVICE', label: 'Service — service listings' },
  { value: 'NEED', label: 'Needs Board — need threads' },
];

const inputClass =
  'w-full px-3 py-2 rounded-xl border border-[#bbf7d0] bg-white text-sm text-[#0c1f13] focus:outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]';

export default function AddCategoryForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [type, setType] = useState('MARKETPLACE');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (name.trim().length < 2) {
      setError('Please enter a category name with at least 2 characters.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), slug: slug.trim(), type }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to add category');

      setSuccess(`"${data.category?.name || name.trim()}" was added and is now available in its forms.`);
      setName('');
      setSlug('');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to add category');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-[#bbf7d0] overflow-hidden">
      <div className="p-5 border-b border-[#bbf7d0] flex items-center gap-2">
        <Plus className="w-5 h-5 text-[#16a34a]" />
        <h2 className="font-display text-lg font-bold text-[#0c1f13]">Add category</h2>
      </div>

      <form onSubmit={submit} className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block">
            <span className="block text-xs font-semibold text-[#4b7a5e] mb-1">Category name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={60}
              placeholder="e.g. Sports Equipment"
              className={inputClass}
              disabled={busy}
            />
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#4b7a5e] mb-1">
              Slug <span className="font-normal">(optional)</span>
            </span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              maxLength={60}
              placeholder="auto from name"
              className={`${inputClass} font-mono-data`}
              disabled={busy}
            />
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#4b7a5e] mb-1">Used for</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={inputClass}
              disabled={busy}
            >
              {CATEGORY_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#16a34a] text-white text-sm font-semibold hover:bg-[#15803d] disabled:opacity-50 transition-colors"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />}
              {busy ? 'Adding...' : 'Add category'}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs text-rose-600" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="text-xs text-[#15803d] flex items-center gap-1" role="status">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {success}
          </p>
        )}
      </form>
    </section>
  );
}
