BEGIN;

CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    price INTEGER NOT NULL CHECK (price >= 0),
    duration INTEGER NOT NULL CHECK (duration > 0)
);

CREATE TABLE IF NOT EXISTS queue_entries (
    token BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES services(id),
    service TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    duration INTEGER NOT NULL CHECK (duration > 0),
    status TEXT NOT NULL DEFAULT 'Waiting'
        CHECK (status IN ('Waiting', 'Serving', 'Completed', 'Cancelled')),
    cancellation_key_hash TEXT NOT NULL
        CHECK (length(cancellation_key_hash) = 64),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS one_serving_customer
ON queue_entries (status)
WHERE status = 'Serving';

CREATE INDEX IF NOT EXISTS queue_status_token_idx
ON queue_entries (status, token);

CREATE TABLE IF NOT EXISTS salon_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    status TEXT NOT NULL DEFAULT 'Open'
        CHECK (status IN ('Open', 'On Break', 'Closed')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO services (id, name, price, duration)
VALUES
    (1, 'Classic Haircut', 100, 20),
    (2, 'Beard Trimming', 60, 15),
    (3, 'Hair Styling', 150, 25),
    (4, 'Haircut + Beard', 150, 35),
    (5, 'Hair Coloring', 300, 45),
    (6, 'Facial & Cleanup', 250, 30)
ON CONFLICT (id) DO NOTHING;

INSERT INTO salon_state (id, status)
VALUES (1, 'Open')
ON CONFLICT (id) DO NOTHING;

COMMIT;
