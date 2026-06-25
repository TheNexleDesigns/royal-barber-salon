"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: string; message: string; variant: "success" | "error" | "info" };

const ToastContext = createContext<{ showToast: (message: string, variant?: Toast["variant"]) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, variant: Toast["variant"] = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${
              t.variant === "success"
                ? "border-brand-teal/40 bg-brand-teal/10 text-brand-teal"
                : t.variant === "error"
                ? "border-red-500/40 bg-red-500/10 text-red-400"
                : "border-white/10 bg-black/80 text-white"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.showToast;
}
