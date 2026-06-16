// backend/routes/notifications.js
const express = require('express');
const {
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/', getUserNotifications);
router.put('/read-all', markAllAsRead);
router.delete('/clear-read', clearReadNotifications);
router.put('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

module.exports = router;
