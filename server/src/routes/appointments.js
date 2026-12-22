const router = require('express').Router();
const { Doctor, Patient, Appointment, Consultation, STATUSES } = require('../models');
const { protect, allow } = require('../middleware/auth');
const { fail, pick } = require('../utils/helpers');
const { slotsFor, sortKey, clinicNow } = require('../utils/slots');

router.use(protect);

const populate = (query) => query
  .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } })
  .populate({ path: 'patientId', populate: { path: 'userId', select: 'name email' } });

// Limits every query to what the logged-in user may see.
async function scope(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'doctor') return { doctorId: (await Doctor.findOne({ userId: user._id }))._id };
  return { patientId: (await Patient.findOne({ userId: user._id }))._id };
}

const findOwn = async (req) =>
  (await Appointment.findOne({ _id: req.params.id, ...(await scope(req.user)) })) || fail(404, 'Appointment not found');

router.get('/', async (req, res) => {
  const filter = await scope(req.user);
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const list = await populate(Appointment.find(filter));
  res.json(list.sort((a, b) => sortKey(b).localeCompare(sortKey(a))));
});

router.get('/:id', async (req, res) => {
  const appointment = await findOwn(req);
  const consultation = await Consultation.findOne({ appointmentId: appointment._id });
  res.json({ appointment: await populate(Appointment.findById(appointment._id)), consultation });
});

router.post('/', allow('patient'), async (req, res) => {
  const { doctorId, appointmentDate, appointmentTime } = req.body;
  const doctor = await Doctor.findById(doctorId).populate('userId', 'active');
  if (!doctor || !doctor.userId.active) fail(404, 'Doctor not found');
  if (!slotsFor(doctor, appointmentDate).includes(appointmentTime)) fail(400, 'The doctor is not available at that time');
  const { patientId } = await scope(req.user);
  try {
    const appointment = await Appointment.create({
      ...pick(req.body, ['appointmentDate', 'appointmentTime', 'reason']), patientId, doctorId: doctor._id
    });
    res.status(201).json(appointment);
  } catch (error) {
    // The unique index rejects a second booking, even if both arrive together.
    if (error.code === 11000) fail(409, 'That time slot is already booked');
    throw error;
  }
});

router.patch('/:id/status', async (req, res) => {
  const appointment = await findOwn(req);
  const { status } = req.body;
  const rules = {
    approved: { from: ['pending'], roles: ['doctor', 'admin'] },
    rejected: { from: ['pending'], roles: ['doctor', 'admin'] },
    cancelled: { from: ['pending', 'approved'], roles: ['patient', 'admin'] }
  };
  const rule = Object.hasOwn(rules, status) ? rules[status] : fail(400, 'Status must be approved, rejected or cancelled');
  if (!rule.roles.includes(req.user.role)) fail(403, 'You are not allowed to do this');
  if (!rule.from.includes(appointment.status)) fail(400, `This appointment is already ${appointment.status}`);
  appointment.status = status;
  await appointment.save();
  res.json(appointment);
});

// Doctor adds or edits consultation details; this completes the appointment.
router.put('/:id/consultation', allow('doctor'), async (req, res) => {
  const appointment = await findOwn(req);
  if (!['approved', 'completed'].includes(appointment.status)) fail(400, 'Approve the appointment first');
  if (appointment.appointmentDate > clinicNow().date) fail(400, 'You can add this on or after the appointment date');
  const consultation = await Consultation.findOne({ appointmentId: appointment._id }) || new Consultation({
    appointmentId: appointment._id, patientId: appointment.patientId, doctorId: appointment.doctorId
  });
  consultation.set(pick(req.body, ['notes', 'diagnosis', 'prescription']));
  await consultation.save();
  appointment.status = 'completed';
  await appointment.save();
  res.json(consultation);
});

module.exports = router;
