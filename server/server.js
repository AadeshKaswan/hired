// 1. Load .env file
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');

const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const appRoutes = require('./routes/applicationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.use(cors({ exposedHeaders: ['Content-Disposition'] }));
app.use(express.json());

let connectionPromise;

function connectDatabase() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error('MONGO_URI and JWT_SECRET must be configured');
  }
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI).catch(err => {
      connectionPromise = undefined;
      throw err;
    });
  }
  return connectionPromise;
}

app.use('/api', async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    console.error('API initialization failed:', err.name);
    res.status(503).json({ status: 'unavailable' });
  }
});

app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
});

// 5. Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', appRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/resume', require('./routes/resumeRoutes'));

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({ message: tooLarge ? 'File too large (max 4 MB).' : err.message });
  }
  if (err.status === 415) {
    return res.status(415).json({ message: err.message });
  }
  next(err);
});

module.exports = app;

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  Promise.resolve()
    .then(connectDatabase)
    .then(() => app.listen(port, () => console.log(`Server running on port ${port}`)))
    .catch(err => {
      console.error('API startup failed:', err.message);
      process.exitCode = 1;
    });
}
