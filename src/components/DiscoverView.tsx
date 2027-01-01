import { useState } from 'react';
import { ArrowRight, Bookmark, Check, Star } from 'lucide-react';
import { MOVIES } from '../data/movies';
import type { Movie } from '../types';
import { MovieCard } from './MovieCard';

interface DiscoverViewProps {
  onSelectMovie: (movie: Movie) => void;
  watchlistIds: Set<string>;
  onToggleWatchlist: (movieId: string) => void;
  userRatingsMap: Record<string, number>;
  onNavigateForYou: () => void;
  onNavigateCatalog: () => void;
}

export function DiscoverView({
  onSelectMovie,
  watchlistIds,
  onToggleWatchlist,
  userRatingsMap,
  onNavigateForYou,
  onNavigateCatalog,
}: DiscoverViewProps) {
  const featured = MOVIES[0]; // Solaris Drift with generated 16:9 backdrop
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const trending = MOVIES.filter((m) => m.sectionTags.includes('trending')).slice(0, 5);
  const popular = MOVIES.filter((m) => m.sectionTags.includes('popular')).slice(0, 5);
  const topRated = [...MOVIES]
    .filter((m) => m.sectionTags.includes('top_rated'))
    .sort((a, b) => b.baseRating - a.baseRating)
    .slice(0, 5);

  const featuredInWatchlist = watchlistIds.has(featured.id);

  return (
    <div className="space-y-14">
      {/* Dominant Focal Hero Spotlight */}
      <section className="relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#111114] min-h-[420px] md:min-h-[480px] flex items-end">
        {featured.poster.backdropUrl && !heroImgFailed ? (
          <img
            src={featured.poster.backdropUrl}
            alt={`${featured.title} scene`}
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0E2239] via-[#10141C] to-[#09090B]" />
        )}

        {/* Measured contrast scrim ensuring >4.5:1 text legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/90 via-[#09090B]/40 to-transparent" />

        <div className="relative z-10 w-full p-6 sm:p-10 md:p-12 max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-300 tabular-nums">
            <span>Featured</span>
            <span aria-hidden="true">·</span>
            <span>{featured.year}</span>
            <span aria-hidden="true">·</span>
            <span>{featured.genres.join(', ')}</span>
            <span aria-hidden="true">·</span>
            <span>{featured.runtime} min</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-amber-300">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {featured.baseRating.toFixed(1)}
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] text-balance">
            {featured.title}
          </h1>

          <p className="text-[15px] sm:text-base text-zinc-300 leading-relaxed max-w-[54ch]">
            {featured.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onSelectMovie(featured)}
              className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              View Details & Rate
            </button>
            <button
              type="button"
              onClick={() => onToggleWatchlist(featured.id)}
              className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-100 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {featuredInWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              {featuredInWatchlist ? 'Saved' : 'Watchlist'}
            </button>
            <button
              type="button"
              onClick={onNavigateForYou}
              className="px-3 py-2.5 text-sm font-medium text-zinc-300 hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              Personalized Picks
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4 border-b border-white/[0.08] pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">Trending Now</h2>
            <p className="text-sm text-zinc-400 mt-0.5">Most discussed titles across our viewer matrix this week</p>
          </div>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Browse all {MOVIES.length}
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {trending.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              inWatchlist={watchlistIds.has(movie.id)}
              onToggleWatchlist={onToggleWatchlist}
              userRating={userRatingsMap[movie.id]}
            />
          ))}
        </div>
      </section>

      {/* Popular Section */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4 border-b border-white/[0.08] pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">Popular This Season</h2>
            <p className="text-sm text-zinc-400 mt-0.5">High-engagement cinema across sci-fi, noir, and international drama</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {popular.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              inWatchlist={watchlistIds.has(movie.id)}
              onToggleWatchlist={onToggleWatchlist}
              userRating={userRatingsMap[movie.id]}
            />
          ))}
        </div>
      </section>

      {/* Top Rated Section */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4 border-b border-white/[0.08] pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">Top Rated Essentials</h2>
            <p className="text-sm text-zinc-400 mt-0.5">Highest community consensus ratings in the CineLens archive</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {topRated.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              inWatchlist={watchlistIds.has(movie.id)}
              onToggleWatchlist={onToggleWatchlist}
              userRating={userRatingsMap[movie.id]}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
