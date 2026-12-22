const router = require('express').Router();
const { Doctor, Patient, Appointment } = require('../models');
const { protect, allow } = require('../middleware/auth');

router.get('/', protect, allow('admin'), async (req, res) => {
  const [patients, doctors, appointments, pending, completed, recent] = await Promise.all([
    Patient.countDocuments(),
    Doctor.countDocuments(),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: 'pending' }),
    Appointment.countDocuments({ status: 'completed' }),
    Appointment.find().sort({ createdAt: -1 }).limit(5)
      .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } })
      .populate({ path: 'patientId', populate: { path: 'userId', select: 'name' } })
  ]);
  res.json({ patients, doctors, appointments, pending, completed, recent });
});

module.exports = router;
