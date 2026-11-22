UPDATE event_registration
SET check_in_code = UPPER(
    SUBSTRING(REPLACE(qr_token::text, '-', ''), 1, 4) || '-' ||
    SUBSTRING(REPLACE(qr_token::text, '-', ''), 5, 4) || '-' ||
    SUBSTRING(REPLACE(qr_token::text, '-', ''), 9, 2)
)
WHERE qr_token IS NOT NULL AND check_in_code IS NULL;
