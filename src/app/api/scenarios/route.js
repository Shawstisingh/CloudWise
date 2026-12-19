import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { estimateWorkload } from "@/lib/estimator";
import { validateWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * GET /api/scenarios
 * Lists saved scenarios from Neon PostgreSQL (summary columns only for low egress).
 */
export async function GET() {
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
        best_option_key,
        best_option_name,
        best_monthly_cost,
        created_at
      FROM scenarios
      ORDER BY created_at DESC
      LIMIT 100
    `;

    return NextResponse.json({
      ok: true,
      scenarios: rows.map((r) => ({
        ...r,
        storage_gb: Number(r.storage_gb),
        data_out_gb: Number(r.data_out_gb),
        best_monthly_cost: Number(r.best_monthly_cost),
      })),
    });
  } catch (error) {
    console.error("Failed to list scenarios:", error?.message);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not load saved scenarios from Neon PostgreSQL.",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scenarios
 * Validates input, recomputes the full estimate server-side, and stores it in Neon.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const validation = validateWorkloadInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please fix the invalid workload fields before saving.",
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const workload = validation.data;
    const estimate = estimateWorkload(workload);
    const sql = getDb();

    const rows = await sql`
      INSERT INTO scenarios (
        name,
        template_name,
        users,
        traffic_curve,
        storage_gb,
        data_out_gb,
        needs_os_control,
        data_on_campus,
        selected_vm_size,
        recommended_service_model,
        recommended_deployment_model,
        best_option_key,
        best_option_name,
        best_monthly_cost,
        estimate_json
      )
      VALUES (
        ${workload.name},
        ${workload.templateName},
        ${workload.users},
        ${JSON.stringify(workload.trafficCurve)}::jsonb,
        ${workload.storageGb},
        ${workload.dataOutGb},
        ${workload.needsOsControl},
        ${workload.dataOnCampus},
        ${estimate.selectedVmSize},
        ${estimate.recommendations.serviceModel.model},
        ${estimate.recommendations.deploymentModel.model},
        ${estimate.bestOverallOption.key},
        ${estimate.bestOverallOption.name},
        ${estimate.bestOverallOption.totalMonthlyCost},
        ${JSON.stringify(estimate)}::jsonb
      )
      RETURNING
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
        best_option_key,
        best_option_name,
        best_monthly_cost,
        created_at
    `;

    const saved = rows[0];
    return NextResponse.json(
      {
        ok: true,
        id: saved.id,
        shareUrl: `/scenario/${saved.id}`,
        scenario: {
          ...saved,
          storage_gb: Number(saved.storage_gb),
          data_out_gb: Number(saved.data_out_gb),
          best_monthly_cost: Number(saved.best_monthly_cost),
        },
        estimate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to save scenario:", error?.message);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save scenario to Neon PostgreSQL.",
      },
      { status: 500 }
    );
  }
}
