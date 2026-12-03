const app = require('./server');
const connectDatabase = require('./db');

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  connectDatabase()
    .then(() => app.listen(port, () => console.log('Server running on port ' + port)))
    .catch(err => {
      console.error('API startup failed:', err.name);
      process.exitCode = 1;
    });
}
