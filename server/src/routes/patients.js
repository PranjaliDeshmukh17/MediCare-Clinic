const router = require('express').Router();
const { User, Patient, Doctor, Appointment, Consultation } = require('../models');
const { protect, allow } = require('../middleware/auth');
const { fail, pick } = require('../utils/helpers');
const { isRealDate, clinicNow } = require('../utils/slots');

const FIELDS = ['phone', 'address', 'dateOfBirth', 'gender'];
router.use(protect);

const withUser = (query) => query.populate('userId', 'name email active');

async function update(patient, body) {
  if (body.dateOfBirth !== undefined && (!isRealDate(body.dateOfBirth) || body.dateOfBirth > clinicNow().date))
    fail(400, 'Enter a valid date of birth');
  const user = await User.findById(patient.userId);
  user.set(pick(body, ['name']));
  patient.set(pick(body, FIELDS));
  await user.validate();
  await patient.validate();
  await user.save();
  await patient.save();
  return withUser(Patient.findById(patient._id));
}

router.get('/me', allow('patient'), async (req, res) => {
  res.json(await withUser(Patient.findOne({ userId: req.user._id })));
});

router.put('/me', allow('patient'), async (req, res) => {
  const patient = await Patient.findOne({ userId: req.user._id });
  res.json(await update(patient, req.body));
});

router.get('/', allow('admin'), async (req, res) => {
  res.json(await withUser(Patient.find().sort({ createdAt: -1 })));
});

// A doctor may view a patient only if that patient has an open or finished visit with them.
router.get('/:id', allow('admin', 'doctor'), async (req, res) => {
  const patient = await withUser(Patient.findById(req.params.id)) || fail(404, 'Patient not found');
  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    const linked = await Appointment.findOne({
      doctorId: doctor._id, patientId: patient._id, status: { $in: ['pending', 'approved', 'completed'] }
    });
    if (!linked) fail(403, 'This is not your patient');
  }
  const history = await Consultation.find({ patientId: patient._id }).sort({ createdAt: -1 })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } })
    .populate('appointmentId', 'appointmentDate appointmentTime');
  res.json({ patient, history });
});

router.put('/:id', allow('admin'), async (req, res) => {
  const patient = await Patient.findById(req.params.id) || fail(404, 'Patient not found');
  res.json(await update(patient, req.body));
});

router.patch('/:id/active', allow('admin'), async (req, res) => {
  if (typeof req.body.active !== 'boolean') fail(400, '"active" must be true or false');
  const patient = await Patient.findById(req.params.id) || fail(404, 'Patient not found');
  const user = await User.findById(patient.userId);
  user.active = req.body.active;
  await user.save();
  if (!user.active) {
    const open = await Appointment.find({
      patientId: patient._id, status: { $in: ['pending', 'approved'] }, appointmentDate: { $gte: clinicNow().date }
    });
    for (const a of open) { a.status = 'cancelled'; await a.save(); }
  }
  res.json(await withUser(Patient.findById(patient._id)));
});

module.exports = router;
