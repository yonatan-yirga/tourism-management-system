// frontend/src/pages/BookingConfirmation.js
import React from 'react';
import { Link, useParams } from 'react-router-dom';

const BookingConfirmation = () => {
  const { id } = useParams();
  
  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Booking Confirmed!</h1>
          <p className="text-xl text-gray-600">Booking ID: {id}</p>
          <p className="text-lg text-gray-600 mt-4">Thank you for your booking!</p>
        </div>
        <div className="text-center mt-8">
          <Link to="/dashboard" className="btn-primary">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;