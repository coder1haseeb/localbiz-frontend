'use client';
import { useState } from 'react';
import { notify } from '../lib/notify';

// Loads complaint screenshots on demand from `endpoint` and shows them as thumbnails with a lightbox.
export default function ComplaintImages({ endpoint, count }) {
  const [images, setImages] = useState(null);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(null);
  if (!count) return null;

  const load = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(endpoint, { headers: { Authorization: `Bearer ${localStorage.getItem('authToken')}` } });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Could not load screenshots.');
      setImages(data.data.images || []);
    } catch (err) {
      notify(err.message || 'Could not load screenshots.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!images) {
    return <button type="button" onClick={load} disabled={busy} className="mt-3 text-sm font-semibold underline disabled:opacity-60">
      {busy ? 'Loading...' : `View screenshots (${count})`}
    </button>;
  }

  return <>
    <div className="mt-3 flex gap-2 flex-wrap">{images.map((src, i) =>
      <button type="button" key={i} onClick={() => setZoom(src)} aria-label={`Open screenshot ${i + 1}`}>
        <img src={src} alt={`Screenshot ${i + 1}`} className="h-20 w-20 object-cover rounded-lg border border-slate-200" />
      </button>)}
    </div>
    {zoom && <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" onClick={() => setZoom(null)}>
      <img src={zoom} alt="Screenshot" className="max-h-full max-w-full rounded-lg" />
      <button type="button" className="absolute top-4 right-4 text-white text-sm font-semibold bg-black/50 rounded-full px-4 py-2" onClick={() => setZoom(null)}>Close</button>
    </div>}
  </>;
}
