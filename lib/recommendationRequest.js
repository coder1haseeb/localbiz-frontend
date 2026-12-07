// Covers both the response headers and body, so a stalled request cannot leave
// the recommendations screen loading indefinitely.
export async function fetchRecommendationPage({ token, limit = 30, offset = 0, signal, timeoutMs = 15000 }) {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) cancel();
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
        reject(new Error('Recommendations took too long to load. Please try again.'));
      }, timeoutMs);
    });
    const request = async () => {
      const response = await fetch(`/api/v1/recommendations?limit=${limit}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: controller.signal,
      });
      if (!(response.headers.get('content-type') || '').includes('application/json')) {
        throw new Error('Recommendations are temporarily unavailable. Please try again.');
      }
      const data = await response.json();
      if (!response.ok || !data.success) {
        const error = new Error(data.message || 'Could not load recommendations.');
        error.status = response.status;
        throw error;
      }
      return data.data;
    };
    return await Promise.race([request(), timeout]);
  } catch (error) {
    if (timedOut) throw new Error('Recommendations took too long to load. Please try again.');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
