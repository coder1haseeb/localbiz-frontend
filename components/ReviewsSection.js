'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getSession } from '../lib/session';
import { notify } from '../lib/notify';
import { RatingBadge, Stars, StarInput } from './StarRating';

const money = d => new Date(d).toLocaleDateString('en-PK');

function RatingForm({ title, initial, businessId, productId, onSaved }) {
  const [stars, setStars] = useState(initial?.stars || 0);
  const [comment, setComment] = useState(initial?.comment || '');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    if (!stars || busy) { if (!stars) notify('Choose a star rating first.', 'error'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/v1/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getSession()?.token}` },
        body: JSON.stringify({ businessId, productId: productId || undefined, stars, comment }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.errors?.[0]?.msg || data.message || 'Could not save your rating.');
      notify(data.message === 'Rating updated' ? 'Rating updated' : 'Thanks for your rating', 'success');
      onSaved?.();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return <form onSubmit={submit} className="bg-[#f7f5ef] border border-slate-200 rounded-xl p-4 space-y-3">
    <p className="font-semibold text-sm">{title}</p>
    <StarInput value={stars} onChange={setStars} disabled={busy} />
    <textarea value={comment} onChange={e => setComment(e.target.value)} maxLength={1000} rows={3} placeholder="Share details (optional)"
      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
    <button disabled={busy || !stars} className="bg-[#31543d] text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60">
      {busy ? 'Saving...' : initial ? 'Update rating' : 'Submit rating'}
    </button>
  </form>;
}

// Reviews list + (for eligible customers) rating form.
// kind: 'store' | 'product'.  Store view also lists purchased products the customer can rate.
export default function ReviewsSection({ kind, businessId, productId, className = '', onSummaryChange }) {
  const [data, setData] = useState({ rating: 0, totalReviews: 0, ratings: [], pagination: { currentPage: 1, totalPages: 1 } });
  const [eligibility, setEligibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const id = kind === 'store' ? businessId : productId;
  const onSummaryRef = useRef(onSummaryChange);
  onSummaryRef.current = onSummaryChange;

  const loadReviews = useCallback(async (page = 1, append = false) => {
    try {
      const res = await fetch(`/api/v1/ratings/${kind}/${id}?page=${page}&limit=10`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error();
      setData(prev => ({ ...json.data, ratings: append ? [...prev.ratings, ...json.data.ratings] : json.data.ratings }));
      if (!append) onSummaryRef.current?.({ rating: json.data.rating, totalReviews: json.data.totalReviews });
    } catch {
      notify('Could not load reviews.', 'error');
    } finally {
      setLoading(false);
    }
  }, [kind, id]);

  const loadEligibility = useCallback(async () => {
    const session = getSession();
    setRole(session?.user?.role || null);
    if (session?.user?.role !== 'customer' || !businessId) { setEligibility(null); return; }
    try {
      const res = await fetch(`/api/v1/ratings/eligibility?businessId=${businessId}`, { headers: { Authorization: `Bearer ${session.token}` } });
      const json = await res.json();
      setEligibility(res.ok && json.success ? json.data : null);
    } catch { setEligibility(null); }
  }, [businessId]);

  useEffect(() => { if (id) loadReviews(); }, [id, loadReviews]);
  useEffect(() => { loadEligibility(); }, [loadEligibility]);

  const saved = () => { loadReviews(); loadEligibility(); };

  const remove = async review => {
    if (!window.confirm('Remove this review permanently?')) return;
    const res = await fetch(`/api/v1/ratings/${review._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${getSession()?.token}` } });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) { notify('Review removed', 'success'); loadReviews(); } else notify(json.message || 'Could not remove review.', 'error');
  };

  const myProduct = kind === 'product' ? eligibility?.products?.find(p => p._id === productId) : null;
  const rateableProducts = kind === 'store' ? (eligibility?.products || []) : [];

  return <section aria-labelledby={`reviews-${kind}`} className={`space-y-5 ${className}`}>
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <h2 id={`reviews-${kind}`} className="text-xl font-bold">Ratings and reviews</h2>
      <RatingBadge rating={data.rating} count={data.totalReviews} className="text-sm" />
    </div>

    {role === 'customer' && eligibility && kind === 'store' && (eligibility.canRateStore
      ? <RatingForm key={`s-${eligibility.myStoreRating?.stars || 0}`} title={eligibility.myStoreRating ? 'Your store rating' : 'Rate this store'}
        initial={eligibility.myStoreRating} businessId={businessId} onSaved={saved} />
      : <p className="text-sm text-slate-500">You can rate this store after you have a paid or delivered order from it.</p>)}

    {kind === 'product' && role === 'customer' && eligibility && (myProduct
      ? <RatingForm key={`p-${myProduct.myRating?.stars || 0}`} title={myProduct.myRating ? 'Your product rating' : 'Rate this product'}
        initial={myProduct.myRating} businessId={businessId} productId={productId} onSaved={saved} />
      : <p className="text-sm text-slate-500">You can rate this product after an order containing it is paid or delivered.</p>)}

    {rateableProducts.length > 0 && <details className="bg-white border border-slate-200 rounded-xl p-4">
      <summary className="cursor-pointer font-semibold text-sm">Rate products you bought here ({rateableProducts.length})</summary>
      <div className="mt-3 space-y-3">{rateableProducts.map(p => <RatingForm key={`${p._id}-${p.myRating?.stars || 0}`} title={p.name}
        initial={p.myRating} businessId={businessId} productId={p._id} onSaved={saved} />)}</div>
    </details>}

    {loading ? <p className="text-sm text-slate-500">Loading reviews...</p>
      : data.ratings.length === 0 ? <p className="text-sm text-slate-500">No reviews yet.</p>
      : <ul className="space-y-3">{data.ratings.map(r => <li key={r._id} className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Stars value={r.stars} /><strong className="text-sm">{r.customerName}</strong></div>
          <span className="text-xs text-slate-500">{money(r.createdAt)}</span>
        </div>
        {r.product && kind === 'store' && <p className="text-xs text-slate-500 mt-1">On product: <Link className="underline" href={`/product/${r.product._id}`}>{r.product.name}</Link></p>}
        {r.comment && <p className="mt-2 text-sm whitespace-pre-wrap">{r.comment}</p>}
        {role === 'super_admin' && <button type="button" onClick={() => remove(r)} className="mt-2 text-xs font-semibold text-red-600">Remove review</button>}
      </li>)}</ul>}

    {data.pagination.currentPage < data.pagination.totalPages &&
      <button type="button" onClick={() => loadReviews(data.pagination.currentPage + 1, true)} className="text-sm font-semibold underline">Load more reviews</button>}
  </section>;
}
