'use client';
import { useToastMessage } from '../../lib/useToastMessage';
import { notify } from '../../lib/notify';
import { getSession } from '../../lib/session';
import { fileToDataUrl } from '../../lib/imageFile';
import ComplaintImages from '../../components/ComplaintImages';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

const CATEGORIES = [
  ['product_quality', 'Product quality'], ['wrong_or_missing_items', 'Wrong or missing items'], ['delivery', 'Delivery problem'],
  ['overcharging', 'Overcharging'], ['staff_behavior', 'Staff behavior'], ['fraud', 'Suspected fraud'], ['other', 'Other'],
];
const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800', in_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-700', dismissed: 'bg-slate-200 text-slate-700',
};
const MAX_IMAGES = 3;
const label = s => String(s).replace(/_/g, ' ');

function ComplaintsContent() {
  const router = useRouter();
  const storeId = useSearchParams().get('store') || '';
  const [store, setStore] = useState(null);
  const [orders, setOrders] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useToastMessage();
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState({ category: 'other', orderId: '', subject: '', description: '' });

  const headers = useCallback(() => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${getSession()?.token}` }), []);

  const loadComplaints = useCallback(() => {
    fetch('/api/v1/complaints?limit=50', { headers: headers() }).then(r => r.json()).then(d => {
      if (d.success) setComplaints(d.data.complaints || []);
      else setError(d.message || 'Could not load complaints.');
    }).catch(() => setError('Could not load complaints.'));
  }, [headers, setError]);

  useEffect(() => {
    const session = getSession();
    if (session?.user?.role !== 'customer') { router.push('/login'); return; }
    loadComplaints();
  }, [router, loadComplaints]);

  useEffect(() => {
    if (!storeId) { setStore(null); return; }
    fetch(`/api/v1/stores/${storeId}`).then(r => r.json()).then(d => setStore(d.success ? d.data : null)).catch(() => setStore(null));
    if (getSession()?.token) {
      fetch(`/api/v1/complaints/store/${storeId}/orders`, { headers: headers() }).then(r => r.json())
        .then(d => setOrders(d.success ? d.data.orders || [] : [])).catch(() => setOrders([]));
    }
  }, [storeId, headers]);

  const addImages = async e => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (images.length + files.length > MAX_IMAGES) { setError('You can attach up to 3 screenshots.'); return; }
    try {
      const added = await Promise.all(files.map(file => fileToDataUrl(file)));
      setImages(current => [...current, ...added]);
    } catch (err) {
      setError(err.message);
    }
  };

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/v1/complaints', {
        method: 'POST', headers: headers(),
        body: JSON.stringify({ businessId: storeId, ...form, orderId: form.orderId || undefined, images }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const detail = data.errors?.[0]?.msg || data.errors?.[0]?.message;
        throw new Error(detail || data.message || 'Could not submit complaint.');
      }
      notify('Complaint submitted. An admin will review it.', 'success');
      setForm({ category: 'other', orderId: '', subject: '', description: '' });
      setImages([]);
      loadComplaints();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white';

  return <main className="min-h-screen bg-[#f7f5ef] p-6 md:p-12 text-[#253027]">
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Complaints</h1>
      <p className="text-slate-500 mb-8">Report a problem with a store. Our admin team reviews every complaint.</p>

      {storeId ? <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-5 mb-10 space-y-4">
        <h2 className="text-lg font-semibold">New complaint about {store?.storeName || 'this store'}</h2>
        <label className="block text-sm">Category
          <select value={form.category} onChange={set('category')} className={`${input} mt-1`}>
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        {orders.length > 0 && <label className="block text-sm">Related order (optional)
          <select value={form.orderId} onChange={set('orderId')} className={`${input} mt-1`}>
            <option value="">Not about a specific order</option>
            {orders.map(o => <option key={o._id} value={o._id}>{o.orderId} - {new Date(o.createdAt).toLocaleDateString('en-PK')}</option>)}
          </select>
        </label>}
        <label className="block text-sm">Subject
          <input value={form.subject} onChange={set('subject')} required minLength={3} maxLength={120} className={`${input} mt-1`} placeholder="Short summary" />
        </label>
        <label className="block text-sm">Details
          <textarea value={form.description} onChange={set('description')} required minLength={10} maxLength={2000} rows={5} className={`${input} mt-1`} placeholder="What happened? (at least 10 characters)" />
        </label>
        <div className="text-sm">
          <span>Screenshots (optional, up to 3)</span>
          <div className="mt-2 flex gap-3 flex-wrap items-center">
            {images.map((src, i) => <div key={i} className="relative">
              <img src={src} alt={`Attachment ${i + 1}`} className="h-20 w-20 object-cover rounded-lg border border-slate-200" />
              <button type="button" aria-label={`Remove screenshot ${i + 1}`} onClick={() => setImages(list => list.filter((_, n) => n !== i))}
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white text-xs leading-6 text-center">x</button>
            </div>)}
            {images.length < MAX_IMAGES && <label className="h-20 w-20 flex items-center justify-center text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
              Add image
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={addImages} />
            </label>}
          </div>
        </div>
        <div className="flex gap-3">
          <button disabled={busy} className="bg-[#31543d] text-white px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-60">{busy ? 'Submitting...' : 'Submit complaint'}</button>
          <Link href="/complaints" className="px-5 py-2 text-sm text-slate-600">Cancel</Link>
        </div>
      </form> : <p className="bg-white border border-slate-200 rounded-xl p-4 mb-10 text-sm text-slate-600">
        To file a complaint, open the store page and choose <strong>Report this store</strong>. <Link href="/stores" className="text-[#31543d] underline">Browse stores</Link>
      </p>}

      <h2 className="text-xl font-semibold mb-4">My complaints</h2>
      {error && <p role="alert" className="text-red-600 mb-4">{error}</p>}
      {!error && complaints.length === 0 && <p>No complaints yet.</p>}
      <div className="space-y-4">{complaints.map(c => <article key={c._id} className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex justify-between gap-4 items-center">
          <strong>{c.complaintId}</strong>
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLE[c.status] || ''}`}>{label(c.status)}</span>
        </div>
        <p className="mt-2 font-medium">{c.subject}</p>
        <p className="text-sm text-slate-500">{c.business?.storeName || 'Store'} · {label(c.category)}{c.order?.orderId ? ` · Order ${c.order.orderId}` : ''} · {new Date(c.createdAt).toLocaleDateString('en-PK')}</p>
        <p className="mt-2 text-sm whitespace-pre-wrap">{c.description}</p>
        <ComplaintImages endpoint={`/api/v1/complaints/${c._id}/images`} count={c.imageCount} />
        {c.adminNote && <p className="mt-3 text-sm bg-[#f7f5ef] rounded-lg p-3"><strong>Admin response:</strong> {c.adminNote}</p>}
        <div className="mt-3">
          <Link href={`/complaints/${c._id}`} className="text-sm font-semibold text-[#31543d] underline">View details</Link>
        </div>
      </article>)}</div>
    </div>
  </main>;
}

export default function ComplaintsPage() {
  return <Suspense fallback={null}><ComplaintsContent /></Suspense>;
}
