// client/src/api.js
const API = "http://localhost:5000"; // backend

async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });

  if (!res.ok) {
    let msg = "Request failed";
    try {
      const json = await res.json();
      msg = json.error || JSON.stringify(json);
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export const Auth = {
  me: () => api("/api/auth/me"),
  login: (email, password) =>
    api("/api/auth/login", { method: "POST", body: { email, password } }),
  register: (email, password) =>
    api("/api/auth/register", { method: "POST", body: { email, password } }),
  logout: () => api("/api/auth/logout", { method: "POST" }),
};

export const Products = {
  list: () => api("/api/products"),
  create: (p) => api("/api/products", { method: "POST", body: p }),
  remove: (id) => api(`/api/products/${id}`, { method: "DELETE" }),
};

export const Cart = {
  get: () => api("/api/cart"),
  add: (product_id, quantity = 1) =>
    api("/api/cart", { method: "POST", body: { product_id, quantity } }),
  update: (pid, quantity) =>
    api(`/api/cart/${pid}`, { method: "PUT", body: { quantity } }),
  remove: (pid) => api(`/api/cart/${pid}`, { method: "DELETE" }),
  checkout: () => api("/api/checkout", { method: "POST" }),
};

export const Orders = {
  mine: () => api("/api/orders"),
  all: () => api("/api/admin/orders"),
};
