// 1. Load .env file
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// 2. Verify critical variables
if (!process.env.JWT_SECRET) {
  console.error('ERROR: JWT_SECRET is missing from .env file');
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error('ERROR: MONGO_URI is missing from .env file');
  process.exit(1);
}

// 3. Load modules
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
    return res.status(tooLarge ? 413 : 400).json({ message: tooLarge ? 'File too large (max 5 MB).' : err.message });
  }
  if (err.status === 415) {
    return res.status(415).json({ message: err.message });
  }
  next(err);
});

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exitCode = 1;
  });
