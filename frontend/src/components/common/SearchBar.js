// frontend/src/components/common/SearchBar.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SearchBar = ({ 
  placeholder = "Search destinations, accommodations, activities...",
  size = "lg",
  onSearch,
  className = ""
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const navigate = useNavigate();

  const sizeClasses = {
    sm: 'py-2 text-sm',
    md: 'py-3 text-base',
    lg: 'py-4 text-lg'
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (onSearch) {
      onSearch({ query, category });
    } else {
      // Default search behavior
      if (category === 'destinations') {
        navigate(`/destinations?search=${encodeURIComponent(query)}`);
      } else if (category === 'accommodations') {
        navigate(`/accommodations?search=${encodeURIComponent(query)}`);
      } else if (category === 'activities') {
        navigate(`/activities?search=${encodeURIComponent(query)}`);
      } else {
        navigate(`/destinations?search=${encodeURIComponent(query)}`);
      }
    }

    setQuery('');
  };

  return (
    <form 
      onSubmit={handleSubmit}
      className={`w-full max-w-4xl mx-auto ${className}`}
    >
      <div className={`relative flex bg-white rounded-lg shadow-soft border border-gray-200 overflow-hidden ${sizeClasses[size]}`}>
        {/* Category Select */}
        <div className="flex-shrink-0">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-full pl-4 pr-8 border-r border-gray-200 bg-transparent text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent appearance-none"
          >
            <option value="all">All</option>
            <option value="destinations">Destinations</option>
            <option value="accommodations">Accommodations</option>
            <option value="activities">Activities</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 left-24 flex items-center px-2 text-gray-500">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Search Input */}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-4 py-2 focus:outline-none text-gray-900 placeholder-gray-500"
        />

        {/* Search Button */}
        <button
          type="submit"
          className="flex-shrink-0 px-6 bg-primary-600 text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors duration-200"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default SearchBar;