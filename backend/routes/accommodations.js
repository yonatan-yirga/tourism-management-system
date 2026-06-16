// backend/routes/accommodations.js
const express = require('express');
const { body } = require('express-validator');
const { 
  getAccommodations, 
  getAccommodation, 
  createAccommodation, 
  updateAccommodation, 
  deleteAccommodation,
  getMyAccommodations 
} = require('../controllers/accommodationController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { upload, handleUploadErrors } = require('../middleware/upload');

const router = express.Router();

// Validation rules
const createAccommodationValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('type').isIn(['hotel', 'guesthouse', 'resort', 'homestay']).withMessage('Invalid accommodation type'),
  body('location').notEmpty().withMessage('Location is required'),
  body('price_per_night').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('available_rooms').isInt({ min: 0 }).withMessage('Available rooms must be a non-negative integer')
];

const updateAccommodationValidation = [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('price_per_night').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('available_rooms').optional().isInt({ min: 0 }).withMessage('Available rooms must be a non-negative integer'),
  body('type').optional().isIn(['hotel', 'guesthouse', 'resort', 'homestay']).withMessage('Invalid accommodation type')
];

// Public routes
router.get('/', optionalAuth, getAccommodations);
router.get('/:id', optionalAuth, getAccommodation);

// Protected routes (Service Provider)
router.get('/my/accommodations', protect, authorize('service_provider'), getMyAccommodations);
router.post('/', protect, authorize('service_provider'), upload.array('images', 5), handleUploadErrors, createAccommodationValidation, createAccommodation);
router.put('/:id', protect, authorize('service_provider'), upload.array('images', 5), handleUploadErrors, updateAccommodationValidation, updateAccommodation);
router.delete('/:id', protect, authorize('service_provider'), deleteAccommodation);

module.exports = router;