"use client";

import { Eye } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

/** Makes the current mode obvious: only renders while viewing. */
export default function ModeBanner() {
  const { mode, returnToGate } = useAuth();
  if (mode !== "view") return null;

  return (
    <div className="mb-6 flex items-center justify-between gap-3 rounded-lg bg-accent/10 border border-accent/20 px-3 py-2 text-xs text-ink/80">
      <span className="flex items-center gap-2 min-w-0">
        <Eye size={14} className="text-accent shrink-0" />
        View only. Changes are disabled.
      </span>
      <button
        onClick={returnToGate}
        className="text-accent font-medium whitespace-nowrap"
      >
        Switch to Log
      </button>
    </div>
  );
}
