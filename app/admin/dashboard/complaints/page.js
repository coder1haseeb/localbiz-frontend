'use client';
import { notify } from '../../../../lib/notify';
import { clearSession } from '../../../../lib/session.js';
import ComplaintImages from '../../../../components/ComplaintImages';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const STATUSES = ['open', 'in_review', 'resolved', 'rejected', 'dismissed'];
const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800', in_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-700', dismissed: 'bg-slate-200 text-slate-700',
};
const label = s => String(s).replace(/_/g, ' ');

export default function AdminComplaintsPage() {
  const router = useRouter();
  const [complaints, setComplaints] = useState([]);
  const [summary, setSummary] = useState({});
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [draft, setDraft] = useState({ status: 'open', adminNote: '' });
  const [saving, setSaving] = useState(false);

  const fetchComplaints = useCallback(async () => {
    const token = localStorage.getItem('authToken');
    if (!token) { router.push('/admin/login'); return; }
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filter) params.set('status', filter);
      const res = await fetch(`/api/v1/admin/complaints?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) { setComplaints(data.data.complaints || []); setSummary(data.data.summary || {}); }
      else notify(data.message || 'Could not load complaints.');
    } catch {
      notify('Could not load complaints.');
    } finally {
      setLoading(false);
    }
  }, [router, filter]);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user?.role !== 'super_admin') { router.push('/admin/login'); return; }
    fetchComplaints();
  }, [fetchComplaints, router]);

  const open = c => { setActive(c); setDraft({ status: c.status, adminNote: c.adminNote || '' }); };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/complaints/${active._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('authToken')}` },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Update failed');
      notify('Complaint updated', 'success');
      setActive(null);
      fetchComplaints();
    } catch (err) {
      notify(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { clearSession(); router.push('/admin/login'); };
  const navCls = 'flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg font-semibold';
  const item = (href, icon, text) => <Link href={href} className={navCls}><span className="material-symbols-outlined">{icon}</span><span>{text}</span></Link>;

  return (
    <div className="min-h-screen bg-[#f7f5ef]">
      <div className="flex">
        <aside className="admin-sidebar w-72 fixed left-0 top-0 h-screen bg-[#efeee7] flex flex-col p-4 z-40">
          <div className="px-3 py-6"><h1 className="text-lg font-bold text-[#253027] leading-none">LocalBiz</h1><p className="text-[11px] text-slate-500">Super Admin</p></div>
          <nav className="flex-1 space-y-1 mt-2 text-sm overflow-y-auto">
            {item('/admin/dashboard', 'domain_verification', 'Store Approvals')}
            {item('/admin/dashboard/users', 'group', 'Users')}
            {item('/admin/dashboard/categories', 'category', 'Categories')}
            <div className="flex items-center gap-3 px-4 py-3 bg-white text-red-600 shadow-sm rounded-lg font-semibold"><span className="material-symbols-outlined">report</span><span>Complaints</span></div>
            {item('/admin/dashboard/reports', 'insights', 'Reports')}
            {item('/admin/dashboard/recommendations', 'model_training', 'AI Recommendations')}
            {item('/notifications', 'notifications', 'Notifications')}
          </nav>
          <button onClick={handleLogout} className="flex items-center gap-3 w-full py-3 px-4 text-red-500 font-bold text-sm hover:bg-red-50 rounded-lg"><span className="material-symbols-outlined">logout</span>Logout</button>
        </aside>

        <main className="ml-72 min-w-0 flex-1 p-8">
          <h1 className="text-3xl font-bold text-[#253027] mb-2">Complaints</h1>
          <p className="text-slate-500 mb-6">Customer complaints about stores</p>

          <div className="flex gap-2 mb-6 flex-wrap">
            {['', ...STATUSES].map(s => <button key={s || 'all'} onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${filter === s ? 'bg-red-500 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
              {s ? `${label(s)} (${summary[s] ?? 0})` : 'All'}</button>)}
          </div>

          {loading ? <div className="rounded-2xl p-16 text-center"><div className="animate-spin w-10 h-10 border-4 border-slate-200 border-t-red-500 rounded-full mx-auto" /></div>
            : complaints.length === 0 ? <p className="text-slate-500">No complaints found.</p>
            : <div className="space-y-4">{complaints.map(c => <article key={c._id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex justify-between gap-4 items-center">
                <div><strong>{c.complaintId}</strong> <span className="text-slate-500 text-sm">· {new Date(c.createdAt).toLocaleString('en-PK')}</span></div>
                <div className="flex items-center gap-2 flex-wrap">
                  {c.businessContacted && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Business contacted</span>}
                  {c.storeSuspendedByComplaint && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">Store suspended</span>}
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLE[c.status]}`}>{label(c.status)}</span>
                </div>
              </div>
              <p className="mt-2 font-medium">{c.subject}</p>
              <p className="text-sm text-slate-500">
                Store: <Link className="underline" href={`/store/${c.business?._id}`}>{c.business?.storeName || 'Deleted store'}</Link>
                {' '}· By {c.customer?.fullName || 'Unknown'} ({c.customer?.email || 'no email'}) · {label(c.category)}{c.order?.orderId ? ` · Order ${c.order.orderId}` : ''}
              </p>
              <p className="mt-2 text-sm whitespace-pre-wrap">{c.description}</p>
              <ComplaintImages endpoint={`/api/v1/admin/complaints/${c._id}/images`} count={c.imageCount} />
              {c.adminNote && <p className="mt-3 text-sm bg-[#f7f5ef] rounded-lg p-3"><strong>Note:</strong> {c.adminNote}</p>}
              <div className="mt-3 flex items-center gap-4">
                <Link href={`/admin/dashboard/complaints/${c._id}`} className="text-sm font-semibold text-[#31543d] underline">View details &amp; investigate</Link>
                <button onClick={() => open(c)} className="text-sm font-semibold text-red-600">Quick review</button>
              </div>
            </article>)}</div>}
        </main>
      </div>

      {active && <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div className="bg-white rounded-2xl p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
          <h2 className="text-lg font-bold">Review {active.complaintId}</h2>
          <label className="block text-sm">Status
            <select value={draft.status} onChange={e => setDraft(d => ({ ...d, status: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 mt-1 capitalize">
              {STATUSES.map(s => <option key={s} value={s}>{label(s)}</option>)}
            </select>
          </label>
          <label className="block text-sm">Response to customer
            <textarea value={draft.adminNote} maxLength={2000} rows={4} onChange={e => setDraft(d => ({ ...d, adminNote: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 mt-1" />
          </label>
          <div className="flex justify-end gap-3">
            <button onClick={() => setActive(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
            <button onClick={save} disabled={saving} className="px-5 py-2 text-sm font-semibold bg-red-500 text-white rounded-lg disabled:opacity-60">{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </div>
      </div>}
    </div>
  );
}
