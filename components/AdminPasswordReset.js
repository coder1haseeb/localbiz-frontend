'use client';
import PasswordInput from '@/components/PasswordInput';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { notify } from '../lib/notify';

export default function AdminPasswordReset({ record, kind }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const title = useId();
  const store = kind === 'businesses';
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const focus = document.activeElement;
    element.showModal();
    return () => { element.close(); if (focus?.isConnected) focus.focus(); };
  }, [open]);
  async function submit(event) {
    event.preventDefault();
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/v1/admin/${kind}/${record._id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('authToken')}` },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not reset password.');
      setOpen(false);
      setPassword('');
      setConfirm('');
      notify('Password reset successfully.', 'success');
    } catch (err) { setError(err.message || 'Could not reset password.'); }
    finally { setBusy(false); }
  }
  return <>
    <button type="button" className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-[#31543d]"
      onClick={() => { setPassword(''); setConfirm(''); setError(''); setOpen(true); }}>Reset password</button>
    {open && createPortal(<dialog ref={dialog} className="admin-edit-dialog" aria-labelledby={title}
      onCancel={event => { event.preventDefault(); if (!busy) setOpen(false); }}>
      <form onSubmit={submit} className="admin-edit-form">
        <header className="border-b border-slate-200 px-6 py-4"><h2 id={title} className="text-xl font-bold">Reset {store ? 'store owner' : 'user'} password</h2></header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <p className="text-sm">{store ? `This changes the owner’s login password for ${record.storeName} and all their stores.` : `Set a new login password for ${record.fullName}.`}</p>
          <label className="block text-sm font-semibold">New password
            <PasswordInput autoFocus required autoComplete="new-password" minLength={6} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
          </label>
          <label className="block text-sm font-semibold">Confirm new password
            <PasswordInput required autoComplete="new-password" minLength={6} maxLength={72} value={confirm} onChange={event => setConfirm(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
          </label>
          <p className="text-xs text-slate-600">Use 6–72 characters. The new password takes effect immediately.</p>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
        <footer className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button type="button" disabled={busy} onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2">Cancel</button>
          <button type="submit" disabled={busy} className="rounded-lg bg-[#31543d] px-4 py-2 text-white disabled:opacity-50">{busy ? 'Resetting…' : 'Reset password'}</button>
        </footer>
      </form>
    </dialog>, document.body)}
  </>;
}
