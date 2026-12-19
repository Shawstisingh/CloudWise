import { NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/estimator";
import { validateWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Accepts workload JSON and returns the full ABES Cloud cost breakdown,
 * recommendations, 24-hour elasticity simulation, mixed plan, and break-even data.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid JSON body.",
        details: ["Please send a valid JSON payload with Content-Type: application/json."],
      },
      { status: 400 }
    );
  }

  const validation = validateWorkloadInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        ok: false,
        error: "Workload validation failed.",
        details: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const estimate = estimateWorkload(validation.data);
    return NextResponse.json({
      ok: true,
      ...estimate,
    });
  } catch (error) {
    console.error("Estimate calculation failed:", error?.message);
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to calculate estimate.",
      },
      { status: 500 }
    );
  }
}
