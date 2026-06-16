// backend/controllers/supportController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const emailService = require('../utils/emailService');

// @desc    Create support ticket
// @route   POST /api/support/tickets
// @access  Private
const createTicket = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { subject, description, category, priority, booking_id } = req.body;

        const [result] = await pool.query(
            `INSERT INTO support_tickets 
       (user_id, booking_id, subject, description, category, priority)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                booking_id || null,
                subject,
                description,
                category || 'inquiry',
                priority || 'medium'
            ]
        );

        // Create initial message
        await pool.query(
            `INSERT INTO ticket_messages (ticket_id, sender_id, message)
       VALUES (?, ?, ?)`,
            [result.insertId, req.user.id, description]
        );

        const [ticket] = await pool.query(
            `SELECT st.*, u.name as user_name, u.email as user_email
       FROM support_tickets st
       LEFT JOIN users u ON st.user_id = u.id
       WHERE st.id = ?`,
            [result.insertId]
        );

        // Send email notification
        try {
            await emailService.sendSupportTicketCreated(req.user.email, {
                ticketId: result.insertId,
                subject,
                category
            });
        } catch (emailError) {
            console.error('Failed to send ticket email:', emailError);
        }

        res.status(201).json({
            success: true,
            message: 'Support ticket created successfully',
            data: ticket[0]
        });
    } catch (error) {
        console.error('Create ticket error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating support ticket'
        });
    }
};

// @desc    Get user's tickets
// @route   GET /api/support/tickets
// @access  Private
const getUserTickets = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;

        let query = `
      SELECT st.*, 
        (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = st.id) as message_count
      FROM support_tickets st
      WHERE st.user_id = ?
    `;
        const params = [req.user.id];

        if (status) {
            query += ' AND st.status = ?';
            params.push(status);
        }

        query += ' ORDER BY st.created_at DESC';

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [tickets] = await pool.query(query, params);

        // Get total count
        const [[{ total }]] = await pool.query(
            'SELECT COUNT(*) as total FROM support_tickets WHERE user_id = ?',
            [req.user.id]
        );

        res.json({
            success: true,
            count: tickets.length,
            total,
            data: tickets
        });
    } catch (error) {
        console.error('Get user tickets error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching tickets'
        });
    }
};

// @desc    Get single ticket
// @route   GET /api/support/tickets/:id
// @access  Private
const getTicketById = async (req, res) => {
    try {
        const [ticket] = await pool.query(
            `SELECT st.*, u.name as user_name, u.email as user_email,
              a.name as assigned_to_name
       FROM support_tickets st
       LEFT JOIN users u ON st.user_id = u.id
       LEFT JOIN users a ON st.assigned_to = a.id
       WHERE st.id = ?`,
            [req.params.id]
        );

        if (ticket.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        // Check authorization
        if (ticket[0].user_id !== req.user.id &&
            !['admin', 'support_agent'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this ticket'
            });
        }

        // Get messages
        const [messages] = await pool.query(
            `SELECT tm.*, u.name as sender_name, u.role as sender_role, u.avatar as sender_avatar
       FROM ticket_messages tm
       LEFT JOIN users u ON tm.sender_id = u.id
       WHERE tm.ticket_id = ?
       ORDER BY tm.created_at ASC`,
            [req.params.id]
        );

        res.json({
            success: true,
            data: {
                ...ticket[0],
                messages
            }
        });
    } catch (error) {
        console.error('Get ticket by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching ticket'
        });
    }
};

// @desc    Reply to ticket
// @route   POST /api/support/tickets/:id/reply
// @access  Private
const replyToTicket = async (req, res) => {
    try {
        const { message, is_internal } = req.body;

        const [ticket] = await pool.query(
            'SELECT * FROM support_tickets WHERE id = ?',
            [req.params.id]
        );

        if (ticket.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        // Check authorization
        if (ticket[0].user_id !== req.user.id &&
            !['admin', 'support_agent'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to reply to this ticket'
            });
        }

        // Add message
        const [result] = await pool.query(
            `INSERT INTO ticket_messages (ticket_id, sender_id, message, is_internal)
       VALUES (?, ?, ?, ?)`,
            [req.params.id, req.user.id, message, is_internal || false]
        );

        // Update ticket status if agent/admin replies
        if (['admin', 'support_agent'].includes(req.user.role)) {
            await pool.query(
                'UPDATE support_tickets SET status = ?, assigned_to = COALESCE(assigned_to, ?) WHERE id = ?',
                ['in_progress', req.user.id, req.params.id]
            );
        } else {
            // User replied, update status
            await pool.query(
                'UPDATE support_tickets SET status = ? WHERE id = ? AND status = ?',
                ['open', req.params.id, 'waiting_customer']
            );
        }

        const [newMessage] = await pool.query(
            `SELECT tm.*, u.name as sender_name, u.role as sender_role
       FROM ticket_messages tm
       LEFT JOIN users u ON tm.sender_id = u.id
       WHERE tm.id = ?`,
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Reply added successfully',
            data: newMessage[0]
        });
    } catch (error) {
        console.error('Reply to ticket error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding reply'
        });
    }
};

// @desc    Update ticket status
// @route   PUT /api/support/tickets/:id/status
// @access  Private/Support
const updateTicketStatus = async (req, res) => {
    try {
        const { status, resolution } = req.body;

        const [ticket] = await pool.query(
            'SELECT * FROM support_tickets WHERE id = ?',
            [req.params.id]
        );

        if (ticket.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        const updateData = { status };

        if (status === 'resolved' || status === 'closed') {
            updateData.resolution = resolution;
            updateData.resolved_at = new Date();
            if (status === 'closed') {
                updateData.closed_at = new Date();
            }
        }

        const updateFields = Object.keys(updateData).map(k => `${k} = ?`).join(', ');
        const updateValues = Object.values(updateData);
        updateValues.push(req.params.id);

        await pool.query(
            `UPDATE support_tickets SET ${updateFields} WHERE id = ?`,
            updateValues
        );

        const [updated] = await pool.query(
            'SELECT * FROM support_tickets WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'Ticket status updated',
            data: updated[0]
        });
    } catch (error) {
        console.error('Update ticket status error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating ticket'
        });
    }
};

// @desc    Get all tickets (admin/support)
// @route   GET /api/support/tickets/all
// @access  Private/Admin
const getAllTickets = async (req, res) => {
    try {
        const { status, category, priority, assigned_to, page = 1, limit = 20 } = req.query;

        let query = `
      SELECT st.*, u.name as user_name, u.email as user_email,
             a.name as assigned_to_name,
             (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = st.id) as message_count
      FROM support_tickets st
      LEFT JOIN users u ON st.user_id = u.id
      LEFT JOIN users a ON st.assigned_to = a.id
      WHERE 1=1
    `;
        const params = [];

        if (status) {
            query += ' AND st.status = ?';
            params.push(status);
        }
        if (category) {
            query += ' AND st.category = ?';
            params.push(category);
        }
        if (priority) {
            query += ' AND st.priority = ?';
            params.push(priority);
        }
        if (assigned_to) {
            query += ' AND st.assigned_to = ?';
            params.push(parseInt(assigned_to));
        }

        query += ' ORDER BY FIELD(st.priority, "urgent", "high", "medium", "low"), st.created_at DESC';

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [tickets] = await pool.query(query, params);

        const [[{ total }]] = await pool.query(
            'SELECT COUNT(*) as total FROM support_tickets'
        );

        res.json({
            success: true,
            count: tickets.length,
            total,
            data: tickets
        });
    } catch (error) {
        console.error('Get all tickets error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching tickets'
        });
    }
};

// @desc    Escalate ticket
// @route   POST /api/support/tickets/:id/escalate
// @access  Private/Support
const escalateTicket = async (req, res) => {
    try {
        const { escalate_to, reason } = req.body;

        await pool.query(
            `UPDATE support_tickets 
       SET status = 'escalated', escalated_to = ?, escalated_at = NOW()
       WHERE id = ?`,
            [escalate_to, req.params.id]
        );

        // Add internal note about escalation
        await pool.query(
            `INSERT INTO ticket_messages (ticket_id, sender_id, message, is_internal)
       VALUES (?, ?, ?, true)`,
            [req.params.id, req.user.id, `Ticket escalated. Reason: ${reason}`]
        );

        res.json({
            success: true,
            message: 'Ticket escalated successfully'
        });
    } catch (error) {
        console.error('Escalate ticket error:', error);
        res.status(500).json({
            success: false,
            message: 'Error escalating ticket'
        });
    }
};

// @desc    Get chat history
// @route   GET /api/support/chat/:roomId
// @access  Private
const getChatHistory = async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const [messages] = await pool.query(
            `SELECT cm.*, u.name as sender_name, u.avatar as sender_avatar
       FROM chat_messages cm
       LEFT JOIN users u ON cm.sender_id = u.id
       WHERE cm.room_id = ?
       ORDER BY cm.created_at DESC
       LIMIT ? OFFSET ?`,
            [req.params.roomId, parseInt(limit), offset]
        );

        // Mark messages as read
        await pool.query(
            `UPDATE chat_messages 
       SET is_read = true, read_at = NOW()
       WHERE room_id = ? AND receiver_id = ? AND is_read = false`,
            [req.params.roomId, req.user.id]
        );

        res.json({
            success: true,
            data: messages.reverse()
        });
    } catch (error) {
        console.error('Get chat history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching chat history'
        });
    }
};

// @desc    Send chat message (REST fallback)
// @route   POST /api/support/chat/:roomId
// @access  Private
const sendChatMessage = async (req, res) => {
    try {
        const { message, receiver_id, message_type } = req.body;

        const [result] = await pool.query(
            `INSERT INTO chat_messages 
       (room_id, sender_id, receiver_id, message, message_type)
       VALUES (?, ?, ?, ?, ?)`,
            [req.params.roomId, req.user.id, receiver_id, message, message_type || 'text']
        );

        const [newMessage] = await pool.query(
            `SELECT cm.*, u.name as sender_name
       FROM chat_messages cm
       LEFT JOIN users u ON cm.sender_id = u.id
       WHERE cm.id = ?`,
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            data: newMessage[0]
        });
    } catch (error) {
        console.error('Send chat message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending message'
        });
    }
};

// @desc    Get support stats (for dashboard)
// @route   GET /api/support/stats
// @access  Private/Admin
const getSupportStats = async (req, res) => {
    try {
        const [[openTickets]] = await pool.query(
            "SELECT COUNT(*) as count FROM support_tickets WHERE status IN ('open', 'in_progress')"
        );
        const [[urgentTickets]] = await pool.query(
            "SELECT COUNT(*) as count FROM support_tickets WHERE priority = 'urgent' AND status NOT IN ('resolved', 'closed')"
        );
        const [[resolvedToday]] = await pool.query(
            "SELECT COUNT(*) as count FROM support_tickets WHERE DATE(resolved_at) = CURDATE()"
        );
        const [[avgResponseTime]] = await pool.query(
            `SELECT AVG(TIMESTAMPDIFF(MINUTE, st.created_at, tm.created_at)) as avg_minutes
       FROM support_tickets st
       JOIN ticket_messages tm ON st.id = tm.ticket_id
       WHERE tm.sender_id != st.user_id
       AND tm.id = (SELECT MIN(id) FROM ticket_messages WHERE ticket_id = st.id AND sender_id != st.user_id)`
        );

        res.json({
            success: true,
            data: {
                openTickets: openTickets.count,
                urgentTickets: urgentTickets.count,
                resolvedToday: resolvedToday.count,
                avgResponseTime: Math.round(avgResponseTime.avg_minutes || 0)
            }
        });
    } catch (error) {
        console.error('Get support stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching stats'
        });
    }
};

module.exports = {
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
};
