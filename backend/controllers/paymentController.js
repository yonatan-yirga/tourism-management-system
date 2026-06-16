// backend/controllers/paymentController.js
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const telebirr = require('../utils/telebirr');
const cbeBirr = require('../utils/cbeBirr');
const { notifyPaymentReceived } = require('./notificationController');

// @desc    Create payment intent (Stripe)
// @route   POST /api/payments/create-intent
// @access  Private
const createPaymentIntent = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { booking_id, amount, currency = 'etb' } = req.body;

    const [bookings] = await pool.query(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or not authorized'
      });
    }

    const booking = bookings[0];

    if (booking.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already confirmed'
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: currency,
      metadata: {
        booking_id: booking_id.toString(),
        user_id: req.user.id.toString()
      },
      description: `Payment for booking #${booking_id}`
    });

    res.json({
      success: true,
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id
    });
  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating payment intent'
    });
  }
};

// @desc    Initiate Telebirr payment
// @route   POST /api/payments/telebirr/initiate
// @access  Private
const initiateTelebirrPayment = async (req, res) => {
  try {
    const { booking_id, phone } = req.body;

    const [bookings] = await pool.query(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const booking = bookings[0];

    if (booking.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already paid'
      });
    }

    const result = await telebirr.initiatePayment({
      amount: booking.total_price,
      customerPhone: phone,
      subject: `Booking #${booking.confirmation_code}`,
      bookingId: booking_id
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error || 'Failed to initiate payment'
      });
    }

    await pool.query(
      `INSERT INTO payments 
       (booking_id, user_id, amount, currency, payment_method, payment_status, payment_reference)
       VALUES (?, ?, ?, 'ETB', 'telebirr', 'pending', ?)`,
      [booking_id, req.user.id, booking.total_price, result.data.outTradeNo]
    );

    res.json({
      success: true,
      data: {
        paymentUrl: result.data.paymentUrl,
        reference: result.data.outTradeNo,
        expiresAt: result.data.expiresAt,
        sandbox: result.data.sandbox || false
      }
    });
  } catch (error) {
    console.error('Telebirr initiate error:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating Telebirr payment'
    });
  }
};

// @desc    Telebirr payment callback
// @route   POST /api/payments/telebirr/callback
// @access  Public (webhook)
const telebirrCallback = async (req, res) => {
  try {
    const { outTradeNo, tradeStatus, tradeNo } = req.body;

    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE payment_reference = ?',
      [outTradeNo]
    );

    if (payments.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    const payment = payments[0];
    const newStatus = tradeStatus === 'TRADE_SUCCESS' ? 'completed' : 'failed';

    await pool.query(
      `UPDATE payments 
       SET payment_status = ?, transaction_id = ?, payment_details = ?, updated_at = NOW()
       WHERE id = ?`,
      [newStatus, tradeNo, JSON.stringify(req.body), payment.id]
    );

    if (newStatus === 'completed') {
      await pool.query(
        'UPDATE bookings SET status = ? WHERE id = ?',
        ['confirmed', payment.booking_id]
      );

      await notifyPaymentReceived(payment.user_id, {
        id: payment.id,
        amount: payment.amount,
        currency: 'ETB'
      });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Telebirr callback error:', error);
    res.status(500).json({ success: false });
  }
};

// @desc    Initiate CBE Birr payment
// @route   POST /api/payments/cbebirr/initiate
// @access  Private
const initiateCBEBirrPayment = async (req, res) => {
  try {
    const { booking_id, phone } = req.body;

    const [bookings] = await pool.query(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const booking = bookings[0];

    if (booking.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already paid'
      });
    }

    const result = await cbeBirr.initiatePayment({
      amount: booking.total_price,
      customerPhone: phone,
      customerName: req.user.name,
      description: `Booking #${booking.confirmation_code}`,
      bookingId: booking_id
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error || 'Failed to initiate payment'
      });
    }

    await pool.query(
      `INSERT INTO payments 
       (booking_id, user_id, amount, currency, payment_method, payment_status, payment_reference)
       VALUES (?, ?, ?, 'ETB', 'cbe_birr', 'pending', ?)`,
      [booking_id, req.user.id, booking.total_price, result.data.orderId]
    );

    res.json({
      success: true,
      data: {
        paymentUrl: result.data.paymentUrl,
        reference: result.data.orderId,
        expiresAt: result.data.expiresAt,
        sandbox: result.data.sandbox || false
      }
    });
  } catch (error) {
    console.error('CBE Birr initiate error:', error);
    res.status(500).json({
      success: false,
      message: 'Error initiating CBE Birr payment'
    });
  }
};

// @desc    CBE Birr payment callback
// @route   POST /api/payments/cbebirr/callback
// @access  Public (webhook)
const cbeBirrCallback = async (req, res) => {
  try {
    const { orderId, status, transactionId } = req.body;

    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE payment_reference = ?',
      [orderId]
    );

    if (payments.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    const payment = payments[0];
    const newStatus = status === 'COMPLETED' ? 'completed' : 'failed';

    await pool.query(
      `UPDATE payments 
       SET payment_status = ?, transaction_id = ?, payment_details = ?, updated_at = NOW()
       WHERE id = ?`,
      [newStatus, transactionId, JSON.stringify(req.body), payment.id]
    );

    if (newStatus === 'completed') {
      await pool.query(
        'UPDATE bookings SET status = ? WHERE id = ?',
        ['confirmed', payment.booking_id]
      );

      await notifyPaymentReceived(payment.user_id, {
        id: payment.id,
        amount: payment.amount,
        currency: 'ETB'
      });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('CBE Birr callback error:', error);
    res.status(500).json({ success: false });
  }
};

// @desc    Check payment status
// @route   GET /api/payments/status/:reference
// @access  Private
const checkPaymentStatus = async (req, res) => {
  try {
    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE payment_reference = ? AND user_id = ?',
      [req.params.reference, req.user.id]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    const payment = payments[0];

    if (payment.payment_status === 'pending') {
      let providerStatus;
      if (payment.payment_method === 'telebirr') {
        providerStatus = await telebirr.queryPayment(payment.payment_reference);
      } else if (payment.payment_method === 'cbe_birr') {
        providerStatus = await cbeBirr.queryPayment(payment.payment_reference);
      }

      if (providerStatus && providerStatus.status && providerStatus.status !== 'pending') {
        await pool.query(
          'UPDATE payments SET payment_status = ? WHERE id = ?',
          [providerStatus.status, payment.id]
        );
        payment.payment_status = providerStatus.status;
      }
    }

    res.json({
      success: true,
      data: {
        reference: payment.payment_reference,
        status: payment.payment_status,
        amount: payment.amount,
        currency: payment.currency,
        method: payment.payment_method
      }
    });
  } catch (error) {
    console.error('Check payment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking payment status'
    });
  }
};

// @desc    Confirm payment
// @route   POST /api/payments/confirm
// @access  Private
const confirmPayment = async (req, res) => {
  try {
    const { payment_intent_id, booking_id } = req.body;

    const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({
        success: false,
        message: 'Payment not completed'
      });
    }

    const [bookings] = await pool.query(
      'SELECT b.*, u.email, u.name FROM bookings b JOIN users u ON b.user_id = u.id WHERE b.id = ? AND b.user_id = ?',
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const booking = bookings[0];

    const [paymentResult] = await pool.query(
      `INSERT INTO payments 
       (booking_id, user_id, amount, currency, payment_method, payment_status, transaction_id)
       VALUES (?, ?, ?, 'ETB', 'stripe', 'completed', ?)`,
      [booking_id, req.user.id, booking.total_price, paymentIntent.id]
    );

    await pool.query(
      'UPDATE bookings SET status = ? WHERE id = ?',
      ['confirmed', booking_id]
    );

    await notifyPaymentReceived(req.user.id, {
      id: paymentResult.insertId,
      amount: booking.total_price,
      currency: 'ETB'
    });

    res.json({
      success: true,
      message: 'Payment confirmed',
      data: {
        payment_id: paymentResult.insertId,
        booking_id,
        status: 'confirmed'
      }
    });
  } catch (error) {
    console.error('Confirm payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error confirming payment'
    });
  }
};

// @desc    Get payment history
// @route   GET /api/payments/history
// @access  Private
const getPaymentHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query, params;

    if (req.user.role === 'admin') {
      query = `
        SELECT p.*, b.confirmation_code, b.booking_type, u.name as user_name
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        JOIN users u ON p.user_id = u.id
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params = [parseInt(limit), offset];
    } else {
      query = `
        SELECT p.*, b.confirmation_code, b.booking_type
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        WHERE p.user_id = ?
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `;
      params = [req.user.id, parseInt(limit), offset];
    }

    const [payments] = await pool.query(query, params);

    const [[{ total }]] = await pool.query(
      req.user.role === 'admin'
        ? 'SELECT COUNT(*) as total FROM payments'
        : 'SELECT COUNT(*) as total FROM payments WHERE user_id = ?',
      req.user.role === 'admin' ? [] : [req.user.id]
    );

    res.json({
      success: true,
      data: payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history'
    });
  }
};

// @desc    Get payment by ID
// @route   GET /api/payments/:id
// @access  Private
const getPayment = async (req, res) => {
  try {
    const [payments] = await pool.query(
      `SELECT p.*, b.confirmation_code, b.booking_type, b.start_date, b.end_date
       FROM payments p
       JOIN bookings b ON p.booking_id = b.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    const payment = payments[0];

    if (req.user.role !== 'admin' && payment.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    res.json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment'
    });
  }
};

// @desc    Process refund
// @route   POST /api/payments/:id/refund
// @access  Private/Admin
const processRefund = async (req, res) => {
  try {
    const { reason, amount } = req.body;

    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE id = ?',
      [req.params.id]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    const payment = payments[0];

    if (payment.payment_status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Only completed payments can be refunded'
      });
    }

    const refundAmount = amount || payment.amount;
    let refundResult = { id: 'manual_' + Date.now() };

    if (payment.payment_method === 'stripe' && payment.transaction_id) {
      refundResult = await stripe.refunds.create({
        payment_intent: payment.transaction_id,
        amount: Math.round(refundAmount * 100),
        reason: 'requested_by_customer'
      });
    } else if (payment.payment_method === 'cbe_birr') {
      refundResult = await cbeBirr.processRefund({
        orderId: payment.payment_reference,
        amount: refundAmount,
        reason
      });
    }

    const newStatus = refundAmount >= payment.amount ? 'refunded' : 'partially_refunded';

    await pool.query(
      `UPDATE payments 
       SET payment_status = ?, refund_amount = ?, refund_reason = ?, refunded_at = NOW()
       WHERE id = ?`,
      [newStatus, refundAmount, reason, payment.id]
    );

    if (newStatus === 'refunded') {
      await pool.query(
        'UPDATE bookings SET status = ? WHERE id = ?',
        ['refunded', payment.booking_id]
      );
    }

    res.json({
      success: true,
      message: 'Refund processed',
      data: {
        refund_id: refundResult.id || refundResult.refundId,
        amount: refundAmount,
        status: newStatus
      }
    });
  } catch (error) {
    console.error('Process refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing refund'
    });
  }
};

// @desc    Get available payment methods
// @route   GET /api/payments/methods
// @access  Public
const getPaymentMethods = async (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'telebirr',
        name: 'Telebirr',
        description: 'Pay with Telebirr mobile money',
        icon: '/images/telebirr.png',
        available: true
      },
      {
        id: 'cbe_birr',
        name: 'CBE Birr',
        description: 'Pay with CBE Birr mobile banking',
        icon: '/images/cbe-birr.png',
        available: true
      },
      {
        id: 'stripe',
        name: 'Card Payment',
        description: 'Pay with Visa, Mastercard, or American Express',
        icon: '/images/card.png',
        available: !!process.env.STRIPE_SECRET_KEY
      }
    ]
  });
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  getPaymentHistory,
  getPayment,
  processRefund,
  initiateTelebirrPayment,
  telebirrCallback,
  initiateCBEBirrPayment,
  cbeBirrCallback,
  checkPaymentStatus,
  getPaymentMethods
};