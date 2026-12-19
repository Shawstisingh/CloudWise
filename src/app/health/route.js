import { execSync } from "node:child_process";
import { NextResponse } from "next/server";
import { PROBLEM_META } from "@/config/cloudwise";

export const dynamic = "force-dynamic";

function resolveCommitSha() {
  const fromEnv =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.COMMIT_REF;

  if (fromEnv && typeof fromEnv === "string") {
    return fromEnv.trim().slice(0, 7);
  }

  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim()
      .slice(0, 7);
  } catch {
    return "local";
  }
}

/**
 * Mandatory evaluation endpoint (Page 2):
 * Returns JSON like: { "roll_no": "2300320100147", "problem": 2, "commit": "a1b2c3d" }
 */
export async function GET() {
  const rollNo = process.env.STUDENT_ROLL_NO || "SET_STUDENT_ROLL_NO";
  const commit = resolveCommitSha();

  return NextResponse.json({
    roll_no: rollNo,
    problem: PROBLEM_META.problemNumber,
    commit,
  });
}
