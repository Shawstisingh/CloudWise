/**
 * CloudWise — Single Source of Truth Configuration
 * ABES Engineering College · Cloud Hackathon 2026 · Problem 2
 *
 * Every system parameter and ABES Cloud rate card value from Page 1 lives here.
 * To change a parameter during evaluation/viva, edit only this file.
 */

export const PROBLEM_META = {
  projectName: "CloudWise",
  problemNumber: 2,
  problemTitle: "A service-model and cost advisor",
  currencySymbol: "₹",
  currencyCode: "INR",
};

/** Page 1: System parameters */
export const SYSTEM_PARAMETERS = {
  targetUtilisation: 0.7, // 70% per instance
  minimumInstances: 1, // 1, at every hour
  scaleUpDelayHours: 1, // 1 hour: a new instance serves traffic only from the next hour
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720, // 30 days × 24 hours
  breakEvenHorizonMonths: 48,
};

/** Page 1: ABES Cloud rate card (fictional prices in INR) */
export const RATE_CARD = {
  iaasSizes: [
    {
      id: "small",
      name: "IaaS VM Small",
      specs: "2 vCPU, 4 GB",
      hourlyRate: 4, // ₹4 per hour
      capacityRps: 100, // 100 req/s
    },
    {
      id: "medium",
      name: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB",
      hourlyRate: 8, // ₹8 per hour
      capacityRps: 200, // 200 req/s
    },
    {
      id: "large",
      name: "IaaS VM Large",
      specs: "8 vCPU, 16 GB",
      hourlyRate: 16, // ₹16 per hour
      capacityRps: 400, // 400 req/s
    },
  ],
  reservedDiscountRate: 0.4, // 40% off, charged for all 720 hours of the month
  paas: {
    id: "paas",
    name: "PaaS app instance",
    specs: "Scales one instance at a time",
    hourlyRate: 6, // ₹6 per hour
    capacityRps: 150, // 150 req/s
  },
  saas: {
    id: "saas",
    name: "SaaS subscription",
    specs: "Unlimited traffic capacity",
    monthlyPerUser: 150, // ₹150 per user per month
  },
  onPremise: {
    id: "on_premise",
    name: "On-premise server (= VM Large)",
    specs: "Equivalent to 8 vCPU, 16 GB",
    oneTimeCost: 240000, // ₹2,40,000 one-time
    amortizationMonths: 36, // over 36 months
    monthlyPowerAndUpkeep: 3000, // ₹3,000 a month for power and upkeep
    capacityRps: 400, // 400 req/s
  },
  storagePerGbMonth: 2, // ₹2 per GB-month
  dataTransferOutPerGb: 5, // ₹5 per GB
};

/**
 * Built-in 24-hour workload templates (req/s for hours 00:00 to 23:00).
 * Users can pick a template and edit any individual hour.
 */
export const WORKLOAD_TEMPLATES = {
  college_erp: {
    id: "college_erp",
    name: "College ERP",
    description: "Quiet overnight, sharp morning attendance and afternoon exam-portal peaks.",
    users: 800,
    storageGb: 250,
    dataOutGb: 400,
    needsOsControl: false,
    dataOnCampus: true,
    trafficCurve: [
      12, 8, 6, 6, 8, 18, 45, 110, 260, 320, 290, 240,
      210, 275, 310, 260, 195, 120, 85, 65, 50, 38, 25, 16,
    ],
  },
  food_delivery: {
    id: "food_delivery",
    name: "Food Delivery",
    description: "Strong lunch (12–14h) and dinner (19–22h) demand surges.",
    users: 2500,
    storageGb: 500,
    dataOutGb: 1200,
    needsOsControl: false,
    dataOnCampus: false,
    trafficCurve: [
      40, 25, 18, 15, 18, 30, 55, 95, 130, 145, 180, 340,
      460, 420, 240, 150, 175, 290, 480, 560, 510, 360, 190, 95,
    ],
  },
  flash_sale: {
    id: "flash_sale",
    name: "E-Commerce Flash Sale",
    description: "Extreme midday launch spike testing elasticity and scale-up delay.",
    users: 4000,
    storageGb: 800,
    dataOutGb: 2500,
    needsOsControl: true,
    dataOnCampus: false,
    trafficCurve: [
      60, 50, 40, 35, 40, 55, 80, 120, 160, 220, 310, 680,
      760, 620, 410, 280, 240, 260, 300, 340, 270, 190, 120, 80,
    ],
  },
  steady_startup: {
    id: "steady_startup",
    name: "Steady SaaS Startup",
    description: "Smooth, predictable traffic ideal for small teams without ops overhead.",
    users: 60,
    storageGb: 100,
    dataOutGb: 150,
    needsOsControl: false,
    dataOnCampus: false,
    trafficCurve: [
      22, 20, 18, 18, 20, 24, 30, 38, 46, 52, 55, 58,
      56, 58, 60, 56, 50, 44, 38, 34, 30, 28, 25, 23,
    ],
  },
};

export const DEFAULT_WORKLOAD = {
  name: "ABES Incubation College ERP",
  templateName: "college_erp",
  users: WORKLOAD_TEMPLATES.college_erp.users,
  storageGb: WORKLOAD_TEMPLATES.college_erp.storageGb,
  dataOutGb: WORKLOAD_TEMPLATES.college_erp.dataOutGb,
  needsOsControl: WORKLOAD_TEMPLATES.college_erp.needsOsControl,
  dataOnCampus: WORKLOAD_TEMPLATES.college_erp.dataOnCampus,
  selectedVmSize: "auto",
  trafficCurve: [...WORKLOAD_TEMPLATES.college_erp.trafficCurve],
};

/**
 * Explicit decision rules used by the recommendation engine.
 * Exported so the "How we decide" page renders the exact live rules.
 */
export const DECISION_RULES = {
  serviceModel: [
    {
      id: "SVC-1",
      priority: 1,
      condition: "OS-level control is required (needsOsControl = true)",
      outcome: "IaaS",
      explanation:
        "Only IaaS gives full root/OS-level access for custom kernels, system packages, or legacy runtimes.",
    },
    {
      id: "SVC-2",
      priority: 2,
      condition:
        "No OS control needed, users ≤ 500, peak traffic ≤ 150 req/s, and SaaS total monthly cost ≤ both PaaS and IaaS",
      outcome: "SaaS",
      explanation:
        "For small teams with moderate load, SaaS eliminates server management while delivering the lowest monthly bill.",
    },
    {
      id: "SVC-3",
      priority: 3,
      condition:
        "No OS control needed and PaaS monthly cost is within 15% of the cheapest IaaS option",
      outcome: "PaaS",
      explanation:
        "PaaS automates patching, deployments, and instance scaling with minimal cost premium over self-managed VMs.",
    },
    {
      id: "SVC-4",
      priority: 4,
      condition:
        "No OS control needed, but IaaS monthly cost is more than 15% cheaper than PaaS",
      outcome: "IaaS",
      explanation:
        "At higher scale where IaaS saves over 15%, managing VMs (or a reserved + on-demand mix) is more economical.",
    },
  ],
  deploymentModel: [
    {
      id: "DEP-1",
      priority: 1,
      condition: "Data must stay on campus AND traffic is spiky (peak ÷ average ≥ 1.8)",
      outcome: "Hybrid",
      explanation:
        "Sensitive campus data remains on-premise for compliance while elastic public cloud absorbs peak surges.",
    },
    {
      id: "DEP-2",
      priority: 2,
      condition: "Data must stay on campus AND data transfer out > 500 GB/month",
      outcome: "Hybrid",
      explanation:
        "Primary records stay on campus while heavy external traffic is best served through a hybrid cloud layer.",
    },
    {
      id: "DEP-3",
      priority: 3,
      condition: "Data must stay on campus (steady load and ≤ 500 GB/month outbound)",
      outcome: "Private",
      explanation:
        "All data and compute can remain inside a dedicated on-campus private cloud without burst infrastructure.",
    },
    {
      id: "DEP-4",
      priority: 4,
      condition: "No on-campus constraint AND traffic is variable (peak ÷ average ≥ 1.5)",
      outcome: "Public",
      explanation:
        "Pay-as-you-go public cloud lets you scale up for spikes and shrink back down to avoid idle hardware waste.",
    },
    {
      id: "DEP-5",
      priority: 5,
      condition: "No on-campus constraint (default)",
      outcome: "Public",
      explanation:
        "Public cloud gives zero upfront CapEx, fast launch, and measured per-hour billing for startups.",
    },
  ],
};
