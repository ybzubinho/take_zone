import mongoose from 'mongoose';
const { Schema } = mongoose;

const featuredComparisonCommentsSchema = new Schema({
    comparisonId: {
        type: Schema.Types.ObjectId,
        ref: 'FeaturedComparison',
        required: true
    },
    parentId: {
        type: Schema.Types.ObjectId,
        ref: 'FeaturedComparisonComments',
        default: null
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    text: {
        type: String,
        required: true
    },
    likes: {
        type: Number,
        default: 0
    },
    dislikes: {
        type: Number,
        default: 0
    },
    fires: {
        type: Number,
        default: 0
    },
    trashs: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

const FeaturedComparisonCommentsModel = mongoose.model('FeaturedComparisonComments', featuredComparisonCommentsSchema);

export default FeaturedComparisonCommentsModel;