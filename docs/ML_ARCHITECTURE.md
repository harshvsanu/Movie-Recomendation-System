# Machine Learning Architecture

## 1. Dataset Design (`src/data/movies.ts`)
- **Catalog**: 28 structured film documents (`id`, `title`, `year`, `runtime`, `genres`, `language`, `director`, `cast`, `keywords`, `description`, `baseRating`, `popularity`, `voteCount`).
- **Community Rating Matrix**: 12 diverse viewer personas rating overlapping subsets of the catalog on a 1–5 star scale, enabling realistic Collaborative Filtering neighborhoods and cross-validation metrics out of the box.

## 2. Content-Based Filtering (TF-IDF + Cosine Similarity)
Each movie document is tokenized into weighted feature terms:
- Genres (`3×`)
- Language (`2×`)
- Director (`2×`)
- Keywords (`2×`)
- Cast (`1×`)
- Release era bucket (`1×`)

Smoothed inverse document frequency:
$$\text{IDF}(t) = \ln\!\left(\frac{N + 1}{\text{df}(t) + 1}\right) + 1$$

Each film vector is L2-normalized. The active user's profile vector aggregates TF-IDF vectors of rated movies (weighted by positive preference delta), implicit viewing history (`0.25×`), and explicit cold-start genre/language preferences. Cosine similarity is computed directly as a sparse dot product.

## 3. User-Based Collaborative Filtering (Mean-Centered Pearson)
For active user $u$ and candidate neighbor $v$ sharing $n$ commonly rated movies $I_{uv}$:
$$r_{uv} = \frac{\sum_{i \in I_{uv}} (R_{u,i} - \bar{R}_u)(R_{v,i} - \bar{R}_v)}{\sqrt{\sum_{i \in I_{uv}} (R_{u,i} - \bar{R}_u)^2}\sqrt{\sum_{i \in I_{uv}} (R_{v,i} - \bar{R}_v)^2}} \cdot \frac{n}{n + 2.5}$$

The shrinkage factor $\frac{n}{n + 2.5}$ penalizes coincidental correlations on tiny overlaps. Rating prediction for unseen movie $i$ is:
$$\hat{R}_{u,i} = \bar{R}_u + \frac{\sum_{v \in K} \max(0, r_{uv}) \cdot (R_{v,i} - \bar{R}_v)}{\sum_{v \in K} \max(0, r_{uv})}$$

## 4. Hybrid Blending
$$\text{Score}(u, i) = \alpha \cdot \text{CF}_{\text{norm}}(u, i) + (1 - \alpha) \cdot \text{CB}_{\text{norm}}(u, i) + b_{\text{lang}}$$
Users can interactively adjust $\alpha \in [0, 1]$ on the **For You** page and store their preferred default in Firestore.

## 5. Leave-One-Out Evaluation
The **Insights** dashboard executes Leave-One-Out Cross-Validation across all community rating entries to report:
- **RMSE**: Root Mean Squared Error on the 1–5 rating scale.
- **MAE**: Mean Absolute Error on the 1–5 rating scale.
- **Precision@5 / Recall@5**: Relevance accuracy for items rated $\ge 4$ stars.
- **Catalog Coverage**: Fraction of distinct catalog films appearing in top-5 recommendation sets.
