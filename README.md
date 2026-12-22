# MediCare – Mini Clinic Management System

A web app to manage a clinic's doctors, patients and appointments, with Admin, Doctor and Patient roles.

**Live Demo:** [MediCare Clinic](https://medicare-clinic-w09t.onrender.com)

## Technology
React (Vite), Bootstrap, Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, Postman, Git.

## Features
- **Authentication:** patient registration, login/logout, JWT, bcrypt hashing, role-based access, protected routes.
- **Doctors:** add, edit, deactivate/reactivate; department, specialization, fees, available days and hours.
- **Patients:** registration, profile, contact details, date of birth, gender; records visible only to authorised users.
- **Appointments:** 30-minute slots, book, cancel, history, approve/reject, no double booking.
- **Consultation:** notes, diagnosis and prescription (demo only). Saving marks the appointment completed.
- **Admin dashboard:** totals, pending, completed and recent appointments.

## Installation
You need Node.js 20.19 or newer and MongoDB (installed locally, or a free MongoDB Atlas cluster).

```bash
npm run install-all
cp server/.env.example server/.env    # Windows: copy server\.env.example server\.env
```

Edit `server/.env`:
- `MONGODB_URI`: your database connection string
- `JWT_SECRET`: a long random text
- `SEED_PASSWORD`: password for the demo accounts (8+ characters)

```bash
npm run seed                          # creates demo accounts
npm start --prefix server             # backend: http://localhost:5000
npm run dev --prefix client           # second terminal: http://localhost:5173
```

## Demo accounts
All use your `SEED_PASSWORD`.

| Role | Email |
|---|---|
| Admin | admin@medicare.test (or `SEED_ADMIN_EMAIL`) |
| Doctor | asha@medicare.test, rohan@medicare.test |
| Patient | patient@medicare.test |

A doctor can add consultation details only on or after the appointment date. To try it, book a slot for today. The seeded doctors work Monday to Saturday, 10:00 to 17:00.

## Database collections
| Collection | Main fields |
|---|---|
| users | name, email, password (hashed), role, active |
| doctors | userId, department, specialization, phone, fees, availableDays, startTime, endTime |
| patients | userId, phone, address, dateOfBirth, gender |
| appointments | patientId, doctorId, appointmentDate, appointmentTime, reason, status, slotKey |
| consultations | appointmentId, patientId, doctorId, notes, diagnosis, prescription |

`slotKey` has a unique index, so the database itself rejects a second booking of the same slot.

Appointment status: `pending` → `approved` or `rejected`; `approved` → `completed`. A pending or approved appointment can be `cancelled`.

## Project structure
```
server/src   models, routes, middleware, utils, seed.js
client/src   pages, components, api.js, App.jsx
docs/        API.md
postman/     Postman collection
screenshots/
```

## Live Deployment (MongoDB Atlas + Render)
The backend also serves the built React app, so one service and one link are enough.

1. Create a free cluster on MongoDB Atlas, add a database user, allow network access for your server, and copy the connection string.
2. Push this project to GitHub.
3. On Render, create a **Web Service** from the repository.
   - Build command: `npm run build`
   - Start command: `npm start`
4. Add environment variables `MONGODB_URI`, `JWT_SECRET` and `CLINIC_TIMEZONE=Asia/Kolkata`.
5. To create demo accounts, put the same Atlas string in your local `server/.env` and run `npm run seed`.

## Notes
- Deleting a doctor is done by deactivating, so patient history is kept.
- A doctor can see the history of patients who have an appointment with them.
- This is a learning project. Do not enter real medical data.
- The login token is kept in browser localStorage; a production system should add HttpOnly cookies and login rate limiting.

## API
See [docs/API.md](docs/API.md) and import `postman/MediCare.postman_collection.json` into Postman.
