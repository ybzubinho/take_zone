import mongoose from 'mongoose';
import { nanoid } from 'nanoid';
const { Schema } = mongoose;

const userSchema = new Schema({
    userId: {
        type: String,
        unique: true,
        default: () => `USR${nanoid(8)}`,
        index: true
    },
    googleSub: {
        type: Number,
        required: false,
        default: null,
    },
    // New fields for separate names
    firstName: {
        type: String,
        required: false,
        trim: true
    },
    lastName: {
        type: String,
        required: false,
        trim: true
    },
    name: {
        type: String,
        required: false,
        default: null
    },
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    mobile: {
        type: String,
        required: false,
        unique: false,
        default: null
    },
    dob: {
        type: Date,
        required: false,
        default: null
    },
    gender: {
        type: String,
        required: false,
        default: null
    },
    city: {
        type: String,
        required: false,
        default: null
    },
    state: {
        type: String,
        required: false,
        default: null
    },
    zip: {
        type: String,
        required: false,
        default: null
    },
    favoriteTeam: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        required: false,
        default: null
    },
    image: {
        type: String,
        nullable: true,
        default: null
    },
    password: {
        type: String,
        default: null,
        required: false
    },
    is_active: {
        type: Boolean,
        default: true
    },
    role: {
        type: String,
        required: true
    },
    resetPasswordToken: {
        type: String,
        default: null
    },
    resetPasswordExpires: {
        type: Date,
        default: null
    },
    emailVerified: {
        type: Boolean,
        default: false // By default, user hasn't verified email
    },
    emailVerificationToken: {
        type: String, // A random unique token
        required: false
    },
    emailVerificationTokenExpires: {
        type: Date, // Optional expiration date for the token
        required: false
    }
}, { timestamps: true });

// Maintain unique googleSub if present
userSchema.index(
    { googleSub: 1 },
    { unique: true, partialFilterExpression: { googleSub: { $exists: true, $ne: null } } }
);

const UserModel = mongoose.model('User', userSchema);

export default UserModel;
