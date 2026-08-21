-- ikorka-coo-backend schema
-- Run this once in this service's own Railway Postgres (separate database
-- from task-dashboard-backend / ikorka-sysadmin / ikorka-luiza — nothing
-- here is shared with those).
--
-- No seed data on purpose — real tasks go in through the app.

CREATE TABLE IF NOT EXISTS coo_daily_tasks (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coo_assigned_tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  from_user TEXT,                        -- free text (who assigned it)
  status TEXT NOT NULL DEFAULT 'queued', -- queued | active | done
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  report TEXT,                            -- progress/report notes, editable at any status
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coo_assigned_tasks_status ON coo_assigned_tasks(status);
