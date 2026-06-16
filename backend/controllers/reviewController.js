// backend/controllers/reviewController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');

// @desc    Create review
// @route   POST /api/reviews
// @access  Private
const createReview = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }

    const { item_type, item_id, rating, comment } = req.body;
    const tourist_id = req.user.id;

    // Check if user has already reviewed this item
    const [existingReviews] = await pool.execute(
      'SELECT id FROM reviews WHERE tourist_id = ? AND item_type = ? AND item_id = ?',
      [tourist_id, item_type, item_id]
    );

    if (existingReviews.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this item'
      });
    }

    // Check if user has booked this item
    const [bookings] = await pool.execute(
      `SELECT id FROM bookings 
       WHERE tourist_id = ? AND booking_type = ? AND item_id = ? AND status = 'completed'`,
      [tourist_id, item_type, item_id]
    );

    if (bookings.length === 0 && req.user.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You can only review items you have booked and completed'
      });
    }

    // Auto-approve if user has many approved reviews
    const [userReviews] = await pool.execute(
      'SELECT COUNT(*) as count FROM reviews WHERE tourist_id = ? AND is_approved = true',
      [tourist_id]
    );

    const is_approved = userReviews[0].count >= 3; // Auto-approve after 3 approved reviews

    const [result] = await pool.execute(
      'INSERT INTO reviews (tourist_id, item_type, item_id, rating, comment, is_approved) VALUES (?, ?, ?, ?, ?, ?)',
      [tourist_id, item_type, item_id, rating, comment, is_approved]
    );

    const [reviews] = await pool.execute(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar 
      FROM reviews r 
      JOIN users u ON r.tourist_id = u.id 
      WHERE r.id = ?
    `, [result.insertId]);

    res.status(201).json({
      success: true,
      data: reviews[0],
      message: is_approved ? 'Review submitted successfully' : 'Review submitted and awaiting approval'
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while creating review' 
    });
  }
};

// @desc    Get reviews for item
// @route   GET /api/reviews/:item_type/:item_id
// @access  Public
const getReviews = async (req, res) => {
  try {
    const { item_type, item_id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [reviews] = await pool.execute(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar 
      FROM reviews r 
      JOIN users u ON r.tourist_id = u.id 
      WHERE r.item_type = ? AND r.item_id = ? AND r.is_approved = true
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [item_type, item_id, limit, offset]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM reviews WHERE item_type = ? AND item_id = ? AND is_approved = true',
      [item_type, item_id]
    );

    const total = countResult[0].total;

    // Calculate average rating
    const [ratingResult] = await pool.execute(
      'SELECT AVG(rating) as average_rating, COUNT(*) as total_reviews FROM reviews WHERE item_type = ? AND item_id = ? AND is_approved = true',
      [item_type, item_id]
    );

    res.json({
      success: true,
      data: reviews,
      summary: {
        average_rating: ratingResult[0].average_rating || 0,
        total_reviews: ratingResult[0].total_reviews || 0
      },
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching reviews' 
    });
  }
};

// @desc    Get pending reviews (Admin only)
// @route   GET /api/reviews/pending
// @access  Private/Admin
const getPendingReviews = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [reviews] = await pool.execute(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar 
      FROM reviews r 
      JOIN users u ON r.tourist_id = u.id 
      WHERE r.is_approved = false
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM reviews WHERE is_approved = false'
    );

    const total = countResult[0].total;

    res.json({
      success: true,
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get pending reviews error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching pending reviews' 
    });
  }
};

// @desc    Update review status
// @route   PUT /api/reviews/:id/status
// @access  Private/Admin
const updateReviewStatus = async (req, res) => {
  try {
    const { is_approved } = req.body;

    const [result] = await pool.execute(
      'UPDATE reviews SET is_approved = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [is_approved, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    const [reviews] = await pool.execute(
      'SELECT * FROM reviews WHERE id = ?',
      [req.params.id]
    );

    res.json({
      success: true,
      data: reviews[0],
      message: `Review ${is_approved ? 'approved' : 'rejected'} successfully`
    });
  } catch (error) {
    console.error('Update review status error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating review status' 
    });
  }
};

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = async (req, res) => {
  try {
    // Check if review exists and belongs to user
    const [existingReviews] = await pool.execute(
      'SELECT * FROM reviews WHERE id = ?',
      [req.params.id]
    );

    if (existingReviews.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    const review = existingReviews[0];

    // Check if user owns the review or is admin
    if (review.tourist_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review'
      });
    }

    await pool.execute('DELETE FROM reviews WHERE id = ?', [req.params.id]);

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while deleting review' 
    });
  }
};

// @desc    Get user reviews
// @route   GET /api/reviews/user/:userId
// @access  Public
const getUserReviews = async (req, res) => {
  try {
    const userId = req.params.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [reviews] = await pool.execute(`
      SELECT r.*, 
             u.name as user_name, 
             u.avatar_url as user_avatar,
             d.name as destination_name,
             a.name as accommodation_name,
             act.name as activity_name
      FROM reviews r
      JOIN users u ON r.tourist_id = u.id
      LEFT JOIN destinations d ON r.item_id = d.id AND r.item_type = 'destination'
      LEFT JOIN accommodations a ON r.item_id = a.id AND r.item_type = 'accommodation'
      LEFT JOIN activities act ON r.item_id = act.id AND r.item_type = 'activity'
      WHERE r.tourist_id = ? AND r.is_approved = true
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [userId, limit, offset]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM reviews WHERE tourist_id = ? AND is_approved = true',
      [userId]
    );

    const total = countResult[0].total;

    res.json({
      success: true,
      data: reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching user reviews' 
    });
  }
};

module.exports = {
  createReview,
  getReviews,
  getPendingReviews,
  updateReviewStatus,
  deleteReview,
  getUserReviews
};