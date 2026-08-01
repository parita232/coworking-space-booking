const { body, param, query } = require('express-validator');
const { ROLES } = require('../constants/roles');
const { SPACE_TYPES } = require('../models/Space');
const { BOOKING_STATUS } = require('../constants/bookingStatus');

const registerValidator = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must include at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must include at least one number')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must include at least one special character'),
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const refreshTokenValidator = [
  body('refreshToken').notEmpty().withMessage('Refresh token is required'),
];

const createSpaceValidator = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
  body('type').isIn(SPACE_TYPES).withMessage(`Type must be one of: ${SPACE_TYPES.join(', ')}`),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('amenities').optional().isArray().withMessage('Amenities must be an array'),
  body('description').optional().trim().isLength({ max: 1000 }),
];

const updateSpaceValidator = [
  param('id').isMongoId().withMessage('Invalid space ID'),
  body('name').optional().trim().notEmpty().isLength({ max: 150 }),
  body('type').optional().isIn(SPACE_TYPES),
  body('capacity').optional().isInt({ min: 1 }),
  body('amenities').optional().isArray(),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('isActive').optional().isBoolean(),
];

const spaceIdValidator = [param('id').isMongoId().withMessage('Invalid space ID')];

const listSpacesValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  query('type').optional().isIn(SPACE_TYPES),
  query('minCapacity').optional().isInt({ min: 1 }),
  query('date').optional().isISO8601().withMessage('Date must be ISO8601 format'),
  query('search').optional().trim().isLength({ max: 100 }),
];

const createBookingValidator = [
  body('spaceId').isMongoId().withMessage('Valid space ID is required'),
  body('startTime').isISO8601().withMessage('Valid start time is required'),
  body('endTime').isISO8601().withMessage('Valid end time is required'),
  body('notes').optional().trim().isLength({ max: 500 }),
];

const bookingIdValidator = [param('id').isMongoId().withMessage('Invalid booking ID')];

const listBookingsValidator = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(Object.values(BOOKING_STATUS)),
  query('spaceId').optional().isMongoId(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
];

const reviewBookingValidator = [
  param('id').isMongoId().withMessage('Invalid booking ID'),
  body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject'),
  body('rejectionReason')
    .if(body('action').equals('reject'))
    .notEmpty()
    .withMessage('Rejection reason is required when rejecting'),
];

const createMaintenanceValidator = [
  body('spaceId').isMongoId().withMessage('Valid space ID is required'),
  body('startTime').isISO8601().withMessage('Valid start time is required'),
  body('endTime').isISO8601().withMessage('Valid end time is required'),
  body('reason').optional().trim().isLength({ max: 500 }),
];

const availabilityValidator = [
  param('id').isMongoId().withMessage('Invalid space ID'),
  query('date').isISO8601().withMessage('Date query param is required (ISO8601)'),
];

module.exports = {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
  createSpaceValidator,
  updateSpaceValidator,
  spaceIdValidator,
  listSpacesValidator,
  createBookingValidator,
  bookingIdValidator,
  listBookingsValidator,
  reviewBookingValidator,
  createMaintenanceValidator,
  availabilityValidator,
};
