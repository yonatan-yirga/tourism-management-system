// frontend/src/pages/Accommodations.js
import React from 'react';
import { Link } from 'react-router-dom';

const Accommodations = () => {
  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Accommodations</h1>
          <p className="text-xl text-gray-600">Find the perfect place to stay in Lalibela</p>
        </div>
        <div className="text-center mt-8">
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Accommodations;