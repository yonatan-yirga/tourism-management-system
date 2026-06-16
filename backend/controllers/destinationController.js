// backend/controllers/destinationController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');

// @desc    Get all destinations
// @route   GET /api/destinations
// @access  Public
const getDestinations = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const category = req.query.category || '';

    let query = `
      SELECT d.*, 
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM destinations d
      LEFT JOIN reviews r ON d.id = r.item_id AND r.item_type = 'destination'
      WHERE 1=1
    `;
    
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM destinations d
      WHERE 1=1
    `;
    
    const queryParams = [];
    const countParams = [];

    if (search) {
      query += ' AND (d.name LIKE ? OR d.description LIKE ? OR d.location LIKE ?)';
      countQuery += ' AND (d.name LIKE ? OR d.description LIKE ? OR d.location LIKE ?)';
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    if (category) {
      query += ' AND d.category = ?';
      countQuery += ' AND d.category = ?';
      queryParams.push(category);
      countParams.push(category);
    }

    query += ' GROUP BY d.id ORDER BY d.created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [destinations] = await pool.execute(query, queryParams);
    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      count: destinations.length,
      data: destinations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get destinations error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching destinations' 
    });
  }
};

// @desc    Get single destination
// @route   GET /api/destinations/:id
// @access  Public
const getDestination = async (req, res) => {
  try {
    const [destinations] = await pool.execute(`
      SELECT d.*, 
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM destinations d
      LEFT JOIN reviews r ON d.id = r.item_id AND r.item_type = 'destination'
      WHERE d.id = ?
      GROUP BY d.id
    `, [req.params.id]);

    if (destinations.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Destination not found' 
      });
    }

    // Get reviews for this destination
    const [reviews] = await pool.execute(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar
      FROM reviews r
      JOIN users u ON r.tourist_id = u.id
      WHERE r.item_type = 'destination' AND r.item_id = ? AND r.is_approved = true
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [req.params.id]);

    // Get nearby destinations
    const [nearbyDestinations] = await pool.execute(`
      SELECT id, name, image_url, location, entry_fee
      FROM destinations 
      WHERE id != ? 
      ORDER BY RAND() 
      LIMIT 4
    `, [req.params.id]);

    res.json({
      success: true,
      data: {
        ...destinations[0],
        reviews,
        nearby_destinations: nearbyDestinations
      }
    });
  } catch (error) {
    console.error('Get destination error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching destination' 
    });
  }
};

// @desc    Create destination
// @route   POST /api/destinations
// @access  Private/Admin
const createDestination = async (req, res) => {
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
      location, 
      latitude, 
      longitude, 
      entry_fee, 
      opening_hours, 
      best_time_to_visit, 
      category,
      estimated_visit_time,
      highlights 
    } = req.body;

    let image_url = null;
    if (req.file) {
      image_url = `/uploads/images/${req.file.filename}`;
    }

    const [result] = await pool.execute(
      `INSERT INTO destinations 
       (name, description, location, latitude, longitude, entry_fee, 
        opening_hours, best_time_to_visit, category, estimated_visit_time, 
        highlights, image_url) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, location, latitude, longitude, entry_fee, 
       opening_hours, best_time_to_visit, category, estimated_visit_time,
       highlights ? JSON.stringify(highlights) : null, image_url]
    );

    const [destinations] = await pool.execute(
      'SELECT * FROM destinations WHERE id = ?', 
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      data: destinations[0],
      message: 'Destination created successfully'
    });
  } catch (error) {
    console.error('Create destination error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while creating destination' 
    });
  }
};

// @desc    Update destination
// @route   PUT /api/destinations/:id
// @access  Private/Admin
const updateDestination = async (req, res) => {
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
      location, 
      latitude, 
      longitude, 
      entry_fee, 
      opening_hours, 
      best_time_to_visit, 
      category,
      estimated_visit_time,
      highlights 
    } = req.body;

    // Check if destination exists
    const [existingDestinations] = await pool.execute(
      'SELECT id FROM destinations WHERE id = ?',
      [req.params.id]
    );

    if (existingDestinations.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destination not found'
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
    if (location) {
      updateFields.push('location = ?');
      updateValues.push(location);
    }
    if (latitude) {
      updateFields.push('latitude = ?');
      updateValues.push(latitude);
    }
    if (longitude) {
      updateFields.push('longitude = ?');
      updateValues.push(longitude);
    }
    if (entry_fee !== undefined) {
      updateFields.push('entry_fee = ?');
      updateValues.push(entry_fee);
    }
    if (opening_hours) {
      updateFields.push('opening_hours = ?');
      updateValues.push(opening_hours);
    }
    if (best_time_to_visit) {
      updateFields.push('best_time_to_visit = ?');
      updateValues.push(best_time_to_visit);
    }
    if (category) {
      updateFields.push('category = ?');
      updateValues.push(category);
    }
    if (estimated_visit_time) {
      updateFields.push('estimated_visit_time = ?');
      updateValues.push(estimated_visit_time);
    }
    if (highlights) {
      updateFields.push('highlights = ?');
      updateValues.push(JSON.stringify(highlights));
    }
    if (req.file) {
      updateFields.push('image_url = ?');
      updateValues.push(`/uploads/images/${req.file.filename}`);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    updateValues.push(req.params.id);

    const query = `UPDATE destinations SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

    await pool.execute(query, updateValues);

    const [destinations] = await pool.execute(
      'SELECT * FROM destinations WHERE id = ?', 
      [req.params.id]
    );

    res.json({
      success: true,
      data: destinations[0],
      message: 'Destination updated successfully'
    });
  } catch (error) {
    console.error('Update destination error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating destination' 
    });
  }
};

// @desc    Delete destination
// @route   DELETE /api/destinations/:id
// @access  Private/Admin
const deleteDestination = async (req, res) => {
  try {
    // Check if destination exists
    const [existingDestinations] = await pool.execute(
      'SELECT id FROM destinations WHERE id = ?',
      [req.params.id]
    );

    if (existingDestinations.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destination not found'
      });
    }

    await pool.execute('DELETE FROM destinations WHERE id = ?', [req.params.id]);

    res.json({
      success: true,
      message: 'Destination deleted successfully'
    });
  } catch (error) {
    console.error('Delete destination error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while deleting destination' 
    });
  }
};

// @desc    Get destination categories
// @route   GET /api/destinations/categories
// @access  Public
const getCategories = async (req, res) => {
  try {
    const [categories] = await pool.execute(`
      SELECT category, COUNT(*) as count 
      FROM destinations 
      WHERE category IS NOT NULL 
      GROUP BY category 
      ORDER BY count DESC
    `);

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching categories'
    });
  }
};

module.exports = {
  getDestinations,
  getDestination,
  createDestination,
  updateDestination,
  deleteDestination,
  getCategories
};