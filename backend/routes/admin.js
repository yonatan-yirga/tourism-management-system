// backend/routes/admin.js
const express = require('express');
const {
    getDashboardStats,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    getAllBookings,
    getActivityLogs,
    generateReport,
    getSettings,
    updateSettings
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorize('admin'));

// Dashboard
router.get('/dashboard', getDashboardStats);

// User management
router.get('/users', getUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Booking management
router.get('/bookings', getAllBookings);

// Activity logs
router.get('/logs', getActivityLogs);

// Reports
router.get('/reports/:type', generateReport);

// Settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

module.exports = router;
