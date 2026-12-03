const multer = require('multer');
const path = require('path');
const uploadDir = path.join(__dirname, "../uploads/resumes");
const maxFileSize = 4 * 1024 * 1024;

const mimeTypes = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

function resumeUpload(extensions) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxFileSize },
    fileFilter(req, file, cb) {
      const extension = path.extname(file.originalname).toLowerCase();
      if (extensions.includes(extension) && [mimeTypes[extension], 'application/octet-stream'].includes(file.mimetype)) {
        return cb(null, true);
      }
      cb(Object.assign(new Error(`Allowed file types: ${extensions.join(', ')}.`), { status: 415 }));
    }
  });
}

module.exports = { resumeUpload, uploadDir };
