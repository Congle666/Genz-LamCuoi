import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getToken, setToken, clearToken } from "@/api/client";
import { authApi, usersApi } from "@/api/endpoints";
import type { User } from "@/types/api";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string, inviteToken?: string, remember?: boolean) => Promise<User>;
  loginWithGoogle: (credential: string, inviteToken?: string) => Promise<User>;
  register: (body: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    address?: string;
    invite_token?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!!getToken());

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await usersApi.getProfile();
      setUser(me);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial token hydration has to sync localStorage auth state into React state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string, inviteToken?: string, remember = true) => {
    const { token, user } = await authApi.login({ email, password, invite_token: inviteToken });
    setToken(token, remember);
    setUser(user);
    return user;
  }, []);

  const loginWithGoogle = useCallback(async (credential: string, inviteToken?: string) => {
    const { token, user } = await authApi.google({ credential, invite_token: inviteToken });
    setToken(token, true);
    setUser(user);
    return user;
  }, []);

  const register = useCallback(
    async (body: { email: string; password: string; name: string; phone?: string; address?: string; invite_token?: string }) => {
      const { token, user } = await authApi.register(body);
      setToken(token, true);
      setUser(user);
      return user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Server-side logout là no-op; bỏ qua lỗi mạng.
    }
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === "admin",
      isLoading,
      login,
      loginWithGoogle,
      register,
      logout,
      refresh,
    }),
    [user, isLoading, login, loginWithGoogle, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
