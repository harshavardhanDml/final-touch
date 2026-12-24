# Final Touch

A modern salon appointment booking and live queue management
platform built with React, Go and PostgreSQL.

Final Touch helps customers reduce unnecessary waiting time
and allows barbers to manage appointments, walk-in customers
and salon availability with minimal interruptions.

## Project objectives

- Reduce customer waiting time.
- Simplify salon queue management.
- Automate routine barber operations.
- Prevent overlapping appointments.
- Improve coordination between customers and barbers.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS, Lucide React |
| Backend | Go, Gin |
| Database | PostgreSQL |
| Database driver | pgx/v5 |
| Communication | REST APIs |
| Version control | Git and GitHub |

## Implemented features

### Customer website

- Responsive salon interface.
- Dynamic service catalogue.
- Live salon availability.
- Live queue monitoring.
- Service selection with pricing and duration.
- Personalized estimated waiting time.
- Automatic queue token generation.
- Queue token persistence using localStorage.
- Customer queue cancellation.

### Appointment management

- Dynamic appointment slot generation.
- Five-minute scheduling intervals.
- Appointment booking up to 14 days in advance.
- Minimum 15-minute booking notice.
- Appointment conflict prevention.
- Working-day and scheduled-break validation.
- Multiple saved appointment bookings.
- Private booking keys.
- Appointment cancellation.
- Customer self-check-in.
- Automatic queue token allocation after check-in.
- Appointment and queue status synchronization.
- Automatic no-show detection.

### Barber dashboard

- Live queue management.
- Walk-in customer registration.
- Start and complete services.
- Finish and start the next service in one action.
- Appointment priority management.
- Appointment bookings by date.
- Completed service statistics.
- Service value tracking.
- Automatic midnight date updates.
- Linked appointment queue token display.

### Automatic salon availability

- Configurable opening and closing hours.
- Configurable working days.
- Weekly holidays.
- Optional daily breaks.
- Automatic availability calculation.
- Manual availability overrides.
- Resume automatic scheduling.
- Persistent schedule configuration.

## Appointment check-in rules

Customers can check in 15 minutes before their scheduled
appointment.

A 10-minute grace period is provided after the scheduled
start time.

| Event | Example time |
|---|---|
| Check-in opens | 10:15 AM |
| Scheduled appointment | 10:30 AM |
| Check-in deadline | 10:40 AM |
| No-show eligibility | 10:40 AM |

The backend checks missed appointments every 30 seconds
and immediately after server startup.

## Smart queue priority

The backend determines the next eligible customer.

Checked-in appointments receive priority when their
scheduled time arrives.

Walk-in services are prevented from starting when their
expected duration would interfere with a reserved appointment.

An ongoing service is never automatically interrupted.

Only one customer can receive service at a time in the
current single-barber implementation.

## Appointment statuses

| Status | Description |
|---|---|
| Booked | Appointment confirmed |
| CheckedIn | Customer has registered their arrival |
| Serving | Service is in progress |
| Completed | Service has finished |
| Cancelled | Appointment was cancelled |
| NoShow | Customer missed the check-in deadline |

## Available services

| Service | Price | Duration |
|---|---:|---:|
| Classic Haircut | ₹100 | 20 min |
| Beard Trimming | ₹60 | 15 min |
| Hair Styling | ₹150 | 25 min |
| Haircut + Beard | ₹150 | 35 min |
| Hair Coloring | ₹300 | 45 min |
| Facial & Cleanup | ₹250 | 30 min |

## Project structure

```text
final-touch/
├── backend/
│   ├── database/
│   ├── handlers/
│   ├── models/
│   ├── store/
│   ├── main.go
│   └── no_show_worker.go
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── pages/
│       └── utils/
├── .gitignore
└── README.md
```

## Local development setup

### Prerequisites

- Go
- Node.js
- npm
- PostgreSQL
- Git

### Database setup

Create a PostgreSQL database named `final_touch` and
configure an application database user.

Apply the following SQL files in order.

1. `backend/database/schema.sql`
2. `backend/database/002_salon_schedule.sql`
3. `backend/database/003_appointments.sql`

Existing installations should apply only the migrations
that have not already been applied.

### Environment configuration

Create `backend/.env` using the configuration provided
in `backend/.env.example`.

Configure the PostgreSQL connection using your local
database credentials.

Never commit environment files containing private credentials.

### Start the backend

From the project root, open a terminal and run:

```powershell
cd backend
go mod download
go run .
```

The backend runs at `http://127.0.0.1:8080`.

### Start the frontend

Open another terminal from the project root and run:

```powershell
cd frontend
npm install
npm run dev
```

### Local application URLs

| Application | URL |
|---|---|
| Customer website | http://localhost:5173 |
| Barber dashboard | http://localhost:5173/barber |
| Backend API | http://127.0.0.1:8080 |
| Health check | http://127.0.0.1:8080/api/health |

Use the actual local port displayed by Vite if port 5173
is occupied.

## Testing

### Backend

Run inside the backend directory.

```powershell
go build ./...
go vet ./...
go test ./...
```

### Frontend

Run inside the frontend directory.

```powershell
npm run build
npm run lint
```

## Current implementation notes

- All salon scheduling uses Indian Standard Time (IST).
- Automatic scheduling is disabled by default.
- Manual overrides remain active until automatic scheduling resumes.
- Overnight business hours are currently unsupported.
- Customer booking credentials are stored in the browser.
- Queue and appointment records persist in PostgreSQL.
- Customer cancellation and booking keys are stored as hashes
  in the database.
- Barber authentication and management API authorization
  are pending implementation.

## Development roadmap

- [x] Frontend application
- [x] Go backend and REST APIs
- [x] PostgreSQL integration
- [x] Live queue management
- [x] Customer service selection
- [x] Queue token persistence
- [x] Queue cancellation
- [x] Barber workflow optimization
- [x] Automatic salon scheduling
- [x] Appointment booking
- [x] Customer self-check-in
- [x] Smart appointment priority
- [x] Automatic no-show detection
- [ ] Barber authentication and authorization
- [ ] QR code walk-in registration
- [ ] Customer readiness management
- [ ] UI and mobile experience improvements
- [ ] Deployment and private beta testing

## Project status

Final Touch is under active development.

The application is currently intended for local development
and controlled testing. Barber authentication and API protection
must be completed before public deployment.