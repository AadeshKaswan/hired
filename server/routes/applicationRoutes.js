const express = require('express');
const path = require('path');
const Application = require('../models/Application');
const Job = require('../models/Job');
const { protect, authorize } = require('../middleware/auth');
const { resumeUpload, uploadDir, discardUpload } = require('../middleware/upload');
const router = express.Router();
const upload = resumeUpload(['.pdf', '.doc', '.docx']);

// Job Seeker: Apply to a job
router.post('/:jobId', protect, authorize('jobseeker'), upload.single('resume'), async (req, res) => {
  let saved = false;
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    // Check if already applied
    const exists = await Application.findOne({ job: job._id, applicant: req.user._id });
    if (exists) return res.status(400).json({ message: 'Already applied' });

    const application = await Application.create({
      job: job._id,
      applicant: req.user._id,
      resume: req.file ? `uploads/resumes/${req.file.filename}` : req.user.resume, // use uploaded or profile resume
      coverLetter: req.body?.coverLetter
    });
    saved = true;
    res.status(201).json(application);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Already applied' });
    res.status(400).json({ message: err.message });
  } finally {
    if (!saved) await discardUpload(req.file);
  }
});

// Job Seeker: My applications
router.get('/myapps', protect, authorize('jobseeker'), async (req, res) => {
  const apps = await Application.find({ applicant: req.user._id })
    .populate('job', 'title company location');
  res.json(apps);
});

// Employer: View applicants for a specific job
router.get('/job/:jobId/applicants', protect, authorize('employer'), async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job || job.postedBy.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  const applicants = await Application.find({ job: req.params.jobId })
    .populate('applicant', 'name email skills experience resume');
  res.json(applicants);
});

router.get('/:appId/resume', protect, authorize('employer'), async (req, res, next) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.appId)) {
    return res.status(404).json({ message: 'Application not found' });
  }
  const application = await Application.findById(req.params.appId).populate('job', 'postedBy');
  if (!application?.job || !application.job.postedBy.equals(req.user._id)) {
    return res.status(404).json({ message: 'Application not found' });
  }

  const storedPath = application.resume?.replace(/\\/g, '/');
  const filename = path.posix.basename(storedPath || '');
  if (!filename || storedPath !== `uploads/resumes/${filename}`) {
    return res.status(404).json({ message: 'Resume not found' });
  }

  res.set('Cache-Control', 'private, no-store');
  res.download(filename, filename.replace(/^(?:\d{13}|[a-f0-9-]{36})-/, ''), { root: uploadDir }, err => {
    if (!err) return;
    if (!res.headersSent && err.status === 404) {
      return res.status(404).json({ message: 'Resume not found' });
    }
    next(err);
  });
});

// Employer: Update application status
router.put('/:appId/status', protect, authorize('employer'), async (req, res) => {
  const { status } = req.body;
  const app = await Application.findById(req.params.appId).populate('job');
  if (!app?.job || !app.job.postedBy.equals(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  app.status = status;
  await app.save();
  res.json(app);
});

module.exports = router;
