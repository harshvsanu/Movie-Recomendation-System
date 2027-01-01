import { useMemo, useState } from 'react';
import { Bookmark, Check, LayoutGrid, List, Search, Star } from 'lucide-react';
import { ALL_GENRES, ALL_LANGUAGES, MOVIES } from '../data/movies';
import type { Movie } from '../types';
import { MovieCard } from './MovieCard';

interface CatalogViewProps {
  onSelectMovie: (movie: Movie) => void;
  watchlistIds: Set<string>;
  onToggleWatchlist: (movieId: string) => void;
  userRatingsMap: Record<string, number>;
}

type SortKey = 'rating' | 'popularity' | 'year' | 'title';

export function CatalogView({
  onSelectMovie,
  watchlistIds,
  onToggleWatchlist,
  userRatingsMap,
}: CatalogViewProps) {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('All');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortKey>('popularity');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOVIES.filter((m) => {
      if (selectedGenre !== 'All' && !m.genres.includes(selectedGenre as Movie['genres'][number])) {
        return false;
      }
      if (selectedLanguage !== 'All' && m.language !== selectedLanguage) {
        return false;
      }
      if (m.baseRating < minRating) {
        return false;
      }
      if (q) {
        const hay = `${m.title} ${m.director} ${m.cast.join(' ')} ${m.keywords.join(' ')} ${m.genres.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'rating') return b.baseRating - a.baseRating;
      if (sortBy === 'year') return b.year - a.year;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return b.popularity - a.popularity;
    });
  }, [query, selectedGenre, selectedLanguage, minRating, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setSelectedGenre('All');
    setSelectedLanguage('All');
    setMinRating(0);
    setSortBy('popularity');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">Movie Catalog</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Search and filter {MOVIES.length} curated films by genre, language, rating, cast, or director.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#141418] border border-white/[0.08] rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'grid' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Table view"
            className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'table' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, director, actor, keyword..."
            aria-label="Search movies"
            className="w-full bg-[#111114] border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <select
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
          aria-label="Filter by language"
          className="md:col-span-2 bg-[#111114] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-rose-500"
        >
          <option value="All">All Languages</option>
          {ALL_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>{lang}</option>
          ))}
        </select>

        <select
          value={String(minRating)}
          onChange={(e) => setMinRating(parseFloat(e.target.value))}
          aria-label="Filter by minimum rating"
          className="md:col-span-2 bg-[#111114] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-rose-500"
        >
          <option value="0">Any Rating</option>
          <option value="4.0">4.0+ Stars</option>
          <option value="4.3">4.3+ Stars</option>
          <option value="4.5">4.5+ Stars</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          aria-label="Sort movies"
          className="md:col-span-3 bg-[#111114] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-rose-500"
        >
          <option value="popularity">Sort: Popularity</option>
          <option value="rating">Sort: Highest Rated</option>
          <option value="year">Sort: Newest Release</option>
          <option value="title">Sort: Title (A–Z)</option>
        </select>
      </div>

      {/* Genre Buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        {['All', ...ALL_GENRES].map((genre) => {
          const active = selectedGenre === genre;
          return (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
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

      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span className="font-mono tabular-nums">Showing {filtered.length} of {MOVIES.length} movies</span>
        {(query || selectedGenre !== 'All' || selectedLanguage !== 'All' || minRating > 0) && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-rose-400 hover:text-rose-300 transition-colors"
          >
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center space-y-3 border border-white/[0.08] rounded-xl bg-[#111114]">
          <p className="text-base font-medium text-zinc-200">No films match these filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-medium bg-zinc-100 text-zinc-950 rounded-lg hover:bg-white transition-colors"
          >
            Clear all filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filtered.map((movie) => (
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
      ) : (
        <div className="overflow-x-auto border border-white/[0.08] rounded-xl bg-[#111114]">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-zinc-400">
                <th className="py-3 px-4 font-medium">Title</th>
                <th className="py-3 px-4 font-medium">Director</th>
                <th className="py-3 px-4 font-medium">Genres</th>
                <th className="py-3 px-4 font-medium">Language</th>
                <th className="py-3 px-4 font-medium text-right">Year</th>
                <th className="py-3 px-4 font-medium text-right">Runtime</th>
                <th className="py-3 px-4 font-medium text-right">Rating</th>
                <th className="py-3 px-4 font-medium text-right">Watchlist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map((movie) => {
                const saved = watchlistIds.has(movie.id);
                return (
                  <tr
                    key={movie.id}
                    className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    onClick={() => onSelectMovie(movie)}
                  >
                    <td className="py-3 px-4 font-medium text-zinc-100 whitespace-nowrap">{movie.title}</td>
                    <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">{movie.director}</td>
                    <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">{movie.genres.join(', ')}</td>
                    <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">{movie.language}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">{movie.year}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">{movie.runtime}m</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-100">
                      <span className="inline-flex items-center justify-end gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {(userRatingsMap[movie.id] ?? movie.baseRating).toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlist(movie.id);
                        }}
                        aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors ${
                          saved ? 'bg-rose-600 text-white' : 'hover:bg-white/10 text-zinc-400'
                        }`}
                      >
                        {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
