const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  filename: { type: String, required: true },
  content: { type: Buffer, required: true }
});

module.exports = mongoose.model('ResumeFile', schema);
