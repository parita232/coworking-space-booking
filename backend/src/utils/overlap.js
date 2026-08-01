const { ACTIVE_BOOKING_STATUSES } = require('../constants/bookingStatus');

/**
 * Two time ranges overlap if startA < endB AND startB < endA
 */
const timeRangesOverlap = (startA, endA, startB, endB) =>
  new Date(startA) < new Date(endB) && new Date(startB) < new Date(endA);

const buildOverlapQuery = (spaceId, startTime, endTime) => ({
  space: spaceId,
  status: { $in: ACTIVE_BOOKING_STATUSES },
  startTime: { $lt: new Date(endTime) },
  endTime: { $gt: new Date(startTime) },
});

const buildMaintenanceOverlapQuery = (spaceId, startTime, endTime) => ({
  space: spaceId,
  startTime: { $lt: new Date(endTime) },
  endTime: { $gt: new Date(startTime) },
});

module.exports = {
  timeRangesOverlap,
  buildOverlapQuery,
  buildMaintenanceOverlapQuery,
};
