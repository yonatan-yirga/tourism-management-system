


// // frontend/src/App.js
// import React from 'react';
// import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
// // import { Toaster } from 'react-hot-toast';

// // Context Providers
// import { AuthProvider } from './context/AuthContext';
// import { AppProvider } from './context/AppContext';

// // Layout Components
// import Navbar from './components/common/Navbar';
// import Footer from './components/common/Footer';
// import ProtectedRoute from './components/common/ProtectedRoute';

// // Pages
// import Home from './pages/Home';
// import Destinations from './pages/Destinations';
// import DestinationDetail from './pages/DestinationDetail';
// import Accommodations from './pages/Accommodations';
// import AccommodationDetail from './pages/AccommodationDetail';
// import Activities from './pages/Activities';
// import ActivityDetail from './pages/ActivityDetail';
// import Booking from './pages/Booking';
// import BookingConfirmation from './pages/BookingConfirmation';
// import Login from './pages/Login';
// import Register from './pages/Register';
// import Dashboard from './pages/Dashboard';
// import Profile from './pages/Profile';
// import AdminDashboard from './pages/admin/AdminDashboard';
// import ServiceProviderDashboard from './pages/provider/ServiceProviderDashboard';
// import UserManagement from './pages/admin/UserManagement';
// import BookingManagement from './pages/admin/BookingManagement';
// import ReviewManagement from './pages/admin/ReviewManagement';
// import MyBookings from './pages/MyBookings';
// import MyReviews from './pages/MyReviews';
// import PaymentHistory from './pages/PaymentHistory';
// import Support from './pages/Support';
// import NotFound from './pages/NotFound';

// import './App.css';

// function App() {
//   return (
//     <AuthProvider>
//       <AppProvider>
//         <Router>
//           <div className="App min-h-screen bg-gray-50 flex flex-col">
//             <Navbar />
//             <main className="flex-grow">
//               <Routes>
//                 {/* Public Routes */}
//                 <Route path="/" element={<Home />} />
//                 <Route path="/destinations" element={<Destinations />} />
//                 <Route path="/destinations/:id" element={<DestinationDetail />} />
//                 <Route path="/accommodations" element={<Accommodations />} />
//                 <Route path="/accommodations/:id" element={<AccommodationDetail />} />
//                 <Route path="/activities" element={<Activities />} />
//                 <Route path="/activities/:id" element={<ActivityDetail />} />
//                 <Route path="/login" element={<Login />} />
//                 <Route path="/register" element={<Register />} />
//                 <Route path="/support" element={<Support />} />

//                 {/* Protected Routes - Tourist */}
//                 <Route 
//                   path="/booking" 
//                   element={
//                     <ProtectedRoute>
//                       <Booking />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/booking/confirmation/:id" 
//                   element={
//                     <ProtectedRoute>
//                       <BookingConfirmation />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/dashboard" 
//                   element={
//                     <ProtectedRoute>
//                       <Dashboard />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/profile" 
//                   element={
//                     <ProtectedRoute>
//                       <Profile />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/my-bookings" 
//                   element={
//                     <ProtectedRoute>
//                       <MyBookings />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/my-reviews" 
//                   element={
//                     <ProtectedRoute>
//                       <MyReviews />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/payment-history" 
//                   element={
//                     <ProtectedRoute>
//                       <PaymentHistory />
//                     </ProtectedRoute>
//                   } 
//                 />

//                 {/* Protected Routes - Service Provider */}
//                 <Route 
//                   path="/provider" 
//                   element={
//                     <ProtectedRoute requiredRole="service_provider">
//                       <ServiceProviderDashboard />
//                     </ProtectedRoute>
//                   } 
//                 />

//                 {/* Protected Routes - Admin */}
//                 <Route 
//                   path="/admin" 
//                   element={
//                     <ProtectedRoute requiredRole="admin">
//                       <AdminDashboard />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/admin/users" 
//                   element={
//                     <ProtectedRoute requiredRole="admin">
//                       <UserManagement />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/admin/bookings" 
//                   element={
//                     <ProtectedRoute requiredRole="admin">
//                       <BookingManagement />
//                     </ProtectedRoute>
//                   } 
//                 />
//                 <Route 
//                   path="/admin/reviews" 
//                   element={
//                     <ProtectedRoute requiredRole="admin">
//                       <ReviewManagement />
//                     </ProtectedRoute>
//                   } 
//                 />

//                 {/* 404 Page */}
//                 <Route path="*" element={<NotFound />} />
//               </Routes>
//             </main>
//             <Footer />
//             <Toaster 
//               position="top-right"
//               toastOptions={{
//                 duration: 4000,
//                 style: {
//                   background: '#363636',
//                   color: '#fff',
//                 },
//                 success: {
//                   duration: 3000,
//                   iconTheme: {
//                     primary: '#10b981',
//                     secondary: '#fff',
//                   },
//                 },
//                 error: {
//                   duration: 5000,
//                   iconTheme: {
//                     primary: '#ef4444',
//                     secondary: '#fff',
//                   },
//                 },
//               }}
//             />
//           </div>
//         </Router>
//       </AppProvider>
//     </AuthProvider>
//   );
// }

// export default App;


















// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Context Providers
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';

// Layout Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

// Pages (Only include the ones we've created)
import Home from './pages/Home';
import Destinations from './pages/Destinations';
import DestinationDetail from './pages/DestinationDetail';
import Accommodations from './pages/Accommodations';
import AccommodationDetail from './pages/AccommodationDetail';
import Activities from './pages/Activities';
import ActivityDetail from './pages/ActivityDetail';
import Booking from './pages/Booking';
import BookingConfirmation from './pages/BookingConfirmation';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import ServiceProviderDashboard from './pages/provider/ServiceProviderDashboard';
import UserManagement from './pages/admin/UserManagement';
import BookingManagement from './pages/admin/BookingManagement';
import ReviewManagement from './pages/admin/ReviewManagement';
import MyBookings from './pages/MyBookings';
import MyReviews from './pages/MyReviews';
import PaymentHistory from './pages/PaymentHistory';
import Transportation from './pages/Transportation';
import LocalServices from './pages/LocalServices';
import Support from './pages/Support';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

import './App.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppProvider>
          <div className="App min-h-screen bg-gray-50 flex flex-col">
            <Navbar />
            <main className="flex-grow">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/destinations" element={<Destinations />} />
                <Route path="/destinations/:id" element={<DestinationDetail />} />
                <Route path="/accommodations" element={<Accommodations />} />
                <Route path="/accommodations/:id" element={<AccommodationDetail />} />
                <Route path="/activities" element={<Activities />} />
                <Route path="/activities/:id" element={<ActivityDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/transportation" element={<Transportation />} />
                <Route path="/local-services" element={<LocalServices />} />
                <Route path="/support" element={<Support />} />

                {/* Protected Routes - Tourist */}
                <Route
                  path="/booking"
                  element={
                    <ProtectedRoute>
                      <Booking />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/booking/confirmation/:id"
                  element={
                    <ProtectedRoute>
                      <BookingConfirmation />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-bookings"
                  element={
                    <ProtectedRoute>
                      <MyBookings />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-reviews"
                  element={
                    <ProtectedRoute>
                      <MyReviews />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/payment-history"
                  element={
                    <ProtectedRoute>
                      <PaymentHistory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notifications />
                    </ProtectedRoute>
                  }
                />

                {/* Protected Routes - Service Provider */}
                <Route
                  path="/provider"
                  element={
                    <ProtectedRoute requiredRole="service_provider">
                      <ServiceProviderDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Protected Routes - Admin */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <UserManagement />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/bookings"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <BookingManagement />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reviews"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <ReviewManagement />
                    </ProtectedRoute>
                  }
                />

                {/* 404 Page */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 5000,
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </div>
        </AppProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
