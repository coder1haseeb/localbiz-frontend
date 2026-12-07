export function notify(message, type) {
  if (typeof window === 'undefined' || !message) return;
  const text = String(message);
  const kind = type || (/fail|error|could not|cannot|unavailable|invalid|denied/i.test(text) ? 'error'
    : /success|saved|added|updated|deleted|removed|submitted|copied|approved/i.test(text) ? 'success' : 'info');
  window.dispatchEvent(new CustomEvent('localbiz:notification', { detail: { message: text, type: kind } }));
}
