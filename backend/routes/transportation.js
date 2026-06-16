// backend/routes/transportation.js
const express = require('express');
const { body } = require('express-validator');
const {
    getTransportation,
    getTransportationById,
    createTransportation,
    updateTransportation,
    deleteTransportation,
    checkAvailability,
    updateAvailability,
    getProviderTransportation
} = require('../controllers/transportationController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createTransportationValidation = [
    body('name').notEmpty().withMessage('Name is required'),
    body('type').optional().isIn(['car', 'minibus', 'bus', 'airplane', 'boat', 'motorcycle', 'bicycle']),
    body('capacity').optional().isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
    body('pricing_type').optional().isIn(['per_km', 'per_day', 'fixed'])
];

const updateAvailabilityValidation = [
    body('dates').isArray().withMessage('Dates must be an array'),
    body('dates.*.date').isDate().withMessage('Each date must be a valid date')
];

// Public routes
router.get('/', getTransportation);
router.get('/:id', getTransportationById);
router.get('/:id/availability', checkAvailability);

// Provider routes
router.get('/provider/my-listings', protect, authorize('service_provider', 'admin'), getProviderTransportation);
router.post('/', protect, authorize('service_provider', 'admin'), createTransportationValidation, createTransportation);
router.put('/:id', protect, authorize('service_provider', 'admin'), updateTransportation);
router.delete('/:id', protect, authorize('service_provider', 'admin'), deleteTransportation);
router.put('/:id/availability', protect, authorize('service_provider', 'admin'), updateAvailabilityValidation, updateAvailability);

module.exports = router;
