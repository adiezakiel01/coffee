"use client";

import { useEffect } from "react";
import { Lock as LockIcon } from "lucide-react";

interface ViewOnlyModalProps {
  reason: "view" | "expired";
  onSwitchToLog: () => void;
  onClose: () => void;
}

export default function ViewOnlyModal({
  reason,
  onSwitchToLog,
  onClose,
}: ViewOnlyModalProps) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const expired = reason === "expired";

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-only-title"
        className="bg-card rounded-xl p-5 w-[90vw] max-w-sm text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <LockIcon size={28} className="text-accent-roast mx-auto" />
        <h3
          id="view-only-title"
          className="font-display font-semibold text-card-title mt-2"
        >
          {expired ? "Session expired" : "View only"}
        </h3>
        <p className="text-sm text-card-muted mt-1">
          {expired
            ? "Your login has expired, so changes cannot be saved. Switch to Log to sign in again."
            : "You are browsing in view mode, so changes cannot be saved. Switch to Log to make changes."}
        </p>
        <div className="flex flex-col gap-2 mt-4">
          <button
            onClick={onSwitchToLog}
            className="w-full rounded-lg py-2 text-sm font-medium bg-accent-roast text-ink"
          >
            Switch to Log
          </button>
          <button
            onClick={onClose}
            className="w-full rounded-lg py-2 text-sm bg-card-muted/15 text-card-title"
          >
            Keep viewing
          </button>
        </div>
      </div>
    </div>
  );
}
