// backend/controllers/notificationController.js
const pool = require('../config/database');

// @desc    Create notification
// @route   Internal use
const createNotification = async (userId, type, title, message, data = null) => {
    try {
        const [result] = await pool.query(
            `INSERT INTO notifications (user_id, type, title, message, data)
       VALUES (?, ?, ?, ?, ?)`,
            [userId, type, title, message, data ? JSON.stringify(data) : null]
        );
        return result.insertId;
    } catch (error) {
        console.error('Create notification error:', error);
        return null;
    }
};

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
const getUserNotifications = async (req, res) => {
    try {
        const { unread_only, page = 1, limit = 20 } = req.query;

        let query = 'SELECT * FROM notifications WHERE user_id = ?';
        const params = [req.user.id];

        if (unread_only === 'true') {
            query += ' AND is_read = false';
        }

        query += ' ORDER BY created_at DESC';

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [notifications] = await pool.query(query, params);

        // Get unread count
        const [[{ unread_count }]] = await pool.query(
            'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = ? AND is_read = false',
            [req.user.id]
        );

        res.json({
            success: true,
            count: notifications.length,
            unread_count,
            data: notifications
        });
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching notifications'
        });
    }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res) => {
    try {
        const [notification] = await pool.query(
            'SELECT * FROM notifications WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (notification.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        await pool.query(
            'UPDATE notifications SET is_read = true, read_at = NOW() WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'Notification marked as read'
        });
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating notification'
        });
    }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res) => {
    try {
        await pool.query(
            'UPDATE notifications SET is_read = true, read_at = NOW() WHERE user_id = ? AND is_read = false',
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'All notifications marked as read'
        });
    } catch (error) {
        console.error('Mark all as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating notifications'
        });
    }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM notifications WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        res.json({
            success: true,
            message: 'Notification deleted'
        });
    } catch (error) {
        console.error('Delete notification error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting notification'
        });
    }
};

// @desc    Delete all read notifications
// @route   DELETE /api/notifications/clear-read
// @access  Private
const clearReadNotifications = async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM notifications WHERE user_id = ? AND is_read = true',
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'Read notifications cleared'
        });
    } catch (error) {
        console.error('Clear notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'Error clearing notifications'
        });
    }
};

// Helper functions for creating specific notifications
const notifyBookingConfirmed = async (userId, booking) => {
    return createNotification(
        userId,
        'booking_confirmed',
        'Booking Confirmed',
        `Your booking #${booking.confirmation_code} has been confirmed.`,
        { booking_id: booking.id, confirmation_code: booking.confirmation_code }
    );
};

const notifyBookingCancelled = async (userId, booking, reason) => {
    return createNotification(
        userId,
        'booking_cancelled',
        'Booking Cancelled',
        `Your booking #${booking.confirmation_code} has been cancelled. ${reason || ''}`,
        { booking_id: booking.id, confirmation_code: booking.confirmation_code, reason }
    );
};

const notifyPaymentReceived = async (userId, payment) => {
    return createNotification(
        userId,
        'payment_received',
        'Payment Received',
        `Payment of ${payment.amount} ${payment.currency} has been received.`,
        { payment_id: payment.id, amount: payment.amount, currency: payment.currency }
    );
};

const notifyNewReview = async (providerId, review) => {
    return createNotification(
        providerId,
        'review_received',
        'New Review Received',
        `You received a ${review.rating}-star review.`,
        { review_id: review.id, rating: review.rating }
    );
};

const notifySupportReply = async (userId, ticket) => {
    return createNotification(
        userId,
        'support_reply',
        'Support Reply',
        `New reply on your support ticket: ${ticket.subject}`,
        { ticket_id: ticket.id }
    );
};

module.exports = {
    createNotification,
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications,
    // Helper functions
    notifyBookingConfirmed,
    notifyBookingCancelled,
    notifyPaymentReceived,
    notifyNewReview,
    notifySupportReply
};
