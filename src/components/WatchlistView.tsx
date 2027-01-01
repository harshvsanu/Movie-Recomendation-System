import { useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { MOVIE_BY_ID } from '../data/movies';
import type { HistoryRecord, Movie, UserRatingRecord, WatchlistRecord } from '../types';
import { MovieCard } from './MovieCard';

interface WatchlistViewProps {
  watchlist: WatchlistRecord[];
  history: HistoryRecord[];
  ratings: Record<string, UserRatingRecord>;
  watchlistIds: Set<string>;
  onSelectMovie: (movie: Movie) => void;
  onToggleWatchlist: (movieId: string) => void;
  onRemoveHistory: (movieId: string) => void;
  onDeleteRating: (movieId: string) => void;
  onNavigateCatalog: () => void;
}

export function WatchlistView({
  watchlist,
  history,
  ratings,
  watchlistIds,
  onSelectMovie,
  onToggleWatchlist,
  onRemoveHistory,
  onDeleteRating,
  onNavigateCatalog,
}: WatchlistViewProps) {
  const [tab, setTab] = useState<'watchlist' | 'history' | 'ratings'>('watchlist');

  const watchlistMovies = watchlist
    .map((w) => MOVIE_BY_ID[w.movieId])
    .filter((m): m is Movie => Boolean(m));

  const historyRows = [...history]
    .sort((a, b) => (b.watchedAt ?? '').localeCompare(a.watchedAt ?? ''))
    .map((h) => ({ record: h, movie: MOVIE_BY_ID[h.movieId] }))
    .filter((x): x is { record: HistoryRecord; movie: Movie } => Boolean(x.movie));

  const ratingRows = Object.values(ratings)
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    .map((r) => ({ record: r, movie: MOVIE_BY_ID[r.movieId] }))
    .filter((x): x is { record: UserRatingRecord; movie: Movie } => Boolean(x.movie));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">Your Library</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Manage saved watchlist titles, viewing history, and ratings that feed your ML profile.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#141418] border border-white/[0.08] rounded-lg self-start shrink-0">
          {(
            [
              { id: 'watchlist', label: `Watchlist (${watchlistMovies.length})` },
              { id: 'history', label: `History (${historyRows.length})` },
              { id: 'ratings', label: `Ratings (${ratingRows.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                tab === item.id ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'watchlist' && (
        watchlistMovies.length === 0 ? (
          <div className="py-16 text-center space-y-3 border border-white/[0.08] rounded-xl bg-[#111114]">
            <p className="text-base font-medium text-zinc-200">Your watchlist is empty.</p>
            <p className="text-sm text-zinc-500">Bookmark films from Discover or Catalog to queue them for later.</p>
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors"
            >
              Explore Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {watchlistMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onSelect={onSelectMovie}
                inWatchlist={watchlistIds.has(movie.id)}
                onToggleWatchlist={onToggleWatchlist}
                userRating={ratings[movie.id]?.rating}
              />
            ))}
          </div>
        )
      )}

      {tab === 'history' && (
        historyRows.length === 0 ? (
          <div className="py-16 text-center space-y-3 border border-white/[0.08] rounded-xl bg-[#111114]">
            <p className="text-base font-medium text-zinc-200">No viewing history logged yet.</p>
            <p className="text-sm text-zinc-500">Open any movie and click "Mark as Watched" to record it in your implicit signal history.</p>
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors"
            >
              Browse Movies
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl bg-[#111114]">
            {historyRows.map(({ record, movie }) => (
              <div key={movie.id} className="flex items-center justify-between gap-4 p-4 hover:bg-white/[0.02] transition-colors">
                <button
                  type="button"
                  onClick={() => onSelectMovie(movie)}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-sm font-medium text-zinc-100 truncate">{movie.title}</p>
                  <p className="text-xs text-zinc-400 tabular-nums mt-0.5">
                    {movie.year} · {movie.genres.join(', ')} · Watched {record.watchCount}x
                    {record.watchedAt ? ` · Last logged ${record.watchedAt.slice(0, 10)}` : ''}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveHistory(movie.id)}
                  aria-label={`Remove ${movie.title} from history`}
                  className="p-2 text-zinc-500 hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'ratings' && (
        ratingRows.length === 0 ? (
          <div className="py-16 text-center space-y-3 border border-white/[0.08] rounded-xl bg-[#111114]">
            <p className="text-base font-medium text-zinc-200">No movie ratings submitted yet.</p>
            <p className="text-sm text-zinc-500">Rate titles to refine collaborative filtering neighbors and content-based vectors.</p>
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors"
            >
              Rate Your First Film
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl bg-[#111114]">
            {ratingRows.map(({ record, movie }) => (
              <div key={movie.id} className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-white/[0.02] transition-colors">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectMovie(movie)}
                      className="text-sm font-semibold text-zinc-100 hover:text-white transition-colors"
                    >
                      {movie.title}
                    </button>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {record.rating.toFixed(1)} / 5
                    </span>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span className="text-xs text-zinc-500">{movie.genres.join(', ')}</span>
                  </div>
                  {record.review && (
                    <p className="text-sm text-zinc-300 leading-relaxed max-w-[70ch]">{record.review}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteRating(movie.id)}
                  aria-label={`Delete rating for ${movie.title}`}
                  className="p-2 text-zinc-500 hover:text-rose-400 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
