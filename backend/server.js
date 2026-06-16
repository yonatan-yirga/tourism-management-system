// backend/server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const http = require('http');
const { Server } = require('socket.io');

// Load env vars
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const destinationRoutes = require('./routes/destinations');
const bookingRoutes = require('./routes/bookings');
const accommodationRoutes = require('./routes/accommodations');
const activityRoutes = require('./routes/activities');
const reviewRoutes = require('./routes/reviews');
const paymentRoutes = require('./routes/payments');
const transportationRoutes = require('./routes/transportation');
const localServicesRoutes = require('./routes/localServices');
const supportRoutes = require('./routes/support');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');

// Import middleware
const { notFound, errorHandler } = require('./middleware/error');
const pool = require('./config/database');

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0) {
      return next(new Error('User not found'));
    }

    socket.user = users[0];
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.name} (${socket.user.id})`);

  // Join user's personal room
  socket.join(`user_${socket.user.id}`);

  // Join support room if support agent or admin
  if (['admin', 'support_agent'].includes(socket.user.role)) {
    socket.join('support_agents');
  }

  // Handle joining a chat room
  socket.on('join_chat', (roomId) => {
    socket.join(`chat_${roomId}`);
    console.log(`${socket.user.name} joined chat room: ${roomId}`);
  });

  // Handle leaving a chat room
  socket.on('leave_chat', (roomId) => {
    socket.leave(`chat_${roomId}`);
  });

  // Handle chat messages
  socket.on('chat_message', async (data) => {
    try {
      const { roomId, message, receiverId } = data;

      // Save message to database
      const [result] = await pool.query(
        `INSERT INTO chat_messages (room_id, sender_id, receiver_id, message)
         VALUES (?, ?, ?, ?)`,
        [roomId, socket.user.id, receiverId, message]
      );

      const newMessage = {
        id: result.insertId,
        room_id: roomId,
        sender_id: socket.user.id,
        sender_name: socket.user.name,
        receiver_id: receiverId,
        message,
        created_at: new Date().toISOString()
      };

      // Broadcast to room
      io.to(`chat_${roomId}`).emit('new_message', newMessage);

      // Also send to receiver's personal room if not in chat room
      if (receiverId) {
        io.to(`user_${receiverId}`).emit('new_message', newMessage);
      }
    } catch (error) {
      console.error('Chat message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle typing indicator
  socket.on('typing', (data) => {
    socket.to(`chat_${data.roomId}`).emit('user_typing', {
      userId: socket.user.id,
      userName: socket.user.name
    });
  });

  // Handle stop typing
  socket.on('stop_typing', (data) => {
    socket.to(`chat_${data.roomId}`).emit('user_stop_typing', {
      userId: socket.user.id
    });
  });

  // Handle support request
  socket.on('request_support', async (data) => {
    const roomId = `support_${socket.user.id}_${Date.now()}`;
    socket.join(`chat_${roomId}`);

    // Notify support agents
    io.to('support_agents').emit('new_support_request', {
      roomId,
      user: {
        id: socket.user.id,
        name: socket.user.name
      },
      message: data.message
    });

    socket.emit('support_room_created', { roomId });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.name}`);
  });
});

// Make io accessible to routes
app.set('io', io);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Compression middleware
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) * 60 * 1000 || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  }
});
app.use('/api/', limiter);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Enable CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/accommodations', accommodationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/transportation', transportationRoutes);
app.use('/api/local-services', localServicesRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Lalibela Tourism API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    features: {
      payments: ['stripe', 'telebirr', 'cbe_birr'],
      realtime: 'socket.io',
      database: 'mysql'
    }
  });
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));

  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../frontend/build/index.html'));
  });
} else {
  // API documentation route for development
  app.get('/api', (req, res) => {
    res.json({
      message: 'Lalibela Tourism Management System API',
      version: '2.0.0',
      endpoints: {
        auth: '/api/auth',
        destinations: '/api/destinations',
        bookings: '/api/bookings',
        accommodations: '/api/accommodations',
        activities: '/api/activities',
        reviews: '/api/reviews',
        payments: '/api/payments',
        transportation: '/api/transportation',
        localServices: '/api/local-services',
        support: '/api/support',
        notifications: '/api/notifications',
        admin: '/api/admin'
      },
      paymentMethods: ['stripe', 'telebirr', 'cbe_birr'],
      realtime: 'Socket.IO enabled for live chat'
    });
  });
}

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Use server.listen instead of app.listen for Socket.IO
server.listen(PORT, () => {
  console.log(`
    🚀 Server running in ${process.env.NODE_ENV || 'development'} mode
    📍 Port: ${PORT}
    🌐 URL: http://localhost:${PORT}
    📊 Database: ${process.env.DB_NAME || 'lalibela_tourism'}
    💬 Socket.IO: Enabled
    💳 Payments: Stripe, Telebirr, CBE Birr
    ⏰ Started: ${new Date().toLocaleString()}
  `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log('Unhandled Rejection at:', promise, 'reason:', err);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.log('Uncaught Exception thrown:', err);
  process.exit(1);
});

module.exports = { app, server, io };