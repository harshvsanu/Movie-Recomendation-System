import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { SEED_PUBLIC_REVIEWS } from './data/movies';
import {
  addToWatchlist,
  deletePublicReview,
  deleteUserRating,
  ensureUserProfile,
  loadPublicReviews,
  loadUserHistory,
  loadUserRatings,
  loadUserWatchlist,
  markMovieWatched,
  publishPublicReview,
  removeFromWatchlist,
  removeHistoryItem,
  saveUserRating,
  updateUserProfile,
} from './lib/db';
import { auth, googleProvider, testConnection } from './lib/firebase';
import type {
  HistoryRecord,
  Movie,
  PublicReviewRecord,
  UserProfile,
  UserRatingRecord,
  WatchlistRecord,
} from './types';
import { CatalogView } from './components/CatalogView';
import { DiscoverView } from './components/DiscoverView';
import { DocsView } from './components/DocsView';
import { InsightsView } from './components/InsightsView';
import { MovieDetailModal } from './components/MovieDetailModal';
import { ProfileModal } from './components/ProfileModal';
import { RecommendationsView } from './components/RecommendationsView';
import { WatchlistView } from './components/WatchlistView';

type NavView = 'discover' | 'for-you' | 'catalog' | 'watchlist' | 'insights' | 'docs';

const NAV_ITEMS: { id: Exclude<NavView, 'docs'>; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'for-you', label: 'For You' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'insights', label: 'Insights' },
];

const SEED_REVIEWS_NORMALIZED: PublicReviewRecord[] = SEED_PUBLIC_REVIEWS.map((r) => ({
  reviewId: r.reviewId,
  movieId: r.movieId,
  userId: 'seed',
  authorName: r.authorName,
  rating: r.rating,
  comment: r.comment,
  isPublic: true,
  createdAt: r.createdAt,
}));

export default function App() {
  const [view, setView] = useState<NavView>('discover');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [ratings, setRatings] = useState<Record<string, UserRatingRecord>>({});
  const [watchlist, setWatchlist] = useState<WatchlistRecord[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [publicReviews, setPublicReviews] = useState<PublicReviewRecord[]>(SEED_REVIEWS_NORMALIZED);

  // Guest / active ML tuning state (synced to profile when signed in)
  const [preferredGenres, setPreferredGenres] = useState<string[]>(['Sci-Fi', 'Drama', 'Mystery']);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(['English']);
  const [hybridAlpha, setHybridAlpha] = useState<number>(0.55);

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loadingUser, setLoadingUser] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Test Firestore connection once on mount
  useEffect(() => {
    void testConnection();
  }, []);

  // Load public community reviews once on mount
  useEffect(() => {
    let active = true;
    loadPublicReviews()
      .then((rows) => {
        if (!active) return;
        const dbIds = new Set(rows.map((r) => r.reviewId));
        setPublicReviews([
          ...rows,
          ...SEED_REVIEWS_NORMALIZED.filter((s) => !dbIds.has(s.reviewId)),
        ]);
      })
      .catch(() => {
        // Keep seed reviews cleanly if unauthenticated query encounters transient failure
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(null);
        setLoadingUser(false);
        return;
      }

      setLoadingUser(true);
      try {
        const [prof, userRatings, userWatchlist, userHistory] = await Promise.all([
          ensureUserProfile(user),
          loadUserRatings(user.uid),
          loadUserWatchlist(user.uid),
          loadUserHistory(user.uid),
        ]);
        setProfile(prof);
        setPreferredGenres(prof.preferredGenres);
        setPreferredLanguages(prof.preferredLanguages);
        setHybridAlpha(prof.hybridWeight);
        setRatings(userRatings);
        setWatchlist(userWatchlist);
        setHistory(userHistory);
      } catch (err) {
        console.error(err);
        showNotice('Could not load saved account data. Please try signing in again.');
      } finally {
        setLoadingUser(false);
      }
    });

    return () => unsubscribe();
  }, [showNotice]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showNotice('Signed in with Google.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        showNotice('Unable to complete Google sign-in.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfileOpen(false);
    setRatings({});
    setWatchlist([]);
    setHistory([]);
    showNotice('Signed out.');
  };

  const navigate = (next: NavView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const watchlistIds = useMemo(
    () => new Set(watchlist.map((w) => w.movieId)),
    [watchlist],
  );

  const userRatingsMap = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [id, r] of Object.entries(ratings)) {
      out[id] = r.rating;
    }
    return out;
  }, [ratings]);

  const watchedIds = useMemo(() => history.map((h) => h.movieId), [history]);

  const historyMap = useMemo(() => {
    const out: Record<string, HistoryRecord> = {};
    for (const h of history) out[h.movieId] = h;
    return out;
  }, [history]);

  const handleToggleWatchlist = async (movieId: string) => {
    const exists = watchlistIds.has(movieId);
    if (exists) {
      setWatchlist((prev) => prev.filter((w) => w.movieId !== movieId));
      if (authUser) {
        await removeFromWatchlist(authUser.uid, movieId);
      }
      showNotice('Removed from watchlist.');
    } else {
      const item: WatchlistRecord = {
        userId: authUser?.uid ?? 'guest',
        movieId,
        addedAt: new Date().toISOString(),
      };
      setWatchlist((prev) => [item, ...prev]);
      if (authUser) {
        await addToWatchlist(authUser.uid, movieId);
      }
      showNotice('Added to watchlist.');
    }
  };

  const handleMarkWatched = async (movieId: string) => {
    const prev = historyMap[movieId];
    const nextCount = prev ? prev.watchCount + 1 : 1;
    const updated: HistoryRecord = {
      userId: authUser?.uid ?? 'guest',
      movieId,
      watchCount: nextCount,
      watchedAt: new Date().toISOString(),
    };
    setHistory((list) => [updated, ...list.filter((h) => h.movieId !== movieId)]);
    if (authUser) {
      await markMovieWatched(authUser.uid, movieId, prev?.watchCount ?? 0);
    }
    showNotice(`Logged watch (#${nextCount}) in history.`);
  };

  const handleRemoveHistory = async (movieId: string) => {
    setHistory((prev) => prev.filter((h) => h.movieId !== movieId));
    if (authUser) {
      await removeHistoryItem(authUser.uid, movieId);
    }
    showNotice('Removed from viewing history.');
  };

  const handleSaveRating = async (
    movieId: string,
    rating: number,
    review: string,
    publishPublic: boolean,
  ) => {
    const hasExisting = Boolean(ratings[movieId]);
    const rec: UserRatingRecord = {
      userId: authUser?.uid ?? 'guest',
      movieId,
      rating,
      review: review.trim(),
      updatedAt: new Date().toISOString(),
    };
    setRatings((prev) => ({ ...prev, [movieId]: rec }));

    if (authUser) {
      await saveUserRating(authUser.uid, movieId, rating, review, hasExisting);
      if (publishPublic && review.trim().length > 0) {
        const author = profile?.displayName ?? authUser.displayName ?? 'Viewer';
        const reviewId = await publishPublicReview(
          authUser.uid,
          author,
          movieId,
          rating,
          review,
        );
        const newPub: PublicReviewRecord = {
          reviewId,
          movieId,
          userId: authUser.uid,
          authorName: author,
          rating,
          comment: review.trim(),
          isPublic: true,
          createdAt: new Date().toISOString(),
        };
        setPublicReviews((prev) => [
          newPub,
          ...prev.filter((r) => r.reviewId !== reviewId),
        ]);
      }
    }
  };

  const handleQuickRate = async (movieId: string, rating: number) => {
    await handleSaveRating(movieId, rating, '', false);
    showNotice(`Rated ${rating}/5 — recommendations updated.`);
  };

  const handleDeleteRating = async (movieId: string) => {
    setRatings((prev) => {
      const next = { ...prev };
      delete next[movieId];
      return next;
    });
    if (authUser) {
      await deleteUserRating(authUser.uid, movieId);
    }
    showNotice('Rating removed.');
  };

  const handleDeletePublicReview = async (reviewId: string) => {
    setPublicReviews((prev) => prev.filter((r) => r.reviewId !== reviewId));
    if (authUser) {
      await deletePublicReview(reviewId);
    }
    showNotice('Review deleted.');
  };

  const handleToggleGenrePref = async (genre: string) => {
    const next = preferredGenres.includes(genre)
      ? preferredGenres.filter((g) => g !== genre)
      : preferredGenres.length < 10
      ? [...preferredGenres, genre]
      : preferredGenres;
    setPreferredGenres(next);
    if (authUser && profile) {
      const updatedProfile = { ...profile, preferredGenres: next };
      setProfile(updatedProfile);
      await updateUserProfile(authUser.uid, {
        displayName: updatedProfile.displayName,
        bio: updatedProfile.bio,
        preferredGenres: next,
        preferredLanguages: updatedProfile.preferredLanguages,
        hybridWeight: hybridAlpha,
      });
    }
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    bio: string;
    preferredGenres: string[];
    preferredLanguages: string[];
    hybridWeight: number;
  }) => {
    if (!authUser || !profile) return;
    await updateUserProfile(authUser.uid, updates);
    setProfile({ ...profile, ...updates });
    setPreferredGenres(updates.preferredGenres);
    setPreferredLanguages(updates.preferredLanguages);
    setHybridAlpha(updates.hybridWeight);
    showNotice('Profile updated.');
  };

  const handleChangeHybridAlpha = (alpha: number) => {
    setHybridAlpha(alpha);
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#09090B]/92 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('discover')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
          >
            CineLens
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-white border-rose-500'
                      : 'text-zinc-400 border-transparent hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            {!authReady || loadingUser ? (
              <span className="px-4 py-2 text-xs text-zinc-500 whitespace-nowrap shrink-0">
                Loading...
              </span>
            ) : authUser && profile ? (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="px-4 py-2 text-xs font-medium text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate"
              >
                {profile.displayName}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-9 h-9 rounded-lg border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden bg-[#0E0E12] border-b border-white/10 px-4 py-3 flex flex-col gap-1"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  view === item.id ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {view === 'discover' && (
          <DiscoverView
            onSelectMovie={setSelectedMovie}
            watchlistIds={watchlistIds}
            onToggleWatchlist={handleToggleWatchlist}
            userRatingsMap={userRatingsMap}
            onNavigateForYou={() => navigate('for-you')}
            onNavigateCatalog={() => navigate('catalog')}
          />
        )}

        {view === 'for-you' && (
          <RecommendationsView
            userRatingsMap={userRatingsMap}
            preferredGenres={preferredGenres}
            preferredLanguages={preferredLanguages}
            watchedIds={watchedIds}
            watchlistIds={watchlistIds}
            hybridAlpha={hybridAlpha}
            onChangeHybridAlpha={handleChangeHybridAlpha}
            onToggleGenrePref={handleToggleGenrePref}
            onSelectMovie={setSelectedMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onQuickRate={handleQuickRate}
          />
        )}

        {view === 'catalog' && (
          <CatalogView
            onSelectMovie={setSelectedMovie}
            watchlistIds={watchlistIds}
            onToggleWatchlist={handleToggleWatchlist}
            userRatingsMap={userRatingsMap}
          />
        )}

        {view === 'watchlist' && (
          <WatchlistView
            watchlist={watchlist}
            history={history}
            ratings={ratings}
            watchlistIds={watchlistIds}
            onSelectMovie={setSelectedMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onRemoveHistory={handleRemoveHistory}
            onDeleteRating={handleDeleteRating}
            onNavigateCatalog={() => navigate('catalog')}
          />
        )}

        {view === 'insights' && (
          <InsightsView
            userRatingsMap={userRatingsMap}
            preferredGenres={preferredGenres}
            preferredLanguages={preferredLanguages}
            watchedIds={watchedIds}
            hybridAlpha={hybridAlpha}
          />
        )}

        {view === 'docs' && <DocsView />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] py-8 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} CineLens · Hybrid Movie Recommendation Platform</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('insights')}
              className="hover:text-zinc-200 transition-colors"
            >
              ML Evaluation
            </button>
            <button
              type="button"
              onClick={() => navigate('docs')}
              className="hover:text-zinc-200 transition-colors"
            >
              Documentation
            </button>
          </div>
        </div>
      </footer>

      {/* Detail Modal */}
      {selectedMovie && (
        <MovieDetailModal
          movie={selectedMovie}
          onClose={() => setSelectedMovie(null)}
          onSelectMovie={setSelectedMovie}
          inWatchlist={watchlistIds.has(selectedMovie.id)}
          onToggleWatchlist={handleToggleWatchlist}
          watchedCount={historyMap[selectedMovie.id]?.watchCount ?? 0}
          onMarkWatched={handleMarkWatched}
          userRating={ratings[selectedMovie.id]}
          onSaveRating={handleSaveRating}
          onDeleteRating={handleDeleteRating}
          reviews={publicReviews}
          isSignedIn={Boolean(authUser)}
          currentUserId={authUser?.uid}
          onDeletePublicReview={handleDeletePublicReview}
          onRequestSignIn={handleSignIn}
        />
      )}

      {/* Profile Modal */}
      {profileOpen && profile && (
        <ProfileModal
          profile={profile}
          stats={{
            rated: Object.keys(ratings).length,
            watchlist: watchlist.length,
            watched: history.length,
          }}
          onClose={() => setProfileOpen(false)}
          onSave={handleSaveProfile}
          onSignOut={handleSignOut}
        />
      )}

      {/* Subtle Toast Notice */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-zinc-900 border border-white/15 text-xs font-medium text-zinc-100 shadow-lg"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
