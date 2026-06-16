// // backend/utils/emailService.js
// const nodemailer = require('nodemailer');

// // Create transporter
// const transporter = nodemailer.createTransporter({
//   service: process.env.EMAIL_SERVICE,
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS
//   }
// });

// // Verify transporter
// transporter.verify((error, success) => {
//   if (error) {
//     console.error('Email transporter error:', error);
//   } else {
//     console.log('Email server is ready to send messages');
//   }
// });

// const sendWelcomeEmail = async (email, name) => {
//   const mailOptions = {
//     from: process.env.EMAIL_FROM,
//     to: email,
//     subject: 'Welcome to Lalibela Tourism Management System',
//     html: `
//       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//         <h2 style="color: #f59e0b;">Welcome to Lalibela Tourism, ${name}!</h2>
//         <p>Thank you for registering with our tourism management system. We're excited to help you explore the ancient wonders of Lalibela.</p>
//         <p>With your account, you can:</p>
//         <ul>
//           <li>Book accommodations, activities, and transportation</li>
//           <li>Discover amazing destinations</li>
//           <li>Read and write reviews</li>
//           <li>Manage your bookings easily</li>
//         </ul>
//         <p>If you have any questions, feel free to contact our support team.</p>
//         <br>
//         <p>Best regards,<br>Lalibela Tourism Team</p>
//       </div>
//     `
//   };

//   try {
//     await transporter.sendMail(mailOptions);
//     console.log('Welcome email sent to:', email);
//   } catch (error) {
//     console.error('Error sending welcome email:', error);
//     throw error;
//   }
// };

// const sendBookingConfirmation = async (email, name, booking) => {
//   const mailOptions = {
//     from: process.env.EMAIL_FROM,
//     to: email,
//     subject: `Booking Confirmation - #${booking.id}`,
//     html: `
//       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//         <h2 style="color: #f59e0b;">Booking Confirmed!</h2>
//         <p>Dear ${name},</p>
//         <p>Your booking has been confirmed. Here are your booking details:</p>

//         <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
//           <h3>Booking #${booking.id}</h3>
//           <p><strong>Type:</strong> ${booking.booking_type}</p>
//           <p><strong>Start Date:</strong> ${new Date(booking.start_date).toLocaleDateString()}</p>
//           <p><strong>End Date:</strong> ${new Date(booking.end_date).toLocaleDateString()}</p>
//           <p><strong>Participants:</strong> ${booking.participants}</p>
//           <p><strong>Total Amount:</strong> ETB ${booking.total_amount}</p>
//           <p><strong>Status:</strong> ${booking.status}</p>
//         </div>

//         <p>You can view your booking details and manage your reservation through your dashboard.</p>
//         <p>If you have any questions, please contact our support team.</p>
//         <br>
//         <p>Best regards,<br>Lalibela Tourism Team</p>
//       </div>
//     `
//   };

//   try {
//     await transporter.sendMail(mailOptions);
//     console.log('Booking confirmation email sent to:', email);
//   } catch (error) {
//     console.error('Error sending booking confirmation email:', error);
//     throw error;
//   }
// };

// const sendBookingNotification = async (email, name, booking) => {
//   const mailOptions = {
//     from: process.env.EMAIL_FROM,
//     to: email,
//     subject: `New Booking Notification - #${booking.id}`,
//     html: `
//       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//         <h2 style="color: #f59e0b;">New Booking Received!</h2>
//         <p>Dear ${name},</p>
//         <p>You have received a new booking. Here are the details:</p>

//         <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
//           <h3>Booking #${booking.id}</h3>
//           <p><strong>Type:</strong> ${booking.booking_type}</p>
//           <p><strong>Tourist:</strong> ${booking.tourist_name}</p>
//           <p><strong>Email:</strong> ${booking.tourist_email}</p>
//           <p><strong>Phone:</strong> ${booking.tourist_phone}</p>
//           <p><strong>Start Date:</strong> ${new Date(booking.start_date).toLocaleDateString()}</p>
//           <p><strong>End Date:</strong> ${new Date(booking.end_date).toLocaleDateString()}</p>
//           <p><strong>Participants:</strong> ${booking.participants}</p>
//           <p><strong>Total Amount:</strong> ETB ${booking.total_amount}</p>
//         </div>

//         <p>Please log in to your provider dashboard to manage this booking.</p>
//         <br>
//         <p>Best regards,<br>Lalibela Tourism Team</p>
//       </div>
//     `
//   };

//   try {
//     await transporter.sendMail(mailOptions);
//     console.log('Booking notification email sent to:', email);
//   } catch (error) {
//     console.error('Error sending booking notification email:', error);
//     throw error;
//   }
// };

// const sendBookingStatusUpdate = async (email, name, booking, newStatus) => {
//   const mailOptions = {
//     from: process.env.EMAIL_FROM,
//     to: email,
//     subject: `Booking Status Update - #${booking.id}`,
//     html: `
//       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//         <h2 style="color: #f59e0b;">Booking Status Updated</h2>
//         <p>Dear ${name},</p>
//         <p>The status of your booking has been updated to: <strong>${newStatus}</strong></p>

//         <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
//           <h3>Booking #${booking.id}</h3>
//           <p><strong>Type:</strong> ${booking.booking_type}</p>
//           <p><strong>Start Date:</strong> ${new Date(booking.start_date).toLocaleDateString()}</p>
//           <p><strong>End Date:</strong> ${new Date(booking.end_date).toLocaleDateString()}</p>
//           <p><strong>New Status:</strong> ${newStatus}</p>
//         </div>

//         <p>You can view your booking details and manage your reservation through your dashboard.</p>
//         <p>If you have any questions, please contact our support team.</p>
//         <br>
//         <p>Best regards,<br>Lalibela Tourism Team</p>
//       </div>
//     `
//   };

//   try {
//     await transporter.sendMail(mailOptions);
//     console.log('Booking status update email sent to:', email);
//   } catch (error) {
//     console.error('Error sending booking status update email:', error);
//     throw error;
//   }
// };

// const sendPaymentConfirmation = async (email, name, booking, transactionId) => {
//   const mailOptions = {
//     from: process.env.EMAIL_FROM,
//     to: email,
//     subject: `Payment Confirmation - #${booking.id}`,
//     html: `
//       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//         <h2 style="color: #f59e0b;">Payment Confirmed!</h2>
//         <p>Dear ${name},</p>
//         <p>Your payment has been successfully processed. Here are the details:</p>

//         <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
//           <h3>Payment Details</h3>
//           <p><strong>Booking ID:</strong> #${booking.id}</p>
//           <p><strong>Transaction ID:</strong> ${transactionId}</p>
//           <p><strong>Amount Paid:</strong> ETB ${booking.total_amount}</p>
//           <p><strong>Payment Date:</strong> ${new Date().toLocaleDateString()}</p>
//           <p><strong>Booking Status:</strong> Confirmed</p>
//         </div>

//         <p>Your booking is now confirmed. You can view your booking details in your dashboard.</p>
//         <p>If you have any questions, please contact our support team.</p>
//         <br>
//         <p>Best regards,<br>Lalibela Tourism Team</p>
//       </div>
//     `
//   };

//   try {
//     await transporter.sendMail(mailOptions);
//     console.log('Payment confirmation email sent to:', email);
//   } catch (error) {
//     console.error('Error sending payment confirmation email:', error);
//     throw error;
//   }
// };

// module.exports = {
//   sendWelcomeEmail,
//   sendBookingConfirmation,
//   sendBookingNotification,
//   sendBookingStatusUpdate,
//   sendPaymentConfirmation
// };

















// backend/utils/emailService.js
const nodemailer = require('nodemailer');
require('dotenv').config(); // load environment variables

// Create transporter
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE, // e.g., 'gmail'
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify transporter
transporter.verify((error, success) => {
  if (error) {
    console.log('⚠️  Email service not configured properly. Email features will be disabled. (Invalid credentials)');
  } else {
    console.log('✅ Email server is ready to send messages');
  }
});

// Send Welcome Email
const sendWelcomeEmail = async (email, name) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Welcome to Lalibela Tourism Management System',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #f59e0b;">Welcome to Lalibela Tourism, ${name}!</h2>
        <p>Thank you for registering with our tourism management system.</p>
        <ul>
          <li>Book accommodations, activities, and transportation</li>
          <li>Discover amazing destinations</li>
          <li>Read and write reviews</li>
          <li>Manage your bookings easily</li>
        </ul>
        <p>Best regards,<br>Lalibela Tourism Team</p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ Welcome email sent to:', email);
  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    // Don't throw logic error for email delivery failure
  }
};

// Send Booking Confirmation Email
const sendBookingConfirmation = async (email, name, booking) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Booking Confirmation - #${booking.id}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #f59e0b;">Booking Confirmed!</h2>
        <p>Dear ${name},</p>
        <p>Your booking details:</p>
        <ul>
          <li>Type: ${booking.booking_type}</li>
          <li>Start Date: ${new Date(booking.start_date).toLocaleDateString()}</li>
          <li>End Date: ${new Date(booking.end_date).toLocaleDateString()}</li>
          <li>Participants: ${booking.participants}</li>
          <li>Total Amount: ETB ${booking.total_amount}</li>
          <li>Status: ${booking.status}</li>
        </ul>
        <p>Best regards,<br>Lalibela Tourism Team</p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ Booking confirmation email sent to:', email);
  } catch (error) {
    console.error('❌ Error sending booking confirmation email:', error);
    throw error;
  }
};

// Export functions
module.exports = {
  sendWelcomeEmail,
  sendBookingConfirmation
};
