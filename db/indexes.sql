-- AlertNG production indexing plan
-- Run in the Supabase SQL editor (or psql). Idempotent: uses IF NOT EXISTS.
-- Target: avoid full scans on every high-traffic query pattern in the app.

-- Alerts: the grid's hottest reads (active list, state filter, recency sort, case-code joins)
CREATE INDEX IF NOT EXISTS idx_alerts_status_created   ON alerts (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_state            ON alerts (state);
CREATE INDEX IF NOT EXISTS idx_alerts_case_code        ON alerts (case_code);
CREATE INDEX IF NOT EXISTS idx_alerts_found_at         ON alerts (found_at) WHERE status = 'found';

-- Sightings: per-case timeline, moderation queue, purge sweeps, corroboration window
CREATE INDEX IF NOT EXISTS idx_sightings_alert_created ON sightings (alert_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sightings_created       ON sightings (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sightings_status        ON sightings (status);
CREATE INDEX IF NOT EXISTS idx_sightings_purge_at      ON sightings (purge_at) WHERE purge_at IS NOT NULL;
-- Corroboration scorer: same alert within 6h
CREATE INDEX IF NOT EXISTS idx_sightings_alert_status_created ON sightings (alert_id, status, created_at DESC);

-- Citizen intake: public tracker by ref code, moderation queue by status
CREATE UNIQUE INDEX IF NOT EXISTS idx_missing_reports_ref ON missing_reports (ref_code);
CREATE INDEX IF NOT EXISTS idx_missing_reports_status   ON missing_reports (status, created_at DESC);

-- Distribution + feeds
CREATE INDEX IF NOT EXISTS idx_distribution_alert      ON distribution_logs (alert_id);
CREATE INDEX IF NOT EXISTS idx_distribution_channel    ON distribution_logs (channel);
CREATE INDEX IF NOT EXISTS idx_global_feeds_received   ON global_feeds (received_at DESC);
CREATE INDEX IF NOT EXISTS idx_global_feeds_status     ON global_feeds (status);

-- Gamification + audit
CREATE INDEX IF NOT EXISTS idx_hero_badges_decisive    ON hero_badges (decisive DESC, tips DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_created       ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_action        ON audit_log (action);

-- Notes
-- 1. All equality filters used by API routes are indexable: alerts(status|state|case_code),
--    sightings(alert_id|status|purge_at), missing_reports(ref_code|status).
-- 2. Every public list query pairs an index with a hard LIMIT (see api/*.js: 24-100 rows/page)
--    so index-only scans stay small even as tables grow.
-- 3. If the grid grows past ~1M sightings, partition sightings by month and keep purge sweeps
--    as DROP PARTITION instead of DELETE for O(1) erasure.
