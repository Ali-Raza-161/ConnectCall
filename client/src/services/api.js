const API_URL = import.meta.env.VITE_API_URL || '';

function getHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...getHeaders(), ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/api/auth/me'),
  getUsers: () => request('/api/users'),
  getMessages: (userId) => request(`/api/messages/${userId}`),
  getCallHistory: () => request('/api/calls/history'),
  getTwilioToken: () => request('/api/twilio/token', { method: 'POST' }),
  initiatePstnCall: (phoneNumber) =>
    request('/api/twilio/call', { method: 'POST', body: JSON.stringify({ phoneNumber }) }),
  getSipConfig: () => request('/api/sip/config'),
};
