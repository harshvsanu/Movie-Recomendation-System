export type Genre =
  | 'Sci-Fi'
  | 'Drama'
  | 'Thriller'
  | 'Mystery'
  | 'Crime'
  | 'Adventure'
  | 'Romance'
  | 'Historical'
  | 'Animation'
  | 'Comedy'
  | 'Documentary'
  | 'Action';

export type Language =
  | 'English'
  | 'Japanese'
  | 'French'
  | 'Korean'
  | 'Spanish'
  | 'Norwegian'
  | 'Italian'
  | 'Hindi'
  | 'Kannada';

export interface MoviePosterArt {
  imageUrl?: string;
  backdropUrl?: string;
  palette: [string, string, string];
  motif: 'eclipse' | 'grid' | 'waves' | 'arcs' | 'monolith' | 'lens' | 'prism' | 'horizon';
}

export interface Movie {
  id: string;
  title: string;
  year: number;
  runtime: number; // minutes
  genres: Genre[];
  language: Language;
  director: string;
  cast: string[];
  keywords: string[];
  description: string;
  baseRating: number; // catalog average 1-5 scale (displayed as /5 or /10)
  popularity: number; // 0-100 index
  voteCount: number;
  sectionTags: ('trending' | 'popular' | 'top_rated')[];
  poster: MoviePosterArt;
}

export interface SyntheticUser {
  id: string;
  label: string;
  favoriteGenres: Genre[];
  ratings: Record<string, number>; // movieId -> 1..5
}

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  bio: string;
  preferredGenres: string[];
  preferredLanguages: string[];
  hybridWeight: number; // alpha in [0, 1] for CF weight
}

export interface UserRatingRecord {
  userId: string;
  movieId: string;
  rating: number;
  review: string;
  updatedAt?: string;
}

export interface WatchlistRecord {
  userId: string;
  movieId: string;
  addedAt?: string;
}

export interface HistoryRecord {
  userId: string;
  movieId: string;
  watchedAt?: string;
  watchCount: number;
}

export interface PublicReviewRecord {
  reviewId: string;
  movieId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  isPublic: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type RecommendationMode = 'hybrid' | 'collaborative' | 'content';

export interface RecommendationResult {
  movie: Movie;
  hybridScore: number; // 0..1 normalized
  cfScore: number; // 0..1 normalized collaborative predicted score
  cbScore: number; // 0..1 normalized content cosine similarity
  predictedRating: number; // 1..5 estimated rating
  confidence: number; // 0..1 based on neighbor overlap & signal density
  reason: string;
  matchedMovies: string[]; // titles driving content similarity
  supportingNeighbors: number; // similar users who rated highly
}

export interface NeighborSimilarity {
  userId: string;
  label: string;
  pearson: number; // -1..1
  cosine: number; // 0..1
  commonMovies: number;
  sharedFavorites: string[];
}

export interface EvaluationMetrics {
  model: string;
  rmse: number;
  mae: number;
  precisionAt5: number;
  recallAt5: number;
  coverage: number;
}

export interface GenreAffinityPoint {
  genre: string;
  userScore: number;
  catalogAvg: number;
  count: number;
}
