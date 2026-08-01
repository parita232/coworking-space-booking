const spaceService = require('../services/spaceService');
const asyncHandler = require('../utils/asyncHandler');

const listSpaces = asyncHandler(async (req, res) => {
  const result = await spaceService.listSpaces(req.query);
  res.json({ success: true, data: result });
});

const getSpace = asyncHandler(async (req, res) => {
  const space = await spaceService.getSpaceById(req.params.id);
  res.json({ success: true, data: { space } });
});

const createSpace = asyncHandler(async (req, res) => {
  const space = await spaceService.createSpace(req.body);
  res.status(201).json({ success: true, message: 'Space created', data: { space } });
});

const updateSpace = asyncHandler(async (req, res) => {
  const space = await spaceService.updateSpace(req.params.id, req.body);
  res.json({ success: true, message: 'Space updated', data: { space } });
});

const deleteSpace = asyncHandler(async (req, res) => {
  const space = await spaceService.deleteSpace(req.params.id);
  res.json({ success: true, message: 'Space deactivated', data: { space } });
});

module.exports = { listSpaces, getSpace, createSpace, updateSpace, deleteSpace };
