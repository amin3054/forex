-- Challenge identity gate: unknown-email responses remain indistinguishable but can never authenticate.
ALTER TABLE auth_challenges ADD COLUMN admin_eligible INTEGER NOT NULL DEFAULT 0 CHECK (admin_eligible IN (0, 1));
