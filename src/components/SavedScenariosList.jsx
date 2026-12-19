"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  GitCompareArrows,
  Trash2,
} from "lucide-react";
import { formatDateTime, formatINR } from "@/lib/format";

export default function SavedScenariosList({
  scenarios,
  loading,
  error,
  onDelete,
}) {
  const [copiedId, setCopiedId] = useState(null);

  async function copyShareUrl(id) {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  }

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-blue-600" />
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Saved Scenarios (Neon PostgreSQL)
            </h3>
            <p className="text-xs text-slate-500">
              Each saved scenario gets a permanent, shareable URL.
            </p>
          </div>
        </div>
        {scenarios.length >= 2 && (
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare any two
          </Link>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Loading saved scenarios from Neon PostgreSQL...
        </p>
      ) : scenarios.length === 0 ? (
        <div className="rounded-xl border border-dashed border-blue-200 bg-[#f4f8fd] p-6 text-center text-sm text-slate-500">
          No scenarios saved yet. Configure a workload above and click{" "}
          <strong className="text-blue-700">Save Scenario to Neon DB</strong>.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {scenarios.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between rounded-xl border border-blue-100 bg-[#f8fbff] p-4 transition hover:border-blue-300"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900">{s.name}</h4>
                  <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                    {s.recommended_service_model} · {s.recommended_deployment_model}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {s.users} users · {s.storage_gb} GB · {s.data_out_gb} GB out
                </p>
                <p className="mt-2 text-lg font-extrabold text-blue-700">
                  {formatINR(s.best_monthly_cost)}
                  <span className="text-xs font-medium text-slate-500"> / mo</span>
                </p>
                <p className="text-[11px] text-slate-500">{s.best_option_name}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-blue-100 pt-3">
                <span className="text-[10px] text-slate-400">
                  {formatDateTime(s.created_at)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyShareUrl(s.id)}
                    title="Copy shareable link"
                    className="rounded-lg border border-blue-200 bg-white p-1.5 text-blue-700 hover:bg-blue-50"
                  >
                    {copiedId === s.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <Link
                    href={`/scenario/${s.id}`}
                    title="Open shareable scenario"
                    className="rounded-lg border border-blue-200 bg-white p-1.5 text-blue-700 hover:bg-blue-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDelete(s.id)}
                    title="Delete scenario"
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
