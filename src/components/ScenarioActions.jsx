"use client";

import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

export default function ScenarioActions({ scenarioId }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url = `${window.location.origin}/scenario/${scenarioId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore if clipboard unavailable
    }
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-emerald-600" />
            Link copied
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy share link
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
      >
        <Printer className="h-4 w-4" />
        Export PDF Report
      </button>
    </div>
  );
}
