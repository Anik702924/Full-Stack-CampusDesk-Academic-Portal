# Student Management System

A full-stack student management application. The original root-level `index.html`, `style.css`, and `Script.js` are preserved; the new application lives in `client/` and the REST API lives in `server/`.

## Requirements and configuration

Use Node.js 20.19+ (or 22.12+) and npm. MongoDB must be reachable before starting the API.

Create `server/.env` from the safe template and update the database URL, frontend origin, and JWT secret:

```powershell
Copy-Item server\.env.example server\.env
```

`JWT_SECRET` must be a randomly generated secret with at least 32 bytes. Keep `.env` files private; do not commit database credentials or JWT secrets. The API defaults to port `5000`; `FRONTEND_ORIGIN` defaults to `http://localhost:5173`.

## Start the application

Open two PowerShell terminals from the project root.

**Terminal 1 — backend API**

```powershell
Set-Location server
npm install
npm run dev
```

**Terminal 2 — React frontend**

```powershell
Set-Location client
npm install
npm run dev
```

Open the Vite URL shown in the second terminal (normally `http://localhost:5173`). The development server proxies `/api` requests to `http://localhost:5000`. To build the frontend for production, run `npm run build` from `client/`.

## Initial administrator

An initial account has been created in the configured MongoDB:

- Email: `admin@campus.edu`
- Password: generated securely and provided in the setup response; it is not stored in this repository.

For a new database, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the current PowerShell session and run `npm run seed:admin` from `server/`. Use a unique password of at least 12 characters. The script hashes the password and will not overwrite an existing admin.

## Authentication and roles

The backend uses bcrypt password hashes and one-hour JWTs in HTTP-only cookies. Login, logout, and the current-account endpoint are:

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

All frontend API calls include credentials. Account roles are `admin`, `faculty`, and `student`; the server checks the current account and its role before allowing protected actions. Public registration is disabled. Admins create and manage accounts.

## REST API overview

All list endpoints accept optional `search`, `page`, and `limit` query parameters. IDs and model fields are validated; duplicate records return a conflict response.

| Area | Routes | Access |
| --- | --- | --- |
| User accounts | `/api/users` | Admin manages users and roles; admins cannot deactivate themselves. |
| Departments, courses, subjects | `/api/departments`, `/api/courses`, `/api/subjects` | Authenticated users can read available academic data; admins manage it. |
| Student and faculty profiles | `/api/students`, `/api/faculty` | Admin manages profiles; faculty can view assigned-course students and their own profile; students can view their own profile. |
| Attendance | `/api/attendance`, `/api/attendance/summary`, `/api/attendance/batch` | Faculty marks assigned classes; each role can only view data within its scope. Leave is excluded from attendance percentage. |
| Marks | `/api/marks` | Faculty enters marks for assigned subjects; admins can correct records; students see their own. |
| Results | `/api/results`, `/api/results/generate`, `/api/results/:id/publish` | Admin generates and publishes results; students see published results only. Grades use A/B/C/D/F percentage bands. |
| Dashboard | `/api/dashboard` | Returns role-specific academic counts and summaries. |

Attendance is unique per student, subject, and day. Mark entries are checked against the subject, student, and faculty assignment. Results are generated from recorded marks and remain drafts until an admin publishes them.

## Frontend

The responsive React app uses Tailwind CSS and React Router. It includes role-specific dashboards; admin screens for users, students, faculty, departments, courses, and subjects; faculty attendance marking and marks entry; and student attendance, marks, and published results. List screens can export CSV and PDF files.

## Data models

Mongoose schemas live in `server/src/models/`: `User`, `Student`, `Faculty`, `Department`, `Course`, `Subject`, `Attendance`, `Mark`, and `Result`. Unique indexes protect identifiers and duplicate records. The API prevents deletion of referenced academic records and uses deactivation for user and profile accounts.

## Checks

Run backend tests with `npm test` from `server/`. Run the frontend production build with `npm run build` from `client/`. `GET /api/health` reports API and MongoDB connection status.
