// backend/routes/reviews.js
const express = require('express');
const { body } = require('express-validator');
const { 
  createReview, 
  getReviews, 
  getPendingReviews, 
  updateReviewStatus, 
  deleteReview,
  getUserReviews 
} = require('../controllers/reviewController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createReviewValidation = [
  body('item_type').isIn(['destination', 'accommodation', 'activity', 'transportation']).withMessage('Invalid item type'),
  body('item_id').isInt({ min: 1 }).withMessage('Item ID must be a positive integer'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().isLength({ max: 1000 }).withMessage('Comment must not exceed 1000 characters')
];

const updateStatusValidation = [
  body('is_approved').isBoolean().withMessage('is_approved must be a boolean')
];

// Public routes
router.get('/:item_type/:item_id', getReviews);
router.get('/user/:userId', getUserReviews);

// Protected routes
router.post('/', protect, createReviewValidation, createReview);
router.delete('/:id', protect, deleteReview);

// Admin only routes
router.get('/admin/pending', protect, authorize('admin'), getPendingReviews);
router.put('/:id/status', protect, authorize('admin'), updateStatusValidation, updateReviewStatus);

module.exports = router;