const MaintenanceBlock = require('../models/MaintenanceBlock');
const Space = require('../models/Space');
const ApiError = require('../utils/ApiError');
const { buildMaintenanceOverlapQuery } = require('../utils/overlap');

const createMaintenanceBlock = async (adminId, { spaceId, startTime, endTime, reason }) => {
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
    throw new ApiError(400, 'Cannot schedule maintenance in the past');
  }

  const space = await Space.findOne({ _id: spaceId, isActive: true });
  if (!space) {
    throw new ApiError(404, 'Space not found');
  }

  const overlap = await MaintenanceBlock.findOne(
    buildMaintenanceOverlapQuery(spaceId, start, end)
  );

  if (overlap) {
    throw new ApiError(409, 'Maintenance block overlaps with an existing block');
  }

  return MaintenanceBlock.create({
    space: spaceId,
    startTime: start,
    endTime: end,
    reason,
    createdBy: adminId,
  });
};

const listMaintenanceBlocks = async (spaceId) => {
  const filter = spaceId ? { space: spaceId } : {};
  return MaintenanceBlock.find(filter)
    .populate('space', 'name type')
    .populate('createdBy', 'name email')
    .sort({ startTime: -1 });
};

const deleteMaintenanceBlock = async (id) => {
  const block = await MaintenanceBlock.findByIdAndDelete(id);
  if (!block) throw new ApiError(404, 'Maintenance block not found');
  return block;
};

module.exports = {
  createMaintenanceBlock,
  listMaintenanceBlocks,
  deleteMaintenanceBlock,
};
