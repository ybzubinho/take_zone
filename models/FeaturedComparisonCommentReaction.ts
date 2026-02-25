import mongoose from 'mongoose';
const { Schema } = mongoose;

const featuredComparisonCommentReactionSchema = new Schema({
    commentId: {
        type: Schema.Types.ObjectId,
        ref: 'FeaturedComparisonComments',
        required: true
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    reaction_id: {
        type: Schema.Types.ObjectId,
        ref: 'Reaction',
        required: true
    },
    reaction: {
        type: String,
        required: false
    }
}, { timestamps: true });

const FeaturedComparisonCommentReactionModel = mongoose.model('FeaturedComparisonCommentReaction', featuredComparisonCommentReactionSchema);

export default FeaturedComparisonCommentReactionModel;