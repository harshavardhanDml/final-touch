# final-touch
A modern salon appointment booking and real-time queue management platform built with React, Go and PostgreSQL.
markdown
## Database setup

Run the following SQL files in order against the
final_touch PostgreSQL database:

1. backend/database/schema.sql
2. backend/database/002_salon_schedule.sql

Existing installations that have already applied schema.sql
only need to apply 002_salon_schedule.sql for this update.

Automatic availability is disabled by default.
Barbers can configure working hours, breaks and working days
from the Schedule Settings section of the Barber Dashboard.

Manual overrides remain active until the barber resumes or
saves the automatic schedule.

All schedule timings use Indian Standard Time (IST).
Overnight business hours are not supported in this version