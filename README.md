# LabSlot

LabSlot is a full-stack college laboratory slot booking and resource management system built for DBMS mini-project evaluation.

## Problem statement
Manual laboratory scheduling creates conflicts, poor capacity control, duplicated requests and weak reporting. LabSlot provides role-based booking, faculty approvals and database-backed administration.

## Objectives
- Prevent overbooking through MySQL row locking and transactions
- Separate student, faculty and administrator responsibilities
- Maintain normalized laboratory resource data
- Provide real-time dashboards and CSV reports
- Demonstrate constraints, joins, views, triggers and procedures

## Technology stack
- React 19, Vite, Bootstrap 5, React Router, Axios, Lucide React, Recharts
- Node.js, Express, JWT, bcrypt, express-validator, mysql2
- MySQL 8, InnoDB

## System requirements
- Node.js 20 or newer
- npm 10 or newer
- MySQL 8

## Installation
```powershell
git clone <repository-url>
cd lab_slot
npm install --prefix backend
npm install --prefix frontend
```

## MySQL setup
```powershell
mysql -u root -p
source C:/Users/Admin/lab_slot/lab_slot/database/schema.sql
source C:/Users/Admin/lab_slot/lab_slot/database/indexes.sql
source C:/Users/Admin/lab_slot/lab_slot/database/seed.sql
source C:/Users/Admin/lab_slot/lab_slot/database/views.sql
source C:/Users/Admin/lab_slot/lab_slot/database/triggers.sql
source C:/Users/Admin/lab_slot/lab_slot/database/procedures.sql
```

The SQL scripts assume MySQL 8 and must be executed in the order above.

## Environment variables
Copy `backend/.env.example` to `backend/.env` and set DB credentials and a random JWT secret.

```text
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=labslot
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:5173
```

## Run
```powershell
npm run dev --prefix backend
npm run dev --prefix frontend
```
Open `http://localhost:5173`.

## Demo credentials
Password for every demo account: `LabSlot@123`

| Role | Email |
|---|---|
| Administrator | admin@labslot.edu |
| Faculty | kavya.n@labslot.edu |
| Student | 1DS23CS001@labslot.edu |

## API documentation
All authenticated endpoints require `Authorization: Bearer <token>`.

Authentication: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/profile`.

Core resources: `/api/departments`, `/api/users`, `/api/labs`, `/api/computers`, `/api/time-slots`, `/api/schedules`, `/api/bookings`, `/api/approvals`, `/api/equipment`, `/api/lab-equipment`, `/api/maintenance`.

Reports: `/api/reports/dashboard`, `/api/reports/bookings`, `/api/reports/lab-utilization`, `/api/reports/department-wise`, `/api/reports/maintenance`, `/api/reports/export`.

## Testing
Start MySQL and the backend, then run:
```powershell
npm run build --prefix frontend
curl http://localhost:5000/api/health
```
Validate authorization, duplicate booking, cancellation, approval immutability and foreign-key constraints through Postman or the UI. Run SQL scripts in an isolated database before production use.

## Screenshots
Add evaluation screenshots to `docs/screenshots/` after running the application.
