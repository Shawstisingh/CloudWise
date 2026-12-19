"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Globe,
  IndianRupee,
  TrendingDown,
  Zap,
} from "lucide-react";
import { formatINR, formatNumber } from "@/lib/format";

export default function EstimateResults({ estimate, showRulesLink = true }) {
  const [showHourlyTable, setShowHourlyTable] = useState(false);

  if (!estimate) return null;

  const {
    workloadSummary,
    comparison,
    allOptions,
    bestCloudOption,
    bestOverallOption,
    recommendations,
    elasticity,
    iaasBreakdown,
    mixedPlan,
    breakEven,
    parameters,
  } = estimate;

  const costChartData = allOptions.map((opt) => ({
    name:
      opt.category === "Mixed Plan (Bonus)"
        ? "Mixed Plan"
        : opt.category.replace(" (Bonus)", ""),
    Compute: opt.computeCost,
    Storage: opt.storageCost,
    Transfer: opt.transferCost,
    total: opt.totalMonthlyCost,
  }));

  const elasticityChartData = elasticity.hourly.map((h) => ({
    hour: `${String(h.hour).padStart(2, "0")}h`,
    Needed: h.needed,
    "Serving (1h delay)": h.serving,
    "Fixed Peak": h.fixedPeak,
    rps: h.rps,
    slaBreach: h.slaBreach,
  }));

  const breakEvenChartData = breakEven.series.filter(
    (_, idx) => idx % 2 === 0 || idx === breakEven.series.length - 1 || idx === breakEven.breakEvenMonth
  );

  return (
    <div className="space-y-6">
      {/* Recommendation Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="print-card rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-700 to-blue-600 p-6 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Cpu className="h-3.5 w-3.5" />
              Recommended Service Model
            </span>
            <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-mono">
              {recommendations.serviceModel.ruleId}
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">
            {recommendations.serviceModel.model}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-blue-100">
            {recommendations.serviceModel.reason}
          </p>
        </div>

        <div className="print-card rounded-2xl border border-blue-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Globe className="h-3.5 w-3.5" />
              Recommended Deployment Model
            </span>
            <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-mono text-blue-700">
              {recommendations.deploymentModel.ruleId}
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {recommendations.deploymentModel.model}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {recommendations.deploymentModel.reason}
          </p>
          {showRulesLink && (
            <Link
              href="/how-we-decide"
              className="no-print mt-3 inline-block text-xs font-semibold text-blue-700 underline hover:text-blue-800"
            >
              See every decision rule on “How we decide” →
            </Link>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Lowest Monthly Cost"
          value={formatINR(bestOverallOption.totalMonthlyCost)}
          sub={bestOverallOption.name}
          icon={IndianRupee}
          accent="blue"
        />
        <KpiCard
          label="Over-Provisioning Waste"
          value={`${elasticity.overProvisioningWastePercent}%`}
          sub={`${elasticity.wastedInstanceHoursPerDay} wasted inst-hrs/day vs fixed peak`}
          icon={TrendingDown}
          accent="sky"
        />
        <KpiCard
          label="Money Saved by Scaling"
          value={formatINR(elasticity.monthlySavingsByScaling)}
          sub={`Per 30-day month (${elasticity.vmSize.name})`}
          icon={Zap}
          accent="emerald"
        />
        <KpiCard
          label="SLA Breach Hours"
          value={`${elasticity.slaBreachCount} / 24h`}
          sub={`From ${parameters.scaleUpDelayHours}h scale-up delay`}
          icon={elasticity.slaBreachCount > 0 ? AlertTriangle : CheckCircle2}
          accent={elasticity.slaBreachCount > 0 ? "amber" : "emerald"}
        />
      </div>

      {/* Monthly Cost Comparison Chart & Table */}
      <section className="print-card rounded-2xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              30-Day Monthly Cost Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Compute, storage ({workloadSummary.storageGb} GB × ₹2), and transfer ({workloadSummary.dataOutGb} GB × ₹5) shown separately.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <Award className="h-3.5 w-3.5" />
            Best Cloud: {bestCloudOption.category} ({formatINR(bestCloudOption.totalMonthlyCost)})
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={costChartData}
              margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#334155" }} />
              <YAxis
                tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <Tooltip
                formatter={(value, key) => [formatINR(value), key]}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #bfdbfe",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Compute" stackId="a" fill="#1d4ed8" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Storage" stackId="a" fill="#38bdf8" />
              <Bar dataKey="Transfer" stackId="a" fill="#93c5fd" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Comparison Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-blue-100 bg-blue-50/70 text-xs uppercase tracking-wide text-blue-800">
                <th className="px-3 py-2.5">Option</th>
                <th className="px-3 py-2.5">Details</th>
                <th className="px-3 py-2.5 text-right">Compute / Sub</th>
                <th className="px-3 py-2.5 text-right">Storage</th>
                <th className="px-3 py-2.5 text-right">Transfer Out</th>
                <th className="px-3 py-2.5 text-right">Monthly Total</th>
              </tr>
            </thead>
            <tbody>
              {[...comparison, allOptions[allOptions.length - 1]].map((opt) => {
                const isBest = opt.key === bestOverallOption.key;
                return (
                  <tr
                    key={opt.key}
                    className={`border-b border-slate-100 ${
                      isBest ? "bg-blue-50/60 font-semibold" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="px-3 py-3 text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{opt.name}</span>
                        {isBest && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            LOWEST
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">{opt.specs}</td>
                    <td className="px-3 py-3 text-right text-slate-800">
                      {formatINR(opt.computeCost, 2)}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-600">
                      {formatINR(opt.storageCost, 2)}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-600">
                      {formatINR(opt.transferCost, 2)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-blue-900">
                      {formatINR(opt.totalMonthlyCost, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* All IaaS VM sizes mini comparison */}
        <div className="mt-5 rounded-xl border border-blue-100 bg-[#f4f8fd] p-4">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-blue-800">
            All IaaS VM Sizes Compared ({parameters.daysPerMonth}-day month)
          </h4>
          <div className="grid gap-3 md:grid-cols-3">
            {iaasBreakdown.map((item) => (
              <div
                key={item.size.id}
                className={`rounded-lg border bg-white p-3 text-xs ${
                  item.size.id === elasticity.vmSize.id
                    ? "border-blue-500 ring-1 ring-blue-200"
                    : "border-blue-100"
                }`}
              >
                <p className="font-bold text-slate-900">
                  {item.size.name} ({item.size.capacityRps} req/s)
                </p>
                <p className="text-[11px] text-slate-500">
                  {item.size.specs} · ₹{item.size.hourlyRate}/hr
                </p>
                <div className="mt-2 space-y-1 text-slate-700">
                  <div className="flex justify-between">
                    <span>On-demand:</span>
                    <span className="font-semibold">
                      {formatINR(item.onDemand.totalMonthlyCost)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Reserved (720h):</span>
                    <span className="font-semibold">
                      {formatINR(item.reserved.totalMonthlyCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-blue-700">
                    <span>
                      Mixed ({item.mixedPlan.reservedInstances}R +{" "}
                      {item.mixedPlan.maxOnDemandBurst}OD):
                    </span>
                    <span className="font-bold">
                      {formatINR(item.mixedPlan.totalMonthlyCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Waste / SLA breaches:</span>
                    <span>
                      {item.overProvisioningWastePercent}% / {item.slaBreachCount}h
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 24-Hour Elasticity Simulator */}
      <section className="print-card rounded-2xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              24-Hour Elasticity Simulator ({elasticity.vmSize.name})
            </h3>
            <p className="text-xs text-slate-500">
              Target utilisation: {Math.round(parameters.targetUtilisation * 100)}% (
              {elasticity.effectiveCapacityPerInstance} req/s per instance) · Min:{" "}
              {parameters.minimumInstances} · Scale-up delay:{" "}
              {parameters.scaleUpDelayHours} hour.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-700">
              Elastic: {elasticity.elasticInstanceHoursPerDay} inst-hrs/day
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
              Fixed Peak: {elasticity.fixedInstanceHoursPerDay} inst-hrs/day
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={elasticityChartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #bfdbfe",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="Needed"
                fill="#60a5fa"
                radius={[4, 4, 0, 0]}
                name="Instances Needed"
              />
              <Line
                type="stepAfter"
                dataKey="Serving (1h delay)"
                stroke="#1d4ed8"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="Fixed Peak"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* SLA Breach Hours list */}
        <div className="mt-5">
          {elasticity.slaBreachHours.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                Zero SLA breach hours! Active instances kept pace with demand across all 24 hours.
              </span>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {elasticity.slaBreachHours.length} SLA Breach Hour(s) Caused by{" "}
                {parameters.scaleUpDelayHours}-Hour Scale-Up Delay
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {elasticity.slaBreachHours.map((b) => (
                  <div
                    key={b.hour}
                    className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                  >
                    <p className="font-bold text-amber-900">
                      {b.label} — {formatNumber(b.rps)} req/s
                    </p>
                    <p className="text-slate-600">
                      Needed <strong>{b.needed}</strong>, serving only{" "}
                      <strong>{b.serving}</strong> (shortfall:{" "}
                      <strong className="text-red-600">
                        {formatNumber(b.shortfallRps, 1)} req/s
                      </strong>
                      )
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Collapsible hourly data table */}
        <div className="no-print mt-4">
          <button
            type="button"
            onClick={() => setShowHourlyTable((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
          >
            {showHourlyTable ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {showHourlyTable ? "Hide" : "Show"} 24-hour breakdown table
          </button>

          {showHourlyTable && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-blue-100">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-blue-50 text-blue-800">
                  <tr>
                    <th className="px-3 py-2">Hour</th>
                    <th className="px-3 py-2 text-right">Traffic (req/s)</th>
                    <th className="px-3 py-2 text-right">Needed</th>
                    <th className="px-3 py-2 text-right">Serving</th>
                    <th className="px-3 py-2 text-right">Fixed Peak</th>
                    <th className="px-3 py-2 text-right">Elastic Cost/hr</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {elasticity.hourly.map((h) => (
                    <tr
                      key={h.hour}
                      className={`border-t border-slate-100 ${
                        h.slaBreach ? "bg-amber-50/70" : ""
                      }`}
                    >
                      <td className="px-3 py-1.5 font-medium">{h.label}</td>
                      <td className="px-3 py-1.5 text-right">{h.rps}</td>
                      <td className="px-3 py-1.5 text-right font-semibold">{h.needed}</td>
                      <td className="px-3 py-1.5 text-right">{h.serving}</td>
                      <td className="px-3 py-1.5 text-right text-slate-500">
                        {h.fixedPeak}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {formatINR(h.hourlyCostElastic)}
                      </td>
                      <td className="px-3 py-1.5">
                        {h.slaBreach ? (
                          <span className="rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            SLA BREACH
                          </span>
                        ) : (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Bonus Row: Mixed Plan & Break-Even Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Mixed Plan Bonus */}
        <section className="print-card rounded-2xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                Bonus Feature · Mixed Plan Optimizer
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Best Reserved + On-Demand Mix ({mixedPlan.vmSize.name})
              </h3>
            </div>
            <span className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white">
              {mixedPlan.reservedInstances}R + {mixedPlan.maxOnDemandBurst}OD
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            Reserving <strong>{mixedPlan.reservedInstances} base instance(s)</strong>{" "}
            (40% off for 720h) and bursting up to{" "}
            <strong>{mixedPlan.maxOnDemandBurst} on-demand instance(s)</strong>{" "}
            costs <strong>{formatINR(mixedPlan.totalMonthlyCost, 2)}/month</strong>.
          </p>

          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-blue-50 p-3">
              <p className="text-blue-700">Saves vs On-demand</p>
              <p className="mt-1 text-lg font-bold text-blue-900">
                {formatINR(mixedPlan.savingsVsOnDemand)}
              </p>
            </div>
            <div className="rounded-xl bg-sky-50 p-3">
              <p className="text-sky-700">Saves vs Reserved</p>
              <p className="mt-1 text-lg font-bold text-sky-900">
                {formatINR(mixedPlan.savingsVsReserved)}
              </p>
            </div>
          </div>

          <div className="mt-4 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mixedPlan.candidates}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="reservedInstances"
                  tickFormatter={(v) => `${v}R`}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v) => [formatINR(v, 2), "Monthly Total"]}
                  labelFormatter={(l) => `${l} reserved instance(s)`}
                />
                <Bar dataKey="totalMonthlyCost" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Break-Even Bonus */}
        <section className="print-card rounded-2xl border border-blue-100 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                Bonus Feature · Break-Even Analysis
              </span>
              <h3 className="text-base font-bold text-slate-900">
                On-Premise vs Best Cloud
              </h3>
            </div>
            <span
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                breakEven.breakEvenMonth
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {breakEven.breakEvenMonth
                ? `Month ${breakEven.breakEvenMonth}`
                : "No break-even"}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            One-time hardware CapEx is{" "}
            <strong>{formatINR(breakEven.oneTimeCapex)}</strong> plus{" "}
            <strong>{formatINR(breakEven.monthlyRecurringOnPrem)}/mo</strong>{" "}
            (power, upkeep, storage &amp; transfer).{" "}
            {breakEven.breakEvenMonth
              ? `On-premise becomes cheaper than ${bestCloudOption.category} starting in month ${breakEven.breakEvenMonth}.`
              : `${bestCloudOption.category} remains cheaper than on-premise ongoing costs.`}
          </p>

          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={breakEvenChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tickFormatter={(v) =>
                    `₹${v >= 100000 ? `${(v / 100000).toFixed(1)}L` : `${Math.round(v / 1000)}k`}`
                  }
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v, name) => [formatINR(v), name]}
                  labelFormatter={(l) => `Month ${l.replace("M", "")}`}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="onPremCumulative"
                  name="On-Premise Cumulative"
                  stroke="#0f172a"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cloudCumulative"
                  name={`${bestCloudOption.category} Cumulative`}
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <p className="text-center text-xs text-slate-400">
        All costs are simulated using the fictional ABES Cloud rate card. Nothing is really charged.
      </p>
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, accent }) {
  const accentMap = {
    blue: "bg-blue-50 text-blue-600",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <div className="print-card rounded-xl border border-blue-100 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            accentMap[accent] || accentMap.blue
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  );
}
