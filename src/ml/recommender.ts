import { MOVIES, MOVIE_BY_ID, SYNTHETIC_USERS } from '../data/movies';
import type {
  EvaluationMetrics,
  GenreAffinityPoint,
  Movie,
  NeighborSimilarity,
  RecommendationResult,
  SyntheticUser,
} from '../types';

/**
 * Pure TypeScript Machine Learning Recommendation Engine:
 *  1. Content-Based Filtering: TF-IDF weighted feature vectors (genres, director,
 *     cast, keywords, language, era bucket) with Cosine Similarity.
 *  2. User-Based Collaborative Filtering: Mean-centered Pearson Correlation
 *     with shrinkage factor to avoid noisy small-overlap correlations.
 *  3. Hybrid Model: Linear combination alpha * CF + (1 - alpha) * CB with
 *     adaptive cold-start fallback to user preference vectors & popularity prior.
 *  4. Live Evaluation Suite: Leave-One-Out cross-validation over the rating
 *     matrix computing RMSE, MAE, Precision@5, Recall@5, and Catalog Coverage.
 */

interface TfIdfModel {
  vocab: string[];
  idf: Map<string, number>;
  vectors: Map<string, Map<string, number>>; // movieId -> sparse normalized TF-IDF vector
}

function tokenizeMovie(movie: Movie): string[] {
  const tokens: string[] = [];
  // Weight genres and director higher because they carry stronger preference signal
  for (const g of movie.genres) {
    const t = `genre:${g.toLowerCase()}`;
    tokens.push(t, t, t);
  }
  const langToken = `lang:${movie.language.toLowerCase()}`;
  tokens.push(langToken, langToken);

  const dirToken = `dir:${movie.director.toLowerCase().replace(/\s+/g, '_')}`;
  tokens.push(dirToken, dirToken);

  for (const actor of movie.cast) {
    tokens.push(`cast:${actor.toLowerCase().replace(/\s+/g, '_')}`);
  }
  for (const kw of movie.keywords) {
    const t = `kw:${kw.toLowerCase()}`;
    tokens.push(t, t);
  }
  // Light era bucket
  const era = movie.year >= 2024 ? 'recent' : movie.year >= 2022 ? 'mid2020s' : 'early2020s';
  tokens.push(`era:${era}`);
  return tokens;
}

function buildTfIdfModel(movies: Movie[]): TfIdfModel {
  const docFreq = new Map<string, number>();
  const termCounts = new Map<string, Map<string, number>>();

  for (const movie of movies) {
    const tokens = tokenizeMovie(movie);
    const counts = new Map<string, number>();
    for (const token of tokens) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
    termCounts.set(movie.id, counts);
    for (const term of counts.keys()) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }

  const N = movies.length;
  const idf = new Map<string, number>();
  for (const [term, df] of docFreq.entries()) {
    // Smoothed IDF
    idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
  }

  const vectors = new Map<string, Map<string, number>>();
  for (const movie of movies) {
    const counts = termCounts.get(movie.id)!;
    const raw = new Map<string, number>();
    let normSq = 0;
    for (const [term, tf] of counts.entries()) {
      const weight = tf * (idf.get(term) ?? 1);
      raw.set(term, weight);
      normSq += weight * weight;
    }
    const norm = Math.sqrt(normSq) || 1;
    const normalized = new Map<string, number>();
    for (const [term, weight] of raw.entries()) {
      normalized.set(term, weight / norm);
    }
    vectors.set(movie.id, normalized);
  }

  return {
    vocab: Array.from(idf.keys()),
    idf,
    vectors,
  };
}

const TFIDF_MODEL = buildTfIdfModel(MOVIES);

export function cosineSimilaritySparse(
  a: Map<string, number>,
  b: Map<string, number>,
): number {
  let dot = 0;
  // Iterate over smaller map
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const [term, val] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== undefined) {
      dot += val * other;
    }
  }
  return dot;
}

function normalizeSparse(vec: Map<string, number>): Map<string, number> {
  let sumSq = 0;
  for (const val of vec.values()) {
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return new Map();
  const out = new Map<string, number>();
  for (const [k, v] of vec.entries()) {
    out.set(k, v / norm);
  }
  return out;
}

export function buildUserContentVector(
  userRatings: Record<string, number>,
  preferredGenres: string[],
  preferredLanguages: string[],
  watchedIds: string[],
): Map<string, number> {
  const profile = new Map<string, number>();
  const ratingEntries = Object.entries(userRatings);
  const meanRating =
    ratingEntries.length > 0
      ? ratingEntries.reduce((acc, [, r]) => acc + r, 0) / ratingEntries.length
      : 3.0;

  // Incorporate explicit ratings centered softly so 4-5 boost & 1-2 steer away
  for (const [movieId, rating] of ratingEntries) {
    const movieVec = TFIDF_MODEL.vectors.get(movieId);
    if (!movieVec) continue;
    const centered = rating >= 3 ? (rating - 2.5) / 2.5 : (rating - meanRating) * 0.45;
    for (const [term, weight] of movieVec.entries()) {
      profile.set(term, (profile.get(term) ?? 0) + weight * centered);
    }
  }

  // Incorporate implicit viewing history lightly
  for (const movieId of watchedIds) {
    if (userRatings[movieId] !== undefined) continue;
    const movieVec = TFIDF_MODEL.vectors.get(movieId);
    if (!movieVec) continue;
    for (const [term, weight] of movieVec.entries()) {
      profile.set(term, (profile.get(term) ?? 0) + weight * 0.25);
    }
  }

  // Cold-start explicit preference injection
  for (const genre of preferredGenres) {
    const key = `genre:${genre.toLowerCase()}`;
    const idfVal = TFIDF_MODEL.idf.get(key) ?? 1.5;
    profile.set(key, (profile.get(key) ?? 0) + 0.35 * idfVal);
  }
  for (const lang of preferredLanguages) {
    const key = `lang:${lang.toLowerCase()}`;
    const idfVal = TFIDF_MODEL.idf.get(key) ?? 1.5;
    profile.set(key, (profile.get(key) ?? 0) + 0.25 * idfVal);
  }

  return normalizeSparse(profile);
}

/**
 * Computes mean-centered Pearson Correlation & Cosine similarity
 * between two rating maps with shrinkage penalty for small overlaps.
 */
function computeRatingSimilarity(
  userA: Record<string, number>,
  userB: Record<string, number>,
): { pearson: number; cosine: number; commonIds: string[] } {
  const commonIds: string[] = [];
  for (const movieId of Object.keys(userA)) {
    if (userB[movieId] !== undefined) {
      commonIds.push(movieId);
    }
  }

  if (commonIds.length === 0) {
    return { pearson: 0, cosine: 0, commonIds };
  }

  let meanA = 0;
  let meanB = 0;
  for (const id of commonIds) {
    meanA += userA[id];
    meanB += userB[id];
  }
  meanA /= commonIds.length;
  meanB /= commonIds.length;

  let numP = 0;
  let denA = 0;
  let denB = 0;
  let numC = 0;
  let cA = 0;
  let cB = 0;

  for (const id of commonIds) {
    const ra = userA[id];
    const rb = userB[id];
    const da = ra - meanA;
    const db = rb - meanB;
    numP += da * db;
    denA += da * da;
    denB += db * db;
    numC += ra * rb;
    cA += ra * ra;
    cB += rb * rb;
  }

  const rawCosine = cA > 0 && cB > 0 ? numC / (Math.sqrt(cA) * Math.sqrt(cB)) : 0;

  // Shrinkage regularization toward 0 when overlap is tiny (< 5 films)
  const shrinkage = commonIds.length / (commonIds.length + 2.5);
  let pearson = 0;
  if (denA > 0 && denB > 0) {
    pearson = (numP / (Math.sqrt(denA) * Math.sqrt(denB))) * shrinkage;
  } else {
    // If all common ratings are identical constant values, approximate via rating closeness
    const avgDiff =
      commonIds.reduce((sum, id) => sum + Math.abs(userA[id] - userB[id]), 0) /
      commonIds.length;
    pearson = Math.max(0, 1 - avgDiff / 4) * shrinkage * 0.7;
  }

  return {
    pearson: Number(pearson.toFixed(4)),
    cosine: Number(rawCosine.toFixed(4)),
    commonIds,
  };
}

export function findSimilarUsers(
  userRatings: Record<string, number>,
  preferredGenres: string[],
  pool: SyntheticUser[] = SYNTHETIC_USERS,
): NeighborSimilarity[] {
  const hasRatings = Object.keys(userRatings).length > 0;

  const neighbors = pool.map((peer) => {
    if (hasRatings) {
      const sim = computeRatingSimilarity(userRatings, peer.ratings);
      const sharedFavorites = sim.commonIds
        .filter((id) => (userRatings[id] ?? 0) >= 4 && (peer.ratings[id] ?? 0) >= 4)
        .map((id) => MOVIE_BY_ID[id]?.title)
        .filter((t): t is string => Boolean(t));

      // Blend slight genre alignment when common ratings are sparse (cold-start)
      let blendedPearson = sim.pearson;
      if (sim.commonIds.length < 3 && preferredGenres.length > 0) {
        const overlap = peer.favoriteGenres.filter((g) => preferredGenres.includes(g)).length;
        const jaccard =
          overlap / new Set([...peer.favoriteGenres, ...preferredGenres]).size;
        blendedPearson = blendedPearson * 0.65 + jaccard * 0.35;
      }

      return {
        userId: peer.id,
        label: peer.label,
        pearson: Number(blendedPearson.toFixed(3)),
        cosine: Number(sim.cosine.toFixed(3)),
        commonMovies: sim.commonIds.length,
        sharedFavorites,
      };
    }

    // Pure cold-start: rank peers by genre preference Jaccard overlap
    const overlap = peer.favoriteGenres.filter((g) => preferredGenres.includes(g)).length;
    const unionSize = new Set([...peer.favoriteGenres, ...preferredGenres]).size || 1;
    const jaccard = overlap / unionSize;

    return {
      userId: peer.id,
      label: peer.label,
      pearson: Number((jaccard * 0.85).toFixed(3)),
      cosine: Number(jaccard.toFixed(3)),
      commonMovies: 0,
      sharedFavorites: [],
    };
  });

  return neighbors.sort((a, b) => b.pearson - a.pearson);
}

/**
 * Computes Item-to-Item similar movies using TF-IDF cosine similarity.
 */
export function getSimilarMovies(movieId: string, limit = 6): { movie: Movie; similarity: number }[] {
  const sourceVec = TFIDF_MODEL.vectors.get(movieId);
  if (!sourceVec) return [];

  return MOVIES.filter((m) => m.id !== movieId)
    .map((m) => {
      const targetVec = TFIDF_MODEL.vectors.get(m.id);
      const similarity = targetVec ? cosineSimilaritySparse(sourceVec, targetVec) : 0;
      return { movie: m, similarity };
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

function getUserMean(ratings: Record<string, number>, fallback = 3.8): number {
  const vals = Object.values(ratings);
  if (vals.length === 0) return fallback;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export interface RecommendOptions {
  userRatings: Record<string, number>;
  preferredGenres: string[];
  preferredLanguages: string[];
  watchedIds: string[];
  hybridAlpha: number; // 0 = pure Content-Based, 1 = pure Collaborative
  excludeRated?: boolean;
  excludeWatched?: boolean;
}

export function generateRecommendations(opts: RecommendOptions): {
  results: RecommendationResult[];
  neighbors: NeighborSimilarity[];
} {
  const {
    userRatings,
    preferredGenres,
    preferredLanguages,
    watchedIds,
    hybridAlpha,
    excludeRated = true,
    excludeWatched = false,
  } = opts;

  const neighbors = findSimilarUsers(userRatings, preferredGenres);
  const peerMap = new Map(SYNTHETIC_USERS.map((p) => [p.id, p]));
  const userMean = getUserMean(userRatings, 3.8);
  const userContentVec = buildUserContentVector(
    userRatings,
    preferredGenres,
    preferredLanguages,
    watchedIds,
  );

  // Liked movies by user for explainability
  const likedIds = Object.entries(userRatings)
    .filter(([, r]) => r >= 4)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  const watchedSet = new Set(watchedIds);
  const candidates = MOVIES.filter((m) => {
    if (excludeRated && userRatings[m.id] !== undefined) return false;
    if (excludeWatched && watchedSet.has(m.id)) return false;
    return true;
  });

  const results: RecommendationResult[] = candidates.map((movie) => {
    // 1. Collaborative Filtering prediction (mean-centered weighted average)
    let weightedDelta = 0;
    let weightSum = 0;
    let supportingNeighbors = 0;

    for (const n of neighbors.slice(0, 6)) {
      const peer = peerMap.get(n.userId);
      if (!peer) continue;
      const peerRating = peer.ratings[movie.id];
      if (peerRating === undefined) continue;
      const sim = Math.max(0.01, n.pearson);
      if (n.pearson <= 0) continue;

      const peerMean = getUserMean(peer.ratings, 3.8);
      weightedDelta += sim * (peerRating - peerMean);
      weightSum += sim;
      if (peerRating >= 4) supportingNeighbors += 1;
    }

    const cfPredicted =
      weightSum > 0
        ? Math.min(5, Math.max(1, userMean + weightedDelta / weightSum))
        : movie.baseRating * 0.85 + 0.5;
    const cfScore = Math.min(1, Math.max(0, (cfPredicted - 1) / 4));

    // 2. Content-Based TF-IDF Cosine Similarity
    const movieVec = TFIDF_MODEL.vectors.get(movie.id)!;
    const rawCosine = userContentVec.size > 0
      ? cosineSimilaritySparse(userContentVec, movieVec)
      : (movie.popularity / 100) * 0.35;
    // Scale raw cosine (~0..0.65 typical) smoothly into 0..1 display score
    const cbScore = Math.min(1, Math.max(0, rawCosine * 1.45));

    // Slight language preference nudge if user explicitly selected languages
    const langBonus =
      preferredLanguages.length > 0 && preferredLanguages.includes(movie.language)
        ? 0.04
        : 0;

    // 3. Hybrid linear combination
    const hybridScore = Math.min(
      0.99,
      Math.max(0.05, hybridAlpha * cfScore + (1 - hybridAlpha) * cbScore + langBonus),
    );
    const predictedRating = Number(
      Math.min(5, Math.max(1, 1 + hybridScore * 4)).toFixed(1),
    );

    // Explainability: top liked movies closest in TF-IDF space
    const matchedMovies = likedIds
      .map((id) => ({
        title: MOVIE_BY_ID[id]?.title ?? '',
        sim: TFIDF_MODEL.vectors.get(id)
          ? cosineSimilaritySparse(TFIDF_MODEL.vectors.get(id)!, movieVec)
          : 0,
      }))
      .filter((x) => x.title && x.sim > 0.14)
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 2)
      .map((x) => x.title);

    let reason = '';
    if (matchedMovies.length > 0 && supportingNeighbors > 0) {
      reason = `Similar to ${matchedMovies.join(' & ')} · rated 4+ by ${supportingNeighbors} similar ${supportingNeighbors === 1 ? 'viewer' : 'viewers'}`;
    } else if (matchedMovies.length > 0) {
      reason = `Content match with ${matchedMovies.join(' & ')}`;
    } else if (supportingNeighbors > 0) {
      reason = `Endorsed by ${supportingNeighbors} viewers sharing your genre profile`;
    } else if (preferredGenres.some((g) => movie.genres.includes(g as Movie['genres'][number]))) {
      const sharedG = movie.genres.filter((g) => preferredGenres.includes(g)).join(', ');
      reason = `Aligned with your ${sharedG} preference`;
    } else {
      reason = `High catalog acclaim (${movie.baseRating.toFixed(1)}/5) for cold-start discovery`;
    }

    const confidence = Math.min(
      0.98,
      Number((0.35 + Math.min(weightSum / 2.2, 0.35) + (likedIds.length > 0 ? 0.25 : 0.1)).toFixed(2)),
    );

    return {
      movie,
      hybridScore: Number(hybridScore.toFixed(3)),
      cfScore: Number(cfScore.toFixed(3)),
      cbScore: Number(cbScore.toFixed(3)),
      predictedRating,
      confidence,
      reason,
      matchedMovies,
      supportingNeighbors,
    };
  });

  results.sort((a, b) => b.hybridScore - a.hybridScore);
  return { results, neighbors };
}

/**
 * Computes the user's weighted Genre Affinity profile compared to catalog baseline.
 */
export function computeGenreAffinity(
  userRatings: Record<string, number>,
  preferredGenres: string[],
): GenreAffinityPoint[] {
  const stats = new Map<string, { sum: number; count: number; catalogCount: number }>();

  for (const movie of MOVIES) {
    for (const g of movie.genres) {
      const curr = stats.get(g) ?? { sum: 0, count: 0, catalogCount: 0 };
      curr.catalogCount += 1;
      stats.set(g, curr);
    }
  }

  for (const [movieId, rating] of Object.entries(userRatings)) {
    const movie = MOVIE_BY_ID[movieId];
    if (!movie) continue;
    for (const g of movie.genres) {
      const curr = stats.get(g)!;
      curr.sum += rating;
      curr.count += 1;
    }
  }

  const totalCatalog = MOVIES.length;

  return Array.from(stats.entries())
    .map(([genre, { sum, count, catalogCount }]) => {
      const ratedScore = count > 0 ? sum / count : 0;
      const prefBoost = preferredGenres.includes(genre) ? 3.8 : 0;
      const userScore = count > 0 ? ratedScore : prefBoost;
      const catalogAvg = Number(((catalogCount / totalCatalog) * 5).toFixed(2));
      return {
        genre,
        userScore: Number(userScore.toFixed(2)),
        catalogAvg: Math.min(5, Number((catalogAvg * 1.4).toFixed(2))),
        count,
      };
    })
    .sort((a, b) => b.userScore - a.userScore || b.count - a.count)
    .slice(0, 8);
}

/**
 * Runs genuine Leave-One-Out Cross-Validation across the community rating matrix
 * to measure RMSE, MAE, Precision@5, Recall@5, and Catalog Coverage for
 * Content-Based, Collaborative Filtering, and Hybrid models.
 */
export function evaluateModels(hybridAlpha: number): EvaluationMetrics[] {
  const evalUsers: Record<string, number>[] = SYNTHETIC_USERS.map((u) => u.ratings);

  const runForAlpha = (alpha: number, label: string): EvaluationMetrics => {
    let sqErr = 0;
    let absErr = 0;
    let preds = 0;
    let hitsAt5 = 0;
    let relevantTotal = 0;
    const recommendedSet = new Set<string>();

    for (let uIdx = 0; uIdx < evalUsers.length; uIdx++) {
      const targetUser = evalUsers[uIdx];
      const peers = SYNTHETIC_USERS.filter((_, i) => i !== uIdx);
      const entries = Object.entries(targetUser);
      const userMean = getUserMean(targetUser, 3.8);

      // Build rating error metrics via Leave-One-Out
      const scoreByMovie: { movieId: string; predicted: number; actual: number }[] = [];

      for (const [heldOutId, actualRating] of entries) {
        const trainRatings: Record<string, number> = { ...targetUser };
        delete trainRatings[heldOutId];

        // CF prediction
        const neighbors = findSimilarUsers(trainRatings, [], peers);
        const peerMap = new Map(peers.map((p) => [p.id, p]));
        let wDelta = 0;
        let wSum = 0;
        for (const n of neighbors.slice(0, 5)) {
          const p = peerMap.get(n.userId);
          if (!p || p.ratings[heldOutId] === undefined || n.pearson <= 0) continue;
          wDelta += n.pearson * (p.ratings[heldOutId] - getUserMean(p.ratings, 3.8));
          wSum += n.pearson;
        }
        const cfPred = wSum > 0 ? Math.min(5, Math.max(1, userMean + wDelta / wSum)) : MOVIE_BY_ID[heldOutId].baseRating;

        // CB prediction
        const userVec = buildUserContentVector(trainRatings, [], [], []);
        const movieVec = TFIDF_MODEL.vectors.get(heldOutId)!;
        const rawCos = userVec.size > 0 ? cosineSimilaritySparse(userVec, movieVec) : 0.3;
        const cbPred = Math.min(5, Math.max(1, 2.2 + rawCos * 4.2));

        const finalPred = Math.min(5, Math.max(1, alpha * cfPred + (1 - alpha) * cbPred));
        const err = finalPred - actualRating;
        sqErr += err * err;
        absErr += Math.abs(err);
        preds += 1;
        scoreByMovie.push({ movieId: heldOutId, predicted: finalPred, actual: actualRating });
      }

      // Precision@5 / Recall@5 over held-out items ranked by predicted score
      const top5 = [...scoreByMovie].sort((a, b) => b.predicted - a.predicted).slice(0, 5);
      const hits = top5.filter((x) => x.actual >= 4).length;
      const relevant = scoreByMovie.filter((x) => x.actual >= 4).length;
      hitsAt5 += hits / 5;
      if (relevant > 0) {
        relevantTotal += hits / Math.min(relevant, 5);
      }

      // Track catalog coverage from top recommendations
      const peerSetRecs = top5.map((x) => x.movieId);
      for (const id of peerSetRecs) recommendedSet.add(id);
    }

    const nUsers = evalUsers.length;
    return {
      model: label,
      rmse: Number(Math.sqrt(sqErr / (preds || 1)).toFixed(3)),
      mae: Number((absErr / (preds || 1)).toFixed(3)),
      precisionAt5: Number((hitsAt5 / nUsers).toFixed(3)),
      recallAt5: Number((relevantTotal / nUsers).toFixed(3)),
      coverage: Number((recommendedSet.size / MOVIES.length).toFixed(3)),
    };
  };

  return [
    runForAlpha(0.0, 'Content-Based (TF-IDF)'),
    runForAlpha(1.0, 'Collaborative (Pearson)'),
    runForAlpha(hybridAlpha, `Hybrid (α = ${hybridAlpha.toFixed(2)})`),
  ];
}
