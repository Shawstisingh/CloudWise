import {
  DECISION_RULES,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise";

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Page 1 formula:
 * Instances needed in an hour = ceiling(rps / (instance capacity * target utilisation)),
 * never below minimum instances.
 */
export function calculateInstancesNeeded(
  rps,
  capacityRps,
  params = SYSTEM_PARAMETERS
) {
  const safeRps = Math.max(0, Number(rps) || 0);
  const effectiveCapacity = capacityRps * params.targetUtilisation;
  const computed = Math.ceil(safeRps / effectiveCapacity);
  return Math.max(params.minimumInstances, computed);
}

/**
 * 24-hour Elasticity Simulator with configurable scale-up delay (default: 1 hour).
 *
 * How it works:
 * - At hour 0, `serving` starts at `needed[0]` (pre-warmed baseline).
 * - Whenever `needed[h] > serving + inFlight`, new instances are launched and
 *   become active only at hour `h + scaleUpDelayHours`.
 * - Whenever `needed[h] < serving`, excess instances scale down immediately.
 * - Any hour where `serving < needed[h]` is flagged as an SLA breach caused by delay.
 */
export function simulateElasticity(
  trafficCurve,
  capacityRps,
  hourlyRate,
  params = SYSTEM_PARAMETERS
) {
  const delay = Math.max(0, Math.floor(params.scaleUpDelayHours));
  const effectiveCapacityPerInstance = capacityRps * params.targetUtilisation;

  const neededByHour = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, capacityRps, params)
  );
  const peakInstances = Math.max(...neededByHour);

  const pendingLaunches = [];
  let serving = neededByHour[0];
  const hourly = [];

  for (let hour = 0; hour < trafficCurve.length; hour++) {
    const rps = trafficCurve[hour];
    const needed = neededByHour[hour];
    let newlyActivated = 0;
    let launchedThisHour = 0;

    if (hour > 0) {
      // Activate any instances whose scale-up delay has completed.
      for (let i = pendingLaunches.length - 1; i >= 0; i--) {
        if (pendingLaunches[i].readyAtHour <= hour) {
          serving += pendingLaunches[i].count;
          newlyActivated += pendingLaunches[i].count;
          pendingLaunches.splice(i, 1);
        }
      }

      const inFlight = pendingLaunches.reduce((sum, item) => sum + item.count, 0);
      const totalCommitted = serving + inFlight;

      if (needed > totalCommitted) {
        const toLaunch = needed - totalCommitted;
        launchedThisHour = toLaunch;
        if (delay === 0) {
          serving += toLaunch;
          newlyActivated += toLaunch;
        } else {
          pendingLaunches.push({ readyAtHour: hour + delay, count: toLaunch });
        }
      } else if (needed < serving) {
        // Immediate scale-down when demand drops below currently serving instances.
        serving = needed;
        pendingLaunches.length = 0;
      } else if (needed < totalCommitted) {
        // Trim unneeded pending launches if demand dropped while scaling up.
        let excess = totalCommitted - needed;
        for (let i = pendingLaunches.length - 1; i >= 0 && excess > 0; i--) {
          const drop = Math.min(pendingLaunches[i].count, excess);
          pendingLaunches[i].count -= drop;
          excess -= drop;
          if (pendingLaunches[i].count === 0) {
            pendingLaunches.splice(i, 1);
          }
        }
      }
    }

    const activeServing = serving;
    const slaBreach = activeServing < needed;
    const safeCapacityRps = round2(activeServing * effectiveCapacityPerInstance);
    const shortfallRps = slaBreach ? round2(Math.max(0, rps - safeCapacityRps)) : 0;
    const pendingTotal = pendingLaunches.reduce((sum, item) => sum + item.count, 0);

    hourly.push({
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      rps,
      needed,
      serving: activeServing,
      fixedPeak: peakInstances,
      launched: launchedThisHour,
      activated: newlyActivated,
      pending: pendingTotal,
      slaBreach,
      safeCapacityRps,
      shortfallRps,
      hourlyCostElastic: round2(needed * hourlyRate),
      hourlyCostFixed: round2(peakInstances * hourlyRate),
    });
  }

  const elasticInstanceHoursPerDay = neededByHour.reduce((s, n) => s + n, 0);
  const fixedInstanceHoursPerDay = peakInstances * params.hoursPerDay;
  const wastedInstanceHoursPerDay = fixedInstanceHoursPerDay - elasticInstanceHoursPerDay;
  const overProvisioningWastePercent =
    fixedInstanceHoursPerDay > 0
      ? round2((wastedInstanceHoursPerDay / fixedInstanceHoursPerDay) * 100)
      : 0;

  const dailyElasticCompute = round2(elasticInstanceHoursPerDay * hourlyRate);
  const dailyFixedCompute = round2(fixedInstanceHoursPerDay * hourlyRate);
  const monthlyElasticCompute = round2(dailyElasticCompute * params.daysPerMonth);
  const monthlyFixedCompute = round2(dailyFixedCompute * params.daysPerMonth);
  const monthlySavingsByScaling = round2(monthlyFixedCompute - monthlyElasticCompute);

  const slaBreachHours = hourly
    .filter((h) => h.slaBreach)
    .map((h) => ({
      hour: h.hour,
      label: h.label,
      rps: h.rps,
      needed: h.needed,
      serving: h.serving,
      safeCapacityRps: h.safeCapacityRps,
      shortfallRps: h.shortfallRps,
    }));

  return {
    capacityRps,
    effectiveCapacityPerInstance: round2(effectiveCapacityPerInstance),
    hourlyRate,
    peakInstances,
    minInstances: Math.min(...neededByHour),
    elasticInstanceHoursPerDay,
    fixedInstanceHoursPerDay,
    wastedInstanceHoursPerDay,
    overProvisioningWastePercent,
    dailyElasticCompute,
    dailyFixedCompute,
    monthlyElasticCompute,
    monthlyFixedCompute,
    monthlySavingsByScaling,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    hourly,
  };
}

/**
 * Bonus #2: Mixed plan optimizer — Reserved base instances + On-Demand bursts.
 * Searches every integer r from 0 to peakInstances to find the cheapest monthly mix.
 */
export function optimizeMixedPlan(
  simulation,
  storageCost,
  transferCost,
  params = SYSTEM_PARAMETERS,
  reservedDiscountRate = RATE_CARD.reservedDiscountRate
) {
  const { peakInstances, hourlyRate, hourly } = simulation;
  const reservedHourlyRate = hourlyRate * (1 - reservedDiscountRate);

  const candidates = [];
  for (let r = 0; r <= peakInstances; r++) {
    const reservedCompute = round2(r * reservedHourlyRate * params.hoursPerMonth);
    const onDemandDailyHours = hourly.reduce(
      (sum, row) => sum + Math.max(0, row.needed - r),
      0
    );
    const onDemandCompute = round2(
      onDemandDailyHours * hourlyRate * params.daysPerMonth
    );
    const computeCost = round2(reservedCompute + onDemandCompute);
    const totalMonthlyCost = round2(computeCost + storageCost + transferCost);

    candidates.push({
      reservedInstances: r,
      maxOnDemandBurst: peakInstances - r,
      reservedComputeCost: reservedCompute,
      onDemandComputeCost: onDemandCompute,
      computeCost,
      storageCost,
      transferCost,
      totalMonthlyCost,
    });
  }

  let best = candidates[0];
  for (const c of candidates) {
    if (c.totalMonthlyCost < best.totalMonthlyCost) {
      best = c;
    }
  }

  const pureOnDemand = candidates[0];
  const pureReserved = candidates[candidates.length - 1];

  return {
    ...best,
    savingsVsOnDemand: round2(pureOnDemand.totalMonthlyCost - best.totalMonthlyCost),
    savingsVsReserved: round2(pureReserved.totalMonthlyCost - best.totalMonthlyCost),
    candidates,
  };
}

/**
 * Bonus #1: Break-even analysis showing the month on-premise becomes cheaper than cloud.
 */
export function calculateBreakEven(
  onPremise,
  bestCloudMonthlyTotal,
  storageCost,
  transferCost,
  horizonMonths = SYSTEM_PARAMETERS.breakEvenHorizonMonths
) {
  const monthlyRecurringOnPrem = round2(
    onPremise.monthlyPowerAndUpkeepTotal + storageCost + transferCost
  );
  const monthlyCloudDelta = round2(bestCloudMonthlyTotal - monthlyRecurringOnPrem);
  const breakEvenMonth =
    monthlyCloudDelta > 0
      ? Math.ceil(onPremise.oneTimeCapex / monthlyCloudDelta)
      : null;

  const maxMonth = Math.max(horizonMonths, breakEvenMonth ? Math.min(breakEvenMonth + 6, 72) : horizonMonths);
  const series = [];
  for (let month = 0; month <= maxMonth; month++) {
    series.push({
      month,
      label: `M${month}`,
      onPremCumulative: round2(onPremise.oneTimeCapex + month * monthlyRecurringOnPrem),
      cloudCumulative: round2(month * bestCloudMonthlyTotal),
    });
  }

  return {
    oneTimeCapex: onPremise.oneTimeCapex,
    monthlyRecurringOnPrem,
    bestCloudMonthlyTotal,
    monthlySavingsAfterBreakEven: monthlyCloudDelta,
    breakEvenMonth,
    breaksEvenWithinHorizon: breakEvenMonth !== null && breakEvenMonth <= maxMonth,
    series,
  };
}

/**
 * Evaluates the exact service model and deployment model rules from DECISION_RULES.
 */
export function evaluateRecommendations({
  workload,
  peakRps,
  averageRps,
  bestIaaS,
  paas,
  saas,
}) {
  const peakToAvgRatio = averageRps > 0 ? round2(peakRps / averageRps) : 1;

  // Service model
  let serviceModel;
  let serviceRuleId;
  let serviceReason;

  if (workload.needsOsControl) {
    serviceModel = "IaaS";
    serviceRuleId = "SVC-1";
    serviceReason =
      "You selected OS-level control. Only IaaS provides full access to the operating system and custom runtime packages.";
  } else if (
    workload.users <= 500 &&
    peakRps <= RATE_CARD.paas.capacityRps &&
    saas.totalMonthlyCost <= paas.totalMonthlyCost &&
    saas.totalMonthlyCost <= bestIaaS.totalMonthlyCost
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "SVC-2";
    serviceReason = `With ${workload.users} users and peak traffic of ${peakRps} req/s (no OS control needed), SaaS delivers the lowest monthly cost (₹${saas.totalMonthlyCost.toLocaleString("en-IN")}) with zero infrastructure upkeep.`;
  } else if (paas.totalMonthlyCost <= bestIaaS.totalMonthlyCost * 1.15) {
    serviceModel = "PaaS";
    serviceRuleId = "SVC-3";
    serviceReason = `No OS-level control is needed, and PaaS (₹${paas.totalMonthlyCost.toLocaleString("en-IN")}/mo) is within 15% of the cheapest IaaS option (₹${bestIaaS.totalMonthlyCost.toLocaleString("en-IN")}/mo) while removing manual VM patching and scaling overhead.`;
  } else {
    serviceModel = "IaaS";
    serviceRuleId = "SVC-4";
    serviceReason = `Even without OS control, ${bestIaaS.name} (₹${bestIaaS.totalMonthlyCost.toLocaleString("en-IN")}/mo) saves more than 15% compared with PaaS (₹${paas.totalMonthlyCost.toLocaleString("en-IN")}/mo) for your traffic curve.`;
  }

  // Deployment model
  let deploymentModel;
  let deploymentRuleId;
  let deploymentReason;

  if (workload.dataOnCampus && peakToAvgRatio >= 1.8) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "DEP-1";
    deploymentReason = `Data must stay on campus, and your traffic is spiky (peak-to-average ratio ${peakToAvgRatio}x ≥ 1.8x). Keep sensitive data on campus and burst peak compute to the public cloud.`;
  } else if (workload.dataOnCampus && workload.dataOutGb > 500) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "DEP-2";
    deploymentReason = `Data must stay on campus, and outbound data transfer is high (${workload.dataOutGb} GB/mo > 500 GB). A hybrid setup protects local data while serving external users efficiently.`;
  } else if (workload.dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "DEP-3";
    deploymentReason = `Data must stay on campus and traffic is relatively steady (${peakToAvgRatio}x peak-to-average, ${workload.dataOutGb} GB/mo out), fitting a dedicated Private cloud on campus.`;
  } else if (peakToAvgRatio >= 1.5) {
    deploymentModel = "Public";
    deploymentRuleId = "DEP-4";
    deploymentReason = `No on-campus data restriction applies, and your traffic varies significantly (${peakToAvgRatio}x peak-to-average). Public cloud pay-as-you-go elasticity avoids idle hardware costs.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "DEP-5";
    deploymentReason =
      "No on-campus data restriction applies. Public cloud gives zero upfront hardware cost, measured billing, and easy scaling for startups.";
  }

  return {
    peakToAvgRatio,
    serviceModel: {
      model: serviceModel,
      ruleId: serviceRuleId,
      reason: serviceReason,
    },
    deploymentModel: {
      model: deploymentModel,
      ruleId: deploymentRuleId,
      reason: deploymentReason,
    },
    rulesReference: DECISION_RULES,
  };
}

/**
 * Full CloudWise estimation pipeline — used by POST /api/estimate, saved scenarios, and UI.
 */
export function estimateWorkload(workload, params = SYSTEM_PARAMETERS) {
  const peakRps = Math.max(...workload.trafficCurve);
  const minRps = Math.min(...workload.trafficCurve);
  const averageRps = round2(
    workload.trafficCurve.reduce((sum, v) => sum + v, 0) /
      workload.trafficCurve.length
  );

  // Shared monthly storage and outbound transfer costs (shown separately for every option)
  const storageCost = round2(workload.storageGb * RATE_CARD.storagePerGbMonth);
  const transferCost = round2(
    workload.dataOutGb * RATE_CARD.dataTransferOutPerGb
  );

  // 1. Evaluate all three IaaS VM sizes (On-demand & Reserved)
  const iaasBySize = RATE_CARD.iaasSizes.map((size) => {
    const simulation = simulateElasticity(
      workload.trafficCurve,
      size.capacityRps,
      size.hourlyRate,
      params
    );

    const onDemand = {
      key: `iaas_on_demand_${size.id}`,
      category: "On-demand IaaS",
      name: `${size.name} (On-demand)`,
      sizeId: size.id,
      specs: size.specs,
      hourlyRate: size.hourlyRate,
      capacityRps: size.capacityRps,
      peakInstances: simulation.peakInstances,
      computeCost: simulation.monthlyElasticCompute,
      storageCost,
      transferCost,
      totalMonthlyCost: round2(
        simulation.monthlyElasticCompute + storageCost + transferCost
      ),
      fixedPeakMonthlyTotal: round2(
        simulation.monthlyFixedCompute + storageCost + transferCost
      ),
    };

    const reservedCompute = round2(
      simulation.peakInstances *
        size.hourlyRate *
        (1 - RATE_CARD.reservedDiscountRate) *
        params.hoursPerMonth
    );

    const reserved = {
      key: `iaas_reserved_${size.id}`,
      category: "Reserved IaaS",
      name: `${size.name} (Reserved)`,
      sizeId: size.id,
      specs: `${size.specs} · 40% off × 720h`,
      hourlyRate: round2(size.hourlyRate * (1 - RATE_CARD.reservedDiscountRate)),
      capacityRps: size.capacityRps,
      reservedInstances: simulation.peakInstances,
      computeCost: reservedCompute,
      storageCost,
      transferCost,
      totalMonthlyCost: round2(reservedCompute + storageCost + transferCost),
    };

    const mixedPlan = optimizeMixedPlan(simulation, storageCost, transferCost, params);

    return {
      size,
      simulation,
      onDemand,
      reserved,
      mixedPlan,
    };
  });

  // Determine the cheapest on-demand VM size and active VM size
  const cheapestOnDemandEntry = iaasBySize.reduce((best, curr) =>
    curr.onDemand.totalMonthlyCost < best.onDemand.totalMonthlyCost ? curr : best
  );
  const cheapestReservedEntry = iaasBySize.reduce((best, curr) =>
    curr.reserved.totalMonthlyCost < best.reserved.totalMonthlyCost ? curr : best
  );

  const selectedEntry =
    workload.selectedVmSize && workload.selectedVmSize !== "auto"
      ? iaasBySize.find((e) => e.size.id === workload.selectedVmSize) ||
        cheapestOnDemandEntry
      : cheapestOnDemandEntry;

  // 2. PaaS app instance
  const paasSimulation = simulateElasticity(
    workload.trafficCurve,
    RATE_CARD.paas.capacityRps,
    RATE_CARD.paas.hourlyRate,
    params
  );
  const paasOption = {
    key: "paas",
    category: "PaaS",
    name: RATE_CARD.paas.name,
    specs: `${RATE_CARD.paas.capacityRps} req/s · ₹${RATE_CARD.paas.hourlyRate}/hr`,
    hourlyRate: RATE_CARD.paas.hourlyRate,
    capacityRps: RATE_CARD.paas.capacityRps,
    peakInstances: paasSimulation.peakInstances,
    computeCost: paasSimulation.monthlyElasticCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(
      paasSimulation.monthlyElasticCompute + storageCost + transferCost
    ),
  };

  // 3. SaaS subscription
  const saasCompute = round2(workload.users * RATE_CARD.saas.monthlyPerUser);
  const saasOption = {
    key: "saas",
    category: "SaaS",
    name: RATE_CARD.saas.name,
    specs: `₹${RATE_CARD.saas.monthlyPerUser}/user/month · Unlimited req/s`,
    users: workload.users,
    computeCost: saasCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(saasCompute + storageCost + transferCost),
  };

  // 4. On-premise server (= VM Large, 400 req/s)
  const onPremServers = calculateInstancesNeeded(
    peakRps,
    RATE_CARD.onPremise.capacityRps,
    params
  );
  const oneTimeCapex = round2(onPremServers * RATE_CARD.onPremise.oneTimeCost);
  const monthlyAmortization = round2(
    oneTimeCapex / RATE_CARD.onPremise.amortizationMonths
  );
  const monthlyPowerAndUpkeepTotal = round2(
    onPremServers * RATE_CARD.onPremise.monthlyPowerAndUpkeep
  );
  const onPremCompute = round2(monthlyAmortization + monthlyPowerAndUpkeepTotal);
  const onPremOption = {
    key: "on_premise",
    category: "On-premise",
    name: RATE_CARD.onPremise.name,
    specs: `${onPremServers} server(s) · 400 req/s each`,
    serverCount: onPremServers,
    oneTimeCapex,
    monthlyAmortization,
    monthlyPowerAndUpkeepTotal,
    amortizationMonths: RATE_CARD.onPremise.amortizationMonths,
    computeCost: onPremCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(onPremCompute + storageCost + transferCost),
  };

  // Primary 5-option monthly comparison (plus Mixed Plan bonus)
  const primaryComparison = [
    selectedEntry.onDemand,
    selectedEntry.reserved,
    paasOption,
    saasOption,
    onPremOption,
  ];

  const mixedOption = {
    key: `iaas_mixed_${selectedEntry.size.id}`,
    category: "Mixed Plan (Bonus)",
    name: `${selectedEntry.size.name} (Mixed: ${selectedEntry.mixedPlan.reservedInstances}R + ${selectedEntry.mixedPlan.maxOnDemandBurst}OD)`,
    specs: `${selectedEntry.mixedPlan.reservedInstances} reserved + up to ${selectedEntry.mixedPlan.maxOnDemandBurst} on-demand`,
    computeCost: selectedEntry.mixedPlan.computeCost,
    storageCost,
    transferCost,
    totalMonthlyCost: selectedEntry.mixedPlan.totalMonthlyCost,
  };

  // Best cloud option (excluding on-premise) for break-even comparison
  const cloudCandidates = [
    cheapestOnDemandEntry.onDemand,
    cheapestReservedEntry.reserved,
    paasOption,
    saasOption,
    mixedOption,
  ];
  const bestCloudOption = cloudCandidates.reduce((best, curr) =>
    curr.totalMonthlyCost < best.totalMonthlyCost ? curr : best
  );

  // Best overall monthly option (including on-premise)
  const bestOverallOption = [...primaryComparison, mixedOption].reduce(
    (best, curr) =>
      curr.totalMonthlyCost < best.totalMonthlyCost ? curr : best
  );

  // Recommendations
  const recommendations = evaluateRecommendations({
    workload,
    peakRps,
    averageRps,
    bestIaaS:
      cheapestOnDemandEntry.onDemand.totalMonthlyCost <=
      cheapestReservedEntry.reserved.totalMonthlyCost
        ? cheapestOnDemandEntry.onDemand
        : cheapestReservedEntry.reserved,
    paas: paasOption,
    saas: saasOption,
  });

  // Bonus #1: Break-even chart (On-premise vs best pure/mixed cloud option)
  const breakEven = calculateBreakEven(
    onPremOption,
    bestCloudOption.totalMonthlyCost,
    storageCost,
    transferCost,
    params.breakEvenHorizonMonths
  );

  return {
    parameters: { ...params },
    rateCard: RATE_CARD,
    workloadSummary: {
      ...workload,
      peakRps,
      minRps,
      averageRps,
      peakToAvgRatio: recommendations.peakToAvgRatio,
      storageCost,
      transferCost,
    },
    selectedVmSize: selectedEntry.size.id,
    comparison: primaryComparison,
    allOptions: [...primaryComparison, mixedOption],
    bestCloudOption,
    bestOverallOption,
    recommendations,
    elasticity: {
      vmSize: selectedEntry.size,
      ...selectedEntry.simulation,
    },
    paasElasticity: {
      name: RATE_CARD.paas.name,
      ...paasSimulation,
    },
    iaasBreakdown: iaasBySize.map((entry) => ({
      size: entry.size,
      onDemand: entry.onDemand,
      reserved: entry.reserved,
      mixedPlan: {
        reservedInstances: entry.mixedPlan.reservedInstances,
        maxOnDemandBurst: entry.mixedPlan.maxOnDemandBurst,
        totalMonthlyCost: entry.mixedPlan.totalMonthlyCost,
        savingsVsOnDemand: entry.mixedPlan.savingsVsOnDemand,
        savingsVsReserved: entry.mixedPlan.savingsVsReserved,
      },
      slaBreachCount: entry.simulation.slaBreachCount,
      overProvisioningWastePercent: entry.simulation.overProvisioningWastePercent,
    })),
    mixedPlan: {
      vmSize: selectedEntry.size,
      ...selectedEntry.mixedPlan,
    },
    breakEven,
    simulatedOnly: true,
    note: "All prices come from the fictional ABES Cloud rate card. Nothing is really charged.",
  };
}
