import { useState } from 'react';
import type { Movie } from '../types';

interface MoviePosterProps {
  movie: Movie;
  className?: string;
}

function PosterMotifSvg({ movie }: { movie: Movie }) {
  const [bg, accent, deep] = movie.poster.palette;
  const motif = movie.poster.motif;

  return (
    <svg
      viewBox="0 0 300 400"
      className="w-full h-full block"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`grad-${movie.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bg} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
        <radialGradient id={`glow-${movie.id}`} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.48" />
          <stop offset="100%" stopColor={bg} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="300" height="400" fill={`url(#grad-${movie.id})`} />
      <rect width="300" height="400" fill={`url(#glow-${movie.id})`} />

      {motif === 'eclipse' && (
        <g>
          <circle cx="150" cy="145" r="70" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.9" />
          <circle cx="150" cy="145" r="61" fill={deep} />
          <line x1="0" y1="248" x2="300" y2="248" stroke={accent} strokeWidth="1" opacity="0.35" />
          <circle cx="150" cy="248" r="24" fill="none" stroke={accent} strokeWidth="1" opacity="0.22" />
        </g>
      )}

      {motif === 'grid' && (
        <g stroke={accent} opacity="0.3">
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={`v-${i}`} x1={40 + i * 44} y1="30" x2={40 + i * 44} y2="260" strokeWidth="1" />
          ))}
          {Array.from({ length: 5 }).map((_, i) => (
            <line key={`h-${i}`} x1="30" y1={50 + i * 48} x2="270" y2={50 + i * 48} strokeWidth="1" />
          ))}
          <rect x="84" y="98" width="132" height="96" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.7" />
        </g>
      )}

      {motif === 'waves' && (
        <g fill="none" stroke={accent}>
          {Array.from({ length: 7 }).map((_, i) => (
            <path
              key={i}
              d={`M -20 ${95 + i * 24} Q 75 ${65 + i * 22} 150 ${95 + i * 24} T 320 ${95 + i * 24}`}
              strokeWidth={i === 3 ? 2 : 1}
              opacity={0.18 + (i % 3) * 0.18}
            />
          ))}
        </g>
      )}

      {motif === 'arcs' && (
        <g fill="none" stroke={accent}>
          <circle cx="150" cy="255" r="150" strokeWidth="1.2" opacity="0.2" />
          <circle cx="150" cy="255" r="118" strokeWidth="1.6" opacity="0.38" />
          <circle cx="150" cy="255" r="86" strokeWidth="2" opacity="0.65" />
          <circle cx="150" cy="255" r="54" fill={accent} fillOpacity="0.15" strokeWidth="1.2" opacity="0.8" />
        </g>
      )}

      {motif === 'monolith' && (
        <g>
          <rect x="118" y="64" width="64" height="176" fill={deep} stroke={accent} strokeWidth="1.5" opacity="0.85" />
          <rect x="144" y="106" width="12" height="28" fill={accent} opacity="0.9" />
          <line x1="20" y1="240" x2="280" y2="240" stroke={accent} strokeWidth="1" opacity="0.35" />
        </g>
      )}

      {motif === 'lens' && (
        <g fill="none" stroke={accent}>
          <circle cx="150" cy="148" r="82" strokeWidth="1" opacity="0.22" />
          <circle cx="150" cy="148" r="58" strokeWidth="1.5" opacity="0.45" />
          <circle cx="150" cy="148" r="34" strokeWidth="2" opacity="0.8" />
          <line x1="150" y1="48" x2="150" y2="248" strokeWidth="1" opacity="0.25" />
          <line x1="50" y1="148" x2="250" y2="148" strokeWidth="1" opacity="0.25" />
        </g>
      )}

      {motif === 'prism' && (
        <g>
          <polygon
            points="150,58 238,220 62,220"
            fill={accent}
            fillOpacity="0.12"
            stroke={accent}
            strokeWidth="1.8"
            strokeOpacity="0.75"
          />
          <polygon
            points="150,96 208,210 92,210"
            fill="none"
            stroke={accent}
            strokeWidth="1"
            strokeOpacity="0.35"
          />
        </g>
      )}

      {motif === 'horizon' && (
        <g>
          <path d="M 0 185 Q 90 140 180 175 T 300 165 L 300 265 L 0 265 Z" fill={accent} fillOpacity="0.18" />
          <path d="M 0 210 Q 120 178 210 205 T 300 198 L 300 280 L 0 280 Z" fill={deep} fillOpacity="0.72" />
          <circle cx="215" cy="108" r="24" fill={accent} fillOpacity="0.7" />
        </g>
      )}

      {/* Subtle bottom scrim for editorial typographic legibility */}
      <linearGradient id={`scrim-${movie.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="45%" stopColor={deep} stopOpacity="0" />
        <stop offset="100%" stopColor="#070709" stopOpacity="0.96" />
      </linearGradient>
      <rect width="300" height="400" fill={`url(#scrim-${movie.id})`} />
    </svg>
  );
}

export function MoviePoster({ movie, className = '' }: MoviePosterProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(movie.poster.imageUrl) && !imgFailed;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#121216] ${className}`}>
        <img
          src={movie.poster.imageUrl}
          alt={`${movie.title} poster`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#101014] select-none ${className}`}>
      <PosterMotifSvg movie={movie} />
      <div className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none">
        <div className="flex items-center justify-between text-[11px] tracking-[0.06em] text-white/60 font-mono tabular-nums">
          <span>{movie.year}</span>
          <span>{movie.language}</span>
        </div>
        <div className="space-y-1">
          <p className="font-display text-lg font-semibold leading-tight text-white/95 text-balance">
            {movie.title}
          </p>
          <p className="text-xs text-white/60">{movie.director}</p>
        </div>
      </div>
    </div>
  );
}
