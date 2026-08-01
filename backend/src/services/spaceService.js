const Space = require('../models/Space');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const { ACTIVE_BOOKING_STATUSES } = require('../constants/bookingStatus');

const createSpace = async (data) => {
  return Space.create(data);
};

const updateSpace = async (id, data) => {
  const space = await Space.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!space) throw new ApiError(404, 'Space not found');
  return space;
};

const deleteSpace = async (id) => {
  const space = await Space.findById(id);
  if (!space) throw new ApiError(404, 'Space not found');

  const activeBookings = await Booking.countDocuments({
    space: id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    endTime: { $gt: new Date() },
  });

  if (activeBookings > 0) {
    throw new ApiError(409, 'Cannot delete space with active future bookings');
  }

  space.isActive = false;
  await space.save();
  return space;
};

const getSpaceById = async (id) => {
  const space = await Space.findOne({ _id: id, isActive: true });
  if (!space) throw new ApiError(404, 'Space not found');
  return space;
};

const listSpaces = async ({ page = 1, limit = 10, type, minCapacity, search, date }) => {
  const filter = { isActive: true };

  if (type) filter.type = type;
  if (minCapacity) filter.capacity = { $gte: parseInt(minCapacity, 10) };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  let spaces = await Space.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Space.countDocuments(filter);

  // Filter by date availability if requested
  if (date && spaces.length > 0) {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const spaceIds = spaces.map((s) => s._id);
    const fullyBookedSpaceIds = await Booking.distinct('space', {
      space: { $in: spaceIds },
      status: { $in: ACTIVE_BOOKING_STATUSES },
      startTime: { $lte: dayStart },
      endTime: { $gte: dayEnd },
    });

    spaces = spaces.filter((s) => !fullyBookedSpaceIds.some((id) => id.equals(s._id)));
  }

  return {
    spaces,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

module.exports = {
  createSpace,
  updateSpace,
  deleteSpace,
  getSpaceById,
  listSpaces,
};
