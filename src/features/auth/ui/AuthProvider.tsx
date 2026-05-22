import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthContextValue, type AuthUser } from "@/features/auth/model/authContext";
import { apiFetch } from "@/shared/lib/apiFetch";

type MeResponse = { user: AuthUser | null };

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (typeof data.error === "string" && data.error.length > 0) return data.error;
  } catch {
    /* ignore */
  }
  return "Что-то пошло не так. Попробуйте ещё раз.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const refreshSession = useCallback(async () => {
    const res = await apiFetch("/auth/me", { method: "GET" });
    if (!res.ok) {
      setUser(null);
      return;
    }
    const body = (await res.json()) as MeResponse;
    setUser(body.user ?? null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await refreshSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      setError(await readErrorMessage(res));
      return false;
    }
    const body = (await res.json()) as { user: AuthUser };
    setUser(body.user);
    return true;
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    setError(null);
    const res = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      setError(await readErrorMessage(res));
      return false;
    }
    const body = (await res.json()) as { user: AuthUser };
    setUser(body.user);
    return true;
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      clearError,
      login,
      register,
      logout,
      refreshSession,
    }),
    [user, loading, error, clearError, login, register, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
