'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { notify } from '../../../lib/notify';
import { clearSession } from '../../../lib/session.js';

const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800',
  in_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-700',
  dismissed: 'bg-slate-200 text-slate-700',
};
const label = (s) => String(s || '').replace(/_/g, ' ');

export default function BusinessComplaintsPage() {
  const router = useRouter();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = localStorage.getItem('authToken');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token || user?.role !== 'business_admin') {
      router.push('/login');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/v1/business/complaints?limit=50', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.success) setComplaints(data.data.complaints || []);
      else notify(data.message || 'Could not load complaints.', 'error');
    } catch {
      notify('Could not load complaints.', 'error');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const handleLogout = () => {
    clearSession();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen bg-[#f7f5ef]">
      <aside className="h-screen w-72 fixed left-0 top-0 bg-[#efeee7] flex flex-col p-4 space-y-2 font-[var(--font-body-face)] text-[13px] font-medium z-40">
        <div className="flex items-center gap-3 px-3 py-6 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#31543d] to-[#a96b4e] flex items-center justify-center text-white">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>diamond</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#253027] leading-none">LocalBiz</h1>
            <p className="text-[11px] text-slate-500 font-normal">Business Admin</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">inventory_2</span><span>Products</span></Link>
          <Link href="/dashboard/orders" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">shopping_bag</span><span>Orders</span></Link>
          <Link href="/dashboard/inventory" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">warehouse</span><span>Inventory</span></Link>
          <Link href="/dashboard/returns" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">assignment_return</span><span>Returns</span></Link>
          <div className="flex items-center gap-3 px-4 py-3 bg-white text-[#31543d] shadow-sm rounded-lg font-semibold"><span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>report</span><span>Complaints</span></div>
          <Link href="/dashboard/analytics" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">bar_chart</span><span>Analytics</span></Link>
          <Link href="/dashboard/profile" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">storefront</span><span>Store Profile</span></Link>
          <Link href="/notifications" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">notifications</span><span>Notifications</span></Link>
          <Link href="/" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg"><span className="material-symbols-outlined">storefront</span><span>Public site</span></Link>
        </nav>
        <button onClick={handleLogout} className="flex items-center gap-3 w-full py-3 px-4 text-red-500 font-bold text-sm hover:bg-red-50 rounded-lg">
          <span className="material-symbols-outlined">logout</span>Logout
        </button>
      </aside>

      <main className="ml-72 flex-1 p-8 text-[#253027]">
        <h1 className="text-3xl font-bold mb-2">Complaints &amp; Admin Inquiries</h1>
        <p className="text-slate-500 mb-6">Only complaints that an administrator has opened for investigation with your store appear here.</p>

        {loading ? (
          <div className="rounded-2xl p-16 text-center"><div className="animate-spin w-10 h-10 border-4 border-slate-200 border-t-[#31543d] rounded-full mx-auto" /></div>
        ) : complaints.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-400" aria-hidden="true">verified_user</span>
            <p className="mt-2 font-semibold">No admin inquiries or complaints right now.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((c) => (
              <article key={c._id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <div className="flex justify-between gap-4 items-center">
                  <strong>{c.complaintId}</strong>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_STYLE[c.status] || ''}`}>{label(c.status)}</span>
                </div>
                <p className="font-semibold">{c.subject}</p>
                <p className="text-sm text-slate-500">
                  By {c.customer?.fullName || 'Customer'} · {label(c.category)}{c.order?.orderId ? ` · Order ${c.order.orderId}` : ''} · {new Date(c.createdAt).toLocaleDateString('en-PK')}
                </p>
                <Link href={`/dashboard/complaints/${c._id}`} className="inline-block pt-1 text-sm font-semibold text-[#31543d] underline">
                  Open detail &amp; reply to Admin
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
