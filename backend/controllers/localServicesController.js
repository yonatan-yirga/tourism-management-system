// backend/controllers/localServicesController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');

// @desc    Get all local services
// @route   GET /api/local-services
// @access  Public
const getLocalServices = async (req, res) => {
    try {
        const { category, destination_id, price_range, is_bookable, sort, page = 1, limit = 12 } = req.query;

        let query = `
      SELECT ls.*, u.name as provider_name, d.name as destination_name
      FROM local_services ls
      LEFT JOIN users u ON ls.provider_id = u.id
      LEFT JOIN destinations d ON ls.destination_id = d.id
      WHERE ls.is_active = true
    `;
        const params = [];

        if (category) {
            query += ' AND ls.category = ?';
            params.push(category);
        }

        if (destination_id) {
            query += ' AND ls.destination_id = ?';
            params.push(parseInt(destination_id));
        }

        if (price_range) {
            query += ' AND ls.price_range = ?';
            params.push(price_range);
        }

        if (is_bookable !== undefined) {
            query += ' AND ls.is_bookable = ?';
            params.push(is_bookable === 'true');
        }

        // Sorting
        switch (sort) {
            case 'rating':
                query += ' ORDER BY ls.rating DESC';
                break;
            case 'name':
                query += ' ORDER BY ls.name ASC';
                break;
            default:
                query += ' ORDER BY ls.created_at DESC';
        }

        // Pagination
        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [services] = await pool.query(query, params);

        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM local_services WHERE is_active = true';
        const countParams = [];

        if (category) {
            countQuery += ' AND category = ?';
            countParams.push(category);
        }

        const [[{ total }]] = await pool.query(countQuery, countParams);

        res.json({
            success: true,
            count: services.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            data: services
        });
    } catch (error) {
        console.error('Get local services error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching local services'
        });
    }
};

// @desc    Get single local service
// @route   GET /api/local-services/:id
// @access  Public
const getLocalServiceById = async (req, res) => {
    try {
        const [service] = await pool.query(
            `SELECT ls.*, u.name as provider_name, u.email as provider_email, u.phone as provider_phone,
              d.name as destination_name
       FROM local_services ls
       LEFT JOIN users u ON ls.provider_id = u.id
       LEFT JOIN destinations d ON ls.destination_id = d.id
       WHERE ls.id = ? AND ls.is_active = true`,
            [req.params.id]
        );

        if (service.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Local service not found'
            });
        }

        // Get reviews
        const [reviews] = await pool.query(
            `SELECT r.*, u.name as user_name, u.avatar as user_avatar
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.reviewable_type = 'local_service' AND r.reviewable_id = ? AND r.is_visible = true
       ORDER BY r.created_at DESC
       LIMIT 10`,
            [req.params.id]
        );

        res.json({
            success: true,
            data: {
                ...service[0],
                reviews
            }
        });
    } catch (error) {
        console.error('Get local service by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching local service'
        });
    }
};

// @desc    Create local service
// @route   POST /api/local-services
// @access  Private/ServiceProvider
const createLocalService = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const {
            destination_id, name, description, category, subcategory,
            address, latitude, longitude, phone, email, website,
            opening_hours, price_range, cuisine_type, images, amenities,
            is_bookable, booking_required
        } = req.body;

        const [result] = await pool.query(
            `INSERT INTO local_services 
       (provider_id, destination_id, name, description, category, subcategory,
        address, latitude, longitude, phone, email, website,
        opening_hours, price_range, cuisine_type, images, amenities,
        is_bookable, booking_required)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.id, destination_id, name, description, category || 'restaurant', subcategory,
                address, latitude, longitude, phone, email, website,
                JSON.stringify(opening_hours || {}),
                price_range || 'moderate',
                cuisine_type,
                JSON.stringify(images || []),
                JSON.stringify(amenities || []),
                is_bookable || false,
                booking_required || false
            ]
        );

        const [newService] = await pool.query(
            'SELECT * FROM local_services WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Local service created successfully',
            data: newService[0]
        });
    } catch (error) {
        console.error('Create local service error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating local service'
        });
    }
};

// @desc    Update local service
// @route   PUT /api/local-services/:id
// @access  Private/ServiceProvider
const updateLocalService = async (req, res) => {
    try {
        // Check ownership
        const [existing] = await pool.query(
            'SELECT * FROM local_services WHERE id = ?',
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Local service not found'
            });
        }

        if (existing[0].provider_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this service'
            });
        }

        const updateFields = [];
        const updateValues = [];

        const allowedFields = [
            'destination_id', 'name', 'description', 'category', 'subcategory',
            'address', 'latitude', 'longitude', 'phone', 'email', 'website',
            'price_range', 'cuisine_type', 'is_bookable', 'booking_required', 'is_active'
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updateFields.push(`${field} = ?`);
                updateValues.push(req.body[field]);
            }
        });

        // Handle JSON fields
        ['opening_hours', 'images', 'amenities'].forEach(field => {
            if (req.body[field] !== undefined) {
                updateFields.push(`${field} = ?`);
                updateValues.push(JSON.stringify(req.body[field]));
            }
        });

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        updateValues.push(req.params.id);

        await pool.query(
            `UPDATE local_services SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        const [updated] = await pool.query(
            'SELECT * FROM local_services WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'Local service updated successfully',
            data: updated[0]
        });
    } catch (error) {
        console.error('Update local service error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating local service'
        });
    }
};

// @desc    Delete local service
// @route   DELETE /api/local-services/:id
// @access  Private/ServiceProvider
const deleteLocalService = async (req, res) => {
    try {
        const [existing] = await pool.query(
            'SELECT * FROM local_services WHERE id = ?',
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Local service not found'
            });
        }

        if (existing[0].provider_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this service'
            });
        }

        // Soft delete
        await pool.query(
            'UPDATE local_services SET is_active = false WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'Local service deleted successfully'
        });
    } catch (error) {
        console.error('Delete local service error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting local service'
        });
    }
};

// @desc    Book a local service
// @route   POST /api/local-services/:id/book
// @access  Private
const bookLocalService = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const [service] = await pool.query(
            'SELECT * FROM local_services WHERE id = ? AND is_active = true',
            [req.params.id]
        );

        if (service.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Local service not found'
            });
        }

        if (!service[0].is_bookable) {
            return res.status(400).json({
                success: false,
                message: 'This service does not accept bookings'
            });
        }

        const { date, time, participants, special_requests } = req.body;

        // Generate confirmation code
        const confirmationCode = 'LS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();

        const [result] = await pool.query(
            `INSERT INTO bookings 
       (user_id, booking_type, item_id, provider_id, start_date, end_date, 
        participants, special_requests, total_price, currency, confirmation_code)
       VALUES (?, 'local_service', ?, ?, ?, ?, ?, ?, 0, 'ETB', ?)`,
            [
                req.user.id,
                req.params.id,
                service[0].provider_id,
                date,
                date,
                participants || 1,
                special_requests || `Booking time: ${time}`,
                confirmationCode
            ]
        );

        const [booking] = await pool.query(
            'SELECT * FROM bookings WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Booking created successfully',
            data: booking[0]
        });
    } catch (error) {
        console.error('Book local service error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating booking'
        });
    }
};

// @desc    Get provider's local services
// @route   GET /api/local-services/provider
// @access  Private/ServiceProvider
const getProviderLocalServices = async (req, res) => {
    try {
        const [services] = await pool.query(
            `SELECT ls.*, 
        (SELECT COUNT(*) FROM bookings b WHERE b.item_id = ls.id AND b.booking_type = 'local_service') as total_bookings
       FROM local_services ls
       WHERE ls.provider_id = ?
       ORDER BY ls.created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            count: services.length,
            data: services
        });
    } catch (error) {
        console.error('Get provider local services error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching local services'
        });
    }
};

module.exports = {
    getLocalServices,
    getLocalServiceById,
    createLocalService,
    updateLocalService,
    deleteLocalService,
    bookLocalService,
    getProviderLocalServices
};
