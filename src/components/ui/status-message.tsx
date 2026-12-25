"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

/**
 * Short, non-blocking success feedback. docs/DESIGN.md section 8.3.
 * Announced by screen readers; hides itself after a few seconds.
 */
export function useStatusMessage(timeoutMs = 3000) {
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), timeoutMs);
    return () => clearTimeout(timer);
  }, [message, timeoutMs]);

  return {
    message: message?.text ?? null,
    show: (text: string) => setMessage({ text, id: Date.now() }),
  };
}

export function StatusMessage({ message }: { message: string | null }) {
  return (
    <div aria-live="polite" className="min-h-6">
      {message && (
        <p className="inline-flex items-center gap-1.5 text-small text-success">
          <Check aria-hidden="true" className="size-4" />
          {message}
        </p>
      )}
    </div>
  );
}
