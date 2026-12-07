'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { notify } from '../lib/notify';
import ComplaintImages from './ComplaintImages';

const STATUSES = ['open', 'in_review', 'resolved', 'rejected', 'dismissed'];
const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800',
  in_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-700',
  dismissed: 'bg-slate-200 text-slate-700',
};
const label = (s) => String(s || '').replace(/_/g, ' ');

export default function ComplaintDetailView({ complaintId, role, backHref, backLabel }) {
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin review state
  const [draft, setDraft] = useState({ status: 'open', adminNote: '' });
  const [saving, setSaving] = useState(false);

  // Store suspension state
  const [showSuspend, setShowSuspend] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspending, setSuspending] = useState(false);

  // Investigation chat state
  const [contactMsg, setContactMsg] = useState('');
  const [chatMsg, setChatMsg] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const detailEndpoint =
    role === 'super_admin'
      ? `/api/v1/admin/complaints/${complaintId}`
      : role === 'business_admin'
      ? `/api/v1/business/complaints/${complaintId}`
      : `/api/v1/complaints/${complaintId}`;

  const imagesEndpoint = `${detailEndpoint}/images`;

  const load = useCallback(async () => {
    if (!complaintId) return;
    const token = localStorage.getItem('authToken');
    if (!token) return;
    try {
      const res = await fetch(detailEndpoint, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Complaint not found');
      setComplaint(data.data);
      setDraft({ status: data.data.status, adminNote: data.data.adminNote || '' });
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load complaint.');
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  }, [complaintId, detailEndpoint]);

  useEffect(() => {
    load();
  }, [load]);

  const saveDecision = async (overrideStatus) => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = overrideStatus ? { ...draft, status: overrideStatus } : draft;
      const res = await fetch(`/api/v1/admin/complaints/${complaintId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Update failed');
      notify(overrideStatus === 'rejected' ? 'Complaint rejected' : 'Complaint updated', 'success');
      await load();
    } catch (err) {
      notify(err.message || 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const contactBusiness = async (e) => {
    e.preventDefault();
    if (sendingChat || contactMsg.trim().length < 3) return;
    setSendingChat(true);
    try {
      const res = await fetch(`/api/v1/admin/complaints/${complaintId}/contact-business`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify({ message: contactMsg.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const msg = data.errors?.[0]?.msg || data.message || 'Could not contact business.';
        throw new Error(msg);
      }
      notify('Business contacted via notification and email', 'success');
      setContactMsg('');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSendingChat(false);
    }
  };

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (sendingChat || !chatMsg.trim()) return;
    setSendingChat(true);
    const chatUrl =
      role === 'super_admin'
        ? `/api/v1/admin/complaints/${complaintId}/messages`
        : `/api/v1/business/complaints/${complaintId}/messages`;
    try {
      const res = await fetch(chatUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify({ message: chatMsg.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.errors?.[0]?.msg || data.message || 'Could not send message.');
      notify('Message sent', 'success');
      setChatMsg('');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSendingChat(false);
    }
  };

  const suspendStore = async () => {
    if (suspending) return;
    setSuspending(true);
    try {
      const res = await fetch(`/api/v1/admin/complaints/${complaintId}/suspend-store`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify({ reason: suspendReason.trim(), adminNote: draft.adminNote }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Could not suspend store.');
      notify('Store suspended and owner notified', 'success');
      setShowSuspend(false);
      setSuspendReason('');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSuspending(false);
    }
  };

  const reactivateStore = async () => {
    if (!complaint?.business?._id || suspending) return;
    setSuspending(true);
    try {
      const res = await fetch(`/api/v1/admin/businesses/${complaint.business._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: JSON.stringify({ isActive: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Could not reactivate store.');
      notify('Store reactivated', 'success');
      await load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSuspending(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl p-16 text-center">
        <div className="animate-spin w-10 h-10 border-4 border-slate-200 border-t-[#31543d] rounded-full mx-auto" />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="max-w-3xl mx-auto">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#31543d] hover:underline">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
          {backLabel}
        </Link>
        <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <span className="material-symbols-outlined text-4xl text-slate-400" aria-hidden="true">report_off</span>
          <h1 className="mt-2 text-xl font-bold text-[#253027]">Complaint unavailable</h1>
          <p className="mt-1 text-sm text-slate-500">{error || 'This complaint could not be found.'}</p>
        </div>
      </div>
    );
  }

  const chat = complaint.businessChat || [];
  const storeActive = complaint.business?.isActive !== false;

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-[#253027]">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#31543d] hover:underline">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
        {backLabel}
      </Link>

      {/* Main complaint card */}
      <article className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{complaint.complaintId}</p>
            <h1 className="text-2xl font-bold mt-1">{complaint.subject}</h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {complaint.storeSuspendedByComplaint && (
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">Store suspended</span>
            )}
            <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_STYLE[complaint.status] || 'bg-slate-100 text-slate-700'}`}>
              {label(complaint.status)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-[#f7f5ef] rounded-xl p-4">
          <div>
            <span className="text-xs text-slate-500 block">Store</span>
            <span className="font-semibold">
              {complaint.business?._id ? (
                <Link href={`/store/${complaint.business._id}`} className="underline">{complaint.business.storeName}</Link>
              ) : (
                complaint.business?.storeName || 'Deleted store'
              )}
            </span>
            {complaint.business && (
              <span className={`ml-2 text-xs font-semibold ${storeActive ? 'text-emerald-700' : 'text-red-600'}`}>
                ({storeActive ? 'Active' : 'Suspended'})
              </span>
            )}
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Category &amp; Filed</span>
            <span className="font-semibold capitalize">{label(complaint.category)}</span>
            <span className="text-slate-500"> · {new Date(complaint.createdAt).toLocaleString('en-PK')}</span>
          </div>
          {complaint.customer && (
            <div>
              <span className="text-xs text-slate-500 block">Customer</span>
              <span className="font-semibold">{complaint.customer.fullName || 'Customer'}</span>
              {role === 'super_admin' && complaint.customer.email && (
                <span className="text-slate-500"> ({complaint.customer.email}{complaint.customer.phone ? ` · ${complaint.customer.phone}` : ''})</span>
              )}
            </div>
          )}
          {complaint.order && (
            <div>
              <span className="text-xs text-slate-500 block">Related Order</span>
              {role === 'customer' ? (
                <Link href={`/orders/${complaint.order._id}`} className="font-semibold text-[#31543d] underline">
                  {complaint.order.orderId}
                </Link>
              ) : (
                <span className="font-semibold">{complaint.order.orderId}</span>
              )}
              {complaint.order.status && <span className="text-slate-500 capitalize"> ({label(complaint.order.status)})</span>}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Complaint Details</h2>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{complaint.description}</p>
        </div>

        <ComplaintImages endpoint={imagesEndpoint} count={complaint.imageCount} />

        {complaint.adminNote && (
          <div className="bg-[#f7f5ef] border border-slate-200 rounded-xl p-4 text-sm">
            <strong className="block mb-1">Admin Response</strong>
            <p className="whitespace-pre-wrap">{complaint.adminNote}</p>
          </div>
        )}
      </article>

      {/* Admin Decision & Store Suspension Controls */}
      {role === 'super_admin' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-lg font-bold">Admin Review &amp; Actions</h2>
            {complaint.business?._id && (
              storeActive ? (
                <button
                  type="button"
                  onClick={() => setShowSuspend((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">block</span>
                  Suspend Store
                </button>
              ) : (
                <button
                  type="button"
                  disabled={suspending}
                  onClick={reactivateStore}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
                  {suspending ? 'Updating...' : 'Reactivate Store'}
                </button>
              )
            )}
          </div>

          {showSuspend && storeActive && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
              <p className="text-sm font-semibold text-red-800">
                Suspend {complaint.business?.storeName}? The store and its products will be hidden from customers, and the owner will be notified by notification and email.
              </p>
              <textarea
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                maxLength={1000}
                rows={2}
                placeholder="Reason for suspension (optional, sent to store owner)"
                className="w-full border border-red-200 rounded-lg px-3 py-2 text-sm bg-white"
              />
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setShowSuspend(false)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
                <button
                  type="button"
                  disabled={suspending}
                  onClick={suspendStore}
                  className="px-4 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60"
                >
                  {suspending ? 'Suspending...' : 'Confirm Store Suspension'}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block text-sm">
              Status
              <select
                value={draft.status}
                onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 mt-1 capitalize bg-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{label(s)}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm md:col-span-2">
              Response to Customer
              <textarea
                value={draft.adminNote}
                maxLength={2000}
                rows={3}
                onChange={(e) => setDraft((d) => ({ ...d, adminNote: e.target.value }))}
                placeholder="Write a note for the customer..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 mt-1 bg-white"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 flex-wrap">
            <button
              type="button"
              disabled={saving}
              onClick={() => saveDecision('rejected')}
              className="px-4 py-2 text-sm font-semibold border border-red-200 text-red-700 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-60"
            >
              Reject Complaint
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveDecision()}
              className="px-5 py-2 text-sm font-semibold bg-[#31543d] text-white rounded-lg hover:opacity-95 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Decision'}
            </button>
          </div>
        </section>
      )}

      {/* Investigation Chat (Admin & Contacted Business Owner only — hidden from Customer) */}
      {(role === 'super_admin' || role === 'business_admin') && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-lg font-bold">Store Investigation Chat</h2>
              <p className="text-xs text-slate-500">
                {role === 'super_admin'
                  ? complaint.businessContacted
                    ? 'Private discussion between Admin and the Store Owner.'
                    : 'The store owner cannot see this complaint yet. Contact them to start an investigation.'
                  : 'Private discussion between you and LocalBiz Administration.'}
              </p>
            </div>
            {(role === 'business_admin' || complaint.businessContacted) && (
              <button
                type="button"
                onClick={load}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#31543d] hover:underline"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
                Refresh
              </button>
            )}
          </div>

          {role === 'super_admin' && !complaint.businessContacted ? (
            <form onSubmit={contactBusiness} className="bg-[#f7f5ef] border border-slate-200 rounded-xl p-4 space-y-3">
              <p className="text-sm text-slate-700">
                Opening a chat will make this complaint visible to <strong>{complaint.business?.storeName || 'the store'}</strong> and send them an in-app notification and email.
              </p>
              <textarea
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                required
                minLength={3}
                maxLength={2000}
                rows={3}
                placeholder="Write your initial inquiry to the store owner (at least 3 characters)..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
              />
              <button
                type="submit"
                disabled={sendingChat || contactMsg.trim().length < 3}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#31543d] text-white text-sm font-semibold rounded-lg disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">mail</span>
                {sendingChat ? 'Contacting...' : 'Contact Business & Open Chat'}
              </button>
            </form>
          ) : (
            <>
              <div className="space-y-3 max-h-96 overflow-y-auto bg-[#f7f5ef] rounded-xl p-4">
                {chat.length === 0 ? (
                  <p className="text-sm text-slate-500">No messages yet.</p>
                ) : (
                  chat.map((m, idx) => {
                    const mine = m.senderRole === role;
                    return (
                      <div key={m._id || idx} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${mine ? 'bg-[#31543d] text-white' : 'bg-white border border-slate-200 text-[#253027]'}`}>
                          <p className={`text-[11px] font-semibold mb-1 ${mine ? 'text-white/80' : 'text-slate-500'}`}>
                            {m.senderRole === 'super_admin' ? 'LocalBiz Admin' : m.senderName || 'Store Owner'} · {new Date(m.createdAt).toLocaleString('en-PK')}
                          </p>
                          <p className="whitespace-pre-wrap">{m.message}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={sendChatMessage} className="flex gap-2">
                <input
                  value={chatMsg}
                  onChange={(e) => setChatMsg(e.target.value)}
                  maxLength={2000}
                  placeholder={role === 'super_admin' ? 'Message the store owner...' : 'Reply to LocalBiz Admin...'}
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatMsg.trim()}
                  className="px-4 py-2 bg-[#31543d] text-white text-sm font-semibold rounded-lg disabled:opacity-60"
                >
                  {sendingChat ? 'Sending...' : 'Send'}
                </button>
              </form>
            </>
          )}
        </section>
      )}
    </div>
  );
}
