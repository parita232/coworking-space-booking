const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');

const start = async () => {
  let server;
  let shuttingDown = false;

  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${signal} received. Shutting down gracefully...`);

    // Fallback: don't hang forever if open connections keep the server open.
    const forceExit = setTimeout(() => {
      console.error('Graceful shutdown timed out; forcing exit.');
      process.exit(1);
    }, 8000);
    forceExit.unref();

    const closeServer = server ? server.close.bind(server) : (cb) => cb();
    closeServer(async () => {
      clearTimeout(forceExit);
      try {
        await mongoose.disconnect();
      } finally {
        console.log('HTTP server and MongoDB connection closed.');
        process.exit(0);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  await connectDB();

  server = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port} [${env.nodeEnv}]`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${env.port} is already in use.`);
      console.error(
        'A previous instance may still be running. Stop it first, or find and kill the process holding the port:'
      );
      console.error(`  netstat -ano | findstr :${env.port}   (note the PID)`);
      console.error('  taskkill /PID <PID> /F');
    } else {
      console.error('Server error:', error.message);
    }
    mongoose.disconnect().finally(() => process.exit(1));
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
