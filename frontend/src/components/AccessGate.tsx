"use client";

import { useEffect, useState } from "react";
import { Coffee, Eye, Pencil, ChevronRight } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { checkStatus } from "@/lib/health";

export default function AccessGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const { mode, login, chooseView } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "gate") return;
    const controller = new AbortController();
    void checkStatus(controller.signal);
    return () => controller.abort();
  }, [mode]);

  if (mode === "unknown") return <div className="min-h-screen bg-base" />;
  if (mode !== "gate") return <>{children}</>;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await login(password, remember);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Incorrect password.");
      } else if (err instanceof ApiError && err.status === 429) {
        setError("Too many attempts. Wait a minute and try again.");
      } else if (err instanceof ApiError && err.status === 503) {
        setError("Logging isn't set up on the server yet.");
      } else {
        setError(
          "Couldn't reach the server. It may still be waking up, so try again in a moment.",
        );
      }
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-base flex items-center justify-center p-6">
      <div className="w-full max-w-sm text-center">
        <Coffee size={34} className="text-accent mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-ink mt-2">
          Brew tracker
        </h1>
        <p className="text-xs text-accent mt-1 mb-6">coffee journal</p>

        {/* View */}
        <button
          type="button"
          onClick={chooseView}
          className="w-full bg-card rounded-xl p-4 mb-3 text-left flex items-center justify-between gap-3 hover:shadow-md transition-shadow"
        >
          <span className="flex items-center gap-3 min-w-0">
            <Eye size={22} className="text-accent-roast shrink-0" />
            <span className="min-w-0">
              <span className="block font-display font-semibold text-card-title">
                View
              </span>
              <span className="block text-xs text-card-muted">
                Browse brews, beans, recipes and analytics. Read-only.
              </span>
            </span>
          </span>
          <ChevronRight size={18} className="text-accent-roast shrink-0" />
        </button>

        {/* Log */}
        {!showPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword(true)}
            className="w-full bg-card rounded-xl p-4 text-left flex items-center justify-between gap-3 hover:shadow-md transition-shadow"
          >
            <span className="flex items-center gap-3 min-w-0">
              <Pencil size={22} className="text-accent-roast shrink-0" />
              <span className="min-w-0">
                <span className="block font-display font-semibold text-card-title">
                  Log
                </span>
                <span className="block text-xs text-card-muted">
                  Log brews and edit beans. Password required.
                </span>
              </span>
            </span>
            <ChevronRight size={18} className="text-accent-roast shrink-0" />
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-card rounded-xl p-4 text-left border-2 border-accent-strong"
          >
            <div className="flex items-center gap-3">
              <Pencil size={22} className="text-accent-roast shrink-0" />
              <div>
                <p className="font-display font-semibold text-card-title">
                  Log
                </p>
                <p className="text-xs text-card-muted">
                  Enter your password to continue.
                </p>
              </div>
            </div>

            <input
              type="password"
              name="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              className="w-full mt-3 rounded-lg px-3 py-2 text-sm bg-white text-card-title border border-card-muted/30 disabled:opacity-60"
            />

            <label className="flex items-center gap-2 text-xs text-card-muted mt-3">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Keep me logged in on this device
            </label>

            {error && (
              <p className="text-xs text-red-700 mt-2" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!password || submitting}
              className="w-full mt-3 rounded-lg py-2 text-sm font-medium bg-accent-roast text-ink disabled:opacity-50"
            >
              {submitting ? "Checking..." : "Continue"}
            </button>

            {submitting && (
              <p className="text-[11px] text-card-muted italic mt-2">
                The first sign-in after a while can take up to a minute while
                the server wakes.
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setShowPassword(false);
                setPassword("");
                setError(null);
              }}
              className="text-xs text-accent-roast mt-3"
            >
              &lsaquo; Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
