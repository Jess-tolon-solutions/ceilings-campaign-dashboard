-- Add decided_by and decided_at columns for mail decision tracking
ALTER TABLE mail_drops ADD COLUMN decided_by TEXT;
ALTER TABLE mail_drops ADD COLUMN decided_at TEXT;

-- Insert the 5 businesses needing Jonathan's review
INSERT INTO mail_drops (campaign_id, arm, business_name, address, county, status, notes)
VALUES
  (4, 'A_violation_business', 'Avocado Cantina', '1234 Collins Ave, Miami Beach, FL 33140', 'Miami-Dade', 'needs_decision', NULL),
  (4, 'A_violation_business', 'Anthony''s Coal Fired Pizza', '789 NW 62nd St, Fort Lauderdale, FL 33309', 'Broward', 'needs_decision', 'Existing client at the Fort Lauderdale location. Consider a call instead.'),
  (4, 'B_new_address_per_location', 'Amavi Miami / Heal', '555 Brickell Ave, Miami, FL 33131', 'Miami-Dade', 'needs_decision', NULL),
  (4, 'A_violation_business', 'Chicken Kitchen', '901 S Miami Ave, Miami, FL 33130', 'Miami-Dade', 'needs_decision', NULL),
  (4, 'B_new_address_per_location', 'Victory Restaurant & Lounge', '2321 N Miami Ave, Miami, FL 33127', 'Miami-Dade', 'needs_decision', NULL);
