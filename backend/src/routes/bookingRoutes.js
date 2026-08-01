const express = require('express');
const bookingController = require('../controllers/bookingController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../constants/roles');
const {
  createBookingValidator,
  bookingIdValidator,
  listBookingsValidator,
  reviewBookingValidator,
  availabilityValidator,
} = require('../validators');

const router = express.Router();

// Public availability calendar
router.get(
  '/availability/:id',
  availabilityValidator,
  validate,
  bookingController.getAvailability
);

// Member routes
router.use(authenticate);

router.post('/', authorize(ROLES.MEMBER, ROLES.ADMIN), createBookingValidator, validate, bookingController.createBooking);
router.get('/my', authorize(ROLES.MEMBER, ROLES.ADMIN), listBookingsValidator, validate, bookingController.getMyBookings);
router.patch('/:id/cancel', authorize(ROLES.MEMBER, ROLES.ADMIN), bookingIdValidator, validate, bookingController.cancelBooking);

// Admin routes
router.get('/', authorize(ROLES.ADMIN), listBookingsValidator, validate, bookingController.getAllBookings);
router.patch('/:id/review', authorize(ROLES.ADMIN), reviewBookingValidator, validate, bookingController.reviewBooking);

module.exports = router;
