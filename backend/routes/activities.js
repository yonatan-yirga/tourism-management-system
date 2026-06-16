// backend/routes/activities.js
const express = require('express');
const { body } = require('express-validator');
const { 
  getActivities, 
  getActivity, 
  createActivity, 
  updateActivity, 
  deleteActivity,
  getMyActivities 
} = require('../controllers/activityController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { upload, handleUploadErrors } = require('../middleware/upload');

const router = express.Router();

// Validation rules
const createActivityValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('type').isIn(['tour', 'cultural', 'adventure', 'religious']).withMessage('Invalid activity type'),
  body('duration_hours').isInt({ min: 1 }).withMessage('Duration must be at least 1 hour'),
  body('price_per_person').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('max_participants').isInt({ min: 1 }).withMessage('Max participants must be at least 1')
];

const updateActivityValidation = [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('duration_hours').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1 hour'),
  body('price_per_person').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('max_participants').optional().isInt({ min: 1 }).withMessage('Max participants must be at least 1'),
  body('type').optional().isIn(['tour', 'cultural', 'adventure', 'religious']).withMessage('Invalid activity type')
];

// Public routes
router.get('/', optionalAuth, getActivities);
router.get('/:id', optionalAuth, getActivity);

// Protected routes (Service Provider)
router.get('/my/activities', protect, authorize('service_provider'), getMyActivities);
router.post('/', protect, authorize('service_provider'), upload.array('images', 5), handleUploadErrors, createActivityValidation, createActivity);
router.put('/:id', protect, authorize('service_provider'), upload.array('images', 5), handleUploadErrors, updateActivityValidation, updateActivity);
router.delete('/:id', protect, authorize('service_provider'), deleteActivity);

module.exports = router;