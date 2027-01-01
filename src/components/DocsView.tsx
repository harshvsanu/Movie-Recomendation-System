export function DocsView() {
  return (
    <div className="max-w-4xl space-y-10 pb-6">
      <div className="border-b border-white/[0.08] pb-5 space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
          System Architecture & Documentation
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Complete technical overview of the CineLens ML recommendation engine, dataset integration, Firestore database schema, security rules, folder structure, and testing checklist.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">
          1. Machine Learning Recommendation Engine
        </h2>
        <p className="text-sm text-zinc-300 leading-relaxed">
          Implemented directly in <code className="font-mono text-xs bg-white/10 px-1.5 py-0.5 rounded">src/ml/recommender.ts</code> using pure TypeScript vector math with zero external inference latency:
        </p>
        <div className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 space-y-4 text-sm text-zinc-300">
          <div>
            <h3 className="font-medium text-white">Content-Based Filtering (TF-IDF + Cosine Similarity)</h3>
            <p className="text-zinc-400 mt-1 leading-relaxed">
              Each movie is tokenized into a weighted bag-of-features covering genres (3x), language (2x), director (2x), keywords (2x), cast (1x), and release era bucket. Term weights follow smoothed TF-IDF, normalized to unit L2 vectors. A user profile vector aggregates positively rated films and implicit watch history, and candidate similarity is computed via sparse dot-product cosine similarity.
            </p>
          </div>
          <div>
            <h3 className="font-medium text-white">User-Based Collaborative Filtering (Mean-Centered Pearson)</h3>
            <p className="text-zinc-400 mt-1 leading-relaxed">
              Measures rating correlation between the active user and each viewer in the community rating matrix using mean-centered Pearson correlation with shrinkage regularization <code className="font-mono text-xs text-zinc-200">n / (n + 2.5)</code> to dampen spurious correlations from small overlaps. Predicted rating equals user mean plus the similarity-weighted average of neighbor deviations.
            </p>
          </div>
          <div>
            <h3 className="font-medium text-white">Hybrid Blending & Cold-Start Handling</h3>
            <p className="text-zinc-400 mt-1 leading-relaxed">
              Combines both models linearly: <code className="font-mono text-xs text-zinc-200">score = α · CF + (1 − α) · CB + languageBonus</code>. When a user has zero ratings, genre and language preferences populate the TF-IDF vector and Jaccard similarity matches initial community neighbors.
            </p>
          </div>
          <div>
            <h3 className="font-medium text-white">Evaluation Suite (Leave-One-Out Cross-Validation)</h3>
            <p className="text-zinc-400 mt-1 leading-relaxed">
              Holds out every observed rating one at a time across all community users to compute RMSE, MAE, Precision@5 (actual ≥ 4★), Recall@5, and Catalog Coverage in real time on the Insights dashboard.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">
          2. Database Schema (Firebase Firestore)
        </h2>
        <div className="overflow-x-auto border border-white/[0.08] rounded-xl bg-[#111114]">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-zinc-400">
                <th className="py-3 px-4 font-medium">Collection Path</th>
                <th className="py-3 px-4 font-medium">Access Policy</th>
                <th className="py-3 px-4 font-medium">Key Fields</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-zinc-300">
              <tr>
                <td className="py-3 px-4 font-mono text-rose-300 whitespace-nowrap">/users/{'{userId}'}</td>
                <td className="py-3 px-4">Owner read/write (PII isolated, no list)</td>
                <td className="py-3 px-4 font-mono">userId, displayName, email, bio, preferredGenres[], preferredLanguages[], hybridWeight, createdAt, updatedAt</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono text-rose-300 whitespace-nowrap">/users/{'{userId}'}/ratings/{'{movieId}'}</td>
                <td className="py-3 px-4">Owner read/list/write/delete</td>
                <td className="py-3 px-4 font-mono">userId, movieId, rating (1–5), review, createdAt, updatedAt</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono text-rose-300 whitespace-nowrap">/users/{'{userId}'}/watchlist/{'{movieId}'}</td>
                <td className="py-3 px-4">Owner read/list/create/delete</td>
                <td className="py-3 px-4 font-mono">userId, movieId, addedAt</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono text-rose-300 whitespace-nowrap">/users/{'{userId}'}/history/{'{movieId}'}</td>
                <td className="py-3 px-4">Owner read/list/write/delete</td>
                <td className="py-3 px-4 font-mono">userId, movieId, watchedAt, watchCount (1–999)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono text-rose-300 whitespace-nowrap">/reviews/{'{reviewId}'}</td>
                <td className="py-3 px-4">Public read (isPublic == true), verified owner write</td>
                <td className="py-3 px-4 font-mono">reviewId, movieId, userId, authorName, rating, comment, isPublic, createdAt, updatedAt</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">
          3. Project Folder Structure
        </h2>
        <pre className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
{`├── firebase-applet-config.json   # Firebase client configuration
├── firebase-blueprint.json       # Formal Firestore entity & path schema
├── firestore.rules               # Hardened production security rules
├── firestore.rules.test.ts       # Dirty Dozen adversarial rule test cases
├── security_spec.md              # Phase 0 security invariants
├── docs/                         # Detailed setup, ML, schema, testing docs
├── README.md                     # Quickstart & architecture guide
└── src/
    ├── App.tsx                   # Navigation shell, auth state, sync logic
    ├── main.tsx                  # React root & ErrorBoundary mount
    ├── index.css                 # Tailwind v4 theme tokens & typography
    ├── types/index.ts            # Shared TypeScript interfaces
    ├── data/movies.ts            # 28-film dataset & 12-user rating matrix
    ├── ml/recommender.ts         # TF-IDF, Pearson CF, Hybrid & CV engine
    ├── lib/firebase.ts           # SDK init, testConnection, error wrapper
    ├── lib/db.ts                 # Clamped Firestore CRUD operations
    └── components/
        ├── DiscoverView.tsx      # Hero spotlight, Trending, Popular, Top Rated
        ├── RecommendationsView.tsx # Interactive Hybrid/CF/CB workbench
        ├── CatalogView.tsx       # Search, filter, sort, Grid/Table views
        ├── WatchlistView.tsx     # Watchlist, History, My Ratings tabs
        ├── InsightsView.tsx      # Recharts ML analytics & neighbor table
        ├── MovieDetailModal.tsx  # Rating, review, similar films modal
        ├── MoviePoster.tsx       # Photo & Criterion-style SVG poster art
        ├── MovieCard.tsx         # Reusable poster card component
        ├── ProfileModal.tsx      # Account profile & taste preferences
        ├── DocsView.tsx          # In-app technical documentation reader
        └── ErrorBoundary.tsx     # Structured runtime error boundary`}
        </pre>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">
          4. Setup & Testing Instructions
        </h2>
        <div className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 space-y-3 text-sm text-zinc-300">
          <p>Install dependencies and launch the development server locally:</p>
          <pre className="bg-[#09090B] border border-white/[0.06] rounded-lg p-3.5 text-xs font-mono text-zinc-200 overflow-x-auto">
{`npm install
npm run lint     # TypeScript type-checking
npm run build    # Production Vite bundle
npx eslint firestore.rules`}
          </pre>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Before sharing broadly, review and test <code className="font-mono text-zinc-200">firestore.rules</code> against the Firebase Emulator Suite using the adversarial payloads documented in <code className="font-mono text-zinc-200">security_spec.md</code> and <code className="font-mono text-zinc-200">firestore.rules.test.ts</code>.
          </p>
        </div>
      </section>
    </div>
  );
}
