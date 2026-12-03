const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');

const uploadDir = path.join(__dirname, '../uploads/resumes');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${randomUUID()}-${safeName}`);
  }
});

const mimeTypes = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

function resumeUpload(extensions) {
  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter(req, file, cb) {
      const extension = path.extname(file.originalname).toLowerCase();
      if (extensions.includes(extension) && [mimeTypes[extension], 'application/octet-stream'].includes(file.mimetype)) {
        return cb(null, true);
      }
      cb(Object.assign(new Error(`Allowed file types: ${extensions.join(', ')}.`), { status: 415 }));
    }
  });
}

async function discardUpload(file) {
  if (!file) return;
  try {
    await fs.promises.unlink(file.path);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not discard resume upload:', err.code);
  }
}

module.exports = { resumeUpload, uploadDir, discardUpload };
