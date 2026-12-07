'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { clearSession } from '../../../../../lib/session.js';
import ComplaintDetailView from '../../../../../components/ComplaintDetailView';

export default function AdminComplaintDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token || user?.role !== 'super_admin') {
      router.push('/admin/login');
      return;
    }
    setReady(true);
  }, [router]);

  const handleLogout = () => {
    clearSession();
    router.push('/admin/login');
  };

  const navCls = 'flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] rounded-lg font-semibold';
  const item = (href, icon, text) => (
    <Link href={href} className={navCls}>
      <span className="material-symbols-outlined">{icon}</span>
      <span>{text}</span>
    </Link>
  );

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-[#f7f5ef]">
      <div className="flex">
        <aside className="admin-sidebar w-72 fixed left-0 top-0 h-screen bg-[#efeee7] flex flex-col p-4 z-40">
          <div className="px-3 py-6">
            <h1 className="text-lg font-bold text-[#253027] leading-none">LocalBiz</h1>
            <p className="text-[11px] text-slate-500">Super Admin</p>
          </div>
          <nav className="flex-1 space-y-1 mt-2 text-sm overflow-y-auto">
            {item('/admin/dashboard', 'domain_verification', 'Store Approvals')}
            {item('/admin/dashboard/users', 'group', 'Users')}
            {item('/admin/dashboard/categories', 'category', 'Categories')}
            <Link href="/admin/dashboard/complaints" className="flex items-center gap-3 px-4 py-3 bg-white text-red-600 shadow-sm rounded-lg font-semibold">
              <span className="material-symbols-outlined">report</span>
              <span>Complaints</span>
            </Link>
            {item('/admin/dashboard/reports', 'insights', 'Reports')}
            {item('/admin/dashboard/recommendations', 'model_training', 'AI Recommendations')}
            {item('/notifications', 'notifications', 'Notifications')}
          </nav>
          <button onClick={handleLogout} className="flex items-center gap-3 w-full py-3 px-4 text-red-500 font-bold text-sm hover:bg-red-50 rounded-lg">
            <span className="material-symbols-outlined">logout</span>Logout
          </button>
        </aside>

        <main className="ml-72 min-w-0 flex-1 p-8">
          <ComplaintDetailView
            complaintId={id}
            role="super_admin"
            backHref="/admin/dashboard/complaints"
            backLabel="Back to all complaints"
          />
        </main>
      </div>
    </div>
  );
}
