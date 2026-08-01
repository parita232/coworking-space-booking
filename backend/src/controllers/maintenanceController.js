const maintenanceService = require('../services/maintenanceService');
const asyncHandler = require('../utils/asyncHandler');

const createBlock = asyncHandler(async (req, res) => {
  const block = await maintenanceService.createMaintenanceBlock(req.user._id, req.body);
  res.status(201).json({ success: true, message: 'Maintenance block created', data: { block } });
});

const listBlocks = asyncHandler(async (req, res) => {
  const blocks = await maintenanceService.listMaintenanceBlocks(req.query.spaceId);
  res.json({ success: true, data: { blocks } });
});

const deleteBlock = asyncHandler(async (req, res) => {
  const block = await maintenanceService.deleteMaintenanceBlock(req.params.id);
  res.json({ success: true, message: 'Maintenance block deleted', data: { block } });
});

module.exports = { createBlock, listBlocks, deleteBlock };
