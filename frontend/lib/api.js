const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

// Render's free plan sleeps when idle and can take about a minute to wake.
const TIMEOUT_MS = 75_000;

// Difference between the server's clock and this device's clock.
let clockOffset = 0;
export const serverNow = () => Date.now() + clockOffset;

async function request(path, body) {
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  const serverTime = Number(res.headers.get('X-Server-Time'));
  if (serverTime) clockOffset = serverTime - Date.now();

  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    const error = new Error(data?.error || 'Something went wrong. Try again.');
    error.status = res.status;
    throw error;
  }
  return data;
}

export const wakeServer = () => request('/health');
export const getTrinkets = () => request('/messages');
export const hangMessage = (message) => request('/messages', message);
export const getOwnerMessages = (passcode) => request('/owner/messages', { passcode });
