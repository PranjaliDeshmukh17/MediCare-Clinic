const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => { req.body = req.body || {}; next(); });

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/patients', require('./routes/patients'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// In production the same server also serves the built React app.
const dist = path.join(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((error, req, res, next) => {
  if (error.name === 'ValidationError')
    return res.status(400).json({ message: Object.values(error.errors).map((e) => e.message).join(', ') });
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid id or value' });
  if (error.code === 11000) return res.status(409).json({ message: 'That email is already registered' });
  if (!error.status) console.error(error);
  res.status(error.status || 500).json({ message: error.status ? error.message : 'Something went wrong' });
});

module.exports = app;
