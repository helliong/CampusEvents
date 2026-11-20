UPDATE event_registration
SET qr_token = gen_random_uuid()
WHERE status IN ('CONFIRMED', 'ATTENDED') AND qr_token IS NULL;
