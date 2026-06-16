// backend/controllers/transportationController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');

// @desc    Get all transportation
// @route   GET /api/transportation
// @access  Public
const getTransportation = async (req, res) => {
    try {
        const { type, min_price, max_price, capacity, sort, page = 1, limit = 10 } = req.query;

        let query = `
      SELECT t.*, u.name as provider_name 
      FROM transportation t
      LEFT JOIN users u ON t.provider_id = u.id
      WHERE t.is_active = true
    `;
        const params = [];

        if (type) {
            query += ' AND t.type = ?';
            params.push(type);
        }

        if (min_price) {
            query += ' AND (t.price_per_day >= ? OR t.price_fixed >= ?)';
            params.push(parseFloat(min_price), parseFloat(min_price));
        }

        if (max_price) {
            query += ' AND (t.price_per_day <= ? OR t.price_fixed <= ?)';
            params.push(parseFloat(max_price), parseFloat(max_price));
        }

        if (capacity) {
            query += ' AND t.capacity >= ?';
            params.push(parseInt(capacity));
        }

        // Sorting
        switch (sort) {
            case 'price_low':
                query += ' ORDER BY COALESCE(t.price_per_day, t.price_fixed) ASC';
                break;
            case 'price_high':
                query += ' ORDER BY COALESCE(t.price_per_day, t.price_fixed) DESC';
                break;
            case 'rating':
                query += ' ORDER BY t.rating DESC';
                break;
            default:
                query += ' ORDER BY t.created_at DESC';
        }

        // Pagination
        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [transportation] = await pool.query(query, params);

        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM transportation WHERE is_active = true';
        const countParams = [];

        if (type) {
            countQuery += ' AND type = ?';
            countParams.push(type);
        }

        const [[{ total }]] = await pool.query(countQuery, countParams);

        res.json({
            success: true,
            count: transportation.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            data: transportation
        });
    } catch (error) {
        console.error('Get transportation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transportation'
        });
    }
};

// @desc    Get single transportation
// @route   GET /api/transportation/:id
// @access  Public
const getTransportationById = async (req, res) => {
    try {
        const [transportation] = await pool.query(
            `SELECT t.*, u.name as provider_name, u.email as provider_email, u.phone as provider_phone
       FROM transportation t
       LEFT JOIN users u ON t.provider_id = u.id
       WHERE t.id = ? AND t.is_active = true`,
            [req.params.id]
        );

        if (transportation.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transportation not found'
            });
        }

        // Get reviews
        const [reviews] = await pool.query(
            `SELECT r.*, u.name as user_name, u.avatar as user_avatar
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.reviewable_type = 'transportation' AND r.reviewable_id = ? AND r.is_visible = true
       ORDER BY r.created_at DESC
       LIMIT 10`,
            [req.params.id]
        );

        res.json({
            success: true,
            data: {
                ...transportation[0],
                reviews
            }
        });
    } catch (error) {
        console.error('Get transportation by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transportation'
        });
    }
};

// @desc    Create transportation
// @route   POST /api/transportation
// @access  Private/ServiceProvider
const createTransportation = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const {
            name, description, type, vehicle_model, capacity,
            price_per_km, price_per_day, price_fixed, pricing_type,
            currency, pickup_locations, dropoff_locations, amenities, images
        } = req.body;

        const [result] = await pool.query(
            `INSERT INTO transportation 
       (provider_id, name, description, type, vehicle_model, capacity,
        price_per_km, price_per_day, price_fixed, pricing_type,
        currency, pickup_locations, dropoff_locations, amenities, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.id, name, description, type || 'car', vehicle_model, capacity || 4,
                price_per_km, price_per_day, price_fixed, pricing_type || 'per_day',
                currency || 'ETB',
                JSON.stringify(pickup_locations || []),
                JSON.stringify(dropoff_locations || []),
                JSON.stringify(amenities || []),
                JSON.stringify(images || [])
            ]
        );

        const [newTransportation] = await pool.query(
            'SELECT * FROM transportation WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Transportation created successfully',
            data: newTransportation[0]
        });
    } catch (error) {
        console.error('Create transportation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating transportation'
        });
    }
};

// @desc    Update transportation
// @route   PUT /api/transportation/:id
// @access  Private/ServiceProvider
const updateTransportation = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        // Check ownership
        const [existing] = await pool.query(
            'SELECT * FROM transportation WHERE id = ?',
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transportation not found'
            });
        }

        if (existing[0].provider_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this transportation'
            });
        }

        const updateFields = [];
        const updateValues = [];

        const allowedFields = [
            'name', 'description', 'type', 'vehicle_model', 'capacity',
            'price_per_km', 'price_per_day', 'price_fixed', 'pricing_type',
            'currency', 'is_available', 'is_active'
        ];

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updateFields.push(`${field} = ?`);
                updateValues.push(req.body[field]);
            }
        });

        // Handle JSON fields
        ['pickup_locations', 'dropoff_locations', 'amenities', 'images'].forEach(field => {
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
            `UPDATE transportation SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        const [updated] = await pool.query(
            'SELECT * FROM transportation WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'Transportation updated successfully',
            data: updated[0]
        });
    } catch (error) {
        console.error('Update transportation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating transportation'
        });
    }
};

// @desc    Delete transportation
// @route   DELETE /api/transportation/:id
// @access  Private/ServiceProvider
const deleteTransportation = async (req, res) => {
    try {
        const [existing] = await pool.query(
            'SELECT * FROM transportation WHERE id = ?',
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transportation not found'
            });
        }

        if (existing[0].provider_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this transportation'
            });
        }

        // Soft delete
        await pool.query(
            'UPDATE transportation SET is_active = false WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'Transportation deleted successfully'
        });
    } catch (error) {
        console.error('Delete transportation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting transportation'
        });
    }
};

// @desc    Check availability
// @route   GET /api/transportation/:id/availability
// @access  Public
const checkAvailability = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        const [transportation] = await pool.query(
            'SELECT * FROM transportation WHERE id = ? AND is_active = true',
            [req.params.id]
        );

        if (transportation.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transportation not found'
            });
        }

        // Check availability slots
        let availabilityQuery = `
      SELECT * FROM transportation_availability 
      WHERE transportation_id = ?
    `;
        const params = [req.params.id];

        if (start_date && end_date) {
            availabilityQuery += ' AND date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        } else if (start_date) {
            availabilityQuery += ' AND date >= ?';
            params.push(start_date);
        }

        availabilityQuery += ' ORDER BY date ASC';

        const [availability] = await pool.query(availabilityQuery, params);

        // Check for conflicting bookings
        let bookingsQuery = `
      SELECT start_date, end_date FROM bookings
      WHERE booking_type = 'transportation' AND item_id = ?
      AND status IN ('pending', 'confirmed')
    `;
        const bookingParams = [req.params.id];

        if (start_date && end_date) {
            bookingsQuery += ' AND ((start_date <= ? AND end_date >= ?) OR (start_date <= ? AND end_date >= ?))';
            bookingParams.push(end_date, start_date, end_date, start_date);
        }

        const [bookings] = await pool.query(bookingsQuery, bookingParams);

        res.json({
            success: true,
            data: {
                transportation: transportation[0],
                availability,
                bookedDates: bookings,
                isAvailable: transportation[0].is_available && bookings.length === 0
            }
        });
    } catch (error) {
        console.error('Check availability error:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking availability'
        });
    }
};

// @desc    Update availability
// @route   PUT /api/transportation/:id/availability
// @access  Private/ServiceProvider
const updateAvailability = async (req, res) => {
    try {
        const { dates } = req.body; // Array of { date, is_available, slots_available, price_override }

        // Check ownership
        const [existing] = await pool.query(
            'SELECT * FROM transportation WHERE id = ?',
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transportation not found'
            });
        }

        if (existing[0].provider_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update availability'
            });
        }

        // Upsert availability for each date
        for (const dateInfo of dates) {
            await pool.query(
                `INSERT INTO transportation_availability 
         (transportation_id, date, is_available, slots_available, price_override)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         is_available = VALUES(is_available),
         slots_available = VALUES(slots_available),
         price_override = VALUES(price_override)`,
                [
                    req.params.id,
                    dateInfo.date,
                    dateInfo.is_available !== false,
                    dateInfo.slots_available || 1,
                    dateInfo.price_override || null
                ]
            );
        }

        res.json({
            success: true,
            message: 'Availability updated successfully'
        });
    } catch (error) {
        console.error('Update availability error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating availability'
        });
    }
};

// @desc    Get provider's transportation
// @route   GET /api/transportation/provider
// @access  Private/ServiceProvider
const getProviderTransportation = async (req, res) => {
    try {
        const [transportation] = await pool.query(
            `SELECT t.*, 
        (SELECT COUNT(*) FROM bookings b WHERE b.item_id = t.id AND b.booking_type = 'transportation') as total_bookings
       FROM transportation t
       WHERE t.provider_id = ?
       ORDER BY t.created_at DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            count: transportation.length,
            data: transportation
        });
    } catch (error) {
        console.error('Get provider transportation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching transportation'
        });
    }
};

module.exports = {
    getTransportation,
    getTransportationById,
    createTransportation,
    updateTransportation,
    deleteTransportation,
    checkAvailability,
    updateAvailability,
    getProviderTransportation
};
