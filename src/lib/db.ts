import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  HistoryRecord,
  PublicReviewRecord,
  UserProfile,
  UserRatingRecord,
  WatchlistRecord,
} from '../types';

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function assertValidId(id: string, label: string): void {
  if (!id || id.length > 128 || !ID_REGEX.test(id)) {
    throw new Error(`Invalid ${label}`);
  }
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function clampStringList(items: string[], maxItems: number, maxLen = 40): string[] {
  const unique = Array.from(new Set(items.map((x) => x.trim()).filter(Boolean)));
  return unique.slice(0, maxItems).map((x) => x.slice(0, maxLen));
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  assertValidId(user.uid, 'userId');
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        userId: String(d.userId ?? user.uid),
        displayName: String(d.displayName ?? user.displayName ?? 'Cinephile'),
        email: String(d.email ?? user.email ?? ''),
        bio: String(d.bio ?? ''),
        preferredGenres: Array.isArray(d.preferredGenres) ? d.preferredGenres : [],
        preferredLanguages: Array.isArray(d.preferredLanguages) ? d.preferredLanguages : [],
        hybridWeight: typeof d.hybridWeight === 'number' ? d.hybridWeight : 0.55,
      };
    }

    const displayName = clampString(user.displayName || 'Cinephile', 80) || 'Cinephile';
    const email = clampString(user.email || '', 160);
    const newProfile = {
      userId: user.uid,
      displayName,
      email,
      bio: '',
      preferredGenres: ['Sci-Fi', 'Drama', 'Mystery'],
      preferredLanguages: ['English'],
      hybridWeight: 0.55,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return {
      userId: user.uid,
      displayName,
      email,
      bio: '',
      preferredGenres: newProfile.preferredGenres,
      preferredLanguages: newProfile.preferredLanguages,
      hybridWeight: newProfile.hybridWeight,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName: string;
    bio: string;
    preferredGenres: string[];
    preferredLanguages: string[];
    hybridWeight: number;
  },
): Promise<void> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const safeWeight = Math.min(1, Math.max(0, Number(updates.hybridWeight.toFixed(2))));

  try {
    await updateDoc(ref, {
      displayName: clampString(updates.displayName || 'Cinephile', 80),
      bio: clampString(updates.bio, 400),
      preferredGenres: clampStringList(updates.preferredGenres, 10),
      preferredLanguages: clampStringList(updates.preferredLanguages, 8),
      hybridWeight: safeWeight,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserRatings(uid: string): Promise<Record<string, UserRatingRecord>> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}/ratings`;
  try {
    const q = query(
      collection(db, 'users', uid, 'ratings'),
      where('userId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    const out: Record<string, UserRatingRecord> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      out[docSnap.id] = {
        userId: String(d.userId),
        movieId: String(d.movieId),
        rating: Number(d.rating),
        review: String(d.review ?? ''),
        updatedAt: d.updatedAt?.toDate?.()?.toISOString?.() ?? undefined,
      };
    });
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserRating(
  uid: string,
  movieId: string,
  rating: number,
  review: string,
  hasExisting: boolean,
): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
  const safeReview = clampString(review, 1000);
  const path = `users/${uid}/ratings/${movieId}`;
  const ref = doc(db, 'users', uid, 'ratings', movieId);

  try {
    if (hasExisting) {
      await updateDoc(ref, {
        rating: clampedRating,
        review: safeReview,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        movieId,
        rating: clampedRating,
        review: safeReview,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      hasExisting ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteUserRating(uid: string, movieId: string): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const path = `users/${uid}/ratings/${movieId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'ratings', movieId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserWatchlist(uid: string): Promise<WatchlistRecord[]> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}/watchlist`;
  try {
    const q = query(
      collection(db, 'users', uid, 'watchlist'),
      where('userId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        userId: String(d.userId),
        movieId: String(d.movieId),
        addedAt: d.addedAt?.toDate?.()?.toISOString?.() ?? undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addToWatchlist(uid: string, movieId: string): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const path = `users/${uid}/watchlist/${movieId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'watchlist', movieId), {
      userId: uid,
      movieId,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFromWatchlist(uid: string, movieId: string): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const path = `users/${uid}/watchlist/${movieId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'watchlist', movieId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserHistory(uid: string): Promise<HistoryRecord[]> {
  assertValidId(uid, 'userId');
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, 'users', uid, 'history'),
      where('userId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        userId: String(d.userId),
        movieId: String(d.movieId),
        watchCount: Number(d.watchCount ?? 1),
        watchedAt: d.watchedAt?.toDate?.()?.toISOString?.() ?? undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markMovieWatched(
  uid: string,
  movieId: string,
  existingCount: number,
): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const path = `users/${uid}/history/${movieId}`;
  const ref = doc(db, 'users', uid, 'history', movieId);

  try {
    if (existingCount > 0) {
      await updateDoc(ref, {
        watchCount: Math.min(999, existingCount + 1),
        watchedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        movieId,
        watchCount: 1,
        watchedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingCount > 0 ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function removeHistoryItem(uid: string, movieId: string): Promise<void> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const path = `users/${uid}/history/${movieId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'history', movieId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadPublicReviews(movieId?: string): Promise<PublicReviewRecord[]> {
  const path = 'reviews';
  try {
    const constraints = movieId
      ? [where('isPublic', '==', true), where('movieId', '==', movieId), limit(50)]
      : [where('isPublic', '==', true), limit(50)];
    const q = query(collection(db, 'reviews'), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        reviewId: String(d.reviewId ?? docSnap.id),
        movieId: String(d.movieId),
        userId: String(d.userId),
        authorName: String(d.authorName ?? 'Viewer'),
        rating: Number(d.rating),
        comment: String(d.comment ?? ''),
        isPublic: Boolean(d.isPublic),
        createdAt: d.createdAt?.toDate?.()?.toISOString?.() ?? undefined,
        updatedAt: d.updatedAt?.toDate?.()?.toISOString?.() ?? undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishPublicReview(
  uid: string,
  authorName: string,
  movieId: string,
  rating: number,
  comment: string,
): Promise<string> {
  assertValidId(uid, 'userId');
  assertValidId(movieId, 'movieId');
  const reviewId = `${uid.slice(0, 20)}_${movieId}`;
  assertValidId(reviewId, 'reviewId');
  const path = `reviews/${reviewId}`;
  const ref = doc(db, 'reviews', reviewId);
  const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
  const safeComment = clampString(comment, 1000);
  if (!safeComment) {
    throw new Error('Review comment cannot be empty.');
  }
  const safeAuthor = clampString(authorName || 'Viewer', 80);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        authorName: safeAuthor,
        rating: clampedRating,
        comment: safeComment,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        reviewId,
        movieId,
        userId: uid,
        authorName: safeAuthor,
        rating: clampedRating,
        comment: safeComment,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePublicReview(reviewId: string): Promise<void> {
  assertValidId(reviewId, 'reviewId');
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
