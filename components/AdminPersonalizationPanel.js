'use client';
import { useToastMessage } from '../lib/useToastMessage';

import { useEffect, useState } from 'react';
import { getSession } from '../lib/session';

const dateText = value => value ? new Date(value).toLocaleString() : 'No activity';
const actions = { search: 'Searched', view: 'Viewed', add_to_cart: 'Added to cart', purchase: 'Purchase recorded' };

function Stats({ values, overall = false }) {
  const entries = [
    ...(overall ? [['usersWithActivity', 'Users with activity']] : []),
    ['recommendationRequests', 'Recommendation requests'], ['searches', 'Searches'],
    ['views', 'Product views'], ['cartAdditions', 'Cart additions'], ['purchases', 'Purchase events'],
  ];
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
    {entries.map(([key, label]) => <div key={key} className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-[#31543d]">{Number(values?.[key] || 0).toLocaleString()}</p>
    </div>)}
  </div>;
}

async function readData(path, signal) {
  const session = getSession();
  if (session?.user?.role !== 'super_admin') throw new Error('Sign in as a super admin to view customer insights.');
  const response = await fetch(path, { headers: { Authorization: `Bearer ${session.token}` }, cache: 'no-store', signal });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message || 'Could not load customer insights.');
  return result.data;
}

export default function AdminPersonalizationPanel({ refresh = 0 }) {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useToastMessage();
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [retry, setRetry] = useState(0);
  const [detailRefresh, setDetailRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    readData(`/api/v1/admin/recommendations/customers?${new URLSearchParams({ search, page: String(page) })}`, controller.signal)
      .then(data => { if (!controller.signal.aborted) setOverview(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [search, page, refresh, retry]);

  useEffect(() => {
    if (!selectedId) { setDetail(null); setDetailError(''); return; }
    const controller = new AbortController();
    setDetail(null);
    setDetailLoading(true);
    setDetailError('');
    readData(`/api/v1/admin/recommendations/customers/${selectedId}`, controller.signal)
      .then(data => { if (!controller.signal.aborted) setDetail(data); })
      .catch(err => { if (!controller.signal.aborted) setDetailError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [selectedId, refresh, detailRefresh]);

  return <section className="space-y-5" aria-label="Personalized recommendation insights">
    <div><h2 className="text-2xl font-bold">Customer recommendation insights</h2>
      <p className="mt-1 text-sm text-slate-600">Activity over the last 90 days. Counts represent recorded actions, not unique products or completed deliveries.</p></div>
    {overview && <Stats overall values={overview.summary} />}
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <form role="search" onSubmit={event => { event.preventDefault(); setSearch(input.trim()); setPage(1); setSelectedId(''); setRetry(value => value + 1); }} className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 text-sm font-semibold">Find a customer by name or email
          <input type="search" maxLength={160} value={input} onChange={event => setInput(event.target.value)} placeholder="Customer name or email" className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
        </label>
        <button type="submit" className="rounded-lg bg-[#31543d] px-5 py-2.5 text-sm font-semibold text-white">Search</button>
        {search && <button type="button" onClick={() => { setInput(''); setSearch(''); setPage(1); setSelectedId(''); }} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Clear</button>}
      </form>
      {loading ? <p role="status" className="py-8 text-center text-sm text-slate-500">Loading customers…</p>
        : error ? <div role="alert" className="py-6 text-sm text-red-700">{error} <button type="button" onClick={() => setRetry(value => value + 1)} className="font-semibold underline">Try again</button></div>
        : !overview?.users?.length ? <p className="py-8 text-center text-sm text-slate-500">No customers match this search.</p>
        : <>
          <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-3 pr-4">Customer</th><th>Searches</th><th>Views</th><th>Cart adds</th><th>Purchases</th><th>Last activity</th><th>Preview</th></tr></thead>
            <tbody>{overview.users.map(user => <tr key={user._id} className={`border-b last:border-0 ${selectedId === user._id ? 'bg-green-50' : ''}`}>
              <td className="max-w-xs break-words py-4 pr-4"><strong className="block">{user.fullName}</strong><span className="text-xs text-slate-500">{user.email}</span>{user.isActive === false && <span className="ml-2 text-xs text-red-700">Suspended</span>}</td>
              <td>{user.stats.searches}</td><td>{user.stats.views}</td><td>{user.stats.cartAdditions}</td><td>{user.stats.purchases}</td><td className="pr-3 text-xs text-slate-500">{dateText(user.stats.lastActivity)}</td>
              <td><button type="button" aria-pressed={selectedId === user._id} onClick={() => setSelectedId(user._id)} className="rounded-lg border border-[#31543d] px-3 py-2 text-xs font-semibold text-[#31543d]">View insights</button></td>
            </tr>)}</tbody>
          </table></div>
          <nav aria-label="Customer insight pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
            <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button>
            <span>{overview.pagination.total} customers · Page {page} of {Math.max(1, overview.pagination.totalPages)}</span>
            <button type="button" disabled={page >= overview.pagination.totalPages} onClick={() => setPage(value => value + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button>
          </nav>
        </>}
    </div>
    {detailLoading && selectedId && <p role="status" className="rounded-lg bg-white p-6 text-sm text-slate-500">Generating read-only customer preview…</p>}
    {detailError && selectedId && <p role="alert" className="rounded-lg bg-red-50 p-5 text-sm text-red-700">{detailError} <button type="button" onClick={() => setDetailRefresh(value => value + 1)} className="font-semibold underline">Try again</button></p>}
    {detail && !detailLoading && <div className="space-y-5 rounded-xl border border-[#31543d] bg-[#f0f4ed] p-5">
      <header className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-bold">{detail.customer.fullName}</h3><p className="mt-1 break-all text-sm text-slate-600">{detail.customer.email} · {detail.customer.city}</p></div>
        <button type="button" onClick={() => setDetailRefresh(value => value + 1)} className="rounded-lg border border-[#31543d] px-4 py-2 text-sm font-semibold">Refresh preview</button></header>
      <Stats values={detail.stats} />
      <div className="grid gap-4 md:grid-cols-2">{[['categories', 'Preferred categories'], ['stores', 'Preferred stores']].map(([key, title]) => <div key={key} className="rounded-lg bg-white p-4"><h4 className="font-bold">{title}</h4>
        <p className="mt-1 text-xs text-slate-500">Based on views, cart additions and purchases in the ranking history (up to 1,000 recent actions). Store visits alone are not tracked.</p>
        {detail.preferences[key].length ? <ul className="mt-3 space-y-2 text-sm">{detail.preferences[key].map(item => <li key={item.name}>{item.name}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No product activity yet. Searches can still personalize the preview.</p>}
      </div>)}</div>
      <div className="rounded-lg bg-white p-5">
        <h4 className="text-lg font-bold">Current recommendations</h4>
        <p className="mt-1 text-sm text-slate-600">{detail.preview.model === 'lightgbm' ? 'LightGBM ranking' : 'Hybrid ranking'} · {detail.preview.total} matching products · Generated {dateText(detail.preview.generatedAt)}</p>
        <p className="mt-2 text-xs font-semibold text-[#31543d]">Read-only preview: does not record impressions, actions, or training feedback. The first 5 products are the Home suggestions.</p>
        {!detail.preview.products.length ? <p className="mt-5 text-sm text-slate-500">No matching recommendations for this customer’s current interests.</p>
          : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-3 pr-3">Rank</th><th>Product / store</th><th>Price</th><th>Why recommended</th></tr></thead>
            <tbody>{detail.preview.products.map(product => <tr key={product.id} className="border-b last:border-0">
              <td className="py-4 pr-3 font-bold">#{product.rank}</td><td className="max-w-xs py-4 pr-4"><strong>{product.name}</strong><p className="text-xs text-slate-500">{product.store}{product.category ? ` · ${product.category}` : ''}</p></td>
              <td className="whitespace-nowrap pr-4">Rs. {Number(product.price || 0).toLocaleString()}</td>
              <td className="max-w-xs"><ul className="space-y-1 text-xs text-slate-600">{product.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul></td>
            </tr>)}</tbody>
          </table><p className="mt-3 text-xs text-slate-500">Showing the first {detail.preview.products.length} recommendations.</p></div>}
      </div>
      <div className="rounded-lg bg-white p-5"><h4 className="font-bold">Recent activity</h4><p className="mt-1 text-xs text-slate-500">Latest 30 recorded actions within the last 90 days.</p>
        {!detail.recentActivity.length ? <p className="mt-4 text-sm text-slate-500">No activity recorded yet.</p> : <ul className="mt-4 divide-y divide-slate-100">{detail.recentActivity.map(event => <li key={event.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"><div><strong>{actions[event.type] || event.type}</strong> {event.query ? `“${event.query}”` : event.product}{event.store && <p className="text-xs text-slate-500">{event.store}</p>}</div><time className="text-xs text-slate-500">{dateText(event.at)}</time></li>)}</ul>}
      </div>
    </div>}
  </section>;
}
