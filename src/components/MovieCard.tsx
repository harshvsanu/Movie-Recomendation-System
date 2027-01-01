import { Bookmark, Check, Star } from 'lucide-react';
import type { Movie } from '../types';
import { MoviePoster } from './MoviePoster';

interface MovieCardProps {
  movie: Movie;
  onSelect: (movie: Movie) => void;
  inWatchlist: boolean;
  onToggleWatchlist: (movieId: string) => void;
  userRating?: number;
  matchScore?: number;
  reason?: string;
}

export function MovieCard({
  movie,
  onSelect,
  inWatchlist,
  onToggleWatchlist,
  userRating,
  matchScore,
  reason,
}: MovieCardProps) {
  return (
    <article className="group flex flex-col h-full">
      <div className="relative rounded-lg overflow-hidden border border-white/[0.08] bg-[#121216] transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
        <button
          type="button"
          onClick={() => onSelect(movie)}
          className="w-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          aria-label={`View details for ${movie.title}`}
        >
          <MoviePoster movie={movie} className="aspect-[3/4] w-full" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatchlist(movie.id);
          }}
          aria-label={inWatchlist ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
            inWatchlist
              ? 'bg-rose-600 text-white'
              : 'bg-black/65 text-zinc-200 hover:bg-black/85'
          }`}
        >
          {inWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
        </button>

        {matchScore !== undefined && (
          <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[11px] font-mono tabular-nums text-amber-300">
            {Math.round(matchScore * 100)}% match
          </div>
        )}
      </div>

      <div className="pt-3 flex flex-col gap-1 flex-1">
        <button
          type="button"
          onClick={() => onSelect(movie)}
          className="text-left focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="text-[15px] font-medium text-zinc-100 leading-snug line-clamp-1 group-hover:text-white transition-colors">
            {movie.title}
          </h3>
        </button>

        <div className="flex items-center gap-1.5 text-xs text-zinc-400 tabular-nums">
          <span>{movie.year}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{movie.genres[0]}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-0.5 text-zinc-200 font-mono">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {(userRating ?? movie.baseRating).toFixed(1)}
          </span>
        </div>

        {reason && (
          <p className="text-xs text-zinc-500 leading-relaxed line-clamp-2 mt-0.5">
            {reason}
          </p>
        )}
      </div>
    </article>
  );
}
