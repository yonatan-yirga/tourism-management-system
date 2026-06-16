// backend/routes/destinations.js
const express = require('express');
const { body } = require('express-validator');
const { 
  getDestinations, 
  getDestination, 
  createDestination, 
  updateDestination, 
  deleteDestination,
  getCategories 
} = require('../controllers/destinationController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { upload, handleUploadErrors } = require('../middleware/upload');

const router = express.Router();

// Validation rules
const createDestinationValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('location').notEmpty().withMessage('Location is required'),
  body('entry_fee').isFloat({ min: 0 }).withMessage('Entry fee must be a positive number'),
  body('category').optional().isIn(['church', 'museum', 'park', 'cultural', 'historical']).withMessage('Invalid category')
];

const updateDestinationValidation = [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('entry_fee').optional().isFloat({ min: 0 }).withMessage('Entry fee must be a positive number'),
  body('category').optional().isIn(['church', 'museum', 'park', 'cultural', 'historical']).withMessage('Invalid category')
];

// Public routes
router.get('/', optionalAuth, getDestinations);
router.get('/categories', getCategories);
router.get('/:id', optionalAuth, getDestination);

// Protected routes (Admin only)
router.post('/', protect, authorize('admin'), upload.single('image'), handleUploadErrors, createDestinationValidation, createDestination);
router.put('/:id', protect, authorize('admin'), upload.single('image'), handleUploadErrors, updateDestinationValidation, updateDestination);
router.delete('/:id', protect, authorize('admin'), deleteDestination);

module.exports = router;