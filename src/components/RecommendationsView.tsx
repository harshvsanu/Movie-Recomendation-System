import { useMemo, useState } from 'react';
import { SlidersHorizontal, Star } from 'lucide-react';
import { ALL_GENRES, MOVIES } from '../data/movies';
import { generateRecommendations } from '../ml/recommender';
import type { Movie, RecommendationMode } from '../types';
import { MovieCard } from './MovieCard';

interface RecommendationsViewProps {
  userRatingsMap: Record<string, number>;
  preferredGenres: string[];
  preferredLanguages: string[];
  watchedIds: string[];
  watchlistIds: Set<string>;
  hybridAlpha: number;
  onChangeHybridAlpha: (alpha: number) => void;
  onToggleGenrePref: (genre: string) => void;
  onSelectMovie: (movie: Movie) => void;
  onToggleWatchlist: (movieId: string) => void;
  onQuickRate: (movieId: string, rating: number) => void;
}

export function RecommendationsView({
  userRatingsMap,
  preferredGenres,
  preferredLanguages,
  watchedIds,
  watchlistIds,
  hybridAlpha,
  onChangeHybridAlpha,
  onToggleGenrePref,
  onSelectMovie,
  onToggleWatchlist,
  onQuickRate,
}: RecommendationsViewProps) {
  const [mode, setMode] = useState<RecommendationMode>('hybrid');
  const [excludeWatched, setExcludeWatched] = useState(false);

  const effectiveAlpha =
    mode === 'collaborative' ? 1.0 : mode === 'content' ? 0.0 : hybridAlpha;

  const { results, neighbors } = useMemo(
    () =>
      generateRecommendations({
        userRatings: userRatingsMap,
        preferredGenres,
        preferredLanguages,
        watchedIds,
        hybridAlpha: effectiveAlpha,
        excludeRated: true,
        excludeWatched,
      }),
    [userRatingsMap, preferredGenres, preferredLanguages, watchedIds, effectiveAlpha, excludeWatched],
  );

  const ratedCount = Object.keys(userRatingsMap).length;
  const starterMovies = useMemo(
    () => MOVIES.filter((m) => userRatingsMap[m.id] === undefined).slice(0, 4),
    [userRatingsMap],
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.08] pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white text-balance">
            Personalized Recommendations
          </h1>
          <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed">
            Ranked live from {ratedCount} rated {ratedCount === 1 ? 'film' : 'films'}, {watchedIds.length} watched entries, and {preferredGenres.length} genre preferences using TF-IDF cosine similarity and mean-centered Pearson collaborative filtering.
          </p>
        </div>

        {/* Mode Segmented Control */}
        <div
          className="flex items-center gap-1 p-1 bg-[#141418] border border-white/[0.08] rounded-lg self-start lg:self-auto shrink-0"
          role="tablist"
          aria-label="Recommendation algorithm mode"
        >
          {(
            [
              { id: 'hybrid', label: 'Hybrid Model' },
              { id: 'collaborative', label: 'Collaborative' },
              { id: 'content', label: 'Content-Based' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => setMode(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === tab.id
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Model Controls Toolbar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 py-5 border-b border-white/[0.08]">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
              {mode === 'hybrid'
                ? 'Hybrid Blend (α Weight)'
                : mode === 'collaborative'
                ? 'Locked to Collaborative Filtering'
                : 'Locked to Content-Based TF-IDF'}
            </span>
            <span className="font-mono tabular-nums text-zinc-400">
              CF {Math.round(effectiveAlpha * 100)}% · CB {Math.round((1 - effectiveAlpha) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={effectiveAlpha}
            disabled={mode !== 'hybrid'}
            onChange={(e) => onChangeHybridAlpha(parseFloat(e.target.value))}
            aria-label="Collaborative filtering weight"
            className="w-full accent-rose-600 disabled:opacity-40"
          />
          <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={excludeWatched}
              onChange={(e) => setExcludeWatched(e.target.checked)}
              className="rounded border-white/20 bg-zinc-900 accent-rose-600"
            />
            Hide titles already in viewing history
          </label>
        </div>

        <div className="lg:col-span-7 space-y-2.5">
          <p className="text-xs font-medium text-zinc-300">
            Active Taste Vector · Click genres to recalibrate cold-start ranking
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_GENRES.map((genre) => {
              const active = preferredGenres.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => onToggleGenrePref(genre)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#141418] text-zinc-400 border border-white/[0.08] hover:text-zinc-100'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cold-Start Quick Rate Calibration Prompt */}
      {ratedCount < 3 && (
        <section className="rounded-xl border border-white/[0.08] bg-[#111114] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Calibrate your taste profile ({ratedCount}/3 rated)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Rate a few films below to strengthen Pearson correlation overlap with similar viewers.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-zinc-400">
              Top neighbor r = {neighbors[0]?.pearson.toFixed(2) ?? '0.00'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {starterMovies.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/[0.06]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-100 truncate">{m.title}</p>
                  <p className="text-xs text-zinc-500">{m.genres[0]} · {m.year}</p>
                </div>
                <div className="flex items-center shrink-0">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => onQuickRate(m.id, star)}
                      aria-label={`Rate ${m.title} ${star} stars`}
                      className="p-0.5 text-zinc-600 hover:text-amber-400 transition-colors"
                    >
                      <Star className="w-3.5 h-3.5 hover:fill-amber-400" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ranked Recommendations Grid */}
      {results.length === 0 ? (
        <div className="py-16 text-center space-y-2 border border-white/[0.08] rounded-xl bg-[#111114]">
          <p className="text-base font-medium text-zinc-200">You have rated every film in this filter.</p>
          <p className="text-sm text-zinc-500">Uncheck "Hide titles already in viewing history" to revisit matches.</p>
        </div>
      ) : (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-white">
              Top Matches for You
            </h2>
            <span className="text-xs font-mono tabular-nums text-zinc-400">
              {results.length} candidates ranked
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {results.slice(0, 15).map((rec) => {
              const displayScore =
                mode === 'collaborative'
                  ? rec.cfScore
                  : mode === 'content'
                  ? rec.cbScore
                  : rec.hybridScore;
              return (
                <div key={rec.movie.id} className="flex flex-col">
                  <MovieCard
                    movie={rec.movie}
                    onSelect={onSelectMovie}
                    inWatchlist={watchlistIds.has(rec.movie.id)}
                    onToggleWatchlist={onToggleWatchlist}
                    matchScore={displayScore}
                    reason={rec.reason}
                  />
                  <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500">
                    <span>CF {rec.cfScore.toFixed(2)}</span>
                    <span>CB {rec.cbScore.toFixed(2)}</span>
                    <span>Est {rec.predictedRating.toFixed(1)}★</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
