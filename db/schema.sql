-- CloudWise Database Schema (Neon PostgreSQL)
-- Stores saved workload scenarios with full cost estimates for shareable URLs
-- and side-by-side comparisons.

CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  template_name TEXT,
  users INTEGER NOT NULL CHECK (users >= 1),
  traffic_curve JSONB NOT NULL,
  storage_gb NUMERIC(12, 2) NOT NULL CHECK (storage_gb >= 0),
  data_out_gb NUMERIC(12, 2) NOT NULL CHECK (data_out_gb >= 0),
  needs_os_control BOOLEAN NOT NULL DEFAULT FALSE,
  data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
  selected_vm_size TEXT NOT NULL DEFAULT 'auto',
  recommended_service_model TEXT NOT NULL,
  recommended_deployment_model TEXT NOT NULL,
  best_option_key TEXT NOT NULL,
  best_option_name TEXT NOT NULL,
  best_monthly_cost NUMERIC(14, 2) NOT NULL,
  estimate_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);
