async function request(path, method = 'GET', body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is it running?');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || (res.status !== 204 && data === null)) {
    const error = new Error(data?.message || 'Cannot reach the server. Is it running?');
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  me: () => request('/auth/me'),
  signup: (credentials) => request('/auth/signup', 'POST', credentials),
  login: (credentials) => request('/auth/login', 'POST', credentials),
  logout: () => request('/auth/logout', 'POST', {}),
  list: () => request('/expenses'),
  create: (expense) => request('/expenses', 'POST', expense),
  update: (id, expense) => request(`/expenses/${id}`, 'PUT', expense),
  remove: (id) => request(`/expenses/${id}`, 'DELETE'),
  clearSamples: () => request('/sample-data', 'DELETE'),
  getBudget: () => request('/budget'),
  setBudget: (monthlyBudget) => request('/budget', 'PUT', { monthlyBudget }),
};
