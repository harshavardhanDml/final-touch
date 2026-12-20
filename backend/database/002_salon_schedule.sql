BEGIN;

ALTER TABLE salon_state
    ADD COLUMN IF NOT EXISTS schedule_enabled
        BOOLEAN NOT NULL DEFAULT FALSE,

    ADD COLUMN IF NOT EXISTS manual_override
        BOOLEAN NOT NULL DEFAULT FALSE,

    ADD COLUMN IF NOT EXISTS opening_minute
        SMALLINT NOT NULL DEFAULT 540
        CHECK (opening_minute BETWEEN 0 AND 1439),

    ADD COLUMN IF NOT EXISTS closing_minute
        SMALLINT NOT NULL DEFAULT 1260
        CHECK (
            closing_minute BETWEEN 1 AND 1439
            AND closing_minute > opening_minute
        ),

    ADD COLUMN IF NOT EXISTS break_start_minute
        SMALLINT,

    ADD COLUMN IF NOT EXISTS break_end_minute
        SMALLINT
        CHECK (
            (
                break_start_minute IS NULL
                AND break_end_minute IS NULL
            )
            OR
            (
                break_start_minute IS NOT NULL
                AND break_end_minute IS NOT NULL
                AND opening_minute <= break_start_minute
                AND break_start_minute < break_end_minute
                AND break_end_minute <= closing_minute
            )
        ),

    ADD COLUMN IF NOT EXISTS working_days
        SMALLINT[] NOT NULL
        DEFAULT ARRAY[0,1,2,3,4,5,6]::SMALLINT[]
        CHECK (
            cardinality(working_days) BETWEEN 1 AND 7
            AND working_days <@
                ARRAY[0,1,2,3,4,5,6]::SMALLINT[]
            AND array_position(
                working_days, NULL::SMALLINT
            ) IS NULL
        );

COMMIT;