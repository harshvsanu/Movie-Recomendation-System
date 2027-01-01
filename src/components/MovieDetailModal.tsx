import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Clock, Eye, Star, Trash2, X } from 'lucide-react';
import type { Movie, PublicReviewRecord, UserRatingRecord } from '../types';
import { getSimilarMovies } from '../ml/recommender';
import { MoviePoster } from './MoviePoster';

interface MovieDetailModalProps {
  movie: Movie;
  onClose: () => void;
  onSelectMovie: (movie: Movie) => void;
  inWatchlist: boolean;
  onToggleWatchlist: (movieId: string) => void;
  watchedCount: number;
  onMarkWatched: (movieId: string) => void;
  userRating?: UserRatingRecord;
  onSaveRating: (movieId: string, rating: number, review: string, publishPublic: boolean) => Promise<void>;
  onDeleteRating: (movieId: string) => Promise<void>;
  reviews: PublicReviewRecord[];
  isSignedIn: boolean;
  currentUserId?: string;
  onDeletePublicReview: (reviewId: string) => Promise<void>;
  onRequestSignIn: () => void;
}

export function MovieDetailModal({
  movie,
  onClose,
  onSelectMovie,
  inWatchlist,
  onToggleWatchlist,
  watchedCount,
  onMarkWatched,
  userRating,
  onSaveRating,
  onDeleteRating,
  reviews,
  isSignedIn,
  currentUserId,
  onDeletePublicReview,
  onRequestSignIn,
}: MovieDetailModalProps) {
  const [rating, setRating] = useState<number>(userRating?.rating ?? 0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>(userRating?.review ?? '');
  const [publishPublic, setPublishPublic] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setRating(userRating?.rating ?? 0);
    setReviewText(userRating?.review ?? '');
    setFeedback(null);
  }, [movie.id, userRating]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const similarMovies = useMemo(() => getSimilarMovies(movie.id, 4), [movie.id]);
  const movieReviews = useMemo(
    () => reviews.filter((r) => r.movieId === movie.id),
    [reviews, movie.id],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      setFeedback('Select a star rating from 1 to 5.');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveRating(movie.id, rating, reviewText, isSignedIn && publishPublic && reviewText.trim().length > 0);
      setFeedback(isSignedIn ? 'Rating saved and recommendation profile updated.' : 'Saved locally for this session. Sign in to sync.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save rating.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 overflow-y-auto p-4 sm:p-6 md:p-10"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="movie-detail-title"
    >
      <div
        className="relative w-full max-w-4xl bg-[#111114] border border-white/10 rounded-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close movie details"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-lg bg-black/70 hover:bg-black text-zinc-200 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 md:p-8">
          <div className="md:col-span-4 space-y-4">
            <MoviePoster
              movie={movie}
              className="aspect-[3/4] w-full rounded-lg border border-white/[0.08]"
            />

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onToggleWatchlist(movie.id)}
                className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                  inWatchlist
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
                }`}
              >
                {inWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
              </button>

              <button
                type="button"
                onClick={() => onMarkWatched(movie.id)}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-medium border border-white/10 hover:bg-white/[0.05] text-zinc-200 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Eye className="w-4 h-4" />
                {watchedCount > 0 ? `Watched (${watchedCount}x) · Log Again` : 'Mark as Watched'}
              </button>
            </div>
          </div>

          <div className="md:col-span-8 flex flex-col gap-6 min-w-0">
            <div className="space-y-2 pr-8">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400 tabular-nums">
                <span>{movie.year}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {movie.runtime} min
                </span>
                <span aria-hidden="true">·</span>
                <span>{movie.language}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-zinc-100 font-mono">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {movie.baseRating.toFixed(1)} / 5 ({movie.voteCount.toLocaleString()})
                </span>
              </div>

              <h2 id="movie-detail-title" className="font-display text-2xl sm:text-3xl font-semibold text-white text-balance">
                {movie.title}
              </h2>

              <p className="text-xs text-zinc-400">
                {movie.genres.join(' · ')}
              </p>
            </div>

            <p className="text-[15px] text-zinc-300 leading-relaxed max-w-[65ch]">
              {movie.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-white/[0.08] text-sm">
              <div>
                <p className="text-xs text-zinc-500 mb-1">Director</p>
                <p className="text-zinc-200">{movie.director}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">Cast</p>
                <p className="text-zinc-200">{movie.cast.join(', ')}</p>
              </div>
            </div>

            {/* Interactive Rating & Review Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-zinc-200">Your Rating & Review</span>
                <div className="flex items-center gap-1" role="group" aria-label="Rate this movie">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        className="p-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded"
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                  {rating > 0 && (
                    <span className="ml-1.5 text-xs font-mono tabular-nums text-zinc-300">
                      {rating}/5
                    </span>
                  )}
                </div>
              </div>

              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Write a brief review or note (updates your taste profile and optional community feed)..."
                className="w-full bg-[#09090B] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-rose-500 resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishPublic}
                    onChange={(e) => setPublishPublic(e.target.checked)}
                    disabled={!isSignedIn}
                    className="rounded border-white/20 bg-zinc-900 accent-rose-600"
                  />
                  <span>
                    {isSignedIn
                      ? 'Share review publicly (display name only)'
                      : 'Sign in to publish public reviews'}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  {userRating && (
                    <button
                      type="button"
                      onClick={() => onDeleteRating(movie.id)}
                      className="px-3 py-2 text-xs font-medium text-zinc-400 hover:text-rose-400 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white rounded-lg transition-colors whitespace-nowrap"
                  >
                    {saving ? 'Saving...' : 'Save Rating'}
                  </button>
                </div>
              </div>

              {feedback && (
                <p className="text-xs text-zinc-300">{feedback}</p>
              )}
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onRequestSignIn}
                  className="text-xs text-rose-400 hover:text-rose-300 underline underline-offset-2"
                >
                  Sign in with Google to save ratings across devices
                </button>
              )}
            </form>
          </div>
        </div>

        {/* Content-Based Similar Movies */}
        <div className="px-6 md:px-8 pb-6 md:pb-8 pt-2 border-t border-white/[0.08] space-y-4">
          <h3 className="font-display text-base font-semibold text-zinc-100">
            Similar Movies by Content Vector
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {similarMovies.map(({ movie: sim, similarity }) => (
              <button
                key={sim.id}
                type="button"
                onClick={() => onSelectMovie(sim)}
                className="group text-left space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-lg"
              >
                <MoviePoster
                  movie={sim}
                  className="aspect-[3/4] w-full rounded-lg border border-white/[0.08]"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-200 line-clamp-1 group-hover:text-white">
                    {sim.title}
                  </p>
                  <p className="text-xs text-zinc-500 font-mono tabular-nums">
                    cos {(similarity).toFixed(2)} · {sim.genres[0]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Community Reviews */}
        <div className="px-6 md:px-8 pb-8 pt-5 border-t border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-zinc-100">
              Community Reviews
            </h3>
            <span className="text-xs text-zinc-500 font-mono tabular-nums">
              {movieReviews.length} {movieReviews.length === 1 ? 'review' : 'reviews'}
            </span>
          </div>

          {movieReviews.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No community reviews yet. Be the first to share a note above.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {movieReviews.map((rev) => (
                <div key={rev.reviewId} className="py-3.5 first:pt-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-zinc-200">{rev.authorName}</span>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-400 font-mono tabular-nums">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {rev.rating.toFixed(1)}
                      </span>
                      {rev.createdAt && (
                        <>
                          <span className="text-zinc-600" aria-hidden="true">·</span>
                          <span className="text-zinc-500 tabular-nums">
                            {rev.createdAt.slice(0, 10)}
                          </span>
                        </>
                      )}
                    </div>
                    {currentUserId && rev.userId === currentUserId && (
                      <button
                        type="button"
                        onClick={() => onDeletePublicReview(rev.reviewId)}
                        aria-label="Delete your review"
                        className="text-zinc-500 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed max-w-[70ch]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
