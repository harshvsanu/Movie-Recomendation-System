import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  computeGenreAffinity,
  evaluateModels,
  generateRecommendations,
} from '../ml/recommender';
import { MOVIES, SYNTHETIC_USERS } from '../data/movies';

interface InsightsViewProps {
  userRatingsMap: Record<string, number>;
  preferredGenres: string[];
  preferredLanguages: string[];
  watchedIds: string[];
  hybridAlpha: number;
}

export function InsightsView({
  userRatingsMap,
  preferredGenres,
  preferredLanguages,
  watchedIds,
  hybridAlpha,
}: InsightsViewProps) {
  const { results, neighbors } = useMemo(
    () =>
      generateRecommendations({
        userRatings: userRatingsMap,
        preferredGenres,
        preferredLanguages,
        watchedIds,
        hybridAlpha,
      }),
    [userRatingsMap, preferredGenres, preferredLanguages, watchedIds, hybridAlpha],
  );

  const genreData = useMemo(
    () => computeGenreAffinity(userRatingsMap, preferredGenres),
    [userRatingsMap, preferredGenres],
  );

  const evalMetrics = useMemo(() => evaluateModels(hybridAlpha), [hybridAlpha]);
  const hybridEval = evalMetrics[2];

  const scatterData = useMemo(
    () =>
      results.slice(0, 18).map((r) => ({
        title: r.movie.title,
        cf: Number((r.cfScore * 100).toFixed(1)),
        cb: Number((r.cbScore * 100).toFixed(1)),
        hybrid: Number((r.hybridScore * 100).toFixed(1)),
        genre: r.movie.genres[0],
      })),
    [results],
  );

  const evalChartData = evalMetrics.map((m) => ({
    name: m.model.split(' ')[0],
    RMSE: m.rmse,
    MAE: m.mae,
    'Precision@5': m.precisionAt5,
  }));

  const ratedCount = Object.keys(userRatingsMap).length;
  const totalMatrixRatings = SYNTHETIC_USERS.reduce(
    (sum, u) => sum + Object.keys(u.ratings).length,
    ratedCount,
  );

  return (
    <div className="space-y-10">
      <div className="border-b border-white/[0.08] pb-5 space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
          Recommendation Insights
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Live diagnostics computed in-browser from your rating vector and our {SYNTHETIC_USERS.length}-user community matrix ({totalMatrixRatings} ratings across {MOVIES.length} films) via leave-one-out cross-validation.
        </p>
      </div>

      {/* 4-Column KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 space-y-1">
          <p className="text-xs text-zinc-400">Your Ratings Logged</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-white">{ratedCount}</p>
          <p className="text-xs text-zinc-500">
            {watchedIds.length} watched · {preferredGenres.length} genres
          </p>
        </div>
        <div className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 space-y-1">
          <p className="text-xs text-zinc-400">Hybrid Holdout RMSE</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-white">
            {hybridEval.rmse.toFixed(3)}
          </p>
          <p className="text-xs text-zinc-500">Lower error (1–5 star scale)</p>
        </div>
        <div className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 space-y-1">
          <p className="text-xs text-zinc-400">Hybrid Precision@5</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-white">
            {(hybridEval.precisionAt5 * 100).toFixed(1)}%
          </p>
          <p className="text-xs text-zinc-500">Top-5 relevance (actual ≥ 4★)</p>
        </div>
        <div className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 space-y-1">
          <p className="text-xs text-zinc-400">Catalog Coverage</p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-white">
            {(hybridEval.coverage * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-zinc-500">Distinct titles surfaced in top-5</p>
        </div>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Genre Affinity */}
        <section className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Genre Affinity Profile</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Your weighted genre preference (0–5 scale) versus catalog baseline density.
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={genreData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="genre" tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 5]} tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181C',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F4F4F5',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#A1A1AA' }} />
                <Bar dataKey="userScore" name="Your Affinity" fill="#E11D48" radius={[4, 4, 0, 0]} />
                <Bar dataKey="catalogAvg" name="Catalog Baseline" fill="#52525B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Model Evaluation */}
        <section className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Algorithm Cross-Validation (Leave-One-Out)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Compares Content-Based TF-IDF, Collaborative Pearson, and Hybrid (α = {hybridAlpha.toFixed(2)}).
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={evalChartData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 1.4]} tick={{ fill: '#A1A1AA', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181C',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F4F4F5',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#A1A1AA' }} />
                <Bar dataKey="RMSE" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="MAE" fill="#71717A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Precision@5" fill="#E11D48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* CF vs CB Scatter & Eval Summary Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 border border-white/[0.08] bg-[#111114] rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Collaborative vs Content-Based Score Map
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Top 18 candidate recommendations plotted by peer consensus (X) vs metadata similarity (Y).
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  type="number"
                  dataKey="cf"
                  name="Collaborative"
                  unit="%"
                  domain={[0, 100]}
                  tick={{ fill: '#A1A1AA', fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="cb"
                  name="Content"
                  unit="%"
                  domain={[0, 100]}
                  tick={{ fill: '#A1A1AA', fontSize: 11 }}
                />
                <ZAxis type="number" dataKey="hybrid" range={[45, 160]} name="Hybrid" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.2)' }}
                  contentStyle={{
                    backgroundColor: '#18181C',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F4F4F5',
                  }}
                  formatter={(value: unknown, name: unknown) => [`${value}%`, String(name)]}
                  labelFormatter={(_, payload) =>
                    payload && payload[0] ? String((payload[0].payload as { title: string }).title) : ''
                  }
                />
                <Scatter name="Candidates" data={scatterData} fill="#E11D48" fillOpacity={0.85} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-6 border border-white/[0.08] bg-[#111114] rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Model Evaluation Table</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Exact Leave-One-Out benchmark across {SYNTHETIC_USERS.length} viewer profiles.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs text-zinc-400">
                  <th className="py-2.5 pr-3 font-medium text-left">Model</th>
                  <th className="py-2.5 px-2 font-medium text-right">RMSE</th>
                  <th className="py-2.5 px-2 font-medium text-right">MAE</th>
                  <th className="py-2.5 px-2 font-medium text-right">P@5</th>
                  <th className="py-2.5 px-2 font-medium text-right">R@5</th>
                  <th className="py-2.5 pl-2 font-medium text-right">Cov.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums text-xs">
                {evalMetrics.map((m) => (
                  <tr key={m.model}>
                    <td className="py-3 pr-3 font-sans text-zinc-100 whitespace-nowrap">{m.model}</td>
                    <td className="py-3 px-2 text-right text-amber-300">{m.rmse.toFixed(3)}</td>
                    <td className="py-3 px-2 text-right text-zinc-300">{m.mae.toFixed(3)}</td>
                    <td className="py-3 px-2 text-right text-zinc-200">{(m.precisionAt5 * 100).toFixed(1)}%</td>
                    <td className="py-3 px-2 text-right text-zinc-300">{(m.recallAt5 * 100).toFixed(1)}%</td>
                    <td className="py-3 pl-2 text-right text-zinc-400">{(m.coverage * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed pt-2">
            Hybrid blending reduces rating variance by combining collaborative mean-centered deltas with TF-IDF cosine affinity across genres, cast, directors, languages, and keywords.
          </p>
        </section>
      </div>

      {/* Similar Users Neighborhood Table */}
      <section className="border border-white/[0.08] bg-[#111114] rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Closest Viewer Neighborhood
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Community profiles weighted most heavily in your User-Based Collaborative Filtering prediction.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-zinc-400">
                <th className="py-2.5 pr-4 font-medium text-left">Viewer Profile</th>
                <th className="py-2.5 px-3 font-medium text-right">Pearson r</th>
                <th className="py-2.5 px-3 font-medium text-right">Cosine</th>
                <th className="py-2.5 px-3 font-medium text-right">Overlap</th>
                <th className="py-2.5 pl-4 font-medium text-left">Shared Favorites (4★+)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {neighbors.slice(0, 6).map((n) => (
                <tr key={n.userId} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4 text-zinc-100 whitespace-nowrap">{n.label}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300">
                    {n.pearson.toFixed(3)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-300">
                    {n.cosine.toFixed(3)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-400">
                    {n.commonMovies} films
                  </td>
                  <td className="py-3 pl-4 text-zinc-400">
                    {n.sharedFavorites.length > 0 ? n.sharedFavorites.slice(0, 3).join(', ') : 'Matched via genre preferences'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
