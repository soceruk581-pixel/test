import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import { PRODUCTS } from "./seed-data.js";

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function licenseKey() {
  const chunk = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AI-${chunk()}-${chunk()}-${chunk()}-${chunk()}`;
}

function parseFeatures(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(value).split("\n").map((line) => line.trim()).filter(Boolean);
  }
}

export class Store {
  constructor(file = ":memory:") {
    if (file !== ":memory:") {
      mkdirSync(path.dirname(file), { recursive: true });
    }
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.migrate();
    this.seed();
  }

  all(sql, ...params) {
    return this.db.prepare(sql).all(...params);
  }

  get(sql, ...params) {
    return this.db.prepare(sql).get(...params);
  }

  run(sql, ...params) {
    return this.db.prepare(sql).run(...params);
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin'
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        blurb TEXT NOT NULL,
        features TEXT NOT NULL DEFAULT '[]',
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id TEXT NOT NULL,
        code TEXT NOT NULL,
        label TEXT NOT NULL,
        months INTEGER NOT NULL,
        price INTEGER NOT NULL,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        buyer_name TEXT NOT NULL,
        buyer_email TEXT NOT NULL,
        buyer_phone TEXT NOT NULL,
        total INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'paid',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        plan_code TEXT NOT NULL,
        plan_label TEXT NOT NULL,
        plan_months INTEGER NOT NULL,
        unit_price INTEGER NOT NULL,
        qty INTEGER NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS licenses (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        plan_label TEXT NOT NULL,
        months INTEGER NOT NULL,
        key TEXT UNIQUE NOT NULL,
        buyer_name TEXT NOT NULL,
        buyer_email TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );
    `);
  }

  seed() {
    const adminEmail = process.env.ADMIN_EMAIL || "admin@licenseyar.ir";
    const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
    const existingAdmin = this.get("SELECT id FROM users WHERE email = ?", adminEmail);
    if (!existingAdmin) {
      this.run(
        "INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)",
        adminEmail,
        bcrypt.hashSync(adminPassword, 10),
        "مدیر",
        "admin"
      );
    }

    const count = this.get("SELECT COUNT(*) AS n FROM products").n;
    if (count > 0) return;

    const now = new Date().toISOString();
    for (const product of PRODUCTS) {
      this.run(
        `INSERT INTO products (id, name, category, icon, color, blurb, features, active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        product.id,
        product.name,
        product.category,
        product.icon,
        product.color,
        product.blurb,
        JSON.stringify(product.features),
        now
      );
      for (const plan of product.plans) {
        this.run(
          "INSERT INTO plans (product_id, code, label, months, price) VALUES (?, ?, ?, ?, ?)",
          product.id,
          plan.id,
          plan.label,
          plan.months,
          plan.price
        );
      }
    }
  }

  hydrateProduct(row, { activeOnly = false } = {}) {
    if (!row) return null;
    const plans = this.all(
      "SELECT code AS id, label, months, price FROM plans WHERE product_id = ? ORDER BY months ASC",
      row.id
    );
    return {
      id: row.id,
      name: row.name,
      category: row.category,
      icon: row.icon,
      color: row.color,
      blurb: row.blurb,
      features: parseFeatures(row.features),
      active: Boolean(row.active),
      createdAt: row.created_at,
      plans
    };
  }

  listProducts({ activeOnly = false } = {}) {
    const rows = activeOnly
      ? this.all("SELECT * FROM products WHERE active = 1 ORDER BY created_at DESC")
      : this.all("SELECT * FROM products ORDER BY created_at DESC");
    return rows.map((row) => this.hydrateProduct(row));
  }

  getProduct(id) {
    return this.hydrateProduct(this.get("SELECT * FROM products WHERE id = ?", id));
  }

  savePlans(productId, plans) {
    this.run("DELETE FROM plans WHERE product_id = ?", productId);
    for (const plan of plans) {
      this.run(
        "INSERT INTO plans (product_id, code, label, months, price) VALUES (?, ?, ?, ?, ?)",
        productId,
        String(plan.id || plan.code || "m").slice(0, 12),
        String(plan.label || "").trim(),
        Number(plan.months),
        Number(plan.price)
      );
    }
  }

  normalizeProductInput(body, fallbackId) {
    const features = parseFeatures(body.features);
    const plans = Array.isArray(body.plans) ? body.plans : [];
    if (!String(body.name || "").trim()) throw Object.assign(new Error("نام محصول لازم است"), { status: 400 });
    if (!String(body.category || "").trim()) throw Object.assign(new Error("دسته‌بندی لازم است"), { status: 400 });
    if (!plans.length) throw Object.assign(new Error("حداقل یک پلن لازم است"), { status: 400 });
    return {
      id: String(body.id || fallbackId || uid("p")),
      name: String(body.name).trim(),
      category: String(body.category).trim(),
      icon: String(body.icon || "🤖").trim(),
      color: String(body.color || "#203246").trim(),
      blurb: String(body.blurb || "").trim(),
      features,
      active: body.active === false || body.active === 0 ? 0 : 1,
      plans: plans.map((plan, index) => ({
        id: plan.id || plan.code || ["m", "q", "y"][index] || `p${index + 1}`,
        label: plan.label,
        months: Number(plan.months),
        price: Number(plan.price)
      }))
    };
  }

  createProduct(body) {
    const data = this.normalizeProductInput(body);
    if (this.getProduct(data.id)) {
      throw Object.assign(new Error("این شناسه محصول تکراری است"), { status: 409 });
    }
    this.run(
      `INSERT INTO products (id, name, category, icon, color, blurb, features, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.id,
      data.name,
      data.category,
      data.icon,
      data.color,
      data.blurb,
      JSON.stringify(data.features),
      data.active,
      new Date().toISOString()
    );
    this.savePlans(data.id, data.plans);
    return this.getProduct(data.id);
  }

  updateProduct(id, body) {
    const current = this.getProduct(id);
    if (!current) throw Object.assign(new Error("محصول پیدا نشد"), { status: 404 });
    const data = this.normalizeProductInput({ ...current, ...body, plans: body.plans || current.plans }, id);
    this.run(
      `UPDATE products SET name = ?, category = ?, icon = ?, color = ?, blurb = ?, features = ?, active = ?
       WHERE id = ?`,
      data.name,
      data.category,
      data.icon,
      data.color,
      data.blurb,
      JSON.stringify(data.features),
      data.active,
      id
    );
    this.savePlans(id, data.plans);
    return this.getProduct(id);
  }

  deleteProduct(id) {
    const current = this.getProduct(id);
    if (!current) throw Object.assign(new Error("محصول پیدا نشد"), { status: 404 });
    this.run("DELETE FROM plans WHERE product_id = ?", id);
    this.run("DELETE FROM products WHERE id = ?", id);
    return { ok: true };
  }

  mapOrder(row) {
    if (!row) return null;
    const items = this.all("SELECT * FROM order_items WHERE order_id = ?", row.id).map((item) => ({
      id: item.id,
      productId: item.product_id,
      productName: item.product_name,
      planCode: item.plan_code,
      planLabel: item.plan_label,
      planMonths: item.plan_months,
      unitPrice: item.unit_price,
      qty: item.qty
    }));
    const licenses = this.listLicenses({ orderId: row.id });
    return {
      id: row.id,
      buyerName: row.buyer_name,
      buyerEmail: row.buyer_email,
      buyerPhone: row.buyer_phone,
      total: row.total,
      status: row.status,
      createdAt: row.created_at,
      items,
      licenses
    };
  }

  listOrders() {
    return this.all("SELECT * FROM orders ORDER BY created_at DESC").map((row) => this.mapOrder(row));
  }

  getOrder(id) {
    return this.mapOrder(this.get("SELECT * FROM orders WHERE id = ?", id));
  }

  createOrder({ buyer = {}, items = [] }) {
    const name = String(buyer.name || "").trim();
    const email = String(buyer.email || "").trim().toLowerCase();
    const phone = String(buyer.phone || "").trim();
    if (!name || !email || !phone) {
      throw Object.assign(new Error("نام، ایمیل و موبایل لازم است"), { status: 400 });
    }
    if (!Array.isArray(items) || !items.length) {
      throw Object.assign(new Error("سبد خرید خالی است"), { status: 400 });
    }

    const resolved = [];
    let total = 0;
    for (const item of items) {
      const product = this.getProduct(item.productId);
      if (!product || !product.active) {
        throw Object.assign(new Error("یکی از محصولات در دسترس نیست"), { status: 400 });
      }
      const plan = product.plans.find((p) => p.id === item.planId) || product.plans[0];
      if (!plan) throw Object.assign(new Error("پلن نامعتبر است"), { status: 400 });
      const qty = Math.max(1, Number(item.qty) || 1);
      total += plan.price * qty;
      resolved.push({ product, plan, qty });
    }

    const orderId = uid("ord");
    const now = new Date();
    const createdAt = now.toISOString();
    this.db.exec("BEGIN");
    try {
      this.run(
        `INSERT INTO orders (id, buyer_name, buyer_email, buyer_phone, total, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'paid', ?)`,
        orderId,
        name,
        email,
        phone,
        total,
        createdAt
      );
      const licenses = [];
      for (const { product, plan, qty } of resolved) {
        this.run(
          `INSERT INTO order_items (order_id, product_id, product_name, plan_code, plan_label, plan_months, unit_price, qty)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          orderId,
          product.id,
          product.name,
          plan.id,
          plan.label,
          plan.months,
          plan.price,
          qty
        );
        for (let i = 0; i < qty; i += 1) {
          const license = {
            id: uid("lic"),
            orderId,
            productId: product.id,
            productName: product.name,
            planLabel: plan.label,
            months: plan.months,
            key: licenseKey(),
            buyerName: name,
            buyerEmail: email,
            status: "active",
            createdAt,
            expiresAt: new Date(now.getTime() + plan.months * 30 * 24 * 60 * 60 * 1000).toISOString()
          };
          this.run(
            `INSERT INTO licenses
             (id, order_id, product_id, product_name, plan_label, months, key, buyer_name, buyer_email, status, created_at, expires_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            license.id,
            license.orderId,
            license.productId,
            license.productName,
            license.planLabel,
            license.months,
            license.key,
            license.buyerName,
            license.buyerEmail,
            license.status,
            license.createdAt,
            license.expiresAt
          );
          licenses.push(license);
        }
      }
      this.db.exec("COMMIT");
      return { ...this.getOrder(orderId), licenses };
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  mapLicense(row) {
    if (!row) return null;
    return {
      id: row.id,
      orderId: row.order_id,
      productId: row.product_id,
      productName: row.product_name,
      planLabel: row.plan_label,
      months: row.months,
      key: row.key,
      buyerName: row.buyer_name,
      buyerEmail: row.buyer_email,
      status: row.status,
      createdAt: row.created_at,
      expiresAt: row.expires_at
    };
  }

  listLicenses({ orderId, email, status, q } = {}) {
    let sql = "SELECT * FROM licenses WHERE 1=1";
    const params = [];
    if (orderId) {
      sql += " AND order_id = ?";
      params.push(orderId);
    }
    if (email) {
      sql += " AND buyer_email = ?";
      params.push(String(email).toLowerCase());
    }
    if (status) {
      sql += " AND status = ?";
      params.push(status);
    }
    if (q) {
      sql += " AND (key LIKE ? OR product_name LIKE ? OR buyer_email LIKE ? OR buyer_name LIKE ?)";
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += " ORDER BY created_at DESC";
    return this.all(sql, ...params).map((row) => this.mapLicense(row));
  }

  getLicense(id) {
    return this.mapLicense(this.get("SELECT * FROM licenses WHERE id = ?", id));
  }

  setLicenseStatus(id, status) {
    if (!["active", "revoked"].includes(status)) {
      throw Object.assign(new Error("وضعیت نامعتبر است"), { status: 400 });
    }
    const current = this.getLicense(id);
    if (!current) throw Object.assign(new Error("لایسنس پیدا نشد"), { status: 404 });
    this.run("UPDATE licenses SET status = ? WHERE id = ?", status, id);
    return this.getLicense(id);
  }

  listCustomers() {
    return this.all(`
      SELECT
        buyer_email AS email,
        buyer_name AS name,
        buyer_phone AS phone,
        COUNT(*) AS orderCount,
        SUM(total) AS spent,
        MAX(created_at) AS lastOrderAt
      FROM orders
      GROUP BY buyer_email
      ORDER BY lastOrderAt DESC
    `);
  }

  stats() {
    const products = this.get("SELECT COUNT(*) AS n FROM products").n;
    const orders = this.get("SELECT COUNT(*) AS n FROM orders").n;
    const revenue = this.get("SELECT COALESCE(SUM(total), 0) AS n FROM orders WHERE status = 'paid'").n;
    const licenses = this.get("SELECT COUNT(*) AS n FROM licenses").n;
    const activeLicenses = this.get("SELECT COUNT(*) AS n FROM licenses WHERE status = 'active'").n;
    const customers = this.get("SELECT COUNT(DISTINCT buyer_email) AS n FROM orders").n;
    const recentOrders = this.all("SELECT * FROM orders ORDER BY created_at DESC LIMIT 6").map((row) => this.mapOrder(row));
    const topProducts = this.all(`
      SELECT product_name AS name, SUM(qty) AS sold, SUM(unit_price * qty) AS revenue
      FROM order_items
      GROUP BY product_name
      ORDER BY revenue DESC
      LIMIT 5
    `);
    return { products, orders, revenue, licenses, activeLicenses, customers, recentOrders, topProducts };
  }

  findUserByEmail(email) {
    return this.get("SELECT * FROM users WHERE email = ?", String(email).toLowerCase());
  }
}
