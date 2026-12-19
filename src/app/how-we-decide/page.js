import Link from "next/link";
import { ArrowLeft, BookOpen, Cpu, Globe, Hash, IndianRupee } from "lucide-react";
import Navbar from "@/components/Navbar";
import {
  DECISION_RULES,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise";

export default function HowWeDecidePage() {
  return (
    <div className="min-h-screen bg-[#f4f8fd]">
      <Navbar />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            <BookOpen className="h-7 w-7 text-blue-600" />
            How We Decide
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Every formula, parameter, rate card value, and recommendation rule below is
            read directly from{" "}
            <code className="rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-900">
              src/config/cloudwise.js
            </code>
            .
          </p>
        </div>

        {/* System Parameters */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Hash className="h-5 w-5 text-blue-600" />
            System Parameters (Page 1)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ParamCard
              label="Target utilisation"
              value={`${Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}%`}
              sub="Per instance"
            />
            <ParamCard
              label="Minimum instances"
              value={SYSTEM_PARAMETERS.minimumInstances}
              sub="At every hour"
            />
            <ParamCard
              label="Scale-up delay"
              value={`${SYSTEM_PARAMETERS.scaleUpDelayHours} hour`}
              sub="New instance serves from next hour"
            />
            <ParamCard
              label="Month length"
              value={`${SYSTEM_PARAMETERS.daysPerMonth} days`}
              sub={`${SYSTEM_PARAMETERS.hoursPerMonth} hours`}
            />
          </div>
          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-950">
            <strong>Core sizing formula:</strong>{" "}
            <code className="text-xs sm:text-sm">
              instances = max(minimumInstances, ceiling(req/s ÷ (instanceCapacity × targetUtilisation)))
            </code>
          </div>
        </section>

        {/* Service Model Rules */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Cpu className="h-5 w-5 text-blue-600" />
            Service Model Rules (evaluated top to bottom)
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800">
                <tr>
                  <th className="px-3 py-2.5">Rule ID</th>
                  <th className="px-3 py-2.5">Condition</th>
                  <th className="px-3 py-2.5">Outcome</th>
                  <th className="px-3 py-2.5">Reason</th>
                </tr>
              </thead>
              <tbody>
                {DECISION_RULES.serviceModel.map((rule) => (
                  <tr key={rule.id} className="border-b border-slate-100">
                    <td className="px-3 py-3 font-mono text-xs font-bold text-blue-700">
                      {rule.id}
                    </td>
                    <td className="px-3 py-3 text-slate-800">{rule.condition}</td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        {rule.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {rule.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Deployment Model Rules */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Globe className="h-5 w-5 text-blue-600" />
            Deployment Model Rules (evaluated top to bottom)
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800">
                <tr>
                  <th className="px-3 py-2.5">Rule ID</th>
                  <th className="px-3 py-2.5">Condition</th>
                  <th className="px-3 py-2.5">Outcome</th>
                  <th className="px-3 py-2.5">Reason</th>
                </tr>
              </thead>
              <tbody>
                {DECISION_RULES.deploymentModel.map((rule) => (
                  <tr key={rule.id} className="border-b border-slate-100">
                    <td className="px-3 py-3 font-mono text-xs font-bold text-blue-700">
                      {rule.id}
                    </td>
                    <td className="px-3 py-3 text-slate-800">{rule.condition}</td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-900">
                        {rule.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {rule.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ABES Cloud Rate Card */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <IndianRupee className="h-5 w-5 text-blue-600" />
            ABES Cloud Rate Card (Fictional)
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-blue-100 bg-blue-50 text-xs uppercase tracking-wide text-blue-800">
                <tr>
                  <th className="px-3 py-2.5">Option</th>
                  <th className="px-3 py-2.5">Price</th>
                  <th className="px-3 py-2.5">Capacity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RATE_CARD.iaasSizes.map((s) => (
                  <tr key={s.id}>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {s.name} ({s.specs})
                    </td>
                    <td className="px-3 py-2.5">₹{s.hourlyRate} per hour</td>
                    <td className="px-3 py-2.5">{s.capacityRps} req/s</td>
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    Reserved IaaS (any size)
                  </td>
                  <td className="px-3 py-2.5">
                    {Math.round(RATE_CARD.reservedDiscountRate * 100)}% off, charged for
                    all {SYSTEM_PARAMETERS.hoursPerMonth} hours/month
                  </td>
                  <td className="px-3 py-2.5">Same as on-demand</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {RATE_CARD.paas.name}
                  </td>
                  <td className="px-3 py-2.5">
                    ₹{RATE_CARD.paas.hourlyRate} per hour, scales 1 at a time
                  </td>
                  <td className="px-3 py-2.5">{RATE_CARD.paas.capacityRps} req/s</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {RATE_CARD.saas.name}
                  </td>
                  <td className="px-3 py-2.5">
                    ₹{RATE_CARD.saas.monthlyPerUser} per user per month
                  </td>
                  <td className="px-3 py-2.5">Unlimited</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {RATE_CARD.onPremise.name}
                  </td>
                  <td className="px-3 py-2.5">
                    ₹{RATE_CARD.onPremise.oneTimeCost.toLocaleString("en-IN")} over{" "}
                    {RATE_CARD.onPremise.amortizationMonths} months + ₹
                    {RATE_CARD.onPremise.monthlyPowerAndUpkeep.toLocaleString("en-IN")}/mo
                    power &amp; upkeep
                  </td>
                  <td className="px-3 py-2.5">
                    {RATE_CARD.onPremise.capacityRps} req/s
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-medium text-slate-900">Storage</td>
                  <td className="px-3 py-2.5">
                    ₹{RATE_CARD.storagePerGbMonth} per GB-month
                  </td>
                  <td className="px-3 py-2.5">–</td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    Data transfer out
                  </td>
                  <td className="px-3 py-2.5">
                    ₹{RATE_CARD.dataTransferOutPerGb} per GB
                  </td>
                  <td className="px-3 py-2.5">–</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Elasticity Assumptions */}
        <section className="rounded-2xl border border-blue-100 bg-white p-6 text-sm text-slate-700 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Elasticity &amp; Billing Assumptions
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-600">
            <li>
              Hour 00:00 starts pre-warmed at <code>needed[0]</code> instances.
            </li>
            <li>
              When demand increases above currently serving + launching instances, new
              instances launch immediately but start serving traffic after{" "}
              <strong>{SYSTEM_PARAMETERS.scaleUpDelayHours} hour</strong>. Any hour where{" "}
              <code>serving &lt; needed</code> is recorded as an SLA breach hour.
            </li>
            <li>
              When demand drops below serving instances, excess instances scale down
              immediately.
            </li>
            <li>
              Monthly costs scale a 24-hour day across{" "}
              <strong>{SYSTEM_PARAMETERS.daysPerMonth} days</strong> (720 hours).
            </li>
            <li>
              Storage and outbound transfer costs are added to every option and shown
              separately so comparisons remain strictly apples-to-apples.
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}

function ParamCard({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-blue-100 bg-[#f8fbff] p-4">
      <p className="text-xs font-semibold text-blue-700">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{sub}</p>
    </div>
  );
}
