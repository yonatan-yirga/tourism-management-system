// backend/controllers/bookingController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const emailService = require('../utils/emailService');

// @desc    Create booking
// @route   POST /api/bookings
// @access  Private
const createBooking = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      await connection.rollback();
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }

    const { booking_type, item_id, start_date, end_date, participants, special_requests } = req.body;
    const tourist_id = req.user.id;

    let total_amount = 0;
    let item_details;
    let service_provider_id = null;

    // Calculate total amount based on booking type
    if (booking_type === 'accommodation') {
      const [accommodations] = await connection.execute(
        `SELECT a.*, u.email as provider_email, u.name as provider_name 
         FROM accommodations a 
         JOIN users u ON a.service_provider_id = u.id 
         WHERE a.id = ? AND a.is_available = true`,
        [item_id]
      );
      
      if (accommodations.length === 0) {
        await connection.rollback();
        return res.status(404).json({ 
          success: false,
          message: 'Accommodation not found or not available' 
        });
      }

      const start = new Date(start_date);
      const end = new Date(end_date);
      const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      
      if (nights <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Invalid date range'
        });
      }

      total_amount = accommodations[0].price_per_night * nights;
      item_details = accommodations[0];
      service_provider_id = accommodations[0].service_provider_id;

      // Check room availability
      if (accommodations[0].available_rooms < 1) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'No rooms available for the selected dates'
        });
      }

    } else if (booking_type === 'activity') {
      const [activities] = await connection.execute(
        `SELECT a.*, u.email as provider_email, u.name as provider_name 
         FROM activities a 
         JOIN users u ON a.service_provider_id = u.id 
         WHERE a.id = ? AND a.is_available = true`,
        [item_id]
      );
      
      if (activities.length === 0) {
        await connection.rollback();
        return res.status(404).json({ 
          success: false,
          message: 'Activity not found or not available' 
        });
      }

      if (participants > activities[0].max_participants) {
        await connection.rollback();
        return res.status(400).json({ 
          success: false,
          message: 'Number of participants exceeds maximum allowed' 
        });
      }

      total_amount = activities[0].price_per_person * participants;
      item_details = activities[0];
      service_provider_id = activities[0].service_provider_id;

    } else if (booking_type === 'transportation') {
      const [transportations] = await connection.execute(
        `SELECT t.*, u.email as provider_email, u.name as provider_name 
         FROM transportations t 
         JOIN users u ON t.service_provider_id = u.id 
         WHERE t.id = ? AND t.is_available = true`,
        [item_id]
      );
      
      if (transportations.length === 0) {
        await connection.rollback();
        return res.status(404).json({ 
          success: false,
          message: 'Transportation not found or not available' 
        });
      }

      const start = new Date(start_date);
      const end = new Date(end_date);
      const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      
      if (days <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Invalid date range'
        });
      }

      total_amount = transportations[0].price_per_day * days;
      item_details = transportations[0];
      service_provider_id = transportations[0].service_provider_id;
    } else {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Invalid booking type'
      });
    }

    // Create booking
    const [result] = await connection.execute(
      `INSERT INTO bookings 
       (tourist_id, service_provider_id, booking_type, item_id, start_date, 
        end_date, participants, total_amount, special_requests) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [tourist_id, service_provider_id, booking_type, item_id, start_date, 
       end_date, participants, total_amount, special_requests]
    );

    const [bookings] = await connection.execute(`
      SELECT b.*, 
             u.name as tourist_name,
             u.email as tourist_email,
             u.phone as tourist_phone
      FROM bookings b
      JOIN users u ON b.tourist_id = u.id
      WHERE b.id = ?
    `, [result.insertId]);

    const booking = bookings[0];

    // Update availability if it's an accommodation booking
    if (booking_type === 'accommodation') {
      await connection.execute(
        'UPDATE accommodations SET available_rooms = available_rooms - 1 WHERE id = ?',
        [item_id]
      );
    }

    await connection.commit();

    // Send confirmation emails
    try {
      // Send email to tourist
      await emailService.sendBookingConfirmation(
        booking.tourist_email,
        booking.tourist_name,
        booking
      );

      // Send email to service provider
      if (item_details.provider_email) {
        await emailService.sendBookingNotification(
          item_details.provider_email,
          item_details.provider_name,
          booking
        );
      }
    } catch (emailError) {
      console.error('Failed to send booking emails:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      success: true,
      data: booking,
      message: 'Booking created successfully'
    });
  } catch (error) {
    await connection.rollback();
    console.error('Create booking error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while creating booking' 
    });
  } finally {
    connection.release();
  }
};

// @desc    Get user bookings
// @route   GET /api/bookings
// @access  Private
const getUserBookings = async (req, res) => {
  try {
    const user = req.user;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const status = req.query.status;

    let query = `
      SELECT b.*,
             a.name as accommodation_name,
             a.image_url as accommodation_image,
             act.name as activity_name,
             act.image_url as activity_image,
             t.type as transportation_type,
             t.image_url as transportation_image,
             u.name as service_provider_name
      FROM bookings b
      LEFT JOIN accommodations a ON b.item_id = a.id AND b.booking_type = 'accommodation'
      LEFT JOIN activities act ON b.item_id = act.id AND b.booking_type = 'activity'
      LEFT JOIN transportations t ON b.item_id = t.id AND b.booking_type = 'transportation'
      LEFT JOIN users u ON b.service_provider_id = u.id
      WHERE b.tourist_id = ?
    `;

    let countQuery = `
      SELECT COUNT(*) as total 
      FROM bookings 
      WHERE tourist_id = ?
    `;

    const queryParams = [user.id];
    const countParams = [user.id];

    if (status) {
      query += ' AND b.status = ?';
      countQuery += ' AND status = ?';
      queryParams.push(status);
      countParams.push(status);
    }

    query += ' ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [bookings] = await pool.execute(query, queryParams);
    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      count: bookings.length,
      data: bookings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get user bookings error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching bookings' 
    });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = async (req, res) => {
  try {
    const [bookings] = await pool.execute(`
      SELECT b.*,
             u.name as tourist_name,
             u.email as tourist_email,
             u.phone as tourist_phone,
             sp.name as service_provider_name,
             sp.email as service_provider_email,
             sp.phone as service_provider_phone
      FROM bookings b
      JOIN users u ON b.tourist_id = u.id
      LEFT JOIN users sp ON b.service_provider_id = sp.id
      WHERE b.id = ?
    `, [req.params.id]);

    if (bookings.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Booking not found' 
      });
    }

    const booking = bookings[0];

    // Check if user owns the booking or is admin/service provider
    if (booking.tourist_id !== req.user.id && 
        booking.service_provider_id !== req.user.id && 
        req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'Not authorized to view this booking' 
      });
    }

    // Get item details based on booking type
    let itemDetails = null;
    if (booking.booking_type === 'accommodation') {
      const [accommodations] = await pool.execute(
        'SELECT * FROM accommodations WHERE id = ?',
        [booking.item_id]
      );
      itemDetails = accommodations[0];
    } else if (booking.booking_type === 'activity') {
      const [activities] = await pool.execute(
        'SELECT * FROM activities WHERE id = ?',
        [booking.item_id]
      );
      itemDetails = activities[0];
    } else if (booking.booking_type === 'transportation') {
      const [transportations] = await pool.execute(
        'SELECT * FROM transportations WHERE id = ?',
        [booking.item_id]
      );
      itemDetails = transportations[0];
    }

    res.json({
      success: true,
      data: {
        ...booking,
        item_details: itemDetails
      }
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching booking' 
    });
  }
};

// @desc    Update booking status
// @route   PUT /api/bookings/:id/status
// @access  Private
const updateBookingStatus = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    const { status } = req.body;
    const bookingId = req.params.id;

    // Get current booking
    const [bookings] = await connection.execute(`
      SELECT b.*, u.email as tourist_email, u.name as tourist_name
      FROM bookings b
      JOIN users u ON b.tourist_id = u.id
      WHERE b.id = ?
    `, [bookingId]);

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        success: false,
        message: 'Booking not found' 
      });
    }

    const booking = bookings[0];

    // Check authorization
    if (req.user.role === 'tourist' && booking.tourist_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ 
        success: false,
        message: 'Not authorized to update this booking' 
      });
    }

    if (req.user.role === 'service_provider' && booking.service_provider_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ 
        success: false,
        message: 'Not authorized to update this booking' 
      });
    }

    // Update booking status
    await connection.execute(
      'UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, bookingId]
    );

    // If booking is cancelled and it's an accommodation, restore room availability
    if (status === 'cancelled' && booking.booking_type === 'accommodation') {
      await connection.execute(
        'UPDATE accommodations SET available_rooms = available_rooms + 1 WHERE id = ?',
        [booking.item_id]
      );
    }

    await connection.commit();

    // Send status update email
    try {
      await emailService.sendBookingStatusUpdate(
        booking.tourist_email,
        booking.tourist_name,
        booking,
        status
      );
    } catch (emailError) {
      console.error('Failed to send status update email:', emailError);
    }

    const [updatedBookings] = await pool.execute(
      'SELECT * FROM bookings WHERE id = ?',
      [bookingId]
    );

    res.json({
      success: true,
      data: updatedBookings[0],
      message: `Booking ${status} successfully`
    });
  } catch (error) {
    await connection.rollback();
    console.error('Update booking status error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating booking status' 
    });
  } finally {
    connection.release();
  }
};

// @desc    Get service provider bookings
// @route   GET /api/bookings/provider
// @access  Private/ServiceProvider
const getProviderBookings = async (req, res) => {
  try {
    const providerId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const status = req.query.status;

    let query = `
      SELECT b.*,
             u.name as tourist_name,
             u.email as tourist_email,
             u.phone as tourist_phone,
             a.name as accommodation_name,
             act.name as activity_name,
             t.type as transportation_type
      FROM bookings b
      JOIN users u ON b.tourist_id = u.id
      LEFT JOIN accommodations a ON b.item_id = a.id AND b.booking_type = 'accommodation'
      LEFT JOIN activities act ON b.item_id = act.id AND b.booking_type = 'activity'
      LEFT JOIN transportations t ON b.item_id = t.id AND b.booking_type = 'transportation'
      WHERE b.service_provider_id = ?
    `;

    let countQuery = `
      SELECT COUNT(*) as total 
      FROM bookings 
      WHERE service_provider_id = ?
    `;

    const queryParams = [providerId];
    const countParams = [providerId];

    if (status) {
      query += ' AND b.status = ?';
      countQuery += ' AND status = ?';
      queryParams.push(status);
      countParams.push(status);
    }

    query += ' ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [bookings] = await pool.execute(query, queryParams);
    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      count: bookings.length,
      data: bookings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get provider bookings error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching provider bookings' 
    });
  }
};

module.exports = {
  createBooking,
  getUserBookings,
  getBooking,
  updateBookingStatus,
  getProviderBookings
};