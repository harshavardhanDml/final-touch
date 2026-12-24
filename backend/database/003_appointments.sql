BEGIN;

CREATE TABLE IF NOT EXISTS appointments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    service_id INTEGER NOT NULL REFERENCES services(id),
    service TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    duration INTEGER NOT NULL CHECK (duration > 0),

    customer_name TEXT NOT NULL
        CHECK (char_length(btrim(customer_name)) BETWEEN 1 AND 100),

    customer_phone TEXT NOT NULL
        CHECK (customer_phone ~ '^[6-9][0-9]{9}$'),

    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,

    status TEXT NOT NULL DEFAULT 'Booked'
        CHECK (
            status IN (
                'Booked',
                'CheckedIn',
                'Serving',
                'Completed',
                'Cancelled',
                'NoShow'
            )
        ),

    booking_key_hash TEXT NOT NULL UNIQUE
        CHECK (length(booking_key_hash) = 64),

    queue_token BIGINT UNIQUE
        REFERENCES queue_entries(token),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    checked_in_at TIMESTAMPTZ,

    CHECK (ends_at > starts_at),

    CHECK (
        ends_at = starts_at + duration * INTERVAL '1 minute'
    ),

    CONSTRAINT prevent_overlapping_appointments
        EXCLUDE USING gist (
            (tstzrange(starts_at, ends_at, '[)')) WITH &&
        )
        WHERE (
            status IN ('Booked', 'CheckedIn', 'Serving')
        )
);

CREATE INDEX IF NOT EXISTS appointments_start_idx
ON appointments (starts_at);

CREATE INDEX IF NOT EXISTS appointments_status_idx
ON appointments (status, starts_at);

COMMIT;