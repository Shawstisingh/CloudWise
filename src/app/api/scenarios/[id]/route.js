import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isValidUuid } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Invalid scenario ID format." },
      { status: 400 }
    );
  }

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT
        id,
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
        estimate_json,
        created_at
      FROM scenarios
      WHERE id = ${id}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Scenario not found." },
        { status: 404 }
      );
    }

    const row = rows[0];
    return NextResponse.json({
      ok: true,
      scenario: {
        ...row,
        storage_gb: Number(row.storage_gb),
        data_out_gb: Number(row.data_out_gb),
        best_monthly_cost: Number(row.best_monthly_cost),
      },
    });
  } catch (error) {
    console.error("Failed to fetch scenario:", error?.message);
    return NextResponse.json(
      { ok: false, error: "Could not retrieve scenario from Neon PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Invalid scenario ID format." },
      { status: 400 }
    );
  }

  try {
    const sql = getDb();
    const rows = await sql`
      DELETE FROM scenarios
      WHERE id = ${id}
      RETURNING id
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Scenario not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, deletedId: rows[0].id });
  } catch (error) {
    console.error("Failed to delete scenario:", error?.message);
    return NextResponse.json(
      { ok: false, error: "Could not delete scenario from Neon PostgreSQL." },
      { status: 500 }
    );
  }
}
