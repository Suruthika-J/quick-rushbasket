// frontend/src/components/Login.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  FaArrowLeft,
  FaUser,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaCheck,
  FaStore,
} from "react-icons/fa";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { loginStyles } from "../assets/dummyStyles";
import Logout from "./Logout";
import { GoogleLogin } from "@react-oauth/google";

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(localStorage.getItem("authToken"))
  );
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const handler = () => {
      setIsAuthenticated(Boolean(localStorage.getItem("authToken")));
    };
    window.addEventListener("authStateChanged", handler);

    // Check if redirected from password reset
    if (location.state?.passwordReset) {
      setToastMessage(location.state?.message || "Password reset successful!");
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }
    // Check if redirected from OTP verification
    else if (location.state?.verified) {
      setToastMessage("Email verified successfully! You can now login.");
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }

    return () => window.removeEventListener("authStateChanged", handler);
  }, [location]);

  if (isAuthenticated) {
    return <Logout />;
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };
  
  // Centralized function with proper token storage and event dispatch
  const handleLoginSuccess = (token, user) => {
    console.log('🔐 Login success - storing credentials:', { token: token.substring(0, 20) + '...', role: user.role });
    
    // Clear any old tokens first
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    
    // Store token and user data
    localStorage.setItem("authToken", token);
    localStorage.setItem("userData", JSON.stringify(user));
    localStorage.setItem("userRole", user.role);

    setToastMessage("Login successful!");
    setShowToast(true);
    
    // CRITICAL: Dispatch auth state change BEFORE navigation
    window.dispatchEvent(new Event("authStateChanged"));
    console.log('✅ Auth state changed event dispatched');

    // Role-based redirect with slight delay to ensure state updates
    setTimeout(() => {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'agent') {
        navigate('/delivery-dashboard', { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    }, 300);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post(
        "http://localhost:4000/api/user/login",
        {
          email: formData.email,
          password: formData.password,
        },
        { headers: { "Content-Type": "application/json" } }
      );

      if (response.data.success) {
        const { token, user } = response.data;
        console.log('📧 Email login successful:', user.email);
        handleLoginSuccess(token, user);
      } else {
        setError(response.data.message || "Login failed");
      }
    } catch (err) {
      console.error('❌ Login error:', err);
      if (err.response && err.response.data) {
        const errorData = err.response.data;

        // If user needs email verification, redirect to OTP page
        if (errorData.requiresVerification && errorData.email) {
          navigate("/verify-otp", {
            state: {
              email: errorData.email,
              purpose: "signup",
            },
          });
          return;
        }

        setError(errorData.message || "Login error");
      } else {
        setError("Unable to reach server");
      }
    }
  };
  
  // Handler for Google Login Success
  const handleGoogleLoginSuccess = async (credentialResponse) => {
    setError("");
    console.log('🔑 Google login initiated');
    
    try {
      const response = await axios.post(
        "http://localhost:4000/api/user/google-login",
        {
          token: credentialResponse.credential,
        }
      );

      if (response.data.success) {
        const { token, user } = response.data;
        console.log('✅ Google login successful:', user.email);
        handleLoginSuccess(token, user);
      } else {
        setError(response.data.message || "Google login failed.");
      }
    } catch (err) {
      console.error('❌ Google login error:', err);
      setError(
        err.response?.data?.message || "An error occurred during Google login."
      );
    }
  };

  const handleGoogleLoginError = () => {
    console.error('❌ Google login failed');
    setError("Google login failed. Please try again.");
  };

  // Navigate to admin login
  const handleRetailerLogin = () => {
    navigate('/admin/login');
  };

  return (
    <div className={loginStyles.page}>
      <Link to="/" className={loginStyles.backLink}>
        <FaArrowLeft className="mr-2" />
        Back to Home
      </Link>

      {showToast && (
        <div className={loginStyles.toast}>
          <FaCheck className="mr-2" />
          {toastMessage}
        </div>
      )}

      <div className={loginStyles.loginCard}>
        <div className={loginStyles.logoContainer}>
          <div className={loginStyles.logoOuter}>
            <div className={loginStyles.logoInner}>
              <FaUser className={loginStyles.logoIcon} />
            </div>
          </div>
        </div>

        <h2 className={loginStyles.title}>Welcome Back</h2>

        <form onSubmit={handleSubmit} className={loginStyles.form}>
          <div className={loginStyles.inputContainer}>
            <FaUser className={loginStyles.inputIcon} />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email Address"
              required
              className={loginStyles.input}
              autoComplete="email"
            />
          </div>

          <div className={loginStyles.inputContainer}>
            <FaLock className={loginStyles.inputIcon} />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Password"
              required
              className={loginStyles.passwordInput}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className={loginStyles.toggleButton}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>

          <div className={loginStyles.rememberContainer}>
            <label className={loginStyles.rememberLabel}>
              <input
                type="checkbox"
                name="remember"
                checked={formData.remember}
                onChange={handleChange}
                className={loginStyles.rememberCheckbox}
              />
              Remember me
            </label>
            <Link to="/forgot-password" className={loginStyles.forgotLink}>
              Forgot Password?
            </Link>
          </div>

          {error && <p className={loginStyles.error}>{error}</p>}

          <button type="submit" className={loginStyles.submitButton}>
            Sign In
          </button>
        </form>
        
        {/* Google Login Section */}
        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-green-100 text-black-500">
                Or continue with
              </span>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleLoginSuccess}
              onError={handleGoogleLoginError}
              useOneTap
              theme="outline"
              shape="pill"
              width="300px"
            />
          </div>
        </div>

        {/* Retailer Login Button */}
        <div className="mt-6">
          <button
            onClick={handleRetailerLogin}
            className="w-full flex items-center justify-center px-4 py-3 border-2 border-emerald-600 text-emerald-600 rounded-lg hover:bg-emerald-50 transition-all duration-200 font-semibold group"
          >
            <FaStore className="mr-2 group-hover:scale-110 transition-transform" />
            Are you a Retailer? Login Here
          </button>
        </div>

        <p className={loginStyles.signupText}>
          Don't have an account?{" "}
          <Link to="/signup" className={loginStyles.signupLink}>
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;