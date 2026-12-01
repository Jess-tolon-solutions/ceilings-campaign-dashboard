-- Add blocked_by_provider and not_sent fields to reengagement_results
-- For tracking email delivery breakdown: blocked by provider, bounced, not sent

ALTER TABLE reengagement_results ADD COLUMN blocked_by_provider INTEGER DEFAULT 0;
ALTER TABLE reengagement_results ADD COLUMN not_sent INTEGER DEFAULT 0;

-- Add approved_at and approved_by to reengagement_contacts for tracking approvals
ALTER TABLE reengagement_contacts ADD COLUMN approved_at TEXT;
ALTER TABLE reengagement_contacts ADD COLUMN approved_by TEXT;
