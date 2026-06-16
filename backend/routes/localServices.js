// backend/routes/localServices.js
const express = require('express');
const { body } = require('express-validator');
const {
    getLocalServices,
    getLocalServiceById,
    createLocalService,
    updateLocalService,
    deleteLocalService,
    bookLocalService,
    getProviderLocalServices
} = require('../controllers/localServicesController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createServiceValidation = [
    body('name').notEmpty().withMessage('Name is required'),
    body('category').optional().isIn(['restaurant', 'shop', 'entertainment', 'spa', 'other']),
    body('price_range').optional().isIn(['budget', 'moderate', 'expensive', 'luxury'])
];

const bookServiceValidation = [
    body('date').isDate().withMessage('Date is required'),
    body('time').optional().notEmpty(),
    body('participants').optional().isInt({ min: 1 })
];

// Public routes
router.get('/', getLocalServices);
router.get('/:id', getLocalServiceById);

// Protected booking route
router.post('/:id/book', protect, bookServiceValidation, bookLocalService);

// Provider routes
router.get('/provider/my-listings', protect, authorize('service_provider', 'admin'), getProviderLocalServices);
router.post('/', protect, authorize('service_provider', 'admin'), createServiceValidation, createLocalService);
router.put('/:id', protect, authorize('service_provider', 'admin'), updateLocalService);
router.delete('/:id', protect, authorize('service_provider', 'admin'), deleteLocalService);

module.exports = router;
