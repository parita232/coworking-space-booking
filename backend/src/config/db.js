const mongoose = require('mongoose');
const env = require('./env');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Permanent errors (bad credentials / invalid URI) will never succeed on retry,
// so we should fail fast instead of delaying the crash. Everything else
// (DNS, network, server selection timeout) is transient and worth retrying.
const isPermanentError = (error) => {
  // Invalid connection string / URI parsing problems
  if (error.name === 'MongooseError' || error.name === 'MongoParseError') {
    return true;
  }
  // Authentication failures (wrong username/password)
  if (
    error.name === 'MongoServerError' &&
    (error.code === 18 || error.codeName === 'AuthenticationFailed')
  ) {
    return true;
  }
  return false;
};

const connectDB = async () => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log('MongoDB connected successfully');
      return;
    } catch (error) {
      if (isPermanentError(error) || attempt >= MAX_RETRIES) {
        console.error(`MongoDB connection failed: ${error.message}`);
        console.error(
          'Check MONGODB_URI in backend/.env and make sure the credentials and connection string are correct.'
        );
        process.exit(1);
      }
      console.warn(
        `MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed: ${error.message}. Retrying in ${RETRY_DELAY_MS / 1000}s...`
      );
      await sleep(RETRY_DELAY_MS);
    }
  }
};

module.exports = connectDB;
