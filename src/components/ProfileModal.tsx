import { useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { ALL_GENRES, ALL_LANGUAGES } from '../data/movies';
import type { UserProfile } from '../types';

interface ProfileModalProps {
  profile: UserProfile;
  stats: { rated: number; watchlist: number; watched: number };
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    bio: string;
    preferredGenres: string[];
    preferredLanguages: string[];
    hybridWeight: number;
  }) => Promise<void>;
  onSignOut: () => void;
}

export function ProfileModal({
  profile,
  stats,
  onClose,
  onSave,
  onSignOut,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [preferredGenres, setPreferredGenres] = useState<string[]>(profile.preferredGenres);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(profile.preferredLanguages);
  const [hybridWeight, setHybridWeight] = useState<number>(profile.hybridWeight);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const toggleItem = (list: string[], item: string, max: number, setter: (next: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else if (list.length < max) {
      setter([...list, item]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      await onSave({
        displayName,
        bio,
        preferredGenres,
        preferredLanguages,
        hybridWeight,
      });
      setStatus('Profile preferences saved.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div
        className="relative w-full max-w-xl bg-[#111114] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="profile-modal-title" className="font-display text-2xl font-semibold text-white">
              Profile & Taste Settings
            </h2>
            <p className="text-xs text-zinc-400 mt-1">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 py-4 border-y border-white/[0.08] text-center">
          <div>
            <p className="text-xl font-mono font-semibold tabular-nums text-white">{stats.rated}</p>
            <p className="text-xs text-zinc-400 mt-0.5">Rated</p>
          </div>
          <div>
            <p className="text-xl font-mono font-semibold tabular-nums text-white">{stats.watchlist}</p>
            <p className="text-xs text-zinc-400 mt-0.5">Watchlist</p>
          </div>
          <div>
            <p className="text-xl font-mono font-semibold tabular-nums text-white">{stats.watched}</p>
            <p className="text-xs text-zinc-400 mt-0.5">Watched</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-xs font-medium text-zinc-300">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-bio" className="block text-xs font-medium text-zinc-300">
              Short Bio
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Directors, movements, or moods you gravitate toward..."
              className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-rose-500 resize-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-300">
              Preferred Genres ({preferredGenres.length}/10)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_GENRES.map((genre) => {
                const active = preferredGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleItem(preferredGenres, genre, 10, setPreferredGenres)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-rose-600 text-white'
                        : 'bg-zinc-900 text-zinc-400 border border-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-300">
              Preferred Languages ({preferredLanguages.length}/8)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_LANGUAGES.map((lang) => {
                const active = preferredLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleItem(preferredLanguages, lang, 8, setPreferredLanguages)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-400 border border-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="hybrid-weight" className="font-medium text-zinc-300">
                Default Recommendation Balance
              </label>
              <span className="font-mono tabular-nums text-zinc-400">
                {Math.round(hybridWeight * 100)}% Collaborative · {Math.round((1 - hybridWeight) * 100)}% Content
              </span>
            </div>
            <input
              id="hybrid-weight"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={hybridWeight}
              onChange={(e) => setHybridWeight(parseFloat(e.target.value))}
              className="w-full accent-rose-600"
            />
          </div>

          {status && <p className="text-xs text-zinc-300">{status}</p>}

          <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-rose-400 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
