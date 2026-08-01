const mongoose = require('mongoose');

const MAX_ATTEMPTS = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Transient failures caused by connection blips. When the network drops
// mid-transaction, the driver's internal retry reuses the same session,
// which gets invalidated on reconnect and throws MongoExpiredSessionError.
// These are safe to retry with a brand-new session.
const isRetryable = (error) => {
  if (!error) return false;
  if (error.name === 'MongoExpiredSessionError') return true;
  if (
    error.name === 'MongoNetworkError' ||
    error.name === 'MongoNetworkTimeoutError' ||
    error.name === 'MongoServerSelectionError'
  ) {
    return true;
  }
  if (
    error.errorLabels &&
    Array.isArray(error.errorLabels) &&
    error.errorLabels.includes('TransientTransactionError')
  ) {
    return true;
  }
  return false;
};

/**
 * Runs `callback` inside a MongoDB transaction with a fresh session.
 * If the session gets expired by a transient network issue, retries the
 * whole transaction with a brand-new session. Application errors (e.g.
 * ApiError for overlap conflicts) are NOT retried and propagate immediately.
 *
 * Note: retrying only happens when `withTransaction` throws BEFORE the commit
 * is confirmed. The only ambiguous case is a network error thrown during the
 * commit call itself after the server already committed — a retry would then
 * create a duplicate document. This is rare and acceptable for this app.
 */
const runInTransaction = async (callback) => {
  let lastError;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let session;
    try {
      session = await mongoose.startSession();
      return await session.withTransaction(() => callback(session));
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt >= MAX_ATTEMPTS) {
        throw error;
      }
      console.warn(
        `Transaction attempt ${attempt}/${MAX_ATTEMPTS} failed (${error.name}: ${error.message}). Retrying with a fresh session...`
      );
      await sleep(500 * attempt);
    } finally {
      if (session) {
        await session.endSession().catch(() => {});
      }
    }
  }

  throw lastError;
};

module.exports = runInTransaction;
