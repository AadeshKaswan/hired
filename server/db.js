const mongoose = require('mongoose');

let pendingConnection;

async function connectDatabase() {
  const { MONGO_URI, JWT_SECRET } = process.env;
  if (!MONGO_URI || !JWT_SECRET) {
    throw new Error('MONGO_URI and JWT_SECRET must be configured');
  }

  if (mongoose.connection.readyState === 1) return;
  if (!pendingConnection) {
    pendingConnection = mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 })
      .finally(() => { pendingConnection = undefined; });
  }
  await pendingConnection;
}

module.exports = connectDatabase;
