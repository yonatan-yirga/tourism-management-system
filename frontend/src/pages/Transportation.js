// frontend/src/pages/Transportation.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Transportation = () => {
    const [transportation, setTransportation] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        type: '',
        min_price: '',
        max_price: '',
        capacity: '',
        sort: 'rating'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        fetchTransportation();
    }, [filters, currentPage]);

    const fetchTransportation = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
                page: currentPage,
                limit: 9
            });

            const response = await fetch(`${API_URL}/api/transportation?${params}`);
            const data = await response.json();

            if (data.success) {
                setTransportation(data.data);
                setTotalPages(data.totalPages);
            }
        } catch (error) {
            toast.error('Error fetching transportation');
        } finally {
            setLoading(false);
        }
    };

    const transportTypes = [
        { value: '', label: 'All Types' },
        { value: 'car', label: 'Car' },
        { value: 'minibus', label: 'Minibus' },
        { value: 'bus', label: 'Bus' },
        { value: 'motorcycle', label: 'Motorcycle' },
        { value: 'bicycle', label: 'Bicycle' }
    ];

    const getTypeIcon = (type) => {
        switch (type) {
            case 'car':
                return '🚗';
            case 'minibus':
                return '🚐';
            case 'bus':
                return '🚌';
            case 'motorcycle':
                return '🏍️';
            case 'bicycle':
                return '🚲';
            case 'boat':
                return '⛵';
            default:
                return '🚙';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-white mb-4">
                        Transportation Services
                    </h1>
                    <p className="text-xl text-gray-300">
                        Explore Lalibela with our reliable transportation options
                    </p>
                </div>

                {/* Filters */}
                <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 mb-8 border border-gray-700">
                    <div className="grid md:grid-cols-5 gap-4">
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Type</label>
                            <select
                                value={filters.type}
                                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            >
                                {transportTypes.map((type) => (
                                    <option key={type.value} value={type.value}>{type.label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Min Price (ETB)</label>
                            <input
                                type="number"
                                value={filters.min_price}
                                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                                placeholder="0"
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Max Price (ETB)</label>
                            <input
                                type="number"
                                value={filters.max_price}
                                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                                placeholder="10000"
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Min Capacity</label>
                            <input
                                type="number"
                                value={filters.capacity}
                                onChange={(e) => setFilters({ ...filters, capacity: e.target.value })}
                                placeholder="Any"
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-300 text-sm mb-2">Sort By</label>
                            <select
                                value={filters.sort}
                                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            >
                                <option value="rating">Best Rated</option>
                                <option value="price_low">Price: Low to High</option>
                                <option value="price_high">Price: High to Low</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Transportation Grid */}
                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
                    </div>
                ) : transportation.length === 0 ? (
                    <div className="text-center py-20">
                        <p className="text-gray-400 text-lg">No transportation available matching your criteria</p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        {transportation.map((item) => (
                            <Link
                                key={item.id}
                                to={`/transportation/${item.id}`}
                                className="bg-gray-800/50 backdrop-blur rounded-2xl overflow-hidden border border-gray-700 hover:border-amber-500/50 transition-all hover:shadow-xl hover:shadow-amber-500/10 group"
                            >
                                <div className="relative h-48">
                                    {item.images && JSON.parse(item.images)[0] ? (
                                        <img
                                            src={JSON.parse(item.images)[0]}
                                            alt={item.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
                                            <span className="text-6xl">{getTypeIcon(item.type)}</span>
                                        </div>
                                    )}
                                    <div className="absolute top-4 left-4">
                                        <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-sm font-medium capitalize">
                                            {item.type}
                                        </span>
                                    </div>
                                    {item.is_available && (
                                        <div className="absolute top-4 right-4">
                                            <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                                                Available
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="p-6">
                                    <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-amber-400 transition-colors">
                                        {item.name}
                                    </h3>
                                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                                        {item.description || 'Reliable transportation service for your Lalibela adventure'}
                                    </p>

                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center text-gray-400">
                                            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                            <span>{item.capacity} seats</span>
                                        </div>
                                        <div className="flex items-center text-amber-400">
                                            <svg className="w-5 h-5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                            <span>{item.rating || '0.0'}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="text-2xl font-bold text-white">
                                                {item.price_per_day || item.price_fixed || 0} ETB
                                            </span>
                                            <span className="text-gray-400 text-sm">
                                                /{item.pricing_type === 'per_day' ? 'day' : item.pricing_type === 'per_km' ? 'km' : 'trip'}
                                            </span>
                                        </div>
                                        <span className="text-amber-400 font-medium group-hover:translate-x-1 transition-transform">
                                            View Details →
                                        </span>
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

export default Transportation;
