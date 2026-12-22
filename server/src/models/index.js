const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const text = (max = 200) => ({ type: String, trim: true, maxlength: max, default: '' });
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'completed'];

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'doctor', 'patient'], default: 'patient' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const doctorSchema = new Schema({
  userId: { ...ref('User'), unique: true },
  department: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  phone: text(20),
  fees: { type: Number, required: true, min: 0 },
  availableDays: [{ type: String, enum: WEEKDAYS }],
  startTime: { type: String, default: '10:00', match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, default: '17:00', match: /^([01]\d|2[0-3]):[0-5]\d$/ }
}, { timestamps: true });

const patientSchema = new Schema({
  userId: { ...ref('User'), unique: true },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  address: text(),
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, required: true, enum: ['Male', 'Female', 'Other'] }
}, { timestamps: true });

const appointmentSchema = new Schema({
  patientId: ref('Patient'),
  doctorId: ref('Doctor'),
  appointmentDate: { type: String, required: true },
  appointmentTime: { type: String, required: true },
  reason: { type: String, required: true, trim: true, maxlength: 300 },
  status: { type: String, enum: STATUSES, default: 'pending' },
  // Unique value per doctor + date + time. Stops two people booking the same slot.
  slotKey: { type: String, required: true, unique: true }
}, { timestamps: true });

// A rejected or cancelled appointment gives up its slot so it can be booked again.
appointmentSchema.pre('validate', function () {
  const slot = `${this.doctorId}|${this.appointmentDate}|${this.appointmentTime}`;
  this.slotKey = ['rejected', 'cancelled'].includes(this.status) ? `released|${this._id}` : slot;
});

const consultationSchema = new Schema({
  appointmentId: { ...ref('Appointment'), unique: true },
  patientId: ref('Patient'),
  doctorId: ref('Doctor'),
  notes: { type: String, required: true, trim: true, maxlength: 2000 },
  diagnosis: { type: String, required: true, trim: true, maxlength: 500 },
  prescription: text(1000)
}, { timestamps: true });

module.exports = {
  WEEKDAYS, STATUSES,
  User: model('User', userSchema),
  Doctor: model('Doctor', doctorSchema),
  Patient: model('Patient', patientSchema),
  Appointment: model('Appointment', appointmentSchema),
  Consultation: model('Consultation', consultationSchema)
};
