// backend/controllers/adminController.js
const pool = require('../config/database');

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardStats = async (req, res) => {
    try {
        // User stats
        const [[totalUsers]] = await pool.query('SELECT COUNT(*) as count FROM users WHERE is_active = true');
        const [[newUsersToday]] = await pool.query('SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = CURDATE()');
        const [[usersByRole]] = await pool.query(`
      SELECT role, COUNT(*) as count FROM users WHERE is_active = true GROUP BY role
    `);

        // Booking stats
        const [[totalBookings]] = await pool.query('SELECT COUNT(*) as count FROM bookings');
        const [[pendingBookings]] = await pool.query("SELECT COUNT(*) as count FROM bookings WHERE status = 'pending'");
        const [[confirmedBookings]] = await pool.query("SELECT COUNT(*) as count FROM bookings WHERE status = 'confirmed'");
        const [[bookingsToday]] = await pool.query('SELECT COUNT(*) as count FROM bookings WHERE DATE(created_at) = CURDATE()');

        // Revenue stats
        const [[totalRevenue]] = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE payment_status = 'completed'
    `);
        const [[revenueToday]] = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM payments 
      WHERE payment_status = 'completed' AND DATE(created_at) = CURDATE()
    `);
        const [[revenueThisMonth]] = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM payments 
      WHERE payment_status = 'completed' AND MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())
    `);

        // Content stats
        const [[totalDestinations]] = await pool.query('SELECT COUNT(*) as count FROM destinations WHERE is_active = true');
        const [[totalAccommodations]] = await pool.query('SELECT COUNT(*) as count FROM accommodations WHERE is_active = true');
        const [[totalActivities]] = await pool.query('SELECT COUNT(*) as count FROM activities WHERE is_active = true');
        const [[totalTransportation]] = await pool.query('SELECT COUNT(*) as count FROM transportation WHERE is_active = true');
        const [[totalLocalServices]] = await pool.query('SELECT COUNT(*) as count FROM local_services WHERE is_active = true');

        // Support stats
        const [[openTickets]] = await pool.query("SELECT COUNT(*) as count FROM support_tickets WHERE status IN ('open', 'in_progress')");
        const [[urgentTickets]] = await pool.query("SELECT COUNT(*) as count FROM support_tickets WHERE priority = 'urgent' AND status NOT IN ('resolved', 'closed')");

        // Reviews
        const [[totalReviews]] = await pool.query('SELECT COUNT(*) as count FROM reviews');
        const [[avgRating]] = await pool.query('SELECT AVG(rating) as avg FROM reviews');

        // Recent activity
        const [recentBookings] = await pool.query(`
      SELECT b.*, u.name as user_name 
      FROM bookings b 
      LEFT JOIN users u ON b.user_id = u.id 
      ORDER BY b.created_at DESC LIMIT 5
    `);

        const [recentUsers] = await pool.query(`
      SELECT id, name, email, role, created_at 
      FROM users 
      ORDER BY created_at DESC LIMIT 5
    `);

        res.json({
            success: true,
            data: {
                users: {
                    total: totalUsers.count,
                    newToday: newUsersToday.count,
                    byRole: usersByRole
                },
                bookings: {
                    total: totalBookings.count,
                    pending: pendingBookings.count,
                    confirmed: confirmedBookings.count,
                    today: bookingsToday.count
                },
                revenue: {
                    total: totalRevenue.total,
                    today: revenueToday.total,
                    thisMonth: revenueThisMonth.total
                },
                content: {
                    destinations: totalDestinations.count,
                    accommodations: totalAccommodations.count,
                    activities: totalActivities.count,
                    transportation: totalTransportation.count,
                    localServices: totalLocalServices.count
                },
                support: {
                    openTickets: openTickets.count,
                    urgentTickets: urgentTickets.count
                },
                reviews: {
                    total: totalReviews.count,
                    avgRating: parseFloat(avgRating.avg || 0).toFixed(1)
                },
                recentActivity: {
                    bookings: recentBookings,
                    users: recentUsers
                }
            }
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard statistics'
        });
    }
};

// @desc    Get all users with filters
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res) => {
    try {
        const { role, is_active, search, sort, page = 1, limit = 20 } = req.query;

        let query = 'SELECT id, name, email, phone, role, is_verified, is_active, created_at FROM users WHERE 1=1';
        const params = [];

        if (role) {
            query += ' AND role = ?';
            params.push(role);
        }
        if (is_active !== undefined) {
            query += ' AND is_active = ?';
            params.push(is_active === 'true');
        }
        if (search) {
            query += ' AND (name LIKE ? OR email LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        // Sorting
        switch (sort) {
            case 'name':
                query += ' ORDER BY name ASC';
                break;
            case 'oldest':
                query += ' ORDER BY created_at ASC';
                break;
            default:
                query += ' ORDER BY created_at DESC';
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [users] = await pool.query(query, params);

        const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM users');

        res.json({
            success: true,
            count: users.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            data: users
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching users'
        });
    }
};

// @desc    Get user by ID
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUserById = async (req, res) => {
    try {
        const [user] = await pool.query(
            'SELECT id, name, email, phone, avatar, role, is_verified, is_active, created_at, updated_at FROM users WHERE id = ?',
            [req.params.id]
        );

        if (user.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get user's bookings count
        const [[{ bookings_count }]] = await pool.query(
            'SELECT COUNT(*) as bookings_count FROM bookings WHERE user_id = ?',
            [req.params.id]
        );

        // Get user's reviews count
        const [[{ reviews_count }]] = await pool.query(
            'SELECT COUNT(*) as reviews_count FROM reviews WHERE user_id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            data: {
                ...user[0],
                bookings_count,
                reviews_count
            }
        });
    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user'
        });
    }
};

// @desc    Update user
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
    try {
        const { name, email, phone, role, is_verified, is_active } = req.body;

        const [existing] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const updateFields = [];
        const updateValues = [];

        if (name) {
            updateFields.push('name = ?');
            updateValues.push(name);
        }
        if (email) {
            updateFields.push('email = ?');
            updateValues.push(email);
        }
        if (phone !== undefined) {
            updateFields.push('phone = ?');
            updateValues.push(phone);
        }
        if (role) {
            updateFields.push('role = ?');
            updateValues.push(role);
        }
        if (is_verified !== undefined) {
            updateFields.push('is_verified = ?');
            updateValues.push(is_verified);
        }
        if (is_active !== undefined) {
            updateFields.push('is_active = ?');
            updateValues.push(is_active);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        updateValues.push(req.params.id);

        await pool.query(
            `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, new_values)
       VALUES (?, 'update_user', 'user', ?, ?)`,
            [req.user.id, req.params.id, JSON.stringify(req.body)]
        );

        const [updated] = await pool.query(
            'SELECT id, name, email, phone, role, is_verified, is_active FROM users WHERE id = ?',
            [req.params.id]
        );

        res.json({
            success: true,
            message: 'User updated successfully',
            data: updated[0]
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating user'
        });
    }
};

// @desc    Delete/deactivate user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
    try {
        const [existing] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Soft delete
        await pool.query('UPDATE users SET is_active = false WHERE id = ?', [req.params.id]);

        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (user_id, action, entity_type, entity_id)
       VALUES (?, 'delete_user', 'user', ?)`,
            [req.user.id, req.params.id]
        );

        res.json({
            success: true,
            message: 'User deactivated successfully'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting user'
        });
    }
};

// @desc    Get all bookings (admin view)
// @route   GET /api/admin/bookings
// @access  Private/Admin
const getAllBookings = async (req, res) => {
    try {
        const { status, booking_type, start_date, end_date, page = 1, limit = 20 } = req.query;

        let query = `
      SELECT b.*, u.name as user_name, u.email as user_email,
             p.name as provider_name
      FROM bookings b
      LEFT JOIN users u ON b.user_id = u.id
      LEFT JOIN users p ON b.provider_id = p.id
      WHERE 1=1
    `;
        const params = [];

        if (status) {
            query += ' AND b.status = ?';
            params.push(status);
        }
        if (booking_type) {
            query += ' AND b.booking_type = ?';
            params.push(booking_type);
        }
        if (start_date) {
            query += ' AND b.start_date >= ?';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND b.end_date <= ?';
            params.push(end_date);
        }

        query += ' ORDER BY b.created_at DESC';

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [bookings] = await pool.query(query, params);

        const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM bookings');

        res.json({
            success: true,
            count: bookings.length,
            total,
            data: bookings
        });
    } catch (error) {
        console.error('Get all bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings'
        });
    }
};

// @desc    Get system activity logs
// @route   GET /api/admin/logs
// @access  Private/Admin
const getActivityLogs = async (req, res) => {
    try {
        const { action, entity_type, user_id, page = 1, limit = 50 } = req.query;

        let query = `
      SELECT al.*, u.name as user_name, u.email as user_email
      FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE 1=1
    `;
        const params = [];

        if (action) {
            query += ' AND al.action = ?';
            params.push(action);
        }
        if (entity_type) {
            query += ' AND al.entity_type = ?';
            params.push(entity_type);
        }
        if (user_id) {
            query += ' AND al.user_id = ?';
            params.push(parseInt(user_id));
        }

        query += ' ORDER BY al.created_at DESC';

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [logs] = await pool.query(query, params);

        res.json({
            success: true,
            count: logs.length,
            data: logs
        });
    } catch (error) {
        console.error('Get activity logs error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching logs'
        });
    }
};

// @desc    Generate report
// @route   GET /api/admin/reports/:type
// @access  Private/Admin
const generateReport = async (req, res) => {
    try {
        const { type } = req.params;
        const { start_date, end_date } = req.query;

        let reportData;

        switch (type) {
            case 'bookings':
                const [bookingsByType] = await pool.query(`
          SELECT booking_type, status, COUNT(*) as count, SUM(total_price) as revenue
          FROM bookings
          WHERE created_at BETWEEN ? AND ?
          GROUP BY booking_type, status
        `, [start_date || '2000-01-01', end_date || '2099-12-31']);

                const [dailyBookings] = await pool.query(`
          SELECT DATE(created_at) as date, COUNT(*) as count, SUM(total_price) as revenue
          FROM bookings
          WHERE created_at BETWEEN ? AND ?
          GROUP BY DATE(created_at)
          ORDER BY date
        `, [start_date || '2000-01-01', end_date || '2099-12-31']);

                reportData = { byType: bookingsByType, daily: dailyBookings };
                break;

            case 'revenue':
                const [revenueByMethod] = await pool.query(`
          SELECT payment_method, SUM(amount) as total, COUNT(*) as transactions
          FROM payments
          WHERE payment_status = 'completed' AND created_at BETWEEN ? AND ?
          GROUP BY payment_method
        `, [start_date || '2000-01-01', end_date || '2099-12-31']);

                const [monthlyRevenue] = await pool.query(`
          SELECT YEAR(created_at) as year, MONTH(created_at) as month, 
                 SUM(amount) as total, COUNT(*) as transactions
          FROM payments
          WHERE payment_status = 'completed' AND created_at BETWEEN ? AND ?
          GROUP BY YEAR(created_at), MONTH(created_at)
          ORDER BY year, month
        `, [start_date || '2000-01-01', end_date || '2099-12-31']);

                reportData = { byMethod: revenueByMethod, monthly: monthlyRevenue };
                break;

            case 'users':
                const [userGrowth] = await pool.query(`
          SELECT DATE(created_at) as date, COUNT(*) as new_users
          FROM users
          WHERE created_at BETWEEN ? AND ?
          GROUP BY DATE(created_at)
          ORDER BY date
        `, [start_date || '2000-01-01', end_date || '2099-12-31']);

                const [usersByRoleReport] = await pool.query(`
          SELECT role, COUNT(*) as count
          FROM users
          WHERE is_active = true
          GROUP BY role
        `);

                reportData = { growth: userGrowth, byRole: usersByRoleReport };
                break;

            default:
                return res.status(400).json({
                    success: false,
                    message: 'Invalid report type'
                });
        }

        res.json({
            success: true,
            reportType: type,
            dateRange: { start: start_date, end: end_date },
            data: reportData
        });
    } catch (error) {
        console.error('Generate report error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating report'
        });
    }
};

// @desc    Get/update system settings
// @route   GET/PUT /api/admin/settings
// @access  Private/Admin
const getSettings = async (req, res) => {
    try {
        const [settings] = await pool.query(
            'SELECT setting_key, setting_value, setting_type, description, is_public FROM system_settings'
        );

        const settingsObject = {};
        settings.forEach(s => {
            settingsObject[s.setting_key] = {
                value: s.setting_type === 'number' ? parseFloat(s.setting_value) :
                    s.setting_type === 'boolean' ? s.setting_value === 'true' :
                        s.setting_type === 'json' ? JSON.parse(s.setting_value || '{}') :
                            s.setting_value,
                type: s.setting_type,
                description: s.description,
                isPublic: s.is_public
            };
        });

        res.json({
            success: true,
            data: settingsObject
        });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching settings'
        });
    }
};

const updateSettings = async (req, res) => {
    try {
        const settings = req.body;

        for (const [key, value] of Object.entries(settings)) {
            await pool.query(
                `UPDATE system_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?`,
                [typeof value === 'object' ? JSON.stringify(value) : String(value), req.user.id, key]
            );
        }

        // Log activity
        await pool.query(
            `INSERT INTO activity_logs (user_id, action, entity_type, new_values)
       VALUES (?, 'update_settings', 'system_settings', ?)`,
            [req.user.id, JSON.stringify(settings)]
        );

        res.json({
            success: true,
            message: 'Settings updated successfully'
        });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating settings'
        });
    }
};

module.exports = {
    getDashboardStats,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    getAllBookings,
    getActivityLogs,
    generateReport,
    getSettings,
    updateSettings
};
