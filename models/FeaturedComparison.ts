import mongoose from 'mongoose';
const { Schema } = mongoose;

const featuredComparisonSchema = new Schema({
    categoryId: {
        type: Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    subtitle: {
        type: String,
        required: false,
        trim: true
    },
    playerA: {
        name: { type: String, required: true },
        image: { type: String },
        shortCode: { type: String, required: true },
        votes: { type: Number, default: 0 }
    },
    playerB: {
        name: { type: String, required: true },
        image: { type: String },
        shortCode: { type: String, required: true },
        votes: { type: Number, default: 0 }
    },
    playerC: {
        name: { type: String, required: false },
        image: { type: String },
        shortCode: { type: String, required: false },
        votes: { type: Number, default: 0 }
    },
    playerD: {
        name: { type: String, required: false },
        image: { type: String },
        shortCode: { type: String, required: false },
        votes: { type: Number, default: 0 }
    },
    totalVotes: {
        type: Number,
        default: 0
    },
    commentsCount: {
        type: Number,
        default: 0
    },
    sharesCount: {
        type: Number,
        default: 0
    },
    is_active: {
        type: Boolean,
        default: false
    },
    is_featured: {
        type: Boolean,
        default: false
    },
    schedule_post_time: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ['scheduled', 'published'],
        default: 'published'
    }
}, { timestamps: true });

const FeaturedComparisonModel = mongoose.model('FeaturedComparison', featuredComparisonSchema);

export default FeaturedComparisonModel;