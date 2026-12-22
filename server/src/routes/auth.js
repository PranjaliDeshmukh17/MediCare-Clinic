const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, Patient } = require('../models');
const { protect } = require('../middleware/auth');
const { fail, pick, checkPassword } = require('../utils/helpers');
const { isRealDate, clinicNow } = require('../utils/slots');

const session = (user) => ({
  token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: { id: user._id, name: user.name, email: user.email, role: user.role }
});

// Public registration always creates a patient.
router.post('/register', async (req, res) => {
  const { name, email, password, dateOfBirth } = req.body;
  checkPassword(password);
  if (!isRealDate(dateOfBirth) || dateOfBirth > clinicNow().date) fail(400, 'Enter a valid date of birth');
  const user = new User({ name, email, password: await bcrypt.hash(password, 10), role: 'patient' });
  const patient = new Patient({ ...pick(req.body, ['phone', 'address', 'dateOfBirth', 'gender']), userId: user._id });
  // Validate both before saving, so we never store a half-made account.
  await user.validate();
  await patient.validate();
  await user.save();
  await patient.save();
  res.status(201).json(session(user));
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') fail(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) fail(401, 'Wrong email or password');
  if (!user.active) fail(403, 'This account is deactivated');
  res.json(session(user));
});

router.get('/me', protect, (req, res) => {
  const { _id, name, email, role } = req.user;
  res.json({ user: { id: _id, name, email, role } });
});

module.exports = router;
