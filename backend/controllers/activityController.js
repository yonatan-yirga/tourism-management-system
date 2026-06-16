// backend/controllers/activityController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');

// @desc    Get all activities
// @route   GET /api/activities
// @access  Public
const getActivities = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const type = req.query.type || '';
    const minPrice = parseFloat(req.query.minPrice) || 0;
    const maxPrice = parseFloat(req.query.maxPrice) || 1000;

    let query = `
      SELECT a.*, 
             u.name as provider_name,
             u.email as provider_email,
             u.phone as provider_phone,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM activities a
      JOIN users u ON a.service_provider_id = u.id
      LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'activity'
      WHERE a.is_available = true AND a.price_per_person BETWEEN ? AND ?
    `;
    
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM activities a
      WHERE a.is_available = true AND a.price_per_person BETWEEN ? AND ?
    `;
    
    const queryParams = [minPrice, maxPrice];
    const countParams = [minPrice, maxPrice];

    if (search) {
      query += ' AND (a.name LIKE ? OR a.description LIKE ?)';
      countQuery += ' AND (a.name LIKE ? OR a.description LIKE ?)';
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm);
      countParams.push(searchTerm, searchTerm);
    }

    if (type) {
      query += ' AND a.type = ?';
      countQuery += ' AND a.type = ?';
      queryParams.push(type);
      countParams.push(type);
    }

    query += ' GROUP BY a.id ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [activities] = await pool.execute(query, queryParams);
    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    // Parse JSON fields
    const parsedActivities = activities.map(activity => ({
      ...activity,
      includes: activity.includes ? JSON.parse(activity.includes) : [],
      images: activity.images ? JSON.parse(activity.images) : []
    }));

    res.json({
      success: true,
      count: parsedActivities.length,
      data: parsedActivities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching activities' 
    });
  }
};

// @desc    Get single activity
// @route   GET /api/activities/:id
// @access  Public
const getActivity = async (req, res) => {
  try {
    const [activities] = await pool.execute(`
      SELECT a.*, 
             u.name as provider_name,
             u.email as provider_email,
             u.phone as provider_phone,
             u.avatar_url as provider_avatar,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM activities a
      JOIN users u ON a.service_provider_id = u.id
      LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'activity'
      WHERE a.id = ?
      GROUP BY a.id
    `, [req.params.id]);

    if (activities.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Activity not found' 
      });
    }

    const activity = activities[0];

    // Parse JSON fields
    activity.includes = activity.includes ? JSON.parse(activity.includes) : [];
    activity.images = activity.images ? JSON.parse(activity.images) : [];

    // Get reviews
    const [reviews] = await pool.execute(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar
      FROM reviews r
      JOIN users u ON r.tourist_id = u.id
      WHERE r.item_type = 'activity' AND r.item_id = ? AND r.is_approved = true
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [req.params.id]);

    // Get related activities
    const [relatedActivities] = await pool.execute(`
      SELECT id, name, image_url, price_per_person, duration_hours, type, average_rating
      FROM (
        SELECT a.*, 
               COALESCE(AVG(r.rating), 0) as average_rating
        FROM activities a
        LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'activity'
        WHERE a.id != ? AND a.type = ? AND a.is_available = true
        GROUP BY a.id
      ) as related
      ORDER BY average_rating DESC
      LIMIT 4
    `, [req.params.id, activity.type]);

    res.json({
      success: true,
      data: {
        ...activity,
        reviews,
        related_activities: relatedActivities
      }
    });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching activity' 
    });
  }
};

// @desc    Create activity
// @route   POST /api/activities
// @access  Private/ServiceProvider
const createActivity = async (req, res) => {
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
      duration_hours, 
      price_per_person, 
      max_participants,
      includes 
    } = req.body;

    const service_provider_id = req.user.id;

    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => `/uploads/images/${file.filename}`);
    }

    const [result] = await pool.execute(
      `INSERT INTO activities 
       (name, description, type, duration_hours, price_per_person, max_participants,
        includes, images, service_provider_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, type, duration_hours, price_per_person, max_participants,
       JSON.stringify(includes || []), JSON.stringify(images), service_provider_id]
    );

    const [activities] = await pool.execute(
      'SELECT * FROM activities WHERE id = ?', 
      [result.insertId]
    );

    const activity = activities[0];
    activity.includes = JSON.parse(activity.includes);
    activity.images = JSON.parse(activity.images);

    res.status(201).json({
      success: true,
      data: activity,
      message: 'Activity created successfully'
    });
  } catch (error) {
    console.error('Create activity error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while creating activity' 
    });
  }
};

// @desc    Update activity
// @route   PUT /api/activities/:id
// @access  Private/ServiceProvider
const updateActivity = async (req, res) => {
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
      duration_hours, 
      price_per_person, 
      max_participants,
      includes,
      is_available 
    } = req.body;

    // Check if activity exists and belongs to user
    const [existingActivities] = await pool.execute(
      'SELECT * FROM activities WHERE id = ? AND service_provider_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingActivities.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Activity not found or not authorized'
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
    if (duration_hours) {
      updateFields.push('duration_hours = ?');
      updateValues.push(duration_hours);
    }
    if (price_per_person) {
      updateFields.push('price_per_person = ?');
      updateValues.push(price_per_person);
    }
    if (max_participants) {
      updateFields.push('max_participants = ?');
      updateValues.push(max_participants);
    }
    if (includes) {
      updateFields.push('includes = ?');
      updateValues.push(JSON.stringify(includes));
    }
    if (is_available !== undefined) {
      updateFields.push('is_available = ?');
      updateValues.push(is_available);
    }

    // Handle image updates
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => `/uploads/images/${file.filename}`);
      const currentImages = existingActivities[0].images ? JSON.parse(existingActivities[0].images) : [];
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

    const query = `UPDATE activities SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

    await pool.execute(query, updateValues);

    const [activities] = await pool.execute(
      'SELECT * FROM activities WHERE id = ?', 
      [req.params.id]
    );

    const activity = activities[0];
    activity.includes = JSON.parse(activity.includes);
    activity.images = JSON.parse(activity.images);

    res.json({
      success: true,
      data: activity,
      message: 'Activity updated successfully'
    });
  } catch (error) {
    console.error('Update activity error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating activity' 
    });
  }
};

// @desc    Delete activity
// @route   DELETE /api/activities/:id
// @access  Private/ServiceProvider
const deleteActivity = async (req, res) => {
  try {
    // Check if activity exists and belongs to user
    const [existingActivities] = await pool.execute(
      'SELECT id FROM activities WHERE id = ? AND service_provider_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingActivities.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Activity not found or not authorized'
      });
    }

    await pool.execute('DELETE FROM activities WHERE id = ?', [req.params.id]);

    res.json({
      success: true,
      message: 'Activity deleted successfully'
    });
  } catch (error) {
    console.error('Delete activity error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while deleting activity' 
    });
  }
};

// @desc    Get user activities
// @route   GET /api/activities/my
// @access  Private/ServiceProvider
const getMyActivities = async (req, res) => {
  try {
    const providerId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [activities] = await pool.execute(`
      SELECT a.*,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count,
             COUNT(b.id) as booking_count
      FROM activities a
      LEFT JOIN reviews r ON a.id = r.item_id AND r.item_type = 'activity'
      LEFT JOIN bookings b ON a.id = b.item_id AND b.booking_type = 'activity'
      WHERE a.service_provider_id = ?
      GROUP BY a.id
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?
    `, [providerId, limit, offset]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM activities WHERE service_provider_id = ?',
      [providerId]
    );

    const total = countResult[0].total;

    // Parse JSON fields
    const parsedActivities = activities.map(activity => ({
      ...activity,
      includes: activity.includes ? JSON.parse(activity.includes) : [],
      images: activity.images ? JSON.parse(activity.images) : []
    }));

    res.json({
      success: true,
      count: parsedActivities.length,
      data: parsedActivities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get my activities error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching activities' 
    });
  }
};

module.exports = {
  getActivities,
  getActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  getMyActivities
};