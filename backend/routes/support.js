// backend/routes/support.js
const express = require('express');
const { body } = require('express-validator');
const {
    createTicket,
    getUserTickets,
    getTicketById,
    replyToTicket,
    updateTicketStatus,
    getAllTickets,
    escalateTicket,
    getChatHistory,
    sendChatMessage,
    getSupportStats
} = require('../controllers/supportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const createTicketValidation = [
    body('subject').notEmpty().withMessage('Subject is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('category').optional().isIn(['booking', 'payment', 'technical', 'complaint', 'inquiry', 'other']),
    body('priority').optional().isIn(['low', 'medium', 'high', 'urgent'])
];

const replyValidation = [
    body('message').notEmpty().withMessage('Message is required')
];

// All routes require authentication
router.use(protect);

// User ticket routes
router.post('/tickets', createTicketValidation, createTicket);
router.get('/tickets', getUserTickets);
router.get('/tickets/:id', getTicketById);
router.post('/tickets/:id/reply', replyValidation, replyToTicket);

// Chat routes
router.get('/chat/:roomId', getChatHistory);
router.post('/chat/:roomId', sendChatMessage);

// Admin/Support agent routes
router.get('/tickets/all', authorize('admin', 'support_agent'), getAllTickets);
router.put('/tickets/:id/status', authorize('admin', 'support_agent'), updateTicketStatus);
router.post('/tickets/:id/escalate', authorize('support_agent'), escalateTicket);
router.get('/stats', authorize('admin', 'support_agent'), getSupportStats);

module.exports = router;
