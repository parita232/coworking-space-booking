const bookingService = require('../services/bookingService');
const asyncHandler = require('../utils/asyncHandler');

const createBooking = asyncHandler(async (req, res) => {
  console.log('Entered createBooking route');
  const booking = await bookingService.createBooking(req.user._id, req.body);
  res.status(201).json({ success: true, message: 'Booking request submitted', data: { booking } });
});

const getMyBookings = asyncHandler(async (req, res) => {
  console.log('Entered getMyBookings route');
  const result = await bookingService.getMyBookings(req.user._id, req.query);
  res.json({ success: true, data: result });
});

const getAllBookings = asyncHandler(async (req, res) => {
  console.log('Entered getAllBookings route');
  const result = await bookingService.getAllBookings(req.query);
  res.json({ success: true, data: result });
});

const cancelBooking = asyncHandler(async (req, res) => {
  console.log('Entered cancelBooking route');
  const isAdmin = req.user.role === 'admin';
  const booking = await bookingService.cancelBooking(req.user._id, req.params.id, isAdmin);
  res.json({ success: true, message: 'Booking cancelled', data: { booking } });
});

const reviewBooking = asyncHandler(async (req, res) => {
  console.log('Entered reviewBooking route');
  const booking = await bookingService.reviewBooking(req.user._id, req.params.id, req.body);
  const message = req.body.action === 'approve' ? 'Booking approved' : 'Booking rejected';
  res.json({ success: true, message, data: { booking } });
});

const getAvailability = asyncHandler(async (req, res) => {
  console.log('Entered getAvailability route');
  const availability = await bookingService.getSpaceAvailability(req.params.id, req.query.date);
  res.json({ success: true, data: availability });
});

module.exports = {
  createBooking,
  getMyBookings,
  getAllBookings,
  cancelBooking,
  reviewBooking,
  getAvailability,
};
