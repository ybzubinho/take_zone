import mongoose from 'mongoose';
const { Schema } = mongoose;

const featuredComparisonVotesSchema = new Schema({
    comparisonId: {
        type: Schema.Types.ObjectId,
        ref: 'FeaturedComparison',
        required: true
    },
    votedFor: {
        type: String,
        enum: ['playerA', 'playerB', 'playerC', 'playerD'],
        required: true
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
}, { timestamps: true });

featuredComparisonVotesSchema.index({ comparisonId: 1, userId: 1 }, { unique: true, partialFilterExpression: { userId: { $exists: true } } });

const FeaturedComparisonVotesModel = mongoose.model('FeaturedComparisonVotes', featuredComparisonVotesSchema);

export default FeaturedComparisonVotesModel;