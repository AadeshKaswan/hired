const Ajv = require('ajv');

const stringFields = ['rejectionReason', 'candidateName', 'email', 'phone', 'summary'];
const listFields = ['skills', 'education', 'experience', 'projects', 'certifications',
  'strengths', 'weaknesses', 'missingSkills', 'improvements', 'recommendedRoles'];
const properties = {
  isResume: { type: 'boolean' },
  atsScore: { type: 'integer', minimum: 0, maximum: 100 },
  ...Object.fromEntries(stringFields.map(field => [field, { type: 'string' }])),
  ...Object.fromEntries(listFields.map(field => [field, { type: 'array', items: { type: 'string' } }]))
};
const reportSchema = { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
const validateReport = new Ajv().compile(reportSchema);

module.exports = { reportSchema, validateReport };
