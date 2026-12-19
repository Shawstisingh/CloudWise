import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, HardDrive, Network, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import EstimateResults from "@/components/EstimateResults";
import ScenarioActions from "@/components/ScenarioActions";
import { getDb } from "@/lib/db";
import { formatDateTime, isValidUuid } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({ params }) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    notFound();
  }

  let scenario = null;
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT
        id,
        name,
        template_name,
        users,
        storage_gb,
        data_out_gb,
        needs_os_control,
        data_on_campus,
        selected_vm_size,
        recommended_service_model,
        recommended_deployment_model,
        best_option_name,
        best_monthly_cost,
        estimate_json,
        created_at
      FROM scenarios
      WHERE id = ${id}
      LIMIT 1
    `;
    scenario = rows[0] || null;
  } catch (err) {
    console.error("Error loading scenario page:", err?.message);
  }

  if (!scenario) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f4f8fd]">
      <Navbar />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <ScenarioActions scenarioId={scenario.id} />
        </div>

        {/* Scenario Header Summary */}
        <section className="print-card rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Saved Scenario Report · {scenario.template_name || "custom"}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {scenario.name}
              </h1>
              <p className="mt-1 font-mono text-xs text-slate-400">
                ID: {scenario.id}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-800">
                OS Control: {scenario.needs_os_control ? "Yes" : "No"}
              </span>
              <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-800">
                On-Campus Data: {scenario.data_on_campus ? "Yes" : "No"}
              </span>
            </div>
          </div>

          <div className="mt-5 grid gap-3 border-t border-blue-50 pt-4 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <span>
                <strong>{scenario.users}</strong> users
              </span>
            </div>
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-blue-600" />
              <span>
                <strong>{Number(scenario.storage_gb)} GB</strong> storage
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-blue-600" />
              <span>
                <strong>{Number(scenario.data_out_gb)} GB</strong> transfer out/mo
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span>Saved {formatDateTime(scenario.created_at)}</span>
            </div>
          </div>
        </section>

        <EstimateResults estimate={scenario.estimate_json} />
      </main>
    </div>
  );
}
