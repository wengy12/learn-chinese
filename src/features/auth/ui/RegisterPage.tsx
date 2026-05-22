import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/constants";
import { useAuth } from "@/features/auth/model/useAuth";

export function RegisterPage() {
  const { user, register, error, clearError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  return (
    <div className="min-h-full bg-canvas px-4 pb-24 pt-[env(safe-area-inset-top)]">
      <header className="mx-auto max-w-md border-b border-border-subtle py-4">
        <div className="flex items-center gap-3">
          <UserPlus className="h-7 w-7 shrink-0 text-accent" aria-hidden />
          <div>
            <h1 className="text-xl font-semibold text-primary">Регистрация</h1>
            <p className="mt-0.5 text-sm text-secondary">Локальные колоды работают и без аккаунта.</p>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-md">
        <form
          className="rounded-card border border-border-subtle bg-surface p-5 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            clearError();
            setBusy(true);
            void register(email, password)
              .then((ok) => {
                if (ok) navigate("/", { replace: true });
              })
              .finally(() => setBusy(false));
          }}
        >
          <label className="block text-sm font-medium text-primary">
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              required
              className="mt-1 w-full rounded-control border border-border-subtle bg-canvas px-3 py-2 text-sm text-primary outline-none ring-accent/40 focus-visible:ring-2"
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-primary">
            Пароль (мин. {PASSWORD_MIN_LENGTH} символов)
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              required
              minLength={PASSWORD_MIN_LENGTH}
              className="mt-1 w-full rounded-control border border-border-subtle bg-canvas px-3 py-2 text-sm text-primary outline-none ring-accent/40 focus-visible:ring-2"
            />
          </label>

          {error ? (
            <p className="mt-3 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 w-full rounded-control bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {busy ? "Создаём…" : "Создать аккаунт"}
          </button>

          <p className="mt-4 text-center text-sm text-secondary">
            Уже есть аккаунт?{" "}
            <Link to="/login" className="font-semibold text-accent hover:underline">
              Войти
            </Link>
          </p>
          <p className="mt-3 text-center">
            <Link to="/" className="text-sm text-secondary hover:text-primary hover:underline">
              ← На главную
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
