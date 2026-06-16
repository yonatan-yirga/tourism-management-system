// frontend/src/pages/provider/ServiceProviderDashboard.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const ServiceProviderDashboard = () => {
  const [stats, setStats] = useState({
    bookings: { total: 0, pending: 0, confirmed: 0, completed: 0 },
    listings: { accommodations: 0, activities: 0, transportation: 0, localServices: 0 },
    revenue: { total: 0, thisMonth: 0 }
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch bookings for provider
      const bookingsRes = await fetch(`${API_URL}/api/bookings/provider?limit=5`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const bookingsData = await bookingsRes.json();

      if (bookingsData.success) {
        setRecentBookings(bookingsData.data);

        // Calculate stats from all bookings
        const allBookingsRes = await fetch(`${API_URL}/api/bookings/provider?limit=1000`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const allBookingsData = await allBookingsRes.json();

        if (allBookingsData.success) {
          const bookings = allBookingsData.data;
          const pending = bookings.filter(b => b.status === 'pending').length;
          const confirmed = bookings.filter(b => b.status === 'confirmed').length;
          const completed = bookings.filter(b => b.status === 'completed').length;
          const revenue = bookings
            .filter(b => ['confirmed', 'completed'].includes(b.status))
            .reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0);

          setStats(prev => ({
            ...prev,
            bookings: {
              total: bookings.length,
              pending,
              confirmed,
              completed
            },
            revenue: {
              total: revenue,
              thisMonth: revenue // Simplified for now
            }
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Error loading dashboard');
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId, status) => {
    try {
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`Booking ${status} successfully`);
        fetchDashboardData();
      } else {
        toast.error(data.message || 'Failed to update booking');
      }
    } catch (error) {
      toast.error('Error updating booking');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Bookings', value: stats.bookings.total, icon: '📅', color: 'from-blue-500 to-blue-600' },
    { label: 'Pending', value: stats.bookings.pending, icon: '⏳', color: 'from-amber-500 to-orange-600' },
    { label: 'Confirmed', value: stats.bookings.confirmed, icon: '✅', color: 'from-green-500 to-green-600' },
    { label: 'Revenue', value: `${stats.revenue.total.toLocaleString()} ETB`, icon: '💰', color: 'from-purple-500 to-purple-600' },
  ];

  const quickActions = [
    { label: 'Manage Listings', icon: '🏠', link: '/provider/listings', description: 'Add/edit your services' },
    { label: 'View All Bookings', icon: '📋', link: '/provider/bookings', description: 'See all reservations' },
    { label: 'Update Availability', icon: '📅', link: '/provider/availability', description: 'Set available dates' },
    { label: 'View Reviews', icon: '⭐', link: '/provider/reviews', description: 'Customer feedback' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Service Provider Dashboard</h1>
          <p className="text-gray-400">Manage your tourism services and bookings</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((card, index) => (
            <div
              key={index}
              className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 border border-gray-700"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-3xl">{card.icon}</span>
                <div className={`w-12 h-12 bg-gradient-to-r ${card.color} rounded-xl flex items-center justify-center opacity-80`}>
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-1">{card.label}</p>
              <p className="text-2xl font-bold text-white">{card.value}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Quick Actions</h2>
          <div className="grid md:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <Link
                key={index}
                to={action.link}
                className="bg-gray-800/50 backdrop-blur rounded-2xl p-5 border border-gray-700 hover:border-amber-500/50 transition-all group text-center"
              >
                <span className="text-3xl block mb-2">{action.icon}</span>
                <h3 className="text-white font-medium group-hover:text-amber-400 transition-colors">{action.label}</h3>
                <p className="text-gray-400 text-sm">{action.description}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-gray-800/50 backdrop-blur rounded-2xl border border-gray-700 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-4 flex justify-between items-center">
            <h3 className="text-white font-semibold">Recent Bookings</h3>
            <Link to="/provider/bookings" className="text-white/80 hover:text-white text-sm">
              View All →
            </Link>
          </div>
          <div className="p-4">
            {recentBookings.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No bookings yet. Your pending reservations will appear here.</p>
            ) : (
              <div className="space-y-4">
                {recentBookings.map((booking) => (
                  <div key={booking.id} className="bg-gray-700/30 rounded-xl p-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`px-2 py-1 rounded text-xs ${booking.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                              booking.status === 'confirmed' ? 'bg-green-500/20 text-green-400' :
                                booking.status === 'completed' ? 'bg-blue-500/20 text-blue-400' :
                                  'bg-red-500/20 text-red-400'
                            }`}>
                            {booking.status}
                          </span>
                          <span className="text-gray-400 text-sm capitalize">{booking.booking_type}</span>
                        </div>
                        <p className="text-white font-medium">{booking.tourist_name}</p>
                        <p className="text-gray-400 text-sm">{booking.tourist_email}</p>
                        <p className="text-gray-500 text-sm">
                          {new Date(booking.start_date).toLocaleDateString()} - {new Date(booking.end_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <p className="text-amber-400 font-bold text-lg">{booking.total_amount} ETB</p>
                        {booking.status === 'pending' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                              className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/50 rounded-lg hover:bg-red-500/30 text-sm"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {booking.status === 'confirmed' && (
                          <button
                            onClick={() => updateBookingStatus(booking.id, 'completed')}
                            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
                          >
                            Mark Complete
                          </button>
                        )}
                      </div>
                    </div>
                    {booking.special_requests && (
                      <div className="mt-3 pt-3 border-t border-gray-600">
                        <p className="text-gray-400 text-sm">
                          <span className="text-gray-500">Special Requests:</span> {booking.special_requests}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Add New Listing Section */}
        <div className="mt-8 bg-gradient-to-r from-amber-500/10 to-orange-600/10 rounded-2xl p-6 border border-amber-500/30">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <h3 className="text-xl font-semibold text-white mb-2">Add a New Listing</h3>
              <p className="text-gray-400">Expand your business by adding more services for tourists</p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/provider/listings/new/accommodation"
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
              >
                🏨 Accommodation
              </Link>
              <Link
                to="/provider/listings/new/activity"
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
              >
                🎯 Activity
              </Link>
              <Link
                to="/provider/listings/new/transportation"
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-lg hover:shadow-lg"
              >
                🚗 Transportation
              </Link>
            </div>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-8">
          <Link to="/" className="text-amber-400 hover:text-amber-300 font-medium">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ServiceProviderDashboard;