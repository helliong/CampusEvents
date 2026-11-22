ALTER TABLE event_registration
    ADD COLUMN check_in_code VARCHAR(12) UNIQUE;

UPDATE event_registration
SET check_in_code = UPPER(
    SUBSTRING(REPLACE(qr_token::text, '-', ''), 1, 4) || '-' ||
    SUBSTRING(REPLACE(qr_token::text, '-', ''), 5, 4) || '-' ||
    SUBSTRING(REPLACE(qr_token::text, '-', ''), 9, 2)
)
WHERE qr_token IS NOT NULL;
