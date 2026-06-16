// frontend/src/pages/ActivityDetail.js
import React from 'react';
import { Link, useParams } from 'react-router-dom';

const ActivityDetail = () => {
  const { id } = useParams();
  
  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Activity Details</h1>
          <p className="text-xl text-gray-600">Activity ID: {id}</p>
        </div>
        <div className="text-center mt-8">
          <Link to="/activities" className="btn-primary">
            Back to Activities
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ActivityDetail;