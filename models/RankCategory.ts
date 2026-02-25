import mongoose from 'mongoose';
const { Schema } = mongoose;

const rankCategorySchema = new Schema({
    title: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    subtitle: {

    },
    League: {
        type: Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

const RankCategoryModel = mongoose.model('RankCategory', rankCategorySchema);

export default RankCategoryModel;