import { RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudwise";

const VALID_VM_SIZES = ["auto", ...RATE_CARD.iaasSizes.map((s) => s.id)];

/**
 * Validates and normalises a workload JSON payload.
 * Returns { valid: true, data } or { valid: false, errors: string[] }.
 */
export function validateWorkloadInput(raw) {
  const errors = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      errors: ["Request body must be a JSON object describing the workload."],
    };
  }

  const name =
    typeof raw.name === "string" && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 120)
      : "Untitled Scenario";

  const templateName =
    typeof raw.templateName === "string" && raw.templateName.trim().length > 0
      ? raw.templateName.trim().slice(0, 60)
      : "custom";

  const users = Number(raw.users);
  if (!Number.isInteger(users) || users < 1 || users > 10000000) {
    errors.push("users must be a whole number between 1 and 10,000,000.");
  }

  const storageGb = Number(raw.storageGb);
  if (!Number.isFinite(storageGb) || storageGb < 0 || storageGb > 10000000) {
    errors.push("storageGb must be a number between 0 and 10,000,000.");
  }

  const dataOutGb = Number(raw.dataOutGb);
  if (!Number.isFinite(dataOutGb) || dataOutGb < 0 || dataOutGb > 10000000) {
    errors.push("dataOutGb must be a number between 0 and 10,000,000.");
  }

  if (typeof raw.needsOsControl !== "boolean") {
    errors.push("needsOsControl must be a boolean (true or false).");
  }

  if (typeof raw.dataOnCampus !== "boolean") {
    errors.push("dataOnCampus must be a boolean (true or false).");
  }

  const selectedVmSize =
    raw.selectedVmSize === undefined || raw.selectedVmSize === null
      ? "auto"
      : String(raw.selectedVmSize);
  if (!VALID_VM_SIZES.includes(selectedVmSize)) {
    errors.push(`selectedVmSize must be one of: ${VALID_VM_SIZES.join(", ")}.`);
  }

  let trafficCurve = [];
  if (
    !Array.isArray(raw.trafficCurve) ||
    raw.trafficCurve.length !== SYSTEM_PARAMETERS.hoursPerDay
  ) {
    errors.push(
      `trafficCurve must be an array of exactly ${SYSTEM_PARAMETERS.hoursPerDay} hourly values (req/s).`
    );
  } else {
    trafficCurve = raw.trafficCurve.map((val, idx) => {
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0 || n > 10000000) {
        errors.push(`trafficCurve[${idx}] (hour ${idx}) must be a number between 0 and 10,000,000.`);
        return 0;
      }
      return Math.round(n * 100) / 100;
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      name,
      templateName,
      users,
      storageGb: Math.round(storageGb * 100) / 100,
      dataOutGb: Math.round(dataOutGb * 100) / 100,
      needsOsControl: raw.needsOsControl,
      dataOnCampus: raw.dataOnCampus,
      selectedVmSize,
      trafficCurve,
    },
  };
}
