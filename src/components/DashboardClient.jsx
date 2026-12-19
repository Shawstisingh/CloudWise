"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { DEFAULT_WORKLOAD, PROBLEM_META } from "@/config/cloudwise";
import WorkloadForm from "@/components/WorkloadForm";
import EstimateResults from "@/components/EstimateResults";
import SavedScenariosList from "@/components/SavedScenariosList";

export default function DashboardClient({ initialEstimate }) {
  const [workload, setWorkload] = useState(DEFAULT_WORKLOAD);
  const [estimate, setEstimate] = useState(initialEstimate);
  const [estimating, setEstimating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [toast, setToast] = useState(null);

  const [scenarios, setScenarios] = useState([]);
  const [loadingScenarios, setLoadingScenarios] = useState(true);
  const [scenariosError, setScenariosError] = useState("");

  const fetchScenarios = useCallback(async () => {
    setLoadingScenarios(true);
    setScenariosError("");
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setScenariosError(data.error || "Could not load saved scenarios.");
      } else {
        setScenarios(data.scenarios || []);
      }
    } catch {
      setScenariosError("Network error while loading saved scenarios.");
    } finally {
      setLoadingScenarios(false);
    }
  }, []);

  useEffect(() => {
    fetchScenarios();
  }, [fetchScenarios]);

  async function runEstimate(payload = workload) {
    setEstimating(true);
    setErrors([]);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrors(data.details || [data.error || "Failed to compute estimate."]);
        return;
      }
      setEstimate(data);
    } catch {
      setErrors(["Network error calling POST /api/estimate."]);
    } finally {
      setEstimating(false);
    }
  }

  function handleApplyTemplate(tpl) {
    const next = {
      name: `${tpl.name} Scenario`,
      templateName: tpl.id,
      users: tpl.users,
      storageGb: tpl.storageGb,
      dataOutGb: tpl.dataOutGb,
      needsOsControl: tpl.needsOsControl,
      dataOnCampus: tpl.dataOnCampus,
      selectedVmSize: "auto",
      trafficCurve: [...tpl.trafficCurve],
    };
    setWorkload(next);
    runEstimate(next);
  }

  async function handleSave() {
    setSaving(true);
    setErrors([]);
    setToast(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrors(data.details || [data.error || "Failed to save scenario."]);
        return;
      }
      setEstimate(data.estimate);
      setToast({
        message: `Saved "${data.scenario.name}" to Neon PostgreSQL.`,
        shareUrl: data.shareUrl,
      });
      await fetchScenarios();
    } catch {
      setErrors(["Network error saving scenario to database."]);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.ok) {
        setScenarios((prev) => prev.filter((item) => item.id !== id));
      } else {
        setScenariosError(data.error || "Could not delete scenario.");
      }
    } catch {
      setScenariosError("Network error while deleting scenario.");
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Blue-and-White Hero Banner */}
      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-700 via-blue-600 to-sky-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-blue-50">
              <ShieldCheck className="h-3.5 w-3.5" />
              Simulated ABES Cloud rate card · Zero cost · Neon PostgreSQL
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {PROBLEM_META.projectName}: {PROBLEM_META.problemTitle}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100">
              Enter your startup’s workload to get service and deployment recommendations,
              30-day cost breakdowns, 24-hour elasticity simulation with the 1-hour scale-up
              delay, mixed-plan optimization, and break-even analysis.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href="/compare"
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              Compare Scenarios
            </Link>
            <Link
              href="/how-we-decide"
              className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-xs hover:bg-blue-50"
            >
              How We Decide
            </Link>
          </div>
        </div>
      </section>

      {/* Success Toast after saving */}
      {toast && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{toast.message}</span>
          </div>
          <Link
            href={toast.shareUrl}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Open Shareable URL
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Workload Form */}
      <WorkloadForm
        workload={workload}
        onChange={setWorkload}
        onApplyTemplate={handleApplyTemplate}
        onEstimate={() => runEstimate()}
        onSave={handleSave}
        estimating={estimating}
        saving={saving}
        errorMessages={errors}
      />

      {/* Full Results */}
      <EstimateResults estimate={estimate} />

      {/* Saved Scenarios from Neon DB */}
      <SavedScenariosList
        scenarios={scenarios}
        loading={loadingScenarios}
        error={scenariosError}
        onDelete={handleDelete}
      />
    </main>
  );
}
