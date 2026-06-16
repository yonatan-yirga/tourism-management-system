// backend/routes/payments.js
const express = require('express');
const { body } = require('express-validator');
const {
  createPaymentIntent,
  confirmPayment,
  getPaymentHistory,
  getPayment,
  processRefund,
  initiateTelebirrPayment,
  telebirrCallback,
  initiateCBEBirrPayment,
  cbeBirrCallback,
  checkPaymentStatus,
  getPaymentMethods
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const paymentIntentValidation = [
  body('booking_id').isInt({ min: 1 }).withMessage('Valid booking ID is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0')
];

const ethiopianPaymentValidation = [
  body('booking_id').isInt({ min: 1 }).withMessage('Valid booking ID is required'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone number required')
];

const confirmValidation = [
  body('payment_intent_id').notEmpty().withMessage('Payment intent ID is required'),
  body('booking_id').isInt({ min: 1 }).withMessage('Valid booking ID is required')
];

// Public routes
router.get('/methods', getPaymentMethods);

// Payment callbacks (webhooks - public)
router.post('/telebirr/callback', telebirrCallback);
router.post('/cbebirr/callback', cbeBirrCallback);

// Protected routes
router.use(protect);

// Stripe payments
router.post('/create-intent', paymentIntentValidation, createPaymentIntent);
router.post('/confirm', confirmValidation, confirmPayment);

// Ethiopian payments
router.post('/telebirr/initiate', ethiopianPaymentValidation, initiateTelebirrPayment);
router.post('/cbebirr/initiate', ethiopianPaymentValidation, initiateCBEBirrPayment);

// Payment status and history
router.get('/status/:reference', checkPaymentStatus);
router.get('/history', getPaymentHistory);
router.get('/:id', getPayment);

// Admin only
router.post('/:id/refund', authorize('admin'), processRefund);

module.exports = router;