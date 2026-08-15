import path from "node:path";
import { fileURLToPath } from "node:url";
import { Store } from "./db.js";
import { createApp } from "./app.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || path.join(__dirname, "../data/app.sqlite");
const port = Number(process.env.PORT || 4000);
const store = new Store(dbPath);
const app = createApp(store);

app.listen(port, () => {
  console.log(`Licenseyar API on http://localhost:${port}`);
  console.log("Admin default: admin@licenseyar.ir / admin123");
});
