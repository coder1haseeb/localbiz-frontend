'use client';

// Read-only rating summary: "4.3 (12)" with a star, or "No ratings yet".
export function RatingBadge({ rating, count, className = '', hideEmpty = false }) {
  const total = Number(count) || 0;
  if (!total) {
    return hideEmpty ? null : <span className={`text-xs text-slate-400 ${className}`}>No ratings yet</span>;
  }
  const value = Number(rating) || 0;
  return <span className={`inline-flex items-center gap-1 text-xs font-semibold ${className}`} title={`${value.toFixed(1)} out of 5 from ${total} rating${total === 1 ? '' : 's'}`}>
    <span aria-hidden="true" className="text-amber-500">&#9733;</span>
    <span>{value.toFixed(1)}</span>
    <span className="font-normal text-slate-500">({total})</span>
    <span className="sr-only">{`rated ${value.toFixed(1)} out of 5 from ${total} ratings`}</span>
  </span>;
}

// Row of 5 stars for display (supports halves visually by rounding to nearest whole star).
export function Stars({ value = 0, size = 'text-base' }) {
  const filled = Math.round(Number(value) || 0);
  return <span className={`${size} tracking-tight`} aria-label={`${filled} out of 5 stars`} role="img">
    {[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= filled ? 'text-amber-500' : 'text-slate-300'}>&#9733;</span>)}
  </span>;
}

// Clickable 1-5 star input.
export function StarInput({ value, onChange, disabled }) {
  return <div role="radiogroup" aria-label="Star rating" className="inline-flex gap-1">
    {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n === 1 ? '' : 's'}`}
      disabled={disabled} onClick={() => onChange(n)} className={`text-3xl leading-none ${n <= value ? 'text-amber-500' : 'text-slate-300'} hover:text-amber-400 disabled:opacity-50`}>
      &#9733;
    </button>)}
  </div>;
}
