// backend/routes/bookings.js
const express = require('express');
const { body } = require('express-validator');
const { 
  createBooking, 
  getUserBookings, 
  getBooking, 
  updateBookingStatus,
  getProviderBookings 
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createBookingValidation = [
  body('booking_type').isIn(['accommodation', 'activity', 'transportation']).withMessage('Invalid booking type'),
  body('item_id').isInt({ min: 1 }).withMessage('Item ID must be a positive integer'),
  body('start_date').isDate().withMessage('Start date must be a valid date'),
  body('end_date').isDate().withMessage('End date must be a valid date'),
  body('participants').optional().isInt({ min: 1 }).withMessage('Participants must be at least 1')
];

const updateStatusValidation = [
  body('status').isIn(['pending', 'confirmed', 'cancelled', 'completed']).withMessage('Invalid status')
];

// Protected routes
router.post('/', protect, createBookingValidation, createBooking);
router.get('/', protect, getUserBookings);
router.get('/provider', protect, authorize('service_provider'), getProviderBookings);
router.get('/:id', protect, getBooking);
router.put('/:id/status', protect, updateStatusValidation, updateBookingStatus);

module.exports = router;