// backend/database/migrate.js
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const migrationSQL = `
-- =====================================================
-- LALIBELA TOURISM PLATFORM DATABASE SCHEMA
-- =====================================================

-- Users table (if not exists)
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  avatar VARCHAR(255),
  role ENUM('tourist', 'service_provider', 'admin', 'support_agent') DEFAULT 'tourist',
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Destinations table
CREATE TABLE IF NOT EXISTS destinations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  short_description VARCHAR(500),
  location VARCHAR(255),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  category ENUM('historical', 'religious', 'cultural', 'natural', 'adventure') DEFAULT 'historical',
  images JSON,
  map_url VARCHAR(500),
  is_featured BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Accommodations table
CREATE TABLE IF NOT EXISTS accommodations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  provider_id INT NOT NULL,
  destination_id INT,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  type ENUM('hotel', 'lodge', 'guesthouse', 'resort', 'hostel') DEFAULT 'hotel',
  address VARCHAR(255),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  price_per_night DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'ETB',
  amenities JSON,
  images JSON,
  rating DECIMAL(2, 1) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  total_rooms INT DEFAULT 1,
  available_rooms INT DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
);

-- Activities table
CREATE TABLE IF NOT EXISTS activities (
  id INT PRIMARY KEY AUTO_INCREMENT,
  provider_id INT NOT NULL,
  destination_id INT,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  type ENUM('tour', 'excursion', 'adventure', 'cultural', 'religious') DEFAULT 'tour',
  duration_hours DECIMAL(4, 1),
  price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'ETB',
  max_participants INT DEFAULT 20,
  includes JSON,
  images JSON,
  schedule JSON,
  rating DECIMAL(2, 1) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
);

-- Transportation table (NEW)
CREATE TABLE IF NOT EXISTS transportation (
  id INT PRIMARY KEY AUTO_INCREMENT,
  provider_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  type ENUM('car', 'minibus', 'bus', 'airplane', 'boat', 'motorcycle', 'bicycle') DEFAULT 'car',
  vehicle_model VARCHAR(100),
  capacity INT NOT NULL DEFAULT 4,
  price_per_km DECIMAL(10, 2),
  price_per_day DECIMAL(10, 2),
  price_fixed DECIMAL(10, 2),
  pricing_type ENUM('per_km', 'per_day', 'fixed') DEFAULT 'per_day',
  currency VARCHAR(3) DEFAULT 'ETB',
  pickup_locations JSON,
  dropoff_locations JSON,
  images JSON,
  amenities JSON,
  rating DECIMAL(2, 1) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  is_available BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Transportation Availability (NEW)
CREATE TABLE IF NOT EXISTS transportation_availability (
  id INT PRIMARY KEY AUTO_INCREMENT,
  transportation_id INT NOT NULL,
  date DATE NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  slots_available INT DEFAULT 1,
  price_override DECIMAL(10, 2),
  FOREIGN KEY (transportation_id) REFERENCES transportation(id) ON DELETE CASCADE,
  UNIQUE KEY unique_transport_date (transportation_id, date)
);

-- Local Services table (NEW)
CREATE TABLE IF NOT EXISTS local_services (
  id INT PRIMARY KEY AUTO_INCREMENT,
  provider_id INT NOT NULL,
  destination_id INT,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  category ENUM('restaurant', 'shop', 'entertainment', 'spa', 'other') DEFAULT 'restaurant',
  subcategory VARCHAR(100),
  address VARCHAR(255),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  phone VARCHAR(20),
  email VARCHAR(100),
  website VARCHAR(255),
  opening_hours JSON,
  price_range ENUM('budget', 'moderate', 'expensive', 'luxury') DEFAULT 'moderate',
  cuisine_type VARCHAR(100),
  images JSON,
  amenities JSON,
  is_bookable BOOLEAN DEFAULT FALSE,
  booking_required BOOLEAN DEFAULT FALSE,
  rating DECIMAL(2, 1) DEFAULT 0,
  total_reviews INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  booking_type ENUM('accommodation', 'activity', 'transportation', 'local_service') NOT NULL,
  item_id INT NOT NULL,
  provider_id INT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  participants INT DEFAULT 1,
  special_requests TEXT,
  total_price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'ETB',
  status ENUM('pending', 'confirmed', 'cancelled', 'completed', 'refunded') DEFAULT 'pending',
  cancellation_reason TEXT,
  cancelled_at TIMESTAMP NULL,
  cancelled_by INT,
  confirmation_code VARCHAR(20) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  booking_id INT,
  reviewable_type ENUM('accommodation', 'activity', 'transportation', 'local_service', 'destination') NOT NULL,
  reviewable_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  comment TEXT,
  images JSON,
  is_verified BOOLEAN DEFAULT FALSE,
  is_visible BOOLEAN DEFAULT TRUE,
  provider_response TEXT,
  response_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  booking_id INT NOT NULL,
  user_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'ETB',
  payment_method ENUM('stripe', 'telebirr', 'cbe_birr', 'cash', 'bank_transfer') NOT NULL,
  payment_status ENUM('pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded') DEFAULT 'pending',
  transaction_id VARCHAR(100),
  payment_reference VARCHAR(100),
  payment_details JSON,
  refund_amount DECIMAL(10, 2) DEFAULT 0,
  refund_reason TEXT,
  refunded_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Support Tickets table (NEW)
CREATE TABLE IF NOT EXISTS support_tickets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  assigned_to INT,
  booking_id INT,
  subject VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category ENUM('booking', 'payment', 'technical', 'complaint', 'inquiry', 'other') DEFAULT 'inquiry',
  priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
  status ENUM('open', 'in_progress', 'waiting_customer', 'resolved', 'closed', 'escalated') DEFAULT 'open',
  resolution TEXT,
  resolved_at TIMESTAMP NULL,
  closed_at TIMESTAMP NULL,
  escalated_to INT,
  escalated_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
  FOREIGN KEY (escalated_to) REFERENCES users(id) ON DELETE SET NULL
);

-- Support Ticket Messages (NEW)
CREATE TABLE IF NOT EXISTS ticket_messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  ticket_id INT NOT NULL,
  sender_id INT NOT NULL,
  message TEXT NOT NULL,
  attachments JSON,
  is_internal BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Live Chat Messages (NEW)
CREATE TABLE IF NOT EXISTS chat_messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  room_id VARCHAR(100) NOT NULL,
  sender_id INT NOT NULL,
  receiver_id INT,
  message TEXT NOT NULL,
  message_type ENUM('text', 'image', 'file') DEFAULT 'text',
  attachments JSON,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_room_id (room_id),
  INDEX idx_sender_receiver (sender_id, receiver_id)
);

-- Notifications table (NEW)
CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  type ENUM('booking_confirmed', 'booking_cancelled', 'payment_received', 'payment_failed', 'review_received', 'support_reply', 'system', 'promotion') NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSON,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_unread (user_id, is_read)
);

-- Activity Logs (NEW - for admin)
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INT,
  old_values JSON,
  new_values JSON,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user_action (user_id, action),
  INDEX idx_entity (entity_type, entity_id)
);

-- System Settings (for admin configuration)
CREATE TABLE IF NOT EXISTS system_settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
  description VARCHAR(255),
  is_public BOOLEAN DEFAULT FALSE,
  updated_by INT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert default system settings
INSERT IGNORE INTO system_settings (setting_key, setting_value, setting_type, description, is_public) VALUES
('site_name', 'Lalibela Tourism', 'string', 'Website name', true),
('site_description', 'Discover the ancient wonders of Lalibela', 'string', 'Website description', true),
('currency', 'ETB', 'string', 'Default currency', true),
('booking_fee_percentage', '5', 'number', 'Booking fee percentage', false),
('min_cancellation_hours', '24', 'number', 'Minimum hours before booking for cancellation', false),
('max_refund_percentage', '80', 'number', 'Maximum refund percentage on cancellation', false),
('support_email', 'support@lalibelatourism.com', 'string', 'Support email address', true),
('support_phone', '+251-xxx-xxx-xxx', 'string', 'Support phone number', true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON bookings(provider_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewable ON reviews(reviewable_type, reviewable_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(payment_status);
`;

async function runMigration() {
  let connection;

  try {
    // First connect without database to create it if needed
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });

    const dbName = process.env.DB_NAME || 'lalibela_tourism';

    console.log('🚀 Starting database migration...');
    console.log(`📦 Database: ${dbName}`);

    // Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`✅ Database "${dbName}" ready`);

    // Switch to the database
    await connection.query(`USE \`${dbName}\``);

    // Run migration
    console.log('📝 Running migration scripts...');
    await connection.query(migrationSQL);

    console.log('✅ Migration completed successfully!');
    console.log(`
    📊 Tables created/updated:
    - users
    - destinations
    - accommodations
    - activities
    - transportation (NEW)
    - transportation_availability (NEW)
    - local_services (NEW)
    - bookings
    - reviews
    - payments
    - support_tickets (NEW)
    - ticket_messages (NEW)
    - chat_messages (NEW)
    - notifications (NEW)
    - activity_logs (NEW)
    - system_settings (NEW)
    `);

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run if called directly
if (require.main === module) {
  runMigration();
}

module.exports = { runMigration, migrationSQL };
