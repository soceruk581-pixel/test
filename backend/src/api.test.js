import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { Store } from "./db.js";
import { createApp } from "./app.js";

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

async function json(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json();
  return { res, data };
}

test("public catalog, checkout, admin panel APIs", async (t) => {
  const store = new Store(":memory:");
  const app = createApp(store, { jwtSecret: "test-secret" });
  const { server, url } = await listen(app);
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const catalog = await json(`${url}/api/products`);
  assert.equal(catalog.res.status, 200);
  assert.ok(catalog.data.products.length >= 8);

  const blocked = await json(`${url}/api/stats`);
  assert.equal(blocked.res.status, 401);

  const badLogin = await json(`${url}/api/auth/login`, {
    method: "POST",
    body: { email: "admin@licenseyar.ir", password: "wrong" }
  });
  assert.equal(badLogin.res.status, 401);

  const login = await json(`${url}/api/auth/login`, {
    method: "POST",
    body: { email: "admin@licenseyar.ir", password: "admin123" }
  });
  assert.equal(login.res.status, 200);
  const token = login.data.token;
  const auth = { Authorization: `Bearer ${token}` };

  const created = await json(`${url}/api/products`, {
    method: "POST",
    headers: auth,
    body: {
      name: "دستیار تست",
      category: "کدنویسی",
      icon: "🧪",
      color: "#123",
      blurb: "محصول آزمایشی",
      features: ["یک", "دو"],
      plans: [{ id: "m", label: "ماهانه", months: 1, price: 1000 }]
    }
  });
  assert.equal(created.res.status, 201);
  const productId = created.data.product.id;

  const order = await json(`${url}/api/orders`, {
    method: "POST",
    body: {
      buyer: { name: "علی تست", email: "ali@test.com", phone: "09120000000" },
      items: [{ productId, planId: "m", qty: 2 }]
    }
  });
  assert.equal(order.res.status, 201);
  assert.equal(order.data.total, 2000);
  assert.equal(order.data.licenses.length, 2);

  const lookup = await json(`${url}/api/licenses/lookup?email=ali@test.com`);
  assert.equal(lookup.data.licenses.length, 2);

  const stats = await json(`${url}/api/stats`, { headers: auth });
  assert.equal(stats.res.status, 200);
  assert.equal(stats.data.orders, 1);
  assert.equal(stats.data.revenue, 2000);

  const revoked = await json(`${url}/api/licenses/${order.data.licenses[0].id}`, {
    method: "PATCH",
    headers: auth,
    body: { status: "revoked" }
  });
  assert.equal(revoked.data.license.status, "revoked");

  const customers = await json(`${url}/api/customers`, { headers: auth });
  assert.equal(customers.data.customers.length, 1);
});
