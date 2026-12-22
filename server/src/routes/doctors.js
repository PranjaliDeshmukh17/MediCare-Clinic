const router = require('express').Router();
const bcrypt = require('bcrypt');
const { User, Doctor, Appointment } = require('../models');
const { protect, allow } = require('../middleware/auth');
const { fail, pick, checkPassword } = require('../utils/helpers');
const { slotsFor, clinicNow } = require('../utils/slots');

const FIELDS = ['department', 'specialization', 'phone', 'fees', 'availableDays', 'startTime', 'endTime'];
router.use(protect);

const findDoctor = async (id) =>
  (await Doctor.findById(id).populate('userId', 'name email active')) || fail(404, 'Doctor not found');

// Admin sees all doctors; others see only active ones.
router.get('/', async (req, res) => {
  const doctors = await Doctor.find().populate('userId', 'name email active');
  res.json(doctors.filter((d) => req.user.role === 'admin' || d.userId.active));
});

router.get('/:id', async (req, res) => {
  const doctor = await findDoctor(req.params.id);
  if (!doctor.userId.active && req.user.role !== 'admin') fail(404, 'Doctor not found');
  res.json(doctor);
});

router.get('/:id/slots', async (req, res) => {
  const doctor = await findDoctor(req.params.id);
  if (!doctor.userId.active) return res.json([]);
  const taken = await Appointment.find({
    doctorId: doctor._id, appointmentDate: String(req.query.date), status: { $in: ['pending', 'approved', 'completed'] }
  });
  const used = new Set(taken.map((a) => a.appointmentTime));
  res.json(slotsFor(doctor, String(req.query.date)).filter((s) => !used.has(s)));
});

router.post('/', allow('admin'), async (req, res) => {
  const { name, email, password } = req.body;
  checkPassword(password);
  const user = new User({ name, email, password: await bcrypt.hash(password, 10), role: 'doctor' });
  const doctor = new Doctor({ ...pick(req.body, FIELDS), userId: user._id });
  await user.validate();
  await doctor.validate();
  await user.save();
  await doctor.save();
  res.status(201).json(await findDoctor(doctor._id));
});

router.put('/:id', allow('admin'), async (req, res) => {
  const doctor = await Doctor.findById(req.params.id) || fail(404, 'Doctor not found');
  const user = await User.findById(doctor.userId);
  user.set(pick(req.body, ['name', 'email']));
  doctor.set(pick(req.body, FIELDS));
  await user.validate();
  await doctor.validate();
  await user.save();
  await doctor.save();
  res.json(await findDoctor(doctor._id));
});

// Deactivate (or reactivate). Records are kept for patient history.
router.patch('/:id/active', allow('admin'), async (req, res) => {
  if (typeof req.body.active !== 'boolean') fail(400, '"active" must be true or false');
  const doctor = await Doctor.findById(req.params.id) || fail(404, 'Doctor not found');
  const user = await User.findById(doctor.userId);
  user.active = req.body.active;
  await user.save();
  if (!user.active) {
    const open = await Appointment.find({
      doctorId: doctor._id, status: { $in: ['pending', 'approved'] }, appointmentDate: { $gte: clinicNow().date }
    });
    for (const a of open) { a.status = 'cancelled'; await a.save(); }
  }
  res.json(await findDoctor(doctor._id));
});

module.exports = router;
