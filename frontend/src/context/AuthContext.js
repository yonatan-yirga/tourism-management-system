// frontend/src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import { UNSAFE_DataRouterStateContext, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AcademicCapIcon, DocumentMinusIcon, ServerStackIcon } from '@heroicons/react/16/solid';
import { faDesktop, faDisplay, faFileHalfDashed } from '@fortawesome/free-solid-svg-icons';
import { AppProvider } from './AppContext';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const navigate = useNavigate();

  // Set auth token for axios
  const setAuthToken = (token) => {
    if (token) {
      axios.defaults. common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('token', token);
      setToken(token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('token');
      setToken(null);
    }
  };

  // Load user on app start
  const loadUser = async () => {
    if (token) {
      setAuthToken(token);
      try {
        const res = await axios.get('/api/auth/me');
        setUser(res.data.user);
      } catch (error) {
        console.error('Error loading user:', error);
        logout();
      }
    }
    setLoading(false);
  };

  // Register user
  const register = async (formData) => {
    try {
      const res = await axios.post('/api/auth/register', formData);

      if (res.data.success) {
        setAuthToken(res.data.token);
        setUser(res.data.user);
        toast.success('Registration successful!');
        return { success: true, data: res.data };
        
      }
    } catch (error) {
      let message = error.response?.data?.message || 'Registration failed';

      // Handle validation errors array
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        message = error.response.data.errors.map(err => err.msg).join(', ');
      }
      toast.error(message);
      return {
        success: false,
        error: message
      };
    }
  };

  // Login user
  const login = async (formData) => {
    try {
      const res = await axios.post('/api/auth/login', formData);

      if (res.data.success) {
        setAuthToken(res.data.token);
        setUser(res.data.user);
        toast.success('Login successful!');
        return { success: true, data: res.data };
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      return {
         
        success: false,
        error: message
      };
    }
  };

  // Logout user
  const logout = () => {
    setAuthToken(null);
    setUser(null);
    toast.success('Logged out successfully');
    toast.failed
    navigate('/');
  };

  // Update user profile
  const updateProfile = async (formData) => {
     try {
      const res = await axios.put('/api/auth/profile', formData);

      if (res.data.success) {
        setUser(res.data.user);
        toast.success('Profile updated successfully');
        return { success: true, data: res.data };
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Profile update failed';
      toast.error(message);
      return {
        success: false,
        error: message,
       
      };
    }
  };


  // Change password  is note worked correctly to
  
  //  efficent and associated  to lean the user programming to avoide 
  const changePassword = async (formData) => {
    try {
      const res = await axios.put('/api/auth/change-password', formData);

      if (res.data.success) {
        toast.success('Password changed successfully');
        return { success: true, data: res.data };
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Password change failed';
      toast.error(message);
      return {
        success: false,
        error: message
      };
    }
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return user?.role === role;
    
  };

  // Check if user has any of the specified roles

  const hasAnyRole = (roles) => {
    return roles.includes(user?.role);
  };

  useEffect(() => {
    loadUser();
  
  }, []);

  const value={
    user,
    loading,
    token,
    register,
    login,
    logout,
    updateProfile,
    changePassword,
    hasRole,
    hasAnyRole,
    setAuthToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};