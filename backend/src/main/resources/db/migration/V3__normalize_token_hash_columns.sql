ALTER TABLE refresh_session ALTER COLUMN token_hash TYPE VARCHAR(64);
ALTER TABLE login_attempt ALTER COLUMN login_key TYPE VARCHAR(64);
