// backend/models/userModel.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true,
        trim: true,
        maxlength: [50, 'Name cannot exceed 50 characters']
    },
    email: { 
        type: String, 
        required: true, 
        unique: true,
        lowercase: true,
        trim: true
    },
    password: { 
        type: String, 
        required: true,
        minlength: [8, 'Password must be at least 8 characters']
    },
    phone: {
        type: String,
        trim: true,
        validate: {
            validator: function(phone) {
                return !phone || /^\d{10}$/.test(phone.replace(/\D/g, ''));
            },
            message: 'Phone number must be 10 digits'
        }
    },
    location: {
        city: { type: String, default: '-' },
        state: { type: String, default: 'Tamil Nadu' },
        country: { type: String, default: 'IN' }
    },
    // ========== ROLE FIELD (UPDATED) ==========
    role: {
        type: String,
        enum: ['user', 'admin', 'agent'], // Added 'agent' role
        default: 'user'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // ========== OTP FIELDS ==========
    isVerified: {
        type: Boolean,
        default: false
    },
    otp: {
        type: String,
        default: null
    },
    otpExpiry: {
        type: Date,
        default: null
    },
    otpPurpose: {
        type: String,
        enum: ['signup', 'forgot-password', null],
        default: null
    },
    // ========== GOOGLE OAUTH FIELD ==========
    googleId: {
        type: String,
        default: null,
        sparse: true
    },
    // ====================================
    lastLogin: {
        type: Date
    },
    profileUpdatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Hash password before saving (if password is modified)
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) {
        return next();
    }
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Virtual for full location
userSchema.virtual('fullLocation').get(function() {
    return `${this.location.city}, ${this.location.state}, ${this.location.country}`;
});

// Ensure virtual fields are serialized
userSchema.set('toJSON', {
    virtuals: true,
    transform: function(doc, ret) {
        delete ret.password;
        delete ret.otp;
        delete ret.__v;
        return ret;
    }
});

const userModel = mongoose.models.user || mongoose.model("user", userSchema);

export default userModel;