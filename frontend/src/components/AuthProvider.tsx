"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authApi } from "@/lib/api";
import {
  AUTH_EXPIRED_EVENT,
  AUTH_REQUIRED_EVENT,
  clearToken,
  getToken,
  getViewChoice,
  setToken,
  setViewChoice,
} from "@/lib/auth";
import ViewOnlyModal from "@/components/ViewOnlyModal";

export type AccessMode = "unknown" | "gate" | "view" | "log";
type PromptReason = "view" | "expired";

interface AuthContextValue {
  mode: AccessMode;
  canEdit: boolean;
  login: (password: string, remember: boolean) => Promise<void>;
  chooseView: () => void;
  returnToGate: () => void;
  promptLogin: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mode, setMode] = useState<AccessMode>("unknown");
  const [prompt, setPrompt] = useState<PromptReason | null>(null);

  useEffect(() => {
    function handleRequired() {
      setMode((m) => (m === "log" ? "view" : m));
      setPrompt("view");
    }
    function handleExpired() {
      setViewChoice(true);
      setMode("view");
      setPrompt("expired");
    }
    window.addEventListener(AUTH_REQUIRED_EVENT, handleRequired);
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => {
      window.removeEventListener(AUTH_REQUIRED_EVENT, handleRequired);
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    };
  }, []);

  useEffect(() => {
    if (getToken()) {
      setMode("log");
      authApi.me().catch(() => {});
      return;
    }
    setMode(getViewChoice() ? "view" : "gate");
  }, []);

  const login = useCallback(async (password: string, remember: boolean) => {
    const { access_token } = await authApi.login(password);
    setToken(access_token, remember);
    setViewChoice(false);
    setPrompt(null);
    setMode("log");
  }, []);

  const chooseView = useCallback(() => {
    clearToken();
    setViewChoice(true);
    setPrompt(null);
    setMode("view");
  }, []);

  const returnToGate = useCallback(() => {
    clearToken();
    setViewChoice(false);
    setPrompt(null);
    setMode("gate");
  }, []);

  const promptLogin = useCallback(() => setPrompt("view"), []);
  const closePrompt = useCallback(() => setPrompt(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      canEdit: mode === "log",
      login,
      chooseView,
      returnToGate,
      promptLogin,
    }),
    [mode, login, chooseView, returnToGate, promptLogin],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {prompt && (
        <ViewOnlyModal
          reason={prompt}
          onSwitchToLog={returnToGate}
          onClose={closePrompt}
        />
      )}
    </AuthContext.Provider>
  );
}
