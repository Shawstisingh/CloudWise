import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test, { after, before } from "node:test";

const port = 3101;
const baseUrl = `http://127.0.0.1:${port}`;
let server;
let savedScenarioId;

function waitForServer(timeoutMs = 30_000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = async () => {
      try {
        const response = await fetch(`${baseUrl}/health`);
        if (response.ok) {
          resolve();
          return;
        }
      } catch {}

      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error("Next.js test server did not become ready."));
        return;
      }
      setTimeout(attempt, 250);
    };
    attempt();
  });
}

before(async () => {
  server = spawn(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["next", "dev", "-p", String(port)],
    { cwd: process.cwd(), stdio: "ignore", env: process.env }
  );
  await waitForServer();
});

after(async () => {
  if (savedScenarioId) {
    await fetch(`${baseUrl}/api/scenarios/${savedScenarioId}`, {
      method: "DELETE",
    }).catch(() => {});
  }
  if (server && !server.killed) {
    server.kill("SIGTERM");
  }
});

test("GET /health returns project and commit information", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);

  const body = await response.json();
  assert.equal(body.roll_no, process.env.STUDENT_ROLL_NO || "182");
  assert.equal(body.problem, 2);
  assert.match(body.commit, /^[0-9a-f]{7}$/);
  assert.notEqual(body.commit, "local");
});

test("GET /api/health verifies Neon PostgreSQL", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);

  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.database, "neondb");
  assert.match(body.engine, /PostgreSQL/i);
});

test("POST /api/estimate validates and returns a 24-hour estimate", async () => {
  const workload = {
    name: "Automated Regression Scenario",
    templateName: "custom",
    users: 60,
    trafficCurve: Array(24).fill(50),
    storageGb: 100,
    dataOutGb: 150,
    needsOsControl: false,
    dataOnCampus: false,
    selectedVmSize: "auto",
  };

  const response = await fetch(`${baseUrl}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(workload),
  });
  assert.equal(response.status, 200);

  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.elasticity.hourly.length, 24);
  assert.ok(body.bestOverallOption.totalMonthlyCost > 0);
  assert.ok(body.recommendations.serviceModel.model);
  assert.ok(body.recommendations.deploymentModel.model);
});

test("POST /api/estimate rejects invalid workloads", async () => {
  const response = await fetch(`${baseUrl}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(response.status, 400);

  const body = await response.json();
  assert.equal(body.ok, false);
  assert.ok(body.details.length > 0);
});

test("24-hour elasticity applies the one-hour scale-up delay", async () => {
  const trafficCurve = Array(24).fill(50);
  trafficCurve[8] = 1000;
  trafficCurve[9] = 1000;

  const workload = {
    name: "Elasticity Regression Scenario",
    templateName: "custom",
    users: 100,
    trafficCurve,
    storageGb: 100,
    dataOutGb: 100,
    needsOsControl: true,
    dataOnCampus: false,
    selectedVmSize: "small",
  };

  const response = await fetch(`${baseUrl}/api/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(workload),
  });
  assert.equal(response.status, 200);

  const body = await response.json();
  const hourEight = body.elasticity.hourly.find((hour) => hour.hour === 8);
  assert.equal(hourEight.slaBreach, true);
  assert.equal(hourEight.launched, 13);
  assert.equal(hourEight.activated, 0);
  assert.equal(hourEight.pending, 13);
});

test("Scenario save, retrieval, listing, and delete work in Neon", async (t) => {
  const workload = {
    name: `Temporary API Regression ${Date.now()}`,
    templateName: "custom",
    users: 60,
    trafficCurve: Array(24).fill(50),
    storageGb: 100,
    dataOutGb: 150,
    needsOsControl: false,
    dataOnCampus: false,
    selectedVmSize: "auto",
  };

  const saveResponse = await fetch(`${baseUrl}/api/scenarios`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(workload),
  });
  assert.equal(saveResponse.status, 201);

  const saved = await saveResponse.json();
  assert.equal(saved.ok, true);
  savedScenarioId = saved.id;

  const getResponse = await fetch(`${baseUrl}/api/scenarios/${savedScenarioId}`);
  assert.equal(getResponse.status, 200);

  const retrieved = await getResponse.json();
  assert.equal(retrieved.ok, true);
  assert.equal(retrieved.scenario.name, workload.name);
  assert.equal(retrieved.scenario.traffic_curve.length, 24);

  const listResponse = await fetch(`${baseUrl}/api/scenarios`);
  assert.equal(listResponse.status, 200);

  const list = await listResponse.json();
  assert.equal(list.ok, true);
  assert.ok(list.scenarios.some((scenario) => scenario.id === savedScenarioId));

  const deleteResponse = await fetch(
    `${baseUrl}/api/scenarios/${savedScenarioId}`,
    { method: "DELETE" }
  );
  assert.equal(deleteResponse.status, 200);

  const deleted = await deleteResponse.json();
  assert.equal(deleted.ok, true);
  savedScenarioId = null;

  const missingResponse = await fetch(
    `${baseUrl}/api/scenarios/${deleted.deletedId}`
  );
  assert.equal(missingResponse.status, 404);
});
