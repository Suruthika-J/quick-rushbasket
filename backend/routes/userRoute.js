// backend/routes/userRoute.js
import express from 'express';
import authMiddleware from '../middleware/auth.js';
import {
    // Google OAuth
    googleAuthSuccess,
    
    // OTP-based Signup
    signupWithOtp,
    verifySignupOtp,
    resendSignupOtp,
    
    // Forgot Password with OTP
    forgotPasswordOtp,
    verifyForgotOtp,
    resetPasswordAfterOtp,
    
    // Login & Logout
    loginUser,
    logoutUser,
    
    // Protected Routes
    getUserProfile,
    updateProfile,
    changePassword,
    getUserStats,
    deleteAccount
} from '../controllers/userController.js';

const userRouter = express.Router();

// ============================================
// GOOGLE OAUTH ROUTES
// ============================================

// POST /api/user/auth/google/success - Google login/signup
userRouter.post('/auth/google/success', googleAuthSuccess);

// Alternative endpoint for compatibility
userRouter.post('/google-login', googleAuthSuccess);

// ============================================
// OTP-BASED SIGNUP FLOW
// ============================================

// POST /api/user/signup - Register new user (sends OTP)
userRouter.post('/signup', signupWithOtp);

// POST /api/user/verify-otp - Verify OTP for signup (FIXED ROUTE)
userRouter.post('/verify-otp', verifySignupOtp);

// POST /api/user/verify-signup-otp - Alternative endpoint (for backward compatibility)
userRouter.post('/verify-signup-otp', verifySignupOtp);

// POST /api/user/resend-signup-otp - Resend OTP for signup
userRouter.post('/resend-signup-otp', resendSignupOtp);

// ============================================
// FORGOT PASSWORD WITH OTP FLOW
// ============================================

// POST /api/user/forgot-password - Request password reset OTP
userRouter.post('/forgot-password', forgotPasswordOtp);

// POST /api/user/verify-forgot-otp - Verify OTP for password reset
userRouter.post('/verify-forgot-otp', verifyForgotOtp);

// POST /api/user/reset-password - Reset password after OTP verification
userRouter.post('/reset-password', resetPasswordAfterOtp);

// ============================================
// LOGIN & LOGOUT ROUTES
// ============================================

// POST /api/user/login - Standard email/password login
userRouter.post('/login', loginUser);

// POST /api/user/logout - Logout user
userRouter.post('/logout', logoutUser);

// ============================================
// PROTECTED ROUTES (Require Authentication)
// ============================================

// GET /api/user/profile - Get user profile
userRouter.get('/profile', authMiddleware, getUserProfile);

// PUT /api/user/profile - Update user profile
userRouter.put('/profile', authMiddleware, updateProfile);

// PUT /api/user/change-password - Change password
userRouter.put('/change-password', authMiddleware, changePassword);

// GET /api/user/stats - Get user statistics
userRouter.get('/stats', authMiddleware, getUserStats);

// DELETE /api/user/account - Soft delete user account
userRouter.delete('/account', authMiddleware, deleteAccount);

export default userRouter;