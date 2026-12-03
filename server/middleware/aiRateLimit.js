const mongoose = require('mongoose');

const counters = mongoose.model('AiRateCounter', new mongoose.Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 }
}, { versionKey: false }));

function aiRateLimit(action, max) {
  return async (req, res, next) => {
    const windowMs = 60000;
    const now = Date.now();
    const reset = (Math.floor(now / windowMs) + 1) * windowMs;
    const id = action + ':' + req.user.id + ':' + reset;
    const counter = await counters.findOneAndUpdate(
      { _id: id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(reset) } },
      { upsert: true, returnDocument: 'after' }
    );
    if (counter.count <= max) return next();
    res.set('Retry-After', String(Math.ceil((reset - now) / 1000)));
    res.status(429).json({ code: 'hired_rate_limit', message: 'Too many AI requests. Try again in a minute.' });
  };
}

module.exports = aiRateLimit;
