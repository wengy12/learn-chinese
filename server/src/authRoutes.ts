import crypto from "node:crypto";
import type { Express, Request, Response } from "express";
import argon2 from "argon2";
import type Database from "better-sqlite3";
import cookieParser from "cookie-parser";
import type { UserRow } from "./db.js";
import { rateLimitLogin, resetLoginLimit } from "./rateLimit.js";
import { normalizeEmail, PASSWORD_MIN, validatePassword } from "./validation.js";

const SESSION_COOKIE = "lc_session";
const SESSION_DAYS = 14;

function clientIp(req: Request): string {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.length > 0) {
    return xf.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
  }
  return req.socket.remoteAddress || "unknown";
}

function sessionExpiresAt(): string {
  const d = new Date();
  d.setDate(d.getDate() + SESSION_DAYS);
  return d.toISOString();
}

function parseJsonBody(req: Request): unknown {
  if (req.body === undefined || req.body === null) return undefined;
  return req.body;
}

export function mountAuth(app: Express, database: Database.Database): void {
  app.use(cookieParser());

  const insertUser = database.prepare(
    "INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id, email, created_at"
  );
  const selectUserByEmail = database.prepare("SELECT * FROM users WHERE email = ?");
  const insertSession = database.prepare(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)"
  );
  const selectSession = database.prepare(`
    SELECT s.id as sid, s.expires_at, u.id as user_id, u.email, u.created_at as user_created_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ?
  `);
  const deleteSession = database.prepare("DELETE FROM sessions WHERE id = ?");
  const deleteExpiredSessions = database.prepare("DELETE FROM sessions WHERE datetime(expires_at) < datetime('now')");

  function setSessionCookie(res: Response, sessionId: string, secure: boolean): void {
    res.cookie(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    });
  }

  function clearSessionCookie(res: Response, secure: boolean): void {
    res.clearCookie(SESSION_COOKIE, { path: "/", httpOnly: true, sameSite: "lax", secure });
  }

  function readSession(req: Request): { user: { id: number; email: string } } | { user: null } {
    const sid = req.cookies?.[SESSION_COOKIE];
    if (typeof sid !== "string" || sid.length < 16) return { user: null };
    deleteExpiredSessions.run();
    const row = selectSession.get(sid) as
      | {
          sid: string;
          expires_at: string;
          user_id: number;
          email: string;
          user_created_at: string;
        }
      | undefined;
    if (!row) return { user: null };
    const exp = new Date(row.expires_at).getTime();
    if (Number.isNaN(exp) || exp < Date.now()) {
      deleteSession.run(sid);
      return { user: null };
    }
    return { user: { id: row.user_id, email: row.email } };
  }

  app.post("/auth/register", (req, res) => {
    const secure = process.env.NODE_ENV === "production";
    const body = parseJsonBody(req) as Record<string, unknown> | undefined;
    const email = normalizeEmail(body?.email);
    const password = validatePassword(body?.password);
    if (!email) {
      res.status(400).json({ error: "Некорректный email." });
      return;
    }
    if (!password) {
      res.status(400).json({ error: `Пароль не короче ${PASSWORD_MIN} символов.` });
      return;
    }
    const hash = argon2.hash(password);
    void hash
      .then((password_hash) => {
        try {
          const row = insertUser.get(email, password_hash) as { id: number; email: string; created_at: string };
          const sessionId = crypto.randomBytes(32).toString("hex");
          insertSession.run(sessionId, row.id, sessionExpiresAt());
          setSessionCookie(res, sessionId, secure);
          res.status(201).json({ user: { id: row.id, email: row.email } });
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : String(e);
          if (msg.includes("UNIQUE constraint failed")) {
            res.status(409).json({ error: "Пользователь с таким email уже есть." });
            return;
          }
          console.error(e);
          res.status(500).json({ error: "Не удалось зарегистрироваться." });
        }
      })
      .catch((e) => {
        console.error(e);
        res.status(500).json({ error: "Не удалось зарегистрироваться." });
      });
  });

  app.post("/auth/login", (req, res) => {
    const secure = process.env.NODE_ENV === "production";
    const ip = clientIp(req);
    const limited = rateLimitLogin(ip);
    if (!limited.ok) {
      res.status(429).json({ error: `Слишком много попыток. Повторите через ${limited.retryAfterSec} с.` });
      return;
    }
    const body = parseJsonBody(req) as Record<string, unknown> | undefined;
    const email = normalizeEmail(body?.email);
    const password = validatePassword(body?.password);
    if (!email || !password) {
      res.status(400).json({ error: "Некорректный email или пароль." });
      return;
    }
    const user = selectUserByEmail.get(email) as UserRow | undefined;
    if (!user) {
      res.status(401).json({ error: "Неверный email или пароль." });
      return;
    }
    void argon2
      .verify(user.password_hash, password)
      .then((ok) => {
        if (!ok) {
          res.status(401).json({ error: "Неверный email или пароль." });
          return;
        }
        resetLoginLimit(ip);
        const sessionId = crypto.randomBytes(32).toString("hex");
        insertSession.run(sessionId, user.id, sessionExpiresAt());
        setSessionCookie(res, sessionId, secure);
        res.json({ user: { id: user.id, email: user.email } });
      })
      .catch((e) => {
        console.error(e);
        res.status(500).json({ error: "Не удалось войти." });
      });
  });

  app.post("/auth/logout", (req, res) => {
    const secure = process.env.NODE_ENV === "production";
    const sid = req.cookies?.[SESSION_COOKIE];
    if (typeof sid === "string") deleteSession.run(sid);
    clearSessionCookie(res, secure);
    res.json({ ok: true });
  });

  app.get("/auth/me", (req, res) => {
    res.json(readSession(req));
  });

  /**
   * Placeholder for future sync — proves same auth/session works for `/api/*`.
   */
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "learn-chinese-api" });
  });
}
