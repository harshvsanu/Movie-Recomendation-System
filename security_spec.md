# CineLens Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` holds `email` and is readable/writable strictly by `request.auth.uid == userId`. No `list` access is granted on `/users`.
2. **Ownership Integrity**: Every document under `/users/{userId}/ratings`, `/watchlist`, and `/history` must carry `userId == request.auth.uid` and `movieId == {movieId}` path variable.
3. **Immutable Fields**: `userId`, `movieId`, `reviewId`, and `createdAt` (or `addedAt`) can never be mutated on update.
4. **Server Timestamps**: `createdAt`, `addedAt`, `watchedAt`, and `updatedAt` must equal `request.time`.
5. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
6. **Bounded Payloads**: Arrays (`preferredGenres <= 10`, `preferredLanguages <= 8`), strings (`displayName <= 80`, `bio <= 400`, `review/comment <= 1000`), and numeric bounds (`rating in [1, 5]`, `hybridWeight in [0, 1]`, `watchCount in [1, 999]`) are strictly enforced.
7. **Zero Shadow Fields**: `keys().hasAll(...) && keys().hasOnly(...)` on create and `diff().affectedKeys().hasOnly(...)` on update block undeclared fields.
8. **Public Review Separation**: `/reviews/{reviewId}` exposes only `authorName`, never email, and requires `isPublic == true`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Profile Create**: Creating `/users/alice` with `userId: "bob"` -> DENIED.
2. **Shadow Field Injection on Profile Update**: Adding `isAdmin: true` or `role: "admin"` to `/users/alice` -> DENIED.
3. **Cross-User PII Read**: Bob calling `get('/users/alice')` -> DENIED.
4. **User Enumeration List Attack**: Authenticated user calling `list('/users')` -> DENIED.
5. **Unverified Email Write**: Token with `email_verified: false` writing a rating -> DENIED.
6. **Out-of-Range Rating Poisoning**: Setting `rating: 10` or `rating: -1` -> DENIED.
7. **ID Poisoning Attack**: Writing document ID containing spaces or > 128 chars -> DENIED.
8. **Array Exhaustion Attack**: Setting `preferredGenres` to 50 elements -> DENIED.
9. **Client Timestamp Forgery**: Creating a review with hardcoded `createdAt` instead of `request.time` -> DENIED.
10. **Immutable Field Hijack**: Updating a review to change `userId` or `movieId` -> DENIED.
11. **Oversized Review Payload**: Writing a `comment` string of 5000 characters -> DENIED.
12. **Unscoped Public Review Query**: Listing `/reviews` without `where('isPublic', '==', true)` -> DENIED.
