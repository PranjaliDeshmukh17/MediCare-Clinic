require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const app = require('./app');

async function start() {
  if (!process.env.JWT_SECRET || !process.env.MONGODB_URI)
    throw new Error('Set MONGODB_URI and JWT_SECRET in server/.env');
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build unique indexes
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`MediCare running on http://localhost:${port}`));
}

start().catch((error) => { console.error(error.message); process.exit(1); });
