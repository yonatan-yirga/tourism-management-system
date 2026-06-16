// frontend/src/pages/admin/AdminDashboard.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { faAudioDescription, faG } from '@fortawesome/free-solid-svg-icons';
import { definition } from '@fortawesome/free-brands-svg-icons/faAccessibleIcon';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchStats();
  }, []);
  
  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/api/admin/dashboard`, {
      
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      
      toast.error('Error fetching dashboard data');
    } finally {
      setLoading(false);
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
    { label: 'Total Users', value: stats?.users?.total || 0, icon: '👥', color: 'from-blue-500 to-blue-600', link: '/admin/users' },
    { label: 'Total Bookings', value: stats?.bookings?.total || 0, icon: '📅', color: 'from-green-500 to-green-600', link: '/admin/bookings' },
    { label: 'Pending Bookings', value: stats?.bookings?.pending || 0, icon: '⏳', color: 'from-amber-500 to-orange-600', link: '/admin/bookings' },
    { label: 'Total Revenue', value: `${(stats?.revenue?.total || 0).toLocaleString()} ETB`, icon: '💰', color: 'from-purple-500 to-purple-600', link: '/admin/reports' },
    { label: 'New Users Today', value: stats?.users?.newToday || 0, icon: '🆕', color: 'from-pink-500 to-pink-600', link: '/admin/users' },
    { label: 'Open Tickets', value: stats?.support?.openTickets || 0, icon: '🎫', color: 'from-red-500 to-red-600', link: '/admin/support' },
    { label: 'Destinations', value: stats?.content?.destinations || 0, icon: '🏛️', color: 'from-teal-500 to-teal-600', link: '/admin/destinations' },
    { label: 'Average Rating', value: stats?.reviews?.avgRating || '0.0', icon: '⭐', color: 'from-yellow-500 to-yellow-600', link: '/admin/reviews' },
  ];

  const quickActions = [
    { label: 'Manage Users', icon: '👥', link: '/admin/users', description: 'View and manage user accounts' },
    { label: 'Manage Bookings', icon: '📅', link: '/admin/bookings', description: 'Review and update bookings' },
    { label: 'Manage Content', icon: '📝', link: '/admin/content', description: 'Update destinations and listings' },
    { label: 'View Reports', icon: '📊', link: '/admin/reports', description: 'Generate system reports' },
    { label: 'Review Management', icon: '⭐', link: '/admin/reviews', description: 'Moderate user reviews' },
    { label: 'System Settings', icon: '⚙️', link: '/admin/settings', description: 'Configure system settings' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-gray-400">Welcome back! Here's an overview of your tourism platform.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((card, index) => (
            <Link
              key={index}
              to={card.link}
              className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 border border-gray-700 hover:border-amber-500/50 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-3xl">{card.icon}</span>
                <div className={`w-12 h-12 bg-gradient-to-r ${card.color} rounded-xl flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity`}>
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-1">{card.label}</p>
              <p className="text-2xl font-bold text-white">{card.value}</p>
            </Link>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">Quick Actions</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => (
              <Link
                key={index}
                to={action.link}
                className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 border border-gray-700 hover:border-amber-500/50 transition-all group flex items-start gap-4"
              >
                <span className="text-3xl">{action.icon}</span>
                <div>
                  <h3 className="text-white font-medium group-hover:text-amber-400 transition-colors">{action.label}</h3>
                  <p className="text-gray-400 text-sm">{action.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Bookings */}
          <div className="bg-gray-800/50 backdrop-blur rounded-2xl border border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-4">
              <h3 className="text-white font-semibold">Recent Bookings</h3>
            </div>
            <div className="p-4">
              {stats?.recentActivity?.bookings?.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentActivity.bookings.map((booking, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div>
                        <p className="text-white font-medium">{booking.user_name}</p>
                        <p className="text-gray-400 text-sm">{booking.booking_type}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-amber-400 font-medium">{booking.total_price} ETB</p>
                        <p className={`text-xs px-2 py-1 rounded ${booking.status === 'confirmed' ? 'bg-green-500/20 text-green-400' :
                            booking.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                              'bg-gray-500/20 text-gray-400'
                          }`}>
                          {booking.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No recent bookings</p>
              )}
            </div>
          </div>

          {/* Recent Users */}
          <div className="bg-gray-800/50 backdrop-blur rounded-2xl border border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4">
              <h3 className="text-white font-semibold">New Users</h3>
            </div>
            <div className="p-4">
              {stats?.recentActivity?.users?.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentActivity.users.map((user, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-amber-500 to-orange-600 rounded-full flex items-center justify-center text-white font-medium">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-white font-medium">{user.name}</p>
                          <p className="text-gray-400 text-sm">{user.email}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs ${user.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                          user.role === 'service_provider' ? 'bg-purple-500/20 text-purple-400' :
                            'bg-blue-500/20 text-blue-400'
                        }`}>
                        {user.role}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No new users</p>
              )}
            </div>
          </div>
        </div>

        {/* Content Overview */}
        <div className="mt-8 bg-gray-800/50 backdrop-blur rounded-2xl p-6 border border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-6">Content Overview</h2>
          <div className="grid md:grid-cols-5 gap-4 text-center">
            <div className="bg-gray-700/30 rounded-xl p-4">
              <p className="text-3xl font-bold text-white">{stats?.content?.destinations || 0}</p>
              <p className="text-gray-400">Destinations</p>
            </div>
            <div className="bg-gray-700/30 rounded-xl p-4">
              <p className="text-3xl font-bold text-white">{stats?.content?.accommodations || 0}</p>
              <p className="text-gray-400">Accommodations</p>
            </div>
            <div className="bg-gray-700/30 rounded-xl p-4">
              <p className="text-3xl font-bold text-white">{stats?.content?.activities || 0}</p>
              <p className="text-gray-400">Activities</p>
            </div>
            <div className="bg-gray-700/30 rounded-xl p-4">
              <p className="text-3xl font-bold text-white">{stats?.content?.transportation || 0}</p>
              <p className="text-gray-400">Transportation</p>
            </div>
            <div className="bg-gray-700/30 rounded-xl p-4">
              <p className="text-3xl font-bold text-white">{stats?.content?.localServices || 0}</p>
              <p className="text-gray-400">Local Services</p>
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

export default AdminDashboard;