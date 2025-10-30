// backend/controllers/userController.js
import User from "../models/userModel.js";
import DeliveryAgent from "../models/deliveryAgentModel.js"; // NEW IMPORT
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import validator from "validator";
import { OAuth2Client } from 'google-auth-library';
import { 
    generateOTP, 
    hashOTP, 
    verifyOTP, 
    sendSignupOTP, 
    sendForgotPasswordOTP 
} from "../otp/otpService.js";

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_here';
const TOKEN_EXPIRES = "24h";
const OTP_EXPIRY_MINUTES = 5;

// Initialize Google OAuth2 Client
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const createToken = (userId, userRole) =>
    jwt.sign(
        { 
            id: userId,
            role: userRole // Include role in JWT token
        }, 
        JWT_SECRET, 
        { expiresIn: TOKEN_EXPIRES }
    );

// ============================================
// GOOGLE OAUTH AUTHENTICATION (UPDATED WITH ROLE)
// ============================================

export async function googleAuthSuccess(req, res) {
    try {
        console.log('🔵 Google auth request received');
        console.log('Request body:', req.body);
        
        const { credential, token } = req.body;
        const idToken = credential || token;
        
        if (!idToken) {
            console.log('❌ No credential provided');
            return res.status(400).json({
                success: false,
                message: "Google credential is required"
            });
        }

        console.log('🔍 Verifying Google token...');
        
        // Verify the Google ID token
        let ticket;
        try {
            ticket = await client.verifyIdToken({
                idToken: idToken,
                audience: process.env.GOOGLE_CLIENT_ID,
            });
        } catch (verifyError) {
            console.error('❌ Token verification failed:', verifyError.message);
            return res.status(400).json({
                success: false,
                message: "Invalid Google token",
                error: verifyError.message
            });
        }

        const payload = ticket.getPayload();
        console.log('✅ Token verified. Payload:', {
            email: payload.email,
            name: payload.name,
            sub: payload.sub
        });

        const { email, name, sub: googleId, email_verified } = payload;

        if (!email_verified) {
            console.log('⚠️ Email not verified by Google');
            return res.status(400).json({
                success: false,
                message: "Google email not verified"
            });
        }

        // Check if user exists
        let user = await User.findOne({ email: email.toLowerCase() });
        let isNewUser = false;

        if (user) {
            console.log('📝 Existing user found:', user.email);
            
            // Update Google ID if not set
            if (!user.googleId) {
                user.googleId = googleId;
                user.isVerified = true;
            }
            
            // Update last login
            user.lastLogin = new Date();
            await user.save();
        } else {
            console.log('➕ Creating new user...');
            
            // Create new user with a random secure password (won't be used for Google login)
            const randomPassword = Math.random().toString(36).slice(-8) + 
                                 Math.random().toString(36).slice(-8) + 
                                 Math.random().toString(36).slice(-8);
            
            user = await User.create({
                name: name.trim(),
                email: email.toLowerCase().trim(),
                googleId: googleId,
                password: await bcrypt.hash(randomPassword, 10),
                isVerified: true,
                isActive: true,
                role: 'user', // Default role for Google signup
                lastLogin: new Date()
            });
            
            isNewUser = true;
            console.log('✅ New user created:', user.email);
        }

        // Generate JWT token with role
        const authToken = createToken(user._id, user.role);
        
        console.log('🎫 JWT token generated');

        res.status(200).json({
            success: true,
            message: isNewUser ? "Account created successfully!" : "Login successful!",
            token: authToken,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role, // Include role in response
                phone: user.phone,
                location: user.location,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
                lastLogin: user.lastLogin
            }
        });
        
        console.log('✅ Response sent successfully');
    } catch (error) {
        console.error('❌ Google auth error:', error);
        res.status(500).json({
            success: false,
            message: "Authentication failed. Please try again.",
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
}

// ============================================
// OTP-BASED SIGNUP FLOW
// ============================================

export async function signupWithOtp(req, res) {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
        return res.status(400).json({ 
            success: false, 
            message: "All fields are required." 
        });
    }
    
    if (!validator.isEmail(email)) {
        return res.status(400).json({ 
            success: false, 
            message: "Invalid email format." 
        });
    }
    
    if (password.length < 8) {
        return res.status(400).json({ 
            success: false, 
            message: "Password must be at least 8 characters." 
        });
    }

    try {
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        
        if (existingUser) {
            if (!existingUser.isVerified) {
                const otp = generateOTP();
                const hashedOtp = await hashOTP(otp);
                
                existingUser.otp = hashedOtp;
                existingUser.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
                existingUser.otpPurpose = 'signup';
                await existingUser.save();
                
                await sendSignupOTP(existingUser.email, otp, existingUser.name);
                
                return res.status(200).json({
                    success: true,
                    message: "Account exists but not verified. New OTP sent to your email.",
                    email: existingUser.email,
                    requiresVerification: true
                });
            }
            
            return res.status(409).json({ 
                success: false, 
                message: "User already exists and is verified. Please login." 
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOTP();
        const hashedOtp = await hashOTP(otp);
        
        const user = await User.create({ 
            name: name.trim(), 
            email: email.toLowerCase().trim(), 
            password: hashedPassword,
            isVerified: false,
            role: 'user', // Default role for regular signup
            otp: hashedOtp,
            otpExpiry: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
            otpPurpose: 'signup'
        });
        
        await sendSignupOTP(user.email, otp, user.name);
        
        res.status(201).json({ 
            success: true, 
            message: "Account created! Please check your email for OTP verification.",
            email: user.email,
            requiresVerification: true
        });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ 
            success: false, 
            message: "Server error. Please try again." 
        });
    }
}

export async function verifySignupOtp(req, res) {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
        return res.status(400).json({
            success: false,
            message: "Email and OTP are required."
        });
    }
    
    try {
        const user = await User.findOne({ 
            email: email.toLowerCase(),
            otpPurpose: 'signup'
        });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found or invalid request."
            });
        }
        
        if (user.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Account already verified. Please login."
            });
        }
        
        if (!user.otpExpiry || new Date() > user.otpExpiry) {
            return res.status(400).json({
                success: false,
                message: "OTP has expired. Please request a new one."
            });
        }
        
        const isValid = await verifyOTP(otp, user.otp);
        
        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP. Please try again."
            });
        }
        
        user.isVerified = true;
        user.otp = null;
        user.otpExpiry = null;
        user.otpPurpose = null;
        await user.save();
        
        const token = createToken(user._id, user.role);
        
        res.status(200).json({
            success: true,
            message: "Email verified successfully! You can now login.",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified
            }
        });
    } catch (err) {
        console.error('Verify OTP error:', err);
        res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
}

export async function resendSignupOtp(req, res) {
    const { email } = req.body;
    
    if (!email) {
        return res.status(400).json({
            success: false,
            message: "Email is required."
        });
    }
    
    try {
        const user = await User.findOne({ email: email.toLowerCase() });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }
        
        if (user.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Account already verified. Please login."
            });
        }
        
        const otp = generateOTP();
        const hashedOtp = await hashOTP(otp);
        
        user.otp = hashedOtp;
        user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
        user.otpPurpose = 'signup';
        await user.save();
        
        await sendSignupOTP(user.email, otp, user.name);
        
        res.status(200).json({
            success: true,
            message: "New OTP sent to your email."
        });
    } catch (err) {
        console.error('Resend OTP error:', err);
        res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
}

// ============================================
// FORGOT PASSWORD WITH OTP FLOW
// ============================================

export async function forgotPasswordOtp(req, res) {
    const { email } = req.body;
    
    if (!email) {
        return res.status(400).json({
            success: false,
            message: "Email is required."
        });
    }
    
    if (!validator.isEmail(email)) {
        return res.status(400).json({
            success: false,
            message: "Invalid email format."
        });
    }
    
    try {
        const user = await User.findOne({ email: email.toLowerCase() });
        
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If this email is registered, you will receive a password reset OTP."
            });
        }
        
        if (!user.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Please verify your account first before resetting password."
            });
        }
        
        const otp = generateOTP();
        const hashedOtp = await hashOTP(otp);
        
        user.otp = hashedOtp;
        user.otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
        user.otpPurpose = 'forgot-password';
        await user.save();
        
        await sendForgotPasswordOTP(user.email, otp, user.name);
        
        res.status(200).json({
            success: true,
            message: "Password reset OTP sent to your email.",
            email: user.email
        });
    } catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
}

export async function verifyForgotOtp(req, res) {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
        return res.status(400).json({
            success: false,
            message: "Email and OTP are required."
        });
    }
    
    try {
        const user = await User.findOne({ 
            email: email.toLowerCase(),
            otpPurpose: 'forgot-password'
        });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Invalid request or user not found."
            });
        }
        
        if (!user.otpExpiry || new Date() > user.otpExpiry) {
            return res.status(400).json({
                success: false,
                message: "OTP has expired. Please request a new one."
            });
        }
        
        const isValid = await verifyOTP(otp, user.otp);
        
        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP. Please try again."
            });
        }
        
        const resetToken = jwt.sign(
            { id: user._id, purpose: 'password-reset' },
            JWT_SECRET,
            { expiresIn: '15m' }
        );
        
        res.status(200).json({
            success: true,
            message: "OTP verified! You can now reset your password.",
            resetToken,
            email: user.email
        });
    } catch (err) {
        console.error('Verify forgot OTP error:', err);
        res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
}

export async function resetPasswordAfterOtp(req, res) {
    const { resetToken, newPassword } = req.body;
    
    if (!resetToken || !newPassword) {
        return res.status(400).json({
            success: false,
            message: "Reset token and new password are required."
        });
    }
    
    if (newPassword.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters."
        });
    }
    
    try {
        const decoded = jwt.verify(resetToken, JWT_SECRET);
        
        if (decoded.purpose !== 'password-reset') {
            return res.status(400).json({
                success: false,
                message: "Invalid reset token."
            });
        }
        
        const user = await User.findById(decoded.id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        user.password = hashedPassword;
        user.otp = null;
        user.otpExpiry = null;
        user.otpPurpose = null;
        await user.save();
        
        res.status(200).json({
            success: true,
            message: "Password reset successfully! You can now login with your new password."
        });
    } catch (err) {
        console.error('Reset password error:', err);
        
        if (err.name === 'TokenExpiredError') {
            return res.status(400).json({
                success: false,
                message: "Reset token has expired. Please request a new OTP."
            });
        }
        
        res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
}

// ============================================
// UNIFIED LOGIN (Users, Admins, and Agents) - UPDATED
// ============================================

export async function loginUser(req, res) {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ 
            success: false, 
            message: "Email and password required." 
        });
    }

    try {
        // Step 1: Try to find user in User collection first
        let user = await User.findOne({ email: email.toLowerCase() });
        let isAgent = false;
        
        // Step 2: If not found in User, check DeliveryAgent collection
        if (!user) {
            user = await DeliveryAgent.findOne({ email: email.toLowerCase() });
            if (user) {
                isAgent = true;
            }
        }
        
        // Step 3: No user found in either collection
        if (!user) {
            return res.status(401).json({ 
                success: false, 
                message: "Invalid credentials." 
            });
        }
        
        // Step 4: Check if account is active
        if (!user.isActive) {
            return res.status(401).json({ 
                success: false, 
                message: "Account is deactivated." 
            });
        }
        
        // Step 5: Check verification (only for regular users, not agents/admins)
        if (!isAgent && user.role === 'user' && !user.isVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before logging in.",
                requiresVerification: true,
                email: user.email
            });
        }
        
        // Step 6: Verify password
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ 
                success: false, 
                message: "Invalid credentials." 
            });
        }

        // Step 7: Update last login
        user.lastLogin = new Date();
        await user.save();

        // Step 8: Determine role
        const userRole = isAgent ? 'agent' : (user.role || 'user');

        // Step 9: Generate token with role
        const token = createToken(user._id, userRole);
        
        // Step 10: Send response
        res.json({ 
            success: true, 
            token, 
            user: { 
                id: user._id, 
                name: user.name, 
                email: user.email,
                role: userRole,
                phone: user.phone,
                location: user.location,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
                lastLogin: user.lastLogin
            } 
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ 
            success: false, 
            message: "Server error." 
        });
    }
}

// ============================================
// PROTECTED ROUTES
// ============================================

export async function getUserProfile(req, res) {
    try {
        const user = await User.findById(req.user._id).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}

export async function updateProfile(req, res) {
    try {
        const { name, email, phone } = req.body;
        const userId = req.user._id;

        if (!name && !email && !phone) {
            return res.status(400).json({
                success: false,
                message: 'At least one field is required to update'
            });
        }

        const updateData = {};

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Name cannot be empty'
                });
            }
            updateData.name = name.trim();
        }

        if (email !== undefined) {
            if (!email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Email cannot be empty'
                });
            }
            
            if (!validator.isEmail(email)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid email format'
                });
            }

            const existingUser = await User.findOne({ 
                email: email.toLowerCase(), 
                _id: { $ne: userId } 
            });
            
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: 'Email is already registered with another account'
                });
            }

            updateData.email = email.toLowerCase().trim();
        }

        if (phone !== undefined) {
            if (phone.trim()) {
                const cleanPhone = phone.replace(/\D/g, '');
                if (cleanPhone.length !== 10) {
                    return res.status(400).json({
                        success: false,
                        message: 'Phone number must be 10 digits'
                    });
                }
                updateData.phone = cleanPhone;
            } else {
                updateData.phone = '';
            }
        }

        updateData.profileUpdatedAt = new Date();

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            updateData,
            { 
                new: true,
                runValidators: true
            }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: updatedUser
        });

    } catch (error) {
        console.error('Update profile error:', error);

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: messages[0]
            });
        }

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Email is already registered'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}

export async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user._id;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password and new password are required'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 8 characters long'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: 'New password must be different from current password'
            });
        }

        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedNewPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}

export async function getUserStats(req, res) {
    try {
        const userId = req.user._id;
        
        const stats = {
            totalOrders: 12,
            completedOrders: 10,
            lastOrderDate: '2025-01-10',
            accountCreated: req.user.createdAt,
            lastProfileUpdate: req.user.profileUpdatedAt || req.user.updatedAt
        };

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Get user stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}

export async function deleteAccount(req, res) {
    try {
        const { password } = req.body;
        const userId = req.user._id;

        if (!password) {
            return res.status(400).json({
                success: false,
                message: 'Password is required to delete account'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Incorrect password'
            });
        }

        user.isActive = false;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Account deactivated successfully'
        });
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}

export async function logoutUser(req, res) {
    try {
        res.clearCookie('token');
        
        res.status(200).json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
}
