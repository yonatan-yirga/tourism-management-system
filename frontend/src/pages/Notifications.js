// frontend/src/pages/Notifications.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // all, unread
    const token = localStorage.getItem('token');

    useEffect(() => {
        fetchNotifications();
    }, [filter]);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const params = filter === 'unread' ? '?unread=true' : '';
            const response = await fetch(`${API_URL}/api/notifications${params}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (data.success) {
                setNotifications(data.data);
            }
        } catch (error) {
            toast.error('Error fetching notifications');
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id) => {
        try {
            await fetch(`${API_URL}/api/notifications/${id}/read`, {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            await fetch(`${API_URL}/api/notifications/read-all`, {
                method: 'PUT',
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            toast.success('All notifications marked as read');
        } catch (error) {
            toast.error('Error marking notifications as read');
        }
    };

    const deleteNotification = async (id) => {
        try {
            await fetch(`${API_URL}/api/notifications/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(prev => prev.filter(n => n.id !== id));
            toast.success('Notification deleted');
        } catch (error) {
            toast.error('Error deleting notification');
        }
    };

    const clearRead = async () => {
        try {
            await fetch(`${API_URL}/api/notifications/clear-read`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(prev => prev.filter(n => !n.is_read));
            toast.success('Read notifications cleared');
        } catch (error) {
            toast.error('Error clearing notifications');
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'booking_confirmed': return '✅';
            case 'booking_cancelled': return '❌';
            case 'payment_received': return '💰';
            case 'new_review': return '⭐';
            case 'support_reply': return '💬';
            case 'system': return '🔧';
            default: return '🔔';
        }
    };

    const formatDate = (date) => {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Notifications</h1>
                        <p className="text-gray-400">Stay updated with your bookings and activities</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={markAllAsRead}
                            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
                        >
                            Mark All Read
                        </button>
                        <button
                            onClick={clearRead}
                            className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/50 rounded-lg hover:bg-red-500/30"
                        >
                            Clear Read
                        </button>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-2 rounded-full font-medium transition-all ${filter === 'all'
                                ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                    >
                        All
                    </button>
                    <button
                        onClick={() => setFilter('unread')}
                        className={`px-4 py-2 rounded-full font-medium transition-all ${filter === 'unread'
                                ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                    >
                        Unread
                    </button>
                </div>

                {/* Notifications List */}
                <div className="space-y-4">
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-12 text-center border border-gray-700">
                            <span className="text-6xl block mb-4">🔔</span>
                            <p className="text-gray-400 text-lg">
                                {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                            </p>
                        </div>
                    ) : (
                        notifications.map((notification) => (
                            <div
                                key={notification.id}
                                className={`bg-gray-800/50 backdrop-blur rounded-xl p-4 border transition-all ${notification.is_read
                                        ? 'border-gray-700'
                                        : 'border-amber-500/30 bg-amber-500/5'
                                    }`}
                            >
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center text-2xl">
                                        {getIcon(notification.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <h3 className="text-white font-medium">{notification.title}</h3>
                                            <span className="text-gray-500 text-sm whitespace-nowrap ml-4">
                                                {formatDate(notification.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-gray-400 mt-1">{notification.message}</p>
                                        <div className="flex gap-3 mt-3">
                                            {!notification.is_read && (
                                                <button
                                                    onClick={() => markAsRead(notification.id)}
                                                    className="text-amber-400 text-sm hover:text-amber-300"
                                                >
                                                    Mark as read
                                                </button>
                                            )}
                                            {notification.link && (
                                                <Link
                                                    to={notification.link}
                                                    className="text-blue-400 text-sm hover:text-blue-300"
                                                >
                                                    View details
                                                </Link>
                                            )}
                                            <button
                                                onClick={() => deleteNotification(notification.id)}
                                                className="text-red-400 text-sm hover:text-red-300"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Back Link */}
                <div className="text-center mt-8">
                    <Link to="/dashboard" className="text-amber-400 hover:text-amber-300 font-medium">
                        ← Back to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Notifications;
