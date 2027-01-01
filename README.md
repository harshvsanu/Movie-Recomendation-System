# CineLens — Movie Recommendation System

A full-stack personalized movie recommendation platform built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Recharts**, and **Firebase (Auth + Firestore)**. It implements genuine **Content-Based Filtering (TF-IDF + Cosine Similarity)**, **User-Based Collaborative Filtering (Mean-Centered Pearson Correlation)**, and a tunable **Hybrid Recommendation Model** with live **Leave-One-Out Cross-Validation**.

## Features
- **Authentication & Profile Management**: Google Sign-In via Firebase Auth with persistent taste profiles (display name, bio, preferred genres, preferred languages, default hybrid blend weight).
- **Rich Movie Database**: 28 curated films across 12 genres and 8 languages featuring high-resolution generated cinema artwork and geometric poster compositions.
- **Personalized ML Engine (`For You`)**: Toggle between Hybrid, Collaborative, and Content-Based modes, adjust the $\alpha$ blend weight live, recalibrate genres, and inspect exact CF/CB component scores and plain-English recommendation explanations.
- **Catalog Search & Filter**: Instant search across titles, directors, cast, and keywords with genre, language, minimum rating, sort controls, and Grid/Table toggle.
- **Ratings, Reviews & Watchlists**: Rate films 1–5 stars, write private notes or publish community reviews (no email PII exposed), manage watchlists, and track viewing history.
- **Interactive ML Insights Dashboard**: Recharts visualizations for Genre Affinity Profile, Leave-One-Out Cross-Validation (RMSE, MAE, Precision@5, Recall@5, Coverage), CF vs CB score scatter plot, and Closest Viewer Neighborhood table.

## Project Folder Structure
```text
├── firebase-applet-config.json   # Provisioned Firebase client config
├── firebase-blueprint.json       # Formal Firestore entity & path schema
├── firestore.rules               # Hardened production security rules
├── firestore.rules.test.ts       # Dirty Dozen adversarial rule test cases
├── security_spec.md              # Security invariants & threat scenarios
├── eslint.config.js              # ESLint config with Firebase rules plugin
├── docs/
│   ├── ML_ARCHITECTURE.md        # Mathematical formulas & model design
│   └── TESTING.md                # Manual, unit, and security test plan
└── src/
    ├── App.tsx                   # App shell, navigation, auth & Firestore sync
    ├── main.tsx                  # Entry point with ErrorBoundary
    ├── index.css                 # Tailwind v4 tokens & typography
    ├── types/index.ts            # Shared TypeScript interfaces
    ├── data/movies.ts            # Movie dataset & synthetic rating matrix
    ├── ml/recommender.ts         # TF-IDF, Pearson CF, Hybrid & CV engine
    ├── lib/firebase.ts           # SDK initialization & structured error handler
    ├── lib/db.ts                 # Validated Firestore CRUD operations
    └── components/               # Modular UI views & modals
```

## Setup Instructions
1. Install dependencies:
   ```bash
   npm install
   ```
2. Verify TypeScript types, Firestore security rules, and production build:
   ```bash
   npm run lint
   npx eslint firestore.rules
   npm run build
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
   The application runs on port `3000`.

## Database Schema
See `firebase-blueprint.json` and the in-app **Documentation** page (linked from the footer) for full field-level schemas and access policies.

## Security Note
Please review and further harden `firestore.rules` before launching broadly. Test changes using the Firebase Emulator Suite and `firestore.rules.test.ts`.
