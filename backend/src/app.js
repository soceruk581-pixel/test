import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "../..");

function sendError(res, error) {
  const status = error.status || 500;
  res.status(status).json({ error: error.message || "خطای سرور" });
}

function requireAdmin(secret) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) {
      res.status(401).json({ error: "وارد حساب مدیریت شوید" });
      return;
    }
    try {
      req.user = jwt.verify(token, secret);
      next();
    } catch {
      res.status(401).json({ error: "نشست منقضی شده است" });
    }
  };
}

export function createApp(store, options = {}) {
  const secret = options.jwtSecret || process.env.JWT_SECRET || "dev-licenseyar-secret-change-me";
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/auth/login", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const user = store.findUserByEmail(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      res.status(401).json({ error: "ایمیل یا رمز عبور اشتباه است" });
      return;
    }
    const token = jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, secret, {
      expiresIn: "7d"
    });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  });

  app.get("/api/auth/me", requireAdmin(secret), (req, res) => {
    res.json({ user: req.user });
  });

  app.get("/api/products", (req, res) => {
    const isAdmin = String(req.headers.authorization || "").startsWith("Bearer ");
    res.json({ products: store.listProducts({ activeOnly: !isAdmin }) });
  });

  app.get("/api/products/:id", (req, res) => {
    const product = store.getProduct(req.params.id);
    if (!product) {
      res.status(404).json({ error: "محصول پیدا نشد" });
      return;
    }
    res.json({ product });
  });

  app.post("/api/products", requireAdmin(secret), (req, res) => {
    try {
      res.status(201).json({ product: store.createProduct(req.body || {}) });
    } catch (error) {
      sendError(res, error);
    }
  });

  app.put("/api/products/:id", requireAdmin(secret), (req, res) => {
    try {
      res.json({ product: store.updateProduct(req.params.id, req.body || {}) });
    } catch (error) {
      sendError(res, error);
    }
  });

  app.delete("/api/products/:id", requireAdmin(secret), (req, res) => {
    try {
      res.json(store.deleteProduct(req.params.id));
    } catch (error) {
      sendError(res, error);
    }
  });

  app.post("/api/orders", (req, res) => {
    try {
      res.status(201).json(store.createOrder(req.body || {}));
    } catch (error) {
      sendError(res, error);
    }
  });

  app.get("/api/orders", requireAdmin(secret), (_req, res) => {
    res.json({ orders: store.listOrders() });
  });

  app.get("/api/orders/:id", requireAdmin(secret), (req, res) => {
    const order = store.getOrder(req.params.id);
    if (!order) {
      res.status(404).json({ error: "سفارش پیدا نشد" });
      return;
    }
    res.json({ order });
  });

  app.get("/api/licenses", requireAdmin(secret), (req, res) => {
    res.json({
      licenses: store.listLicenses({
        q: req.query.q,
        status: req.query.status
      })
    });
  });

  app.get("/api/licenses/lookup", (req, res) => {
    const email = String(req.query.email || "").trim();
    if (!email) {
      res.status(400).json({ error: "ایمیل لازم است" });
      return;
    }
    res.json({ licenses: store.listLicenses({ email }) });
  });

  app.patch("/api/licenses/:id", requireAdmin(secret), (req, res) => {
    try {
      res.json({ license: store.setLicenseStatus(req.params.id, req.body?.status) });
    } catch (error) {
      sendError(res, error);
    }
  });

  app.get("/api/customers", requireAdmin(secret), (_req, res) => {
    res.json({ customers: store.listCustomers() });
  });

  app.get("/api/stats", requireAdmin(secret), (_req, res) => {
    res.json(store.stats());
  });

  app.get("/", (_req, res) => {
    res.sendFile(path.join(ROOT, "index.html"));
  });

  return app;
}
