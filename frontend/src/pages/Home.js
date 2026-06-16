// frontend/src/pages/Home.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import SearchBar from '../components/common/SearchBar';
import LoadingSpinner from '../components/common/LoadingSpinner';

const Home = () => {
  const { destinations, accommodations, activities, fetchDestinations, loading } = useApp();
  const [featuredItems, setFeaturedItems] = useState({
    destinations: [],
    accommodations: [],
    activities: []
  });

  useEffect(() => {
    // Fetch initial data
    fetchDestinations({ limit: 6 });
    
    
    // Set featured items (in a real app, this would come from an API)
    setFeaturedItems({
      destinations: [
        {
          id: 1,
          name: "Church of St. George",
          image: "https://images.unsplash.com/photo-1580136579317-311c8a7c6e32?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "The most famous rock-hewn church in Lalibela, carved in the shape of a cross",
          location: "Lalibela, Ethiopia",
          rating: 4.9
        },
        {
          id: 2,
          name: "Bet Maryam",
          image: "https://images.unsplash.com/photo-1516026672322-bc52d61e55d5?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Dedicated to the Virgin Mary with beautiful frescoes and architectural details",
          location: "Lalibela, Ethiopia",
          rating: 4.7
        },
        {
          id: 3,
          name: "Bet Medhane Alem",
          image: "https://images.unsplash.com/photo-1547981609-4b6bf67b9d2a?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "The largest monolithic church in the world, surrounded by 36 pillars",
          location: "Lalibela, Ethiopia",
          rating: 4.8
        }
      ],
      accommodations: [
        {
          id: 1,
          name: "Lalibela Lodge",
          image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Luxury lodge with stunning views of the rock-hewn churches",
          price: 120,
          type: "resort",
          rating: 4.8
        },
        {
          id: 2,
          name: "Mountain View Guesthouse",
          image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Cozy guesthouse with traditional Ethiopian hospitality",
          price: 45,
          type: "guesthouse",
          rating: 4.6
        },
        {
          id: 3,
          name: "Sacred Valley Hotel",
          image: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Modern hotel with all amenities in the heart of Lalibela",
          price: 85,
          type: "hotel",
          rating: 4.7
        }
      ],
      activities: [
        {
          id: 1,
          name: "Guided Church Tour",
          image: "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Expert guided tour of all 11 rock-hewn churches",
          price: 35,
          duration: "4 hours",
          type: "cultural",
          rating: 4.9
        },
        {
          id: 2,
          name: "Traditional Coffee Ceremony",
          image: "https://images.unsplash.com/photo-1561047029-3000c68339ca?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Authentic Ethiopian coffee ceremony experience",
          price: 15,
          duration: "1 hour",
          type: "cultural",
          rating: 4.8
        },
        {
          id: 3,
          name: "Mountain Trekking",
          image: "https://images.unsplash.com/photo-1464822759849-e30de5fe7b42?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80",
          description: "Scenic trekking through the mountains surrounding Lalibela",
          price: 50,
          duration: "6 hours",
          type: "adventure",
          rating: 4.7
        }
      ]
    });
  }, [fetchDestinations]);

  const stats = [
    { number: '50+', label: 'Destinations' },
    { number: '100+', label: 'Accommodations' },
    { number: '75+', label: 'Activities' },
    { number: '10K+', label: 'Happy Visitors' }
  ];

  const features = [
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      title: 'Secure Booking',
      description: 'Your bookings and payments are protected with industry-standard security.'
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      title: 'Local Experts',
      description: 'Get authentic experiences with our trusted local guides and service providers.'
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
      title: 'Best Prices',
      description: 'We guarantee the best prices for all our services with no hidden fees.'
    },
    {
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192L5.636 18.364M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: '24/7 Support',
      description: 'Our customer support team is available around the clock to assist you.'
    }
  ];

  const renderStarRating = (rating) => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, index) => (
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

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white pt-20 pb-32">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 animate-fade-in">
              Discover the <span className="text-yellow-300">Ancient Wonders</span> of Lalibela
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-primary-100 max-w-3xl mx-auto">
              Explore magnificent rock-hewn churches, rich cultural heritage, and unforgettable experiences in Ethiopia's most sacred site
            </p>
            
            <div className="mb-12">
              <SearchBar 
                size="lg"
                className="animate-slide-up"
              />
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link 
                to="/destinations" 
                className="btn bg-white text-primary-600 hover:bg-gray-100 px-8 py-4 text-lg font-semibold rounded-lg transition-all duration-300 transform hover:scale-105"
              >
                Explore Destinations
              </Link>
              <Link 
                to="/activities" 
                className="btn border-2 border-white text-white hover:bg-white hover:text-primary-600 px-8 py-4 text-lg font-semibold rounded-lg transition-all duration-300"
              >
                Book Activities
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mb-16">
          <div className="bg-white rounded-2xl shadow-soft p-8 grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">{stat.number}</div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We provide comprehensive tourism services to make your visit to Lalibela unforgettable and hassle-free
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="bg-white rounded-xl p-6 shadow-soft border border-gray-100 hover:shadow-lg transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Featured Destinations
              </h2>
              <p className="text-xl text-gray-600">
                Discover the most iconic rock-hewn churches and historical sites
              </p>
            </div>
            <Link 
              to="/destinations" 
              className="btn-outline hidden md:inline-flex"
            >
           
              View All
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="lg" text="Loading destinations..." />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredItems.destinations.map((destination, index) => (
                <div 
                  key={destination.id}
                  className="card hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={destination.image} 
                      alt={destination.name}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                    />
                    <div className="absolute top-4 right-4">
                      <span className="badge-success">
                        {renderStarRating(destination.rating)}
                      </span>
                    </div>
                  </div>
                  <div className="card-body">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{destination.name}</h3>
                    <p className="text-gray-600 mb-3">{destination.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-gray-500">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="text-sm">{destination.location}</span>
                      </div>
                      <Link 
                        to={`/destinations/${destination.id}`}
                        className="text-primary-600 hover:text-primary-700 font-semibold text-sm"
                      >
                        Learn More →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="text-center mt-8 md:hidden">
            <Link 
              to="/destinations" 
              className="btn-outline"
            >
              View All Destinations
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Accommodations */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Featured Accommodations
              </h2>
              <p className="text-xl text-gray-600">
                Stay in comfort with our carefully selected hotels and lodges
              </p>
            </div>
            <Link 
              to="/accommodations" 
              className="btn-outline hidden md:inline-flex"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredItems.accommodations.map((accommodation, index) => (
              <div 
                key={accommodation.id}
                className="card hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={accommodation.image} 
                    alt={accommodation.name}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                  />
                  <div className="absolute top-4 right-4">
                    <span className="badge-primary capitalize">
                      {accommodation.type}
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <span className="badge-success text-white bg-green-600">
                      {renderStarRating(accommodation.rating)}
                    </span>
                  </div>
                </div>
                <div className="card-body">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{accommodation.name}</h3>
                  <p className="text-gray-600 mb-3">{accommodation.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold text-primary-600">
                      ${accommodation.price}
                      <span className="text-sm text-gray-500 font-normal">/night</span>
                    </div>
                    <Link 
                      to={`/accommodations/${accommodation.id}`}
                      className="btn-primary text-sm"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-8 md:hidden">
            <Link 
              to="/accommodations" 
              className="btn-outline"
            >
              View All Accommodations
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Activities */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Popular Activities
              </h2>
              <p className="text-xl text-gray-600">
                Experience the best of Lalibela with our curated activities and tours
              </p>
            </div>
            <Link 
              to="/activities" 
              className="btn-outline hidden md:inline-flex"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredItems.activities.map((activity, index) => (
              <div 
                key={activity.id}
                className="card hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={activity.image} 
                    alt={activity.name}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                  />
                  <div className="absolute top-4 right-4">
                    <span className="badge-info capitalize">
                      {activity.type}
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <span className="badge-success text-white bg-blue-600">
                      {activity.duration}
                    </span>
                  </div>
                </div>
                <div className="card-body">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{activity.name}</h3>
                  <p className="text-gray-600 mb-3">{activity.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold text-primary-600">
                      ${activity.price}
                      <span className="text-sm text-gray-500 font-normal">/person</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {renderStarRating(activity.rating)}
                    </div>
                  </div>
                  <div className="mt-4">
                    <Link 
                      to={`/activities/${activity.id}`}
                      className="btn-primary w-full text-center"
                    >
                      Book Activity
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-8 md:hidden">
            <Link 
              to="/activities" 
              className="btn-outline"
            >
              View All Activities
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Explore Lalibela?
          </h2>
          <p className="text-xl text-primary-100 mb-8">
            Start planning your unforgettable journey to the ancient rock-hewn churches of Lalibela
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link 
              to="/register" 
              className="btn bg-white text-primary-600 hover:bg-gray-100 px-8 py-4 text-lg font-semibold rounded-lg"
            >
              Create Account
            </Link>
            <Link 
              to="/destinations" 
              className="btn border-2 border-white text-white hover:bg-white hover:text-primary-600 px-8 py-4 text-lg font-semibold rounded-lg"
            >
              Browse Destinations
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;