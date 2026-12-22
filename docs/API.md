# REST API

Base URL: `http://localhost:5000/api`. Send `Authorization: Bearer <token>` on all routes except register and login.

Errors look like `{ "message": "..." }`. Codes: 200 OK, 201 created, 400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 409 duplicate, 500 server error.

## Auth

### POST `/auth/register`
Register a patient. **Access:** Public.

```json
{
  "name": "Ravi Kumar",
  "email": "ravi@example.com",
  "password": "ChangeMe123",
  "phone": "9111111111",
  "dateOfBirth": "1995-05-05",
  "gender": "Male",
  "address": "Pune"
}
```

### POST `/auth/login`
Log in and get a token. **Access:** Public.

```json
{
  "email": "patient@medicare.test",
  "password": "your-password"
}
```

### GET `/auth/me`
Current user. **Access:** Any user.

## Doctors

### GET `/doctors`
List doctors (admin also sees inactive). **Access:** Any user.

### GET `/doctors/:doctorId`
Doctor profile. **Access:** Any user.

### GET `/doctors/:doctorId/slots?date=:date`
Free time slots on a date. **Access:** Any user.

### POST `/doctors`
Add a doctor. **Access:** Admin.

```json
{
  "name": "Dr. Neha Iyer",
  "email": "neha@example.com",
  "password": "ChangeMe123",
  "department": "Dermatology",
  "specialization": "Dermatologist",
  "fees": 600,
  "availableDays": [
    "Mon",
    "Wed",
    "Fri"
  ],
  "startTime": "10:00",
  "endTime": "14:00"
}
```

### PUT `/doctors/:doctorId`
Edit a doctor. **Access:** Admin.

```json
{
  "fees": 700
}
```

### PATCH `/doctors/:doctorId/active`
Deactivate or reactivate. **Access:** Admin.

```json
{
  "active": false
}
```

## Patients

### GET `/patients/me`
My profile. **Access:** Patient.

### PUT `/patients/me`
Update my profile. **Access:** Patient.

```json
{
  "phone": "9222222222",
  "address": "Nagpur"
}
```

### GET `/patients`
List patients. **Access:** Admin.

### GET `/patients/:patientId`
Patient record and history. **Access:** Admin, own Doctor.

### PUT `/patients/:patientId`
Edit a patient. **Access:** Admin.

```json
{
  "phone": "9333333333"
}
```

### PATCH `/patients/:patientId/active`
Deactivate or reactivate. **Access:** Admin.

```json
{
  "active": false
}
```

## Appointments

### GET `/appointments`
Own appointments (admin: all). Optional ?status=. **Access:** Any user.

### GET `/appointments/:appointmentId`
Appointment with consultation. **Access:** Involved user, Admin.

### POST `/appointments`
Book an appointment. **Access:** Patient.

```json
{
  "doctorId": "DOCTOR_ID",
  "appointmentDate": "2026-12-28",
  "appointmentTime": "11:30 AM",
  "reason": "General Consultation"
}
```

### PATCH `/appointments/:appointmentId/status`
approved/rejected (doctor, admin); cancelled (patient, admin). **Access:** Doctor, Admin, Patient.

```json
{
  "status": "approved"
}
```

### PUT `/appointments/:appointmentId/consultation`
Save consultation and complete. **Access:** Doctor.

```json
{
  "notes": "Mild fever",
  "diagnosis": "Viral fever",
  "prescription": "Demo only"
}
```

## Dashboard

### GET `/dashboard`
Totals and recent appointments. **Access:** Admin.
