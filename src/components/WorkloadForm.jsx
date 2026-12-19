"use client";

import { Calculator, Loader2, Save, Sparkles } from "lucide-react";
import { RATE_CARD, WORKLOAD_TEMPLATES } from "@/config/cloudwise";

export default function WorkloadForm({
  workload,
  onChange,
  onApplyTemplate,
  onEstimate,
  onSave,
  estimating,
  saving,
  errorMessages,
}) {
  const peakRps = Math.max(...workload.trafficCurve.map((v) => Number(v) || 0), 1);

  function updateField(field, value) {
    onChange({
      ...workload,
      [field]: value,
    });
  }

  function updateHour(index, rawValue) {
    const parsed = rawValue === "" ? 0 : Math.max(0, Number(rawValue) || 0);
    const nextCurve = [...workload.trafficCurve];
    nextCurve[index] = parsed;
    onChange({
      ...workload,
      templateName: "custom",
      trafficCurve: nextCurve,
    });
  }

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-3 border-b border-blue-50 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Workload Builder</h2>
          <p className="text-xs text-slate-500">
            Choose a preset template or customize every input and hourly traffic value.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.values(WORKLOAD_TEMPLATES).map((tpl) => {
            const selected = workload.templateName === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {tpl.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Validation errors */}
      {errorMessages && errorMessages.length > 0 && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <p className="font-semibold">Please check your inputs:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {errorMessages.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Core inputs */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Scenario Name
          </label>
          <input
            type="text"
            value={workload.name}
            onChange={(e) => updateField("name", e.target.value)}
            placeholder="e.g., Campus Placement Portal"
            maxLength={120}
            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Users
          </label>
          <input
            type="number"
            min={1}
            step={1}
            value={workload.users}
            onChange={(e) => updateField("users", Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            IaaS VM Size
          </label>
          <select
            value={workload.selectedVmSize}
            onChange={(e) => updateField("selectedVmSize", e.target.value)}
            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="auto">Auto (cheapest on-demand)</option>
            {RATE_CARD.iaasSizes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — ₹{s.hourlyRate}/hr ({s.capacityRps} req/s)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Storage (GB)
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={workload.storageGb}
            onChange={(e) =>
              updateField("storageGb", Math.max(0, Number(e.target.value) || 0))
            }
            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            ₹{RATE_CARD.storagePerGbMonth} / GB-month
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Data Transfer Out (GB/month)
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={workload.dataOutGb}
            onChange={(e) =>
              updateField("dataOutGb", Math.max(0, Number(e.target.value) || 0))
            }
            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            ₹{RATE_CARD.dataTransferOutPerGb} / GB
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3 hover:border-blue-200">
          <input
            type="checkbox"
            checked={workload.needsOsControl}
            onChange={(e) => updateField("needsOsControl", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            <span className="block text-xs font-semibold text-slate-800">
              OS-level control needed
            </span>
            <span className="block text-[11px] text-slate-500">
              Root access, custom packages, kernels
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3 hover:border-blue-200">
          <input
            type="checkbox"
            checked={workload.dataOnCampus}
            onChange={(e) => updateField("dataOnCampus", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            <span className="block text-xs font-semibold text-slate-800">
              Data must stay on campus
            </span>
            <span className="block text-[11px] text-slate-500">
              Drives Private or Hybrid recommendation
            </span>
          </span>
        </label>
      </div>

      {/* 24-hour traffic curve editor */}
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">
            24-Hour Traffic Curve (requests / second)
          </label>
          <span className="text-[11px] font-medium text-blue-700">
            Peak: {peakRps} req/s
          </span>
        </div>

        {/* Mini visual bar preview */}
        <div className="mb-3 flex h-16 items-end gap-1 rounded-xl border border-blue-100 bg-[#f4f8fd] px-2 pt-3 pb-1">
          {workload.trafficCurve.map((val, idx) => {
            const pct = Math.max(6, Math.round(((Number(val) || 0) / peakRps) * 100));
            return (
              <div
                key={idx}
                className="flex flex-1 flex-col items-center justify-end gap-0.5"
                title={`${String(idx).padStart(2, "0")}:00 — ${val} req/s`}
              >
                <div
                  className="w-full rounded-t bg-blue-500/85 transition-all"
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* 24 numeric input cells */}
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
          {workload.trafficCurve.map((val, idx) => (
            <div key={idx} className="rounded-lg border border-blue-100 bg-white p-1.5">
              <label className="block text-center text-[10px] font-semibold text-blue-700">
                {String(idx).padStart(2, "0")}h
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={val}
                onChange={(e) => updateHour(idx, e.target.value)}
                aria-label={`Traffic at hour ${idx}`}
                className="mt-0.5 w-full rounded border border-slate-200 px-1 py-0.5 text-center text-xs font-medium text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-blue-50 pt-4">
        <button
          type="button"
          onClick={onEstimate}
          disabled={estimating}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
        >
          {estimating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Calculator className="h-4 w-4" />
          )}
          Run Estimate
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Scenario to Neon DB
        </button>
      </div>
    </div>
  );
}
