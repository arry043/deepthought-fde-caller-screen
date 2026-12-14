const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function api(path, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000); // Render free tier cold-starts
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      headers: { 'Content-Type': 'application/json' }, ...opts, signal: ctrl.signal,
    });
  } catch (e) {
    throw new Error(e.name === 'AbortError'
      ? 'Server is waking up (free hosting cold start) — wait a few seconds and retry.'
      : 'Cannot reach the server — check connection and retry.');
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `request failed (${res.status})`);
  return data;
}
