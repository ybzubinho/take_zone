import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const timePeriodSchema = new Schema(
    {
        type: {
            type: String,
            enum: ['week', 'month', 'quarter', 'year'],
            required: true,
            index: true,
        },
        key: {
            type: String,
            required: true,
            unique: true,
            index: true, // allows fast lookups like { key: '2025-W44' }
        },
        label: {
            type: String,
            required: true,
        },
        start_date: {
            type: Date,
            required: true,
        },
        end_date: {
            type: Date,
            required: true,
        },
        year: {
            type: Number,
            required: true,
            index: true,
        },
        month: {
            type: String, // e.g. "2025-10"
            required: false,
            index: true,
        },
        rank_category_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'RankCategory',
            required: true,
            index: true,
        },
    },
    {
        timestamps: true, // adds createdAt, updatedAt
        collection: 'time_periods',
    }
);

// Optional: enforce key uniqueness within a type (week/month/etc.)
timePeriodSchema.index({ type: 1, key: 1 }, { unique: true });

export default model('TimePeriod', timePeriodSchema);