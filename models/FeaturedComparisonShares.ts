import mongoose from 'mongoose';
const { Schema } = mongoose;

const featuredComparisonSharesSchema = new Schema({
    comparisonId: {
        type: Schema.Types.ObjectId,
        ref: 'FeaturedComparison',
        required: true
    },
    platform: {
        type: String,
        required: true
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: { createdAt: true, updatedAt: false } });

const FeaturedComparisonSharesModel = mongoose.model('FeaturedComparisonShares', featuredComparisonSharesSchema);

export default FeaturedComparisonSharesModel;
