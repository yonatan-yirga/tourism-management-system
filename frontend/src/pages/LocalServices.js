// frontend/src/pages/LocalServices.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const LocalServices = () => {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        category: '',
        price_range: '',
        is_bookable: '',
        sort: 'rating'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        fetchServices();
    }, [filters, currentPage]);

    const fetchServices = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
                page: currentPage,
                limit: 12
            });

            const response = await fetch(`${API_URL}/api/local-services?${params}`);
            const data = await response.json();

            if (data.success) {
                setServices(data.data);
                setTotalPages(data.totalPages);
            }
        } catch (error) {
            toast.error('Error fetching services');
        } finally {
            setLoading(false);
        }
    };

    const categories = [
        { value: '', label: 'All Categories', icon: '🏪' },
        { value: 'restaurant', label: 'Restaurants', icon: '🍽️' },
        { value: 'shop', label: 'Shops', icon: '🛍️' },
        { value: 'entertainment', label: 'Entertainment', icon: '🎭' },
        { value: 'spa', label: 'Spa & Wellness', icon: '💆' },
        { value: 'other', label: 'Other', icon: '📍' }
    ];

    const getCategoryIcon = (category) => {
        const cat = categories.find(c => c.value === category);
        return cat ? cat.icon : '📍';
    };

    const getPriceRangeDisplay = (range) => {
        switch (range) {
            case 'budget': return '💵';
            case 'moderate': return '💵💵';
            case 'expensive': return '💵💵💵';
            case 'luxury': return '💵💵💵💵';
            default: return '💵';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-white mb-4">
                        Local Services
                    </h1>
                    <p className="text-xl text-gray-300">
                        Discover restaurants, shops, and entertainment in Lalibela
                    </p>
                </div>

                {/* Category Pills */}
                <div className="flex flex-wrap justify-center gap-3 mb-8">
                    {categories.map((cat) => (
                        <button
                            key={cat.value}
                            onClick={() => setFilters({ ...filters, category: cat.value })}
                            className={`px-6 py-3 rounded-full font-medium transition-all flex items-center gap-2 ${filters.category === cat.value
                                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg'
                                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                }`}
                        >
                            <span>{cat.icon}</span>
                            <span>{cat.label}</span>
                        </button>
                    ))}
                </div>

                {/* Additional Filters */}
                <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 mb-8 border border-gray-700">
                    <div className="grid md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Price Range</label>
                            <select
                                value={filters.price_range}
                                onChange={(e) => setFilters({ ...filters, price_range: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="">All Prices</option>
                                <option value="budget">Budget 💵</option>
                                <option value="moderate">Moderate 💵💵</option>
                                <option value="expensive">Expensive 💵💵💵</option>
                                <option value="luxury">Luxury 💵💵💵💵</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Bookable</label>
                            <select
                                value={filters.is_bookable}
                                onChange={(e) => setFilters({ ...filters, is_bookable: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="">All</option>
                                <option value="true">Accepts Reservations</option>
                                <option value="false">Walk-in Only</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Sort By</label>
                            <select
                                value={filters.sort}
                                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="rating">Best Rated</option>
                                <option value="name">Name A-Z</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Services Grid */}
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
                    </div>
                ) : services.length === 0 ? (
                    <div className="text-center py-20">
                        <p className="text-gray-400 text-lg">No services found matching your criteria</p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
                        {services.map((service) => (
                            <Link
                                key={service.id}
                                to={`/local-services/${service.id}`}
                                className="bg-gray-800/50 backdrop-blur rounded-2xl overflow-hidden border border-gray-700 hover:border-amber-500/50 transition-all hover:shadow-xl hover:shadow-amber-500/10 group"
                            >
                                <div className="relative h-40">
                                    {service.images && JSON.parse(service.images)[0] ? (
                                        <img
                                            src={JSON.parse(service.images)[0]}
                                            alt={service.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
                                            <span className="text-5xl">{getCategoryIcon(service.category)}</span>
                                        </div>
                                    )}
                                    <div className="absolute top-3 left-3">
                                        <span className="bg-amber-500 text-white px-2 py-1 rounded-full text-xs font-medium capitalize">
                                            {service.category}
                                        </span>
                                    </div>
                                    {service.is_bookable && (
                                        <div className="absolute top-3 right-3">
                                            <span className="bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                                                Reservations
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="p-4">
                                    <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-amber-400 transition-colors line-clamp-1">
                                        {service.name}
                                    </h3>

                                    {service.cuisine_type && (
                                        <p className="text-amber-400 text-sm mb-2">{service.cuisine_type}</p>
                                    )}

                                    <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                                        {service.description || 'A local favorite in Lalibela'}
                                    </p>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center text-amber-400">
                                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                </svg>
                                                <span className="text-sm">{service.rating || '0.0'}</span>
                                            </div>
                                            <span className="text-gray-500">•</span>
                                            <span className="text-gray-400 text-sm">
                                                {getPriceRangeDisplay(service.price_range)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center gap-2">
                        {Array.from({ length: totalPages }, (_, i) => (
                            <button
                                key={i + 1}
                                onClick={() => setCurrentPage(i + 1)}
                                className={`w-10 h-10 rounded-full font-medium transition-all ${currentPage === i + 1
                                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                    }`}
                            >
                                {i + 1}
                            </button>
                        ))}
                    </div>
                )}

                {/* Back Link */}
                <div className="text-center mt-12">
                    <Link to="/" className="text-amber-400 hover:text-amber-300 font-medium">
                        ← Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default LocalServices;
