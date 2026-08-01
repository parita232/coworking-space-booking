const mongoose = require('mongoose');

// Per-space mutex used to serialize concurrent booking attempts.
//
// Two transactions trying to book the same space at overlapping times both
// update this single document. MongoDB's write-conflict detection aborts one
// of them, and `session.withTransaction()` automatically retries it — by then
// the other booking is committed and visible, so the overlap check in
// createBooking rejects the second request. Without this lock, both
// transactions could read "no overlap" from their snapshots and both commit
// (the phantom-read race).
const spaceLockSchema = new mongoose.Schema(
  {
    space: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Space',
      required: true,
      unique: true,
    },
    counter: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SpaceLock', spaceLockSchema);
