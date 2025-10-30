// frontend/src/components/Signup.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaUser,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaEnvelope,
  FaStore,
} from 'react-icons/fa';
import { signupStyles } from '../assets/dummyStyles';
import GoogleLoginButton from './GoogleLoginButton';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const Signup = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    remember: false,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (apiError) {
      setApiError('');
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (!formData.remember) newErrors.remember = 'You must agree to Terms';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const togglePasswordVisibility = () => {
    setShowPassword(v => !v);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setApiError('');

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/user/signup`,
        {
          name: formData.name,
          email: formData.email,
          password: formData.password,
        },
        { 
          headers: { 'Content-Type': 'application/json' },
          timeout: 10000
        }
      );

      if (res.data.success) {
        // Navigate to OTP verification page with email
        navigate('/verify-otp', { 
          state: { 
            email: res.data.email,
            purpose: 'signup'
          } 
        });
      } else {
        setApiError(res.data.message || 'Registration failed');
      }
    } catch (err) {
      console.error('Signup error:', err);
      
      if (err.response && err.response.data) {
        setApiError(err.response.data.message);
      } else if (err.code === 'ECONNREFUSED') {
        setApiError('Cannot connect to server. Please try again later.');
      } else {
        setApiError('Server error. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Navigate to admin login
  const handleRetailerSignup = () => {
    navigate('/admin/login');
  };

  return (
    <div className={signupStyles.page}>
      {/* Back to Login */}
      <Link to="/login" className={signupStyles.backLink}>
        <FaArrowLeft className="mr-2" />
        Back to Login
      </Link>

      {/* API Error */}
      {apiError && (
        <div className="fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 max-w-md">
          {apiError}
        </div>
      )}

      {/* Signup Card */}
      <div className={signupStyles.signupCard}>
        {/* Logo Avatar */}
        <div className={signupStyles.logoContainer}>
          <div className={signupStyles.logoOuter}>
            <div className={signupStyles.logoInner}>
              <FaUser className={signupStyles.logoIcon} />
            </div>
          </div>
        </div>

        <h2 className={signupStyles.title}>Create Account</h2>
        <p className="text-gray-500 text-sm mb-6 text-center">
          Sign up to get started with RushBasket
        </p>

        <form onSubmit={handleSubmit} className={signupStyles.form}>
          {/* Name Field */}
          <div className={signupStyles.inputContainer}>
            <FaUser className={signupStyles.inputIcon} />
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Full Name"
              className={signupStyles.input}
              disabled={isLoading}
            />
          </div>
          {errors.name && <p className={signupStyles.error}>{errors.name}</p>}

          {/* Email Field */}
          <div className={signupStyles.inputContainer}>
            <FaEnvelope className={signupStyles.inputIcon} />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email Address"
              className={signupStyles.input}
              disabled={isLoading}
            />
          </div>
          {errors.email && <p className={signupStyles.error}>{errors.email}</p>}

          {/* Password Field */}
          <div className={signupStyles.inputContainer}>
            <FaLock className={signupStyles.inputIcon} />
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Password (min 8 characters)"
              className={signupStyles.passwordInput}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className={signupStyles.toggleButton}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              disabled={isLoading}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
          {errors.password && <p className={signupStyles.error}>{errors.password}</p>}

          {/* Terms Agreement */}
          <div className={signupStyles.termsContainer}>
            <label className={signupStyles.termsLabel}>
              <input
                type="checkbox"
                name="remember"
                checked={formData.remember}
                onChange={handleChange}
                className={signupStyles.termsCheckbox}
                disabled={isLoading}
              />
              I agree to the Terms and Conditions
            </label>
          </div>
          {errors.remember && <p className={signupStyles.error}>{errors.remember}</p>}

          <button 
            type="submit" 
            className={signupStyles.submitButton}
            disabled={isLoading}
          >
            {isLoading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        {/* Google Sign-In Section */}
        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">Or continue with</span>
            </div>
          </div>
        
          <div className="mt-6">
            <GoogleLoginButton />
          </div>
        </div>

        {/* Retailer Signup Button */}
        <div className="mt-6">
          <button
            onClick={handleRetailerSignup}
            className="w-full flex items-center justify-center px-4 py-3 border-2 border-emerald-600 text-emerald-600 rounded-lg hover:bg-emerald-50 transition-all duration-200 font-semibold group"
          >
            <FaStore className="mr-2 group-hover:scale-110 transition-transform" />
            Are you a Retailer? Register Here
          </button>
        </div>

        <p className={signupStyles.signinText}>
          Already have an account?{' '}
          <Link to="/login" className={signupStyles.signinLink}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;