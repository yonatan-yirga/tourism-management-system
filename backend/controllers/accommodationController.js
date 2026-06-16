// backend/controllers/accommodationController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');

// @desc    Get all accommodations
// @route   GET /api/accommodations
// @access  Public
const getAccommodations = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const type = req.query.type || '';
    const minPrice = parseFloat(req.query.minPrice) || 0;
    const maxPrice = parseFloat(req.query.maxPrice) || 10000;
    const location = req.query.location || '';

    let query = `
      SELECT a.*, 
             u.name as provider_name,
             u.email as provider_email,
             u.phone as provider_phone,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM accommodations a
      JOIN users u ON a.service_provider_id = u.id
      LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'accommodation'
      WHERE a.is_available = true AND a.price_per_night BETWEEN ? AND ?
    `;
    
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM accommodations a
      WHERE a.is_available = true AND a.price_per_night BETWEEN ? AND ?
    `;
    
    const queryParams = [minPrice, maxPrice];
    const countParams = [minPrice, maxPrice];

    if (search) {
      query += ' AND (a.name LIKE ? OR a.description LIKE ? OR a.location LIKE ?)';
      countQuery += ' AND (a.name LIKE ? OR a.description LIKE ? OR a.location LIKE ?)';
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    if (type) {
      query += ' AND a.type = ?';
      countQuery += ' AND a.type = ?';
      queryParams.push(type);
      countParams.push(type);
    }

    if (location) {
      query += ' AND a.location LIKE ?';
      countQuery += ' AND a.location LIKE ?';
      queryParams.push(`%${location}%`);
      countParams.push(`%${location}%`);
    }

    query += ' GROUP BY a.id ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [accommodations] = await pool.execute(query, queryParams);
    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    // Parse JSON fields
    const parsedAccommodations = accommodations.map(acc => ({
      ...acc,
      amenities: acc.amenities ? JSON.parse(acc.amenities) : [],
      images: acc.images ? JSON.parse(acc.images) : []
    }));

    res.json({
      success: true,
      count: parsedAccommodations.length,
      data: parsedAccommodations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get accommodations error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching accommodations' 
    });
  }
};

// @desc    Get single accommodation
// @route   GET /api/accommodations/:id
// @access  Public
const getAccommodation = async (req, res) => {
  try {
    const [accommodations] = await pool.execute(`
      SELECT a.*, 
             u.name as provider_name,
             u.email as provider_email,
             u.phone as provider_phone,
             u.avatar_url as provider_avatar,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM accommodations a
      JOIN users u ON a.service_provider_id = u.id
      LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'accommodation'
      WHERE a.id = ?
      GROUP BY a.id
    `, [req.params.id]);

    if (accommodations.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Accommodation not found' 
      });
    }

    const accommodation = accommodations[0];

    // Parse JSON fields
    accommodation.amenities = accommodation.amenities ? JSON.parse(accommodation.amenities) : [];
    accommodation.images = accommodation.images ? JSON.parse(accommodation.images) : [];

    // Get reviews
    const [reviews] = await pool.execute(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar
      FROM reviews r
      JOIN users u ON r.tourist_id = u.id
      WHERE r.item_type = 'accommodation' AND r.item_id = ? AND r.is_approved = true
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [req.params.id]);

    // Get nearby accommodations
    const [nearbyAccommodations] = await pool.execute(`
      SELECT id, name, image_url, location, price_per_night, type, average_rating
      FROM (
        SELECT a.*, 
               COALESCE(AVG(r.rating), 0) as average_rating
        FROM accommodations a
        LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'accommodation'
        WHERE a.id != ? AND a.location LIKE ? AND a.is_available = true
        GROUP BY a.id
      ) as nearby
      ORDER BY average_rating DESC
      LIMIT 4
    `, [req.params.id, `%${accommodation.location.split(',')[0]}%`]);

    res.json({
      success: true,
      data: {
        ...accommodation,
        reviews,
        nearby_accommodations: nearbyAccommodations
      }
    });
  } catch (error) {
    console.error('Get accommodation error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching accommodation' 
    });
  }
};

// @desc    Create accommodation
// @route   POST /api/accommodations
// @access  Private/ServiceProvider
const createAccommodation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }

    const { 
      name, 
      description, 
      type, 
      location, 
      price_per_night, 
      available_rooms,
      amenities 
    } = req.body;

    const service_provider_id = req.user.id;

    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/uploads/images/${file.filename}`);
    }

    const [result] = await pool.execute(
      `INSERT INTO accommodations 
       (name, description, type, location, price_per_night, available_rooms,
        amenities, images, service_provider_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, type, location, price_per_night, available_rooms,
       JSON.stringify(amenities || []), JSON.stringify(images), service_provider_id]
    );

    const [accommodations] = await pool.execute(
      'SELECT * FROM accommodations WHERE id = ?', 
      [result.insertId]
    );

    const accommodation = accommodations[0];
    accommodation.amenities = JSON.parse(accommodation.amenities);
    accommodation.images = JSON.parse(accommodation.images);

    res.status(201).json({
      success: true,
      data: accommodation,
      message: 'Accommodation created successfully'
    });
  } catch (error) {
    console.error('Create accommodation error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while creating accommodation' 
    });
  }
};

// @desc    Update accommodation
// @route   PUT /api/accommodations/:id
// @access  Private/ServiceProvider
const updateAccommodation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }

    const { 
      name, 
      description, 
      type, 
      location, 
      price_per_night, 
      available_rooms,
      amenities,
      is_available 
    } = req.body;

    // Check if accommodation exists and belongs to user
    const [existingAccommodations] = await pool.execute(
      'SELECT * FROM accommodations WHERE id = ? AND service_provider_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingAccommodations.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Accommodation not found or not authorized'
      });
    }

    // Build update query dynamically
    const updateFields = [];
    const updateValues = [];

    if (name) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (description) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }
    if (type) {
      updateFields.push('type = ?');
      updateValues.push(type);
    }
    if (location) {
      updateFields.push('location = ?');
      updateValues.push(location);
    }
    if (price_per_night) {
      updateFields.push('price_per_night = ?');
      updateValues.push(price_per_night);
    }
    if (available_rooms !== undefined) {
      updateFields.push('available_rooms = ?');
      updateValues.push(available_rooms);
    }
    if (amenities) {
      updateFields.push('amenities = ?');
      updateValues.push(JSON.stringify(amenities));
    }
    if (is_available !== undefined) {
      updateFields.push('is_available = ?');
      updateValues.push(is_available);
    }

    // Handle image updates
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => `/uploads/images/${file.filename}`);
      const currentImages = existingAccommodations[0].images ? JSON.parse(existingAccommodations[0].images) : [];
      const updatedImages = [...currentImages, ...newImages];
      
      updateFields.push('images = ?');
      updateValues.push(JSON.stringify(updatedImages));
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    updateValues.push(req.params.id);

    const query = `UPDATE accommodations SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

    await pool.execute(query, updateValues);

    const [accommodations] = await pool.execute(
      'SELECT * FROM accommodations WHERE id = ?', 
      [req.params.id]
    );

    const accommodation = accommodations[0];
    accommodation.amenities = JSON.parse(accommodation.amenities);
    accommodation.images = JSON.parse(accommodation.images);

    res.json({
      success: true,
      data: accommodation,
      message: 'Accommodation updated successfully'
    });
  } catch (error) {
    console.error('Update accommodation error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating accommodation' 
    });
  }
};

// @desc    Delete accommodation
// @route   DELETE /api/accommodations/:id
// @access  Private/ServiceProvider
const deleteAccommodation = async (req, res) => {
  try {
    // Check if accommodation exists and belongs to user
    const [existingAccommodations] = await pool.execute(
      'SELECT id FROM accommodations WHERE id = ? AND service_provider_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingAccommodations.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Accommodation not found or not authorized'
      });
    }

    await pool.execute('DELETE FROM accommodations WHERE id = ?', [req.params.id]);

    res.json({
      success: true,
      message: 'Accommodation deleted successfully'
    });
  } catch (error) {
    console.error('Delete accommodation error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while deleting accommodation' 
    });
  }
};

// @desc    Get user accommodations
// @route   GET /api/accommodations/my
// @access  Private/ServiceProvider
const getMyAccommodations = async (req, res) => {
  try {
    const providerId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [accommodations] = await pool.execute(`
      SELECT a.*,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count,
             COUNT(b.id) as booking_count
      FROM accommodations a
      LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'accommodation'
      LEFT JOIN bookings b ON a.id = b.item_id AND b.booking_type = 'accommodation'
      WHERE a.service_provider_id = ?
      GROUP BY a.id
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?
    `, [providerId, limit, offset]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM accommodations WHERE service_provider_id = ?',
      [providerId]
    );

    const total = countResult[0].total;

    // Parse JSON fields
    const parsedAccommodations = accommodations.map(acc => ({
      ...acc,
      amenities: acc.amenities ? JSON.parse(acc.amenities) : [],
      images: acc.images ? JSON.parse(acc.images) : []
    }));

    res.json({
      success: true,
      count: parsedAccommodations.length,
      data: parsedAccommodations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get my accommodations error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching accommodations' 
    });
  }
};

module.exports = {
  getAccommodations,
  getAccommodation,
  createAccommodation,
  updateAccommodation,
  deleteAccommodation,
  getMyAccommodations
};