"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowLeft, GitCompareArrows, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { formatINR } from "@/lib/format";

export default function ComparePage() {
  const [list, setList] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState("");

  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [scenarioA, setScenarioA] = useState(null);
  const [scenarioB, setScenarioB] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetch("/api/scenarios", { cache: "no-store" })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok || !data.ok) {
          setError(data.error || "Could not load saved scenarios.");
          return;
        }
        const items = data.scenarios || [];
        setList(items);
        if (items.length >= 2) {
          setIdA(items[0].id);
          setIdB(items[1].id);
        } else if (items.length === 1) {
          setIdA(items[0].id);
        }
      })
      .catch(() => setError("Network error while loading scenarios."))
      .finally(() => setLoadingList(false));
  }, []);

  useEffect(() => {
    if (!idA || !idB) {
      setScenarioA(null);
      setScenarioB(null);
      return;
    }

    let active = true;
    setLoadingDetails(true);
    setError("");
    Promise.all([
      fetch(`/api/scenarios/${idA}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`/api/scenarios/${idB}`, { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([resA, resB]) => {
        if (!active) return;
        if (resA.ok && resB.ok) {
          setScenarioA(resA.scenario);
          setScenarioB(resB.scenario);
        } else {
          setError("Could not load details for one or both selected scenarios.");
        }
      })
      .catch(() => {
        if (active) setError("Network error while comparing scenarios.");
      })
      .finally(() => {
        if (active) setLoadingDetails(false);
      });

    return () => {
      active = false;
    };
  }, [idA, idB]);

  const estA = scenarioA?.estimate_json;
  const estB = scenarioB?.estimate_json;

  const chartData =
    estA && estB
      ? estA.comparison.map((optA, idx) => ({
          option: optA.category,
          [scenarioA.name]: optA.totalMonthlyCost,
          [scenarioB.name]: estB.comparison[idx]?.totalMonthlyCost ?? 0,
        }))
      : [];

  return (
    <div className="min-h-screen bg-[#f4f8fd]">
      <Navbar />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <GitCompareArrows className="h-6 w-6 text-blue-600" />
              Compare Any Two Saved Scenarios
            </h1>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loadingList ? (
          <div className="flex items-center justify-center rounded-2xl border border-blue-100 bg-white p-10 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
            Loading saved scenarios from Neon PostgreSQL...
          </div>
        ) : list.length < 2 ? (
          <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-800">
              Save at least 2 scenarios to compare them side by side.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Currently found {list.length} saved scenario(s) in Neon PostgreSQL.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <>
            {/* Pickers */}
            <section className="grid gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-xs md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-blue-700">
                  Scenario A
                </label>
                <select
                  value={idA}
                  onChange={(e) => setIdA(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {list.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatINR(s.best_monthly_cost)}/mo)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-sky-700">
                  Scenario B
                </label>
                <select
                  value={idB}
                  onChange={(e) => setIdB(e.target.value)}
                  className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {list.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatINR(s.best_monthly_cost)}/mo)
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {loadingDetails || !estA || !estB ? (
              <div className="flex items-center justify-center rounded-2xl border border-blue-100 bg-white p-10 text-sm text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
                Loading comparison data...
              </div>
            ) : (
              <>
                {/* Side-by-side Chart */}
                <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
                  <h2 className="mb-4 text-lg font-bold text-slate-900">
                    Monthly Cost Comparison (₹ / 30-day month)
                  </h2>
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="option" tick={{ fontSize: 12 }} />
                        <YAxis
                          tickFormatter={(v) =>
                            `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
                          }
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip formatter={(val) => formatINR(val, 2)} />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar
                          dataKey={scenarioA.name}
                          fill="#1d4ed8"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey={scenarioB.name}
                          fill="#38bdf8"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Side-by-side Metric Table */}
                <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-900">
                        <tr>
                          <th className="px-4 py-3">Metric</th>
                          <th className="px-4 py-3 text-right">
                            A: {scenarioA.name}
                          </th>
                          <th className="px-4 py-3 text-right">
                            B: {scenarioB.name}
                          </th>
                          <th className="px-4 py-3 text-right">Diff (B − A)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <CompareRow
                          label="Users"
                          a={scenarioA.users}
                          b={scenarioB.users}
                          diff={`${scenarioB.users - scenarioA.users}`}
                        />
                        <CompareRow
                          label="Peak Traffic (req/s)"
                          a={estA.workloadSummary.peakRps}
                          b={estB.workloadSummary.peakRps}
                          diff={`${
                            estB.workloadSummary.peakRps -
                            estA.workloadSummary.peakRps
                          }`}
                        />
                        <CompareRow
                          label="Storage / Transfer Out"
                          a={`${scenarioA.storage_gb} GB / ${scenarioA.data_out_gb} GB`}
                          b={`${scenarioB.storage_gb} GB / ${scenarioB.data_out_gb} GB`}
                          diff="—"
                        />
                        <CompareRow
                          label="Service Model"
                          a={estA.recommendations.serviceModel.model}
                          b={estB.recommendations.serviceModel.model}
                          diff="—"
                        />
                        <CompareRow
                          label="Deployment Model"
                          a={estA.recommendations.deploymentModel.model}
                          b={estB.recommendations.deploymentModel.model}
                          diff="—"
                        />
                        <CompareRow
                          label="Over-Provisioning Waste (%)"
                          a={`${estA.elasticity.overProvisioningWastePercent}%`}
                          b={`${estB.elasticity.overProvisioningWastePercent}%`}
                          diff={`${(
                            estB.elasticity.overProvisioningWastePercent -
                            estA.elasticity.overProvisioningWastePercent
                          ).toFixed(2)}%`}
                        />
                        <CompareRow
                          label="Monthly Scaling Savings"
                          a={formatINR(estA.elasticity.monthlySavingsByScaling)}
                          b={formatINR(estB.elasticity.monthlySavingsByScaling)}
                          diff={formatINR(
                            estB.elasticity.monthlySavingsByScaling -
                              estA.elasticity.monthlySavingsByScaling
                          )}
                        />
                        <CompareRow
                          label="SLA Breach Hours (1h delay)"
                          a={`${estA.elasticity.slaBreachCount}h`}
                          b={`${estB.elasticity.slaBreachCount}h`}
                          diff={`${
                            estB.elasticity.slaBreachCount -
                            estA.elasticity.slaBreachCount
                          }h`}
                        />
                        <CompareRow
                          label="Best Monthly Cost"
                          a={formatINR(estA.bestOverallOption.totalMonthlyCost, 2)}
                          b={formatINR(estB.bestOverallOption.totalMonthlyCost, 2)}
                          diff={formatINR(
                            estB.bestOverallOption.totalMonthlyCost -
                              estA.bestOverallOption.totalMonthlyCost,
                            2
                          )}
                          highlight
                        />
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function CompareRow({ label, a, b, diff, highlight = false }) {
  return (
    <tr
      className={`border-b border-slate-100 ${
        highlight ? "bg-blue-50/70 font-bold text-blue-900" : ""
      }`}
    >
      <td className="px-4 py-3 text-slate-700">{label}</td>
      <td className="px-4 py-3 text-right text-slate-900">{a}</td>
      <td className="px-4 py-3 text-right text-slate-900">{b}</td>
      <td className="px-4 py-3 text-right font-semibold text-blue-700">{diff}</td>
    </tr>
  );
}
