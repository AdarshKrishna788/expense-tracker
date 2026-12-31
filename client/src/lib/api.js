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
  if (!res.ok || data === null) throw new Error(data?.message || 'Cannot reach the server. Is it running?');
  return data;
}

export const api = {
  list: () => request('/expenses'),
  create: (expense) => request('/expenses', 'POST', expense),
  update: (id, expense) => request(`/expenses/${id}`, 'PUT', expense),
  remove: (id) => request(`/expenses/${id}`, 'DELETE'),
  clearSamples: () => request('/sample-data', 'DELETE'),
  getBudget: () => request('/budget'),
  setBudget: (monthlyBudget) => request('/budget', 'PUT', { monthlyBudget }),
};
