import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { closeDb, getDb } from "./db.js";
import { mountAuth } from "./authRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const PORT = Number(process.env.PORT || 8787);
const SESSION_SECRET = process.env.SESSION_SECRET;
const isProd = process.env.NODE_ENV === "production";
if (isProd) {
  if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    console.error("[auth] Production requires SESSION_SECRET (min 32 chars). See docs/AUTH.md.");
    process.exit(1);
  }
} else if (!SESSION_SECRET || SESSION_SECRET.length < 16) {
  console.warn(
    "[auth] SESSION_SECRET is missing or short (<16 chars). Set a strong secret before production (see docs/AUTH.md)."
  );
}

const databasePath = path.resolve(
  process.env.DATABASE_PATH || path.join(__dirname, "..", "data", "app.db")
);

const defaultCors = "http://localhost:5173";
const corsOrigin = process.env.CORS_ORIGIN || defaultCors;
const corsOptions: cors.CorsOptions = {
  origin: corsOrigin === "*" ? true : corsOrigin.split(",").map((s) => s.trim()),
  credentials: true,
};

const app = express();
app.set("trust proxy", 1);
app.use(cors(corsOptions));
app.use(express.json({ limit: "256kb" }));

const database = getDb(databasePath);
mountAuth(app, database);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

const server = app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
  console.log(`Database: ${databasePath}`);
});

function shutdown(): void {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
