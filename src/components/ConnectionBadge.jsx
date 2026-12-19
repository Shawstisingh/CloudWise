"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export default function ConnectionBadge() {
  const [status, setStatus] = useState({ state: "loading" });

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data.ok) {
          setStatus({
            state: "connected",
            label: `Neon DB connected (${data.branch})`,
          });
        } else {
          setStatus({
            state: "error",
            label: data.error || "Database disconnected",
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus({ state: "error", label: "Health check failed" });
      });

    return () => {
      active = false;
    };
  }, []);

  if (status.state === "loading") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Checking Neon DB...
      </span>
    );
  }

  if (status.state === "connected") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {status.label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
      <XCircle className="h-3.5 w-3.5" />
      {status.label}
    </span>
  );
}
