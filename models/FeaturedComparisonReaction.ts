import mongoose from 'mongoose';
const { Schema } = mongoose;

const featuredComparisonReactionSchema = new Schema({
    featured_com_id: {
        type: Schema.Types.ObjectId,
        ref: 'FeaturedComparison',
        required: true
    },
    reaction_id: {
        type: Schema.Types.ObjectId,
        ref: 'Reaction',
        required: true
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
}, { timestamps: true });

const FeaturedComparisonReactionModel = mongoose.model('FeaturedComparisonReaction', featuredComparisonReactionSchema);

export default FeaturedComparisonReactionModel;