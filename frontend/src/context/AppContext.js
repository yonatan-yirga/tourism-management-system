// frontend/src/context/AppContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { NewspaperIcon } from '@heroicons/react/16/solid';
import { faKorvue } from '@fortawesome/free-brands-svg-icons';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [destinations, setDestinations] = useState([]);
  const [accommodations, setAccommodations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    destination: '',
    type: '',
    minPrice: '',
    maxPrice: '',
    location: '',
    data:'',
  });

  // Fetch destinations
  const fetchDestinations = async (filters = {}) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) params.append(key, filters[key]);
      });

      const res = await axios.get(`/api/destinations?${params}`);
      if (res.data.success) {
        setDestinations(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching destinations:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch accommodations
  const fetchAccommodations = async (filters = {}) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) params.append(key, filters[key]);
      });

      const res = await axios.get(`/api/accommodations?${params}`);
      if (res.data.success) {
        setAccommodations(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching accommodations:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch activities
  const fetchActivities = async (filters = {}) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) params.append(key, filters[key]);
      });

      const res = await axios.get(`/api/activities?${params}`);
      if (res.data.success) {
        setActivities(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const res = await axios.get('/api/destinations/categories');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Update search filters
    const updateSearchFilters = (newFilters) => {
    setSearchFilters(prev => ({ ...prev, ...newFilters }));
  };

  // Clear all filters
  const clearFilters = () => {
    setSearchFilters({
      destination: '',
      type: '',
      minPrice: '',
      maxPrice: '',
      location: '',
      date: ''
    });
  };

  
  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB'
    }).format(amount);
  };
    

  // Format date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-ET', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };


  // Calculate rating stats
  const calculateRatingStats = (reviews) => {
    if (!reviews || reviews.length === 0) {
      return { average: 0, count: 0, distribution: {} };
    }

    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    const average = total / reviews.length;
    
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      distribution[review.rating]++;
    });

    return {
      average: Math.round(average * 10) / 10,
      count: reviews.length,
      distribution
    };
  };

  // Generate star rating display
  const renderStarRating = (rating, maxStars = 5) => {
    return (
      <div className="flex items-center">
        {[...Array(maxStars)].map((_, index) => (
          <svg
            key={index}
            className={`w-4 h-4 ${
              index < Math.floor(rating)
                ? 'text-yellow-400'
                : index < rating
                ? 'text-yellow-400'
                : 'text-gray-300'
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
        <span className="ml-1 text-sm text-gray-600">({rating})</span>
      </div>
    );
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const value = {
    destinations,
    accommodations,
    activities,
    categories,
    loading,
    searchFilters,
    fetchDestinations,
    fetchAccommodations,
    fetchActivities,
    fetchCategories,
    updateSearchFilters,
    clearFilters,
    formatCurrency,
    formatDate,
    calculateRatingStats,
    renderStarRating
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};