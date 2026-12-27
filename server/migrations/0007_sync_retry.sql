ALTER TABLE jobs ADD COLUMN retry_reason TEXT CHECK (retry_reason IN ('count', 'changed', 'limited'));
