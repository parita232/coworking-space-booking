const Space = require('../models/Space');
const Booking = require('../models/Booking');
const MaintenanceBlock = require('../models/MaintenanceBlock');
const SpaceLock = require('../models/SpaceLock');
const ApiError = require('../utils/ApiError');
const runInTransaction = require('../utils/transaction');
const { BOOKING_STATUS, ACTIVE_BOOKING_STATUSES } = require('../constants/bookingStatus');
const { buildOverlapQuery, buildMaintenanceOverlapQuery } = require('../utils/overlap');

const validateTimeRange = (startTime, endTime) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const now = new Date();

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new ApiError(400, 'Invalid date format');
  }
  if (start >= end) {
    throw new ApiError(400, 'End time must be after start time');
  }
  if (start < now) {
    throw new ApiError(400, 'Cannot book a slot in the past');
  }
  return { start, end };
};

const populateBooking = (booking) =>
  Booking.findById(booking._id).populate([
    { path: 'space', select: 'name type capacity' },
    { path: 'user', select: 'name email' },
  ]);

const createBooking = async (userId, { spaceId, startTime, endTime, notes }) => {
  const { start, end } = validateTimeRange(startTime, endTime);

  const space = await Space.findOne({ _id: spaceId, isActive: true });
  if (!space) {
    throw new ApiError(404, 'Space not found or inactive');
  }

  // Ensure the lock document exists BEFORE the transaction starts, so the
  // in-transaction write is a plain update. Doing the upsert here (instead of
  // inside the transaction) avoids a duplicate-key (E11000) race inside
  // withTransaction (which does not auto-retry E11000). Two requests racing to
  // pre-seed the same lock doc for the very first time are handled here: the
  // loser's duplicate-key error is expected and swallowed.
  await SpaceLock.updateOne(
    { space: spaceId },
    { $setOnInsert: { counter: 0 } },
    { upsert: true }
  ).catch((err) => {
    if (err?.code === 11000) return; // another request pre-seeded it first
    throw err;
  });

  const booking = await runInTransaction(async (session) => {
    // Serialize concurrent booking attempts for this space: every transaction
    // writes to the shared SpaceLock document. If two members hit "book" at
    // the same instant, one transaction gets a write conflict and
    // withTransaction() retries it against a fresh snapshot, where the other
    // booking is now committed and visible — so the overlap check below
    // rejects the second request instead of both succeeding.
    // The counter value itself is irrelevant; only the write conflict matters.
    await SpaceLock.updateOne(
      { space: spaceId },
      { $inc: { counter: 1 } }
    ).session(session);

    const maintenanceConflict = await MaintenanceBlock.findOne(
      buildMaintenanceOverlapQuery(spaceId, start, end)
    ).session(session);

    if (maintenanceConflict) {
      throw new ApiError(409, 'Space is blocked for maintenance during this time');
    }

    const overlapping = await Booking.findOne(
      buildOverlapQuery(spaceId, start, end)
    ).session(session);

    if (overlapping) {
      throw new ApiError(409, 'This time slot overlaps with an existing booking');
    }

    // NOTE: mongoose requires the ARRAY form when passing options like { session }.
    // `Booking.create({ ... }, { session })` would treat { session } as a second
    // document and fail validation.
    const [booking] = await Booking.create(
      [
        {
          space: spaceId,
          user: userId,
          startTime: start,
          endTime: end,
          notes,
          status: BOOKING_STATUS.PENDING,
        },
      ],
      { session }
    );
    return booking;
  });

  return populateBooking(booking);
};

const cancelBooking = async (userId, bookingId, isAdmin = false) => {
  const booking = await Booking.findById(bookingId);

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  if (!isAdmin && booking.user.toString() !== userId.toString()) {
    throw new ApiError(403, 'You can only cancel your own bookings');
  }

  if (![BOOKING_STATUS.PENDING, BOOKING_STATUS.APPROVED].includes(booking.status)) {
    throw new ApiError(400, `Cannot cancel a booking with status: ${booking.status}`);
  }

  if (new Date(booking.startTime) <= new Date()) {
    throw new ApiError(400, 'Cannot cancel a booking that has already started');
  }

  booking.status = BOOKING_STATUS.CANCELLED;
  await booking.save();

  return populateBooking(booking);
};

const reviewBooking = async (adminId, bookingId, { action, rejectionReason }) => {
  const result = await runInTransaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (booking.status !== BOOKING_STATUS.PENDING) {
      throw new ApiError(400, 'Only pending bookings can be reviewed');
    }

    if (action === 'reject') {
      booking.status = BOOKING_STATUS.REJECTED;
      booking.rejectionReason = rejectionReason;
      booking.reviewedBy = adminId;
      booking.reviewedAt = new Date();
      await booking.save({ session });
      return booking;
    }

    // Approve: check for conflicts again (maintenance + approved bookings)
    const maintenanceConflict = await MaintenanceBlock.findOne(
      buildMaintenanceOverlapQuery(booking.space, booking.startTime, booking.endTime)
    ).session(session);

    if (maintenanceConflict) {
      throw new ApiError(409, 'Cannot approve: space has a maintenance block during this time');
    }

    const approvedOverlap = await Booking.findOne({
      ...buildOverlapQuery(booking.space, booking.startTime, booking.endTime),
      _id: { $ne: booking._id },
      status: BOOKING_STATUS.APPROVED,
    }).session(session);

    if (approvedOverlap) {
      throw new ApiError(409, 'Cannot approve: overlaps with an already approved booking');
    }

    booking.status = BOOKING_STATUS.APPROVED;
    booking.reviewedBy = adminId;
    booking.reviewedAt = new Date();
    await booking.save({ session });

    // Auto-reject other overlapping pending bookings
    await Booking.updateMany(
      {
        space: booking.space,
        status: BOOKING_STATUS.PENDING,
        _id: { $ne: booking._id },
        startTime: { $lt: booking.endTime },
        endTime: { $gt: booking.startTime },
      },
      {
        $set: {
          status: BOOKING_STATUS.REJECTED,
          rejectionReason: 'Auto-rejected: overlapping booking was approved',
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      },
      { session }
    );

    return booking;
  });

  return populateBooking(result);
};

const getMyBookings = async (userId, { page = 1, limit = 10, status }) => {
  const filter = { user: userId };
  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('space', 'name type capacity')
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getAllBookings = async ({ page = 1, limit = 10, status, spaceId, startDate, endDate }) => {
  const filter = {};
  if (status) filter.status = status;
  if (spaceId) filter.space = spaceId;
  if (startDate || endDate) {
    filter.startTime = {};
    if (startDate) filter.startTime.$gte = new Date(startDate);
    if (endDate) filter.startTime.$lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('space', 'name type capacity')
      .populate('user', 'name email')
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getSpaceAvailability = async (spaceId, date) => {
  const space = await Space.findOne({ _id: spaceId, isActive: true });
  if (!space) {
    throw new ApiError(404, 'Space not found');
  }

  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const [bookings, maintenanceBlocks] = await Promise.all([
    Booking.find({
      space: spaceId,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      startTime: { $lt: dayEnd },
      endTime: { $gt: dayStart },
    }).select('startTime endTime status'),
    MaintenanceBlock.find({
      space: spaceId,
      startTime: { $lt: dayEnd },
      endTime: { $gt: dayStart },
    }).select('startTime endTime reason'),
  ]);

  return {
    space: { id: space._id, name: space.name, type: space.type },
    date: dayStart.toISOString().split('T')[0],
    bookings,
    maintenanceBlocks,
  };
};

module.exports = {
  createBooking,
  cancelBooking,
  reviewBooking,
  getMyBookings,
  getAllBookings,
  getSpaceAvailability,
};
