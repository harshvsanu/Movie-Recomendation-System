# Testing Documentation

## 1. Automated Static Checks
Run the following commands to verify types, security rules, and production bundling:
```bash
npm run lint                 # TypeScript strict compile check
npx eslint firestore.rules   # Firebase security rules static audit
npm run build                # Vite production bundle & asset copy
```

## 2. Functional Verification Checklist
- **Discovery Flow**: Hero banner renders with generated 16:9 cinema still; Trending, Popular, and Top Rated shelves render poster cards with working click handlers.
- **ML Recommendation Engine**:
  - Switching between `Hybrid Model`, `Collaborative`, and `Content-Based` updates match scores and ordering immediately.
  - Adjusting the $\alpha$ blend slider updates `CF` / `CB` weights and predicted ratings.
  - Toggling genre chips recalibrates cold-start recommendations.
  - Rating a film immediately removes it from unrated recommendations and shifts neighbor Pearson correlations.
- **Catalog Search & Filter**: Live text search matches title, director, actor, and keywords; genre buttons, language dropdown, minimum rating selector, sort dropdown, and Grid/Table view toggle work accurately.
- **Library & History**: Adding/removing watchlist items, marking films watched (incrementing `watchCount`), and editing/deleting ratings update state immediately and sync to Firestore when signed in.
- **Insights Dashboard**: Genre Affinity chart, Algorithm Cross-Validation chart, CF vs CB scatter plot, Evaluation table, and Closest Viewer Neighborhood table all render with tabular numerals and live computed metrics.
- **Auth & Profile**: Signing in with Google creates `/users/{userId}` on first login, loads saved ratings/watchlist/history, and persists edits made in Profile & Taste Settings.

## 3. Firestore Security Rules Testing
All 12 adversarial payloads are specified in `security_spec.md` and `firestore.rules.test.ts`:
- Identity spoofing, shadow field injection, cross-user PII reads, user enumeration list attacks, unverified email writes, out-of-range ratings, ID poisoning, array exhaustion, timestamp forgery, immutable field hijacks, oversized review payloads, and unscoped public review queries.

To execute against the local Firestore emulator:
```bash
npm install -D @firebase/rules-unit-testing
firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
```
