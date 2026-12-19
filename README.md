# CloudWise — Service-Model and Cost Advisor

## 1. Project overview
- **Project name:** CloudWise
- **Name & roll number:** `<YOUR FULL NAME>` (`<YOUR ROLL NUMBER>`)
- **Problem chosen:** Problem 2 — CloudWise
- **Summary (15 words or fewer):** Startup cloud cost advisor comparing models, simulating elasticity, and saving scenarios in Neon Postgres.

## 2. System parameters
All parameters and ABES Cloud rate card values live in **one single file**: [`src/config/cloudwise.js`](src/config/cloudwise.js).

| Parameter | Value |
| --- | --- |
| Target utilisation | 70% per instance (`0.7`) |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1` hour (new instance serves traffic from next hour) |
| Month length | `30` days (`720` hours) |

Formula used in `src/lib/estimator.js`:

```text
instances needed in an hour = max(minimumInstances, ceil(requests per second / (instance capacity * targetUtilisation)))
```

## 3. Technical architecture

```text
[ Browser / Client ]
        |
        v
[ Next.js App Router on Vercel Hobby (UI + Serverless API Routes) ]
   |  Pages: /, /scenario/[id], /compare, /how-we-decide
   |  APIs : GET /health, GET /api/health, POST /api/estimate,
   |         GET/POST /api/scenarios, GET/DELETE /api/scenarios/[id]
        |
        v  (DATABASE_URL, pooled over HTTPS)
[ Neon Free PostgreSQL (Serverless, scales to zero) ]
   Table: scenarios (UUID, inputs, recommendations, estimate_json)
```

| Layer | Where it runs | Service model | Why |
| --- | --- | --- | --- |
| Frontend (UI) | Vercel Hobby | PaaS | Zero server setup, automatic HTTPS, global CDN, free tier |
| Backend (API) | Vercel Serverless Functions (Next.js App Router) | PaaS | Stateless API routes scale automatically and sleep when idle |
| Database | Neon Free PostgreSQL | PaaS (DBaaS) | Serverless Postgres with branching, pooling, and scale-to-zero |
| Object storage | Not needed | — | All scenarios and JSON estimates fit in Postgres |
| Code repository | GitHub (public repo) | SaaS | Version control, commit history, direct Vercel deploys |

*(Replace or embed your PNG/PDF architecture diagram before final submission.)*

## 4. Proof of zero cost
- **Vercel Hobby** — free personal/non-commercial tier (no card entered).
- **Neon Free** — free serverless PostgreSQL tier (1 GB storage, 100 CU-hours, no expiry, no card entered).
- **GitHub Free** — public repository for code and commit history (no card entered).
- **Confirming:** No credit/debit card was entered and no paid or pay-as-you-go plan was started.

## 5. Scaling to 800 users
If all 800 students opened CloudWise at the exact same moment:
1. **What happens:** Static assets (`/` shell, CSS, JS) are cached on Vercel's CDN and serve easily. Dynamic requests hit `POST /api/estimate` (pure CPU math, stateless) and Neon PostgreSQL (`/api/scenarios`).
2. **What fails first:** Neon Free's cold-start latency or connection concurrency if the compute just woke from scale-to-zero, or database round-trips if many students save scenarios simultaneously.
3. **How elasticity handles it:**
   - **Stateless serverless functions** on Vercel automatically spin up parallel instances for concurrent API requests with zero in-memory session state.
   - **PgBouncer connection pooling (`DATABASE_URL`)** on Neon multiplexes hundreds of short serverless connections over a small pool of Postgres backends.
   - **Summary-column queries (`GET /api/scenarios`)** avoid transferring large `estimate_json` blobs on list views, keeping egress low.

## 6. Setup and API

### Local setup
```bash
npm install
cp .env.example .env.local   # fill in your Neon credentials and STUDENT_ROLL_NO
npm run migrate              # runs db/schema.sql safely using DATABASE_URL_UNPOOLED
npm run dev                  # starts Next.js at http://localhost:3000
```

> On Windows PowerShell, if Node reports `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, prefix commands with:
> `$env:NODE_OPTIONS='--use-system-ca'`

### Environment variable names (from `.env.example`)
- `DATABASE_URL`
- `DATABASE_URL_UNPOOLED`
- `NEON_BRANCH`
- `NEON_BRANCH_ID`
- `NEON_FUNCTION_HOST_SUFFIX`
- `STUDENT_ROLL_NO`

### API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Mandatory submission endpoint returning `{ "roll_no", "problem": 2, "commit" }` |
| `GET` | `/api/health` | Internal database connectivity ping |
| `POST` | `/api/estimate` | Computes full cost breakdown, recommendations, elasticity, mixed plan, and break-even |
| `GET` | `/api/scenarios` | Lists saved scenarios (summary columns) |
| `POST` | `/api/scenarios` | Validates, recalculates server-side, and saves a scenario to Neon PostgreSQL |
| `GET` | `/api/scenarios/[id]` | Fetches one saved scenario and its full estimate |
| `DELETE` | `/api/scenarios/[id]` | Deletes a saved scenario by UUID |

#### Example `POST /api/estimate` request
```json
{
  "name": "College ERP Test",
  "templateName": "college_erp",
  "users": 800,
  "storageGb": 250,
  "dataOutGb": 400,
  "needsOsControl": false,
  "dataOnCampus": true,
  "selectedVmSize": "auto",
  "trafficCurve": [12, 8, 6, 6, 8, 18, 45, 110, 260, 320, 290, 240, 210, 275, 310, 260, 195, 120, 85, 65, 50, 38, 25, 16]
}
```

#### Response shape (`200 OK`)
Returns `ok`, `parameters`, `rateCard`, `workloadSummary`, `comparison` (on-demand IaaS, reserved IaaS, PaaS, SaaS, on-premise with `computeCost`, `storageCost`, `transferCost`, `totalMonthlyCost`), `allOptions`, `bestCloudOption`, `bestOverallOption`, `recommendations` (`serviceModel`, `deploymentModel`), `elasticity` (hourly array, `overProvisioningWastePercent`, `monthlySavingsByScaling`, `slaBreachHours`), `mixedPlan`, and `breakEven`.

## 7. Important links
- **Live demo:** `<VERCEL_URL>`
- **Health endpoint:** `<VERCEL_URL>/health`
- **GitHub repository:** `<GITHUB_REPO_URL>`
- **Demo video (2–3 min):** `<UNLISTED_VIDEO_URL>`

## 8. Declaration
This project is my individual Cloud Hackathon 2026 submission. All costs are simulated using the fictional ABES Cloud rate card. AI coding assistant used: Antigravity (for scaffolding, code review, documentation, and testing guidance). Update this section with your own final confirmation before submitting.
