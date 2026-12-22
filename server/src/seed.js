// Adds one admin, two doctors and one demo patient. Safe to run more than once.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { User, Doctor, Patient } = require('./models');
const { checkPassword } = require('./utils/helpers');

async function account(name, email, role, password) {
  return (await User.findOne({ email })) || User.create({ name, email, role, password });
}

async function seed() {
  checkPassword(process.env.SEED_PASSWORD);
  await mongoose.connect(process.env.MONGODB_URI);
  const password = await bcrypt.hash(process.env.SEED_PASSWORD, 10);
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@medicare.test').toLowerCase();
  await account('Clinic Admin', adminEmail, 'admin', password);

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const doctors = [
    ['Dr. Asha Verma', 'asha@medicare.test', 'General Medicine', 'General Physician', 400],
    ['Dr. Rohan Mehta', 'rohan@medicare.test', 'Cardiology', 'Cardiologist', 800]
  ];
  for (const [name, email, department, specialization, fees] of doctors) {
    const user = await account(name, email, 'doctor', password);
    if (!(await Doctor.findOne({ userId: user._id })))
      await Doctor.create({ userId: user._id, department, specialization, fees, availableDays: days });
  }

  const user = await account('Demo Patient', 'patient@medicare.test', 'patient', password);
  if (!(await Patient.findOne({ userId: user._id })))
    await Patient.create({ userId: user._id, phone: '9000000000', dateOfBirth: '2000-01-15', gender: 'Other' });

  console.log(`Demo data ready. Admin login: ${adminEmail}`);
  await mongoose.disconnect();
}

seed().catch((error) => { console.error(error.message); process.exit(1); });
